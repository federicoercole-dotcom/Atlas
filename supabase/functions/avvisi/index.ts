// Atlas · funzione «avvisi» (prova)
// Da incollare in Supabase: Edge Functions, Deploy a new function, Via Editor. Nome: avvisi
// Consegna ad Apple avvisi che il telefono ha già cifrato e firmato. Non contiene chiavi, non legge
// il testo, non conserva nulla. Accetta solo te, dopo il secondo fattore, e solo indirizzi di Apple.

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

async function spedisci(endpoint: string, a: Avviso) {
  const r = await fetch(endpoint, {
    method: 'POST', redirect: 'error', body: a.body,
    headers: { Authorization: a.auth, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'high' },
  });
  const testo = (await r.text()).slice(0, 300);
  let motivo = '';
  try { motivo = String(JSON.parse(testo).reason || '').slice(0, 60); } catch { /* Apple risponde senza testo quando va bene */ }
  return { stato: r.status, motivo };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return risposta(405, { errore: 'solo POST' });
  try {
    if (!(await accessoValido(req))) return risposta(401, { errore: 'accesso non valido' });
    const dati = await req.json().catch(() => null);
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
  } catch {
    return risposta(500, { errore: 'errore interno' });
  }
});
