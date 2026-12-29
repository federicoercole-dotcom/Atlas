// Atlas · funzione «avvisi»
// Da incollare in Supabase: Edge Functions, avvisi, Code. Nelle impostazioni della funzione «Verify JWT» va SPENTO:
// i controlli li fa la funzione stessa, e la sveglia del database non ha un gettone da mostrare.
// Consegna ad Apple avvisi che il telefono ha già cifrato e firmato. Non contiene chiavi e non legge il testo.
// Due ingressi: la prova, solo per te dopo il secondo fattore; la spedizione a orario, solo con il biglietto
// usa e getta creato dal database (04-avvisi.sql). In ogni caso spedisce solo a indirizzi di Apple.

const SITO = 'https://federicoercole-dotcom.github.io';
const CORS = {
  'Access-Control-Allow-Origin': SITO,
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const risposta = (stato: number, dati: unknown) =>
  new Response(JSON.stringify(dati), { status: stato, headers: { ...CORS, 'Content-Type': 'application/json' } });

// il gettone lo verifica il servizio di accesso di Supabase; solo dopo se ne legge il livello (aal2 = secondo fattore)
async function accessoValido(req: Request): Promise<boolean> {
  const auth = req.headers.get('authorization') || '', apikey = req.headers.get('apikey') || '';
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(auth) || !apikey) return false;
  const r = await fetch(Deno.env.get('SUPABASE_URL') + '/auth/v1/user', { headers: { authorization: auth, apikey } });
  await r.body?.cancel();
  if (!r.ok) return false;
  const parte = auth.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  try { return JSON.parse(atob(parte)).aal === 'aal2'; } catch { return false; }
}

function indirizzoApple(x: unknown): string | null {
  try {
    const u = new URL(String(x));
    return u.protocol === 'https:' && u.hostname.endsWith('.push.apple.com') && !u.port && !u.username ? u.href : null;
  } catch { return null; }
}

type Avviso = { after: number; auth: string; body: Uint8Array };
function leggi(x: any): Avviso | null {
  if (!x || typeof x.auth !== 'string' || x.auth.length > 1000 || !/^vapid t=[\w.-]+, k=[\w-]+$/.test(x.auth)) return null;
  if (typeof x.body !== 'string' || x.body.length > 5500 || !(x.after >= 0 && x.after <= 60)) return null;
  try { return { after: x.after, auth: x.auth, body: Uint8Array.from(atob(x.body), (c) => c.charCodeAt(0)) }; } catch { return null; }
}

async function spedisci(endpoint: string, a: { auth: string; body: Uint8Array }, ttl = 3600) {
  const r = await fetch(endpoint, {
    method: 'POST', redirect: 'error', body: a.body,
    headers: { Authorization: a.auth, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high' },
  });
  const testo = (await r.text()).slice(0, 300);
  let motivo = '';
  try { motivo = String(JSON.parse(testo).reason || '').slice(0, 60); } catch { /* Apple risponde senza testo quando va bene */ }
  return { stato: r.status, motivo };
}

// spedizione a orario: ritira le buste con il biglietto, le consegna e riferisce l'esito di ognuna
async function rpc(req: Request, nome: string, dati: unknown) {
  const r = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/' + nome, {
    method: 'POST', headers: { apikey: req.headers.get('apikey') || '', 'Content-Type': 'application/json' }, body: JSON.stringify(dati),
  });
  const testo = await r.text();
  if (!r.ok) throw new Error(nome + ' ' + r.status);
  return testo ? JSON.parse(testo) : null;
}
async function giro(req: Request, biglietto: string) {
  const buste = await rpc(req, 'avvisi_ritira', { p_giro: biglietto });
  await Promise.all(buste.map(async (b: any) => {
    let e = { stato: 400, motivo: 'busta non valida' };
    const endpoint = indirizzoApple(b.endpoint), a = leggi({ after: 0, auth: b.auth, body: b.body });
    if (endpoint && a) try { e = await spedisci(endpoint, a, b.ttl); } catch { e = { stato: 0, motivo: 'Apple non raggiungibile' }; }
    await rpc(req, 'avvisi_esito', { p_giro: biglietto, p_id: b.id, p_stato: e.stato, p_motivo: e.motivo });
  }));
  return buste.length;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return risposta(405, { errore: 'solo POST' });
  try {
    const dati = await req.json().catch(() => null);
    if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(String(dati?.giro))) return risposta(200, { spediti: await giro(req, dati.giro) });
    if (!(await accessoValido(req))) return risposta(401, { errore: 'accesso non valido' });
    const endpoint = indirizzoApple(dati?.endpoint);
    const avvisi = Array.isArray(dati?.items) && dati.items.length >= 1 && dati.items.length <= 2 ? dati.items.map(leggi) : [null];
    if (!endpoint || avvisi.includes(null)) return risposta(400, { errore: 'richiesta non valida' });
    const [primo, secondo] = avvisi as Avviso[];
    const esito = await spedisci(endpoint, primo);
    if (esito.stato === 201 && secondo) {
      // continua dopo la risposta: il telefono può già essere chiuso
      // @ts-ignore EdgeRuntime esiste solo su Supabase
      EdgeRuntime.waitUntil((async () => {
        await new Promise((ok) => setTimeout(ok, secondo.after * 1000));
        const e = await spedisci(endpoint, secondo);
        console.log('secondo avviso', e.stato, e.motivo);
      })().catch(() => console.log('secondo avviso non spedito')));
    }
    return risposta(200, esito);
  } catch (e) {
    console.log('avvisi', String(e));
    return risposta(500, { errore: 'errore interno' });
  }
});
