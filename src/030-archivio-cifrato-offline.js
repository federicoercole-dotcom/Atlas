/* ================= archivio cifrato (V4) =================
   Sul server: tabella vault con righe {id opaco, k, iv, ct}. Tutto si cifra/decifra qui sul telefono. */
const SET_ID='settings';
const recOf=t=>({_k:'tx',id:t.id,date:t.date,amount:t.amount,type:t.type,cat:t.cat,acc:t.acc,note:t.note||'',avoid:!!t.avoid,rec:t.rec||null,ts:t.ts||Date.now(),chk:t.chk||null});
const txOf=r=>({id:r.id,date:r.date,amount:Number(r.amount),type:r.type,cat:r.cat,acc:r.acc,note:r.note||'',avoid:!!r.avoid,rec:r.rec||null,ts:r.ts||0,chk:r.chk||null});
async function sealRow(obj,k){const id=await Vault.rid(k==='s'?SET_ID:obj.id),{iv,ct}=await Vault.seal(id,obj);return {user_id:S.uid,id,k,iv,ct,updated_at:new Date().toISOString()}}
function dbFail(error,what){console.warn(what,error);
  if(error&&(error.code==='42501'||error.code==='PGRST301'||/JWT|aal|permission/i.test(error.message||''))){toast('Sessione scaduta: accedi di nuovo');route();return}
  toast('Non salvato ('+what+'). Controlla la connessione e riprova.')}
async function fetchVault(){let all=[],from=0;
  for(;;){const {data,error}=await sb.from('vault').select('id,k,iv,ct,updated_at').eq('user_id',S.uid).order('id').range(from,from+999);if(error)throw error;all=all.concat(data);if(data.length<1000)break;from+=1000}
  return all}
function putRec(r){if(r._k==='tx')S.tx.set(r.id,txOf(r));else S.items.set(r.id,r)}
async function loadAll(){try{await loadOnline();S.offline=false;saveSnap();flushQueue()}
  catch(e){if(isNetErr(e)){const sn=await loadSnap();if(sn){applySnap(sn);S.offline=true;return}}throw e}}
async function loadOnline(){
  const rows=await fetchVault();const sid=await Vault.rid(SET_ID);let st=null;S.tx=new Map();S.items=new Map();S.rowMap=new Map();let bad=0;
  for(const r of rows){try{const o=await Vault.open(r.id,r.iv,r.ct);if(r.k==='s'){if(r.id===sid)st={data:o,updated_at:r.updated_at}}else{putRec(o);S.rowMap.set(r.id,{at:r.updated_at,lid:o.id,k:o._k})}}catch(e){bad++}}
  if(bad)console.warn('righe non decifrabili',bad);
  if(!st){S.settings=normSettings(clone(DEF));const row=await sealRow(S.settings,'s');const {error}=await sb.from('vault').upsert(row,{onConflict:'user_id,id',ignoreDuplicates:true});if(error)throw error;
    const {data:again}=await sb.from('vault').select('iv,ct,updated_at').eq('user_id',S.uid).eq('id',sid).maybeSingle();if(again){S.settings=normSettings(await Vault.open(sid,again.iv,again.ct));S.settingsAt=again.updated_at}}
  else{S.settings=normSettings(st.data);S.settingsAt=st.updated_at}
  await overlayQ();
  let first=curYm();for(const t of S.tx.values())if(t.date.slice(0,7)<first)first=t.date.slice(0,7);S.firstYm=first;S.loadedFrom=first;reindex();
  await runRecurring();await runCards();snapshotNetWorth()}
async function ensureMonth(){}
/* sincronizzazione leggera al ritorno nell'app: scarica e decifra solo le righe cambiate */
async function syncDelta(){if(!S.rowMap||!Vault.ready())return loadOnline();
  let heads=[];for(let from=0;;from+=1000){const {data,error}=await sb.from('vault').select('id,k,updated_at').eq('user_id',S.uid).order('id').range(from,from+999);if(error)throw error;heads=heads.concat(data);if(data.length<1000)break}
  const sid=await Vault.rid(SET_ID),seen=new Set(),need=[];let changed=false;
  for(const h of heads){seen.add(h.id);if(h.k==='s'){if(h.id===sid&&h.updated_at!==S.settingsAt)need.push(h.id);continue}const m=S.rowMap.get(h.id);if(!m||m.at!==h.updated_at)need.push(h.id)}
  for(const [id,m] of S.rowMap)if(!seen.has(id)){if(m.k==='tx')S.tx.delete(m.lid);else S.items.delete(m.lid);S.rowMap.delete(id);changed=true}
  for(let i=0;i<need.length;i+=200){const {data,error}=await sb.from('vault').select('id,k,iv,ct,updated_at').eq('user_id',S.uid).in('id',need.slice(i,i+200));if(error)throw error;
    for(const r of data){try{const o=await Vault.open(r.id,r.iv,r.ct);if(r.k==='s'){S.settings=normSettings(o);S.settingsAt=r.updated_at}else{const old=S.rowMap.get(r.id);if(old&&old.lid!==o.id){if(old.k==='tx')S.tx.delete(old.lid);else S.items.delete(old.lid)}putRec(o);S.rowMap.set(r.id,{at:r.updated_at,lid:o.id,k:o._k})}changed=true}catch(e){}}}
  if(changed){reindex();await runRecurring();await runCards()}return changed}
function normSettings(d){d=d||{};const s={...clone(DEF),...d};s.accounts=d.accounts||clone(DEF.accounts);s.cats=(d.cats||clone(DEF.cats)).map(c=>c.type==='exp'&&c.need===undefined?{...c,need:NEEDS.includes(c.id)}:c);s.recurring=d.recurring||[];s.goals=d.goals||[];s.emergency=d.emergency||0;s.opps=d.opps||[];s.oppRate=d.oppRate||2000;
  s.funds=d.funds||[];s.debts=d.debts||[];s.detr=d.detr||[];s.dismiss=d.dismiss||{};s.nw=d.nw||{};s.secChecks=d.secChecks||{};s.emergencyAcc=d.emergencyAcc||null;s.deadlines=d.deadlines||[];s.zeroDays=d.zeroDays||[];
  s.home=d.home||{};s.lockMin=d.lockMin===undefined?5:d.lockMin;
  if(!s.cats.some(c=>c.extra))s.cats.push({id:'mensilita',name:'Tredicesima / 14ª',type:'inc',budget:0,color:'#b9895f',extra:true});
  return s}

let sq=Promise.resolve();
function mutateSettings(fn){if(!S.settings)return;const before=clone(S.settings);fn(S.settings);draw();
  sq=sq.then(async()=>{
    if(S.offline||navigator.onLine===false){S.settings=before;draw();toast('Senza connessione le impostazioni non si possono modificare');return}
    const sid=await Vault.rid(SET_ID);
    for(let attempt=0;attempt<2;attempt++){
      const {iv,ct}=await Vault.seal(sid,S.settings),now=new Date().toISOString();
      let q=sb.from('vault').update({iv,ct,updated_at:now}).eq('user_id',S.uid).eq('id',sid);if(S.settingsAt)q=q.eq('updated_at',S.settingsAt);
      const {data,error}=await q.select('updated_at');
      if(error){S.settings=before;draw();dbFail(error,'impostazioni');return}
      if(data&&data.length){S.settingsAt=data[0].updated_at;snapSoon();return}
      /* conflitto: un altro dispositivo ha salvato nel frattempo. Ricarico e riapplico la modifica */
      const {data:fresh,error:e2}=await sb.from('vault').select('iv,ct,updated_at').eq('user_id',S.uid).eq('id',sid).maybeSingle();
      if(e2||!fresh){S.settings=before;draw();dbFail(e2,'impostazioni');return}
      S.settings=normSettings(await Vault.open(sid,fresh.iv,fresh.ct));S.settingsAt=fresh.updated_at;fn(S.settings);draw();
      if(attempt===0)toast('Unite le modifiche fatte da un altro dispositivo')}
    S.settings=before;draw();toast('Impostazioni modificate altrove: riprova')});return sq}

/* scrittura/cancellazione di record (movimenti, agenda, casa…) con coda offline */
async function writeRecs(up,delIds){const rows=await Promise.all(up.map(r=>sealRow(r,'r'))),del=await Promise.all((delIds||[]).map(id=>Vault.rid(id)));
  if(S.offline||navigator.onLine===false){enqueue({up:rows,del});return 'queued'}
  if(rows.length){const {error}=await sb.from('vault').upsert(rows,{onConflict:'user_id,id'});if(error){if(isNetErr(error)){enqueue({up:rows,del});return 'queued'}throw error}}
  if(del.length){const {error}=await sb.from('vault').delete().eq('user_id',S.uid).in('id',del);if(error){if(isNetErr(error)){enqueue({up:[],del});return 'queued'}throw error}}
  dropQ([...rows.map(r=>r.id),...del]);
  if(S.rowMap){rows.forEach((r,i)=>S.rowMap.set(r.id,{at:r.updated_at,lid:up[i].id,k:up[i]._k}));del.forEach(id=>S.rowMap.delete(id))}
  return 'ok'}
/* oggetti generici (agenda, casa): aggiornamento ottimistico + annulla in caso di errore */
async function saveItems(items,delIds){S.memo={};const prev=[...items.map(i=>S.items.get(i.id)),...(delIds||[]).map(id=>S.items.get(id))].filter(Boolean);
  for(const id of delIds||[])S.items.delete(id);for(const i of items)S.items.set(i.id,i);snapSoon();draw();
  try{const r=await writeRecs(items,delIds);if(r==='queued')offlineNote();return true}
  catch(e){for(const i of items)S.items.delete(i.id);for(const p of prev)S.items.set(p.id,p);draw();dbFail(e,'salvataggio');return false}}

async function runRecurring(){if(S.offline||navigator.onLine===false)return;const cur=curYm(),today=Number(todayStr().slice(8));let n=0;
  // controlla il mese corrente e i 2 precedenti: se l'app non viene aperta per settimane, nessuna voce va persa
  for(let back=2;back>=0;back--){const ym=addM(cur,-back),D=dim(ym);
    const due=(S.settings.recurring||[]).filter(r=>(r.start||'0000-00')<=ym&&(back>0||Math.min(r.day,D)<=today));if(!due.length)continue;
    const {data:runs,error}=await sb.from('recurring_runs').select('rec_id').eq('user_id',S.uid).eq('ym',ym);if(error){console.warn(error);return}
    const done=new Set((runs||[]).map(r=>r.rec_id));
    for(const r of due){if(done.has(r.id))continue;
      const {error:e}=await sb.from('recurring_runs').insert({user_id:S.uid,rec_id:r.id,ym});
      if(e){if(e.code!=='23505')console.warn(e);continue}
      const t={id:'r-'+r.id+'-'+ym,date:ym+'-'+pad(Math.min(r.day,D)),amount:r.amount,type:r.type,cat:r.cat,acc:r.acc,note:r.desc,avoid:false,rec:r.id,ts:Date.now()};
      try{await writeRecs([recOf(t)],[]);S.tx.set(t.id,t);n++}catch(e2){await sb.from('recurring_runs').delete().eq('user_id',S.uid).eq('rec_id',r.id).eq('ym',ym);console.warn(e2)}}}
  if(n){reindex();draw();toast(n===1?'Registrata 1 voce ricorrente':'Registrate '+n+' voci ricorrenti')}}

/* ================= offline: copia locale cifrata ================= */
const SNAP='atlas.snap.v2',QK='atlas.queue.v2',KEYS='atlas.keys.v1';let snapT=0;
try{localStorage.removeItem('budget.snap.v1')}catch(e){} /* vecchia copia in chiaro */
function snapSoon(){clearTimeout(snapT);snapT=setTimeout(saveSnap,800);pushSoon()}
async function saveSnap(){if(!S.uid||!S.settings||!Vault.ready()||S.phase!=='app'&&S.phase!=='loading')return;
  try{const body={settings:S.settings,settingsAt:S.settingsAt,tx:[...S.tx.values()].map(recOf),items:[...S.items.values()],firstYm:S.firstYm,rowMap:S.rowMap?[...S.rowMap]:null,at:Date.now()};
    const {iv,ct}=await Vault.seal('local-snapshot',body);localStorage.setItem(SNAP,JSON.stringify({uid:S.uid,iv,ct}))}catch(e){console.warn('snap',e)}}
async function loadSnap(){try{const j=JSON.parse(localStorage.getItem(SNAP)||'null');if(!j||j.uid!==S.uid||!Vault.ready())return null;return await Vault.open('local-snapshot',j.iv,j.ct)}catch(e){return null}}
async function applySnapQ(j){applySnap(j);await overlayQ();reindex()}
/* le modifiche in attesa si vedono anche se il server non le ha ancora */
async function overlayQ(){for(const op of getQ()){for(const r of op.up||[]){try{putRec(await Vault.open(r.id,r.iv,r.ct))}catch(e){}}
  for(const id of op.del||[]){const m=S.rowMap&&S.rowMap.get(id);if(m){if(m.k==='tx')S.tx.delete(m.lid);else S.items.delete(m.lid)}}}}
function applySnap(j){S.settings=normSettings(j.settings);S.settingsAt=j.settingsAt;S.tx=new Map();S.items=new Map();for(const r of j.tx||[])putRec(r);for(const i of j.items||[])S.items.set(i.id,i);S.firstYm=j.firstYm;S.loadedFrom=j.firstYm;S.snapAt=j.at;S.rowMap=j.rowMap?new Map(j.rowMap):null;reindex()}
function clearSnap(){try{localStorage.removeItem(SNAP)}catch(e){}}
const getQ=()=>{try{return JSON.parse(localStorage.getItem(QK)||'[]').filter(o=>o.uid===S.uid)}catch(e){return []}};
const setQ=q=>{let o=[];try{o=JSON.parse(localStorage.getItem(QK)||'[]').filter(x=>x.uid!==S.uid)}catch(e){}localStorage.setItem(QK,JSON.stringify([...o,...q]))}; /* le modifiche di un altro account non si toccano */
/* se la memoria del telefono è piena l'errore arriva a chi salva: mai dire «salvato» quando non lo è */
function enqueue(op){setQ([...getQ(),{...op,n:nid(),uid:S.uid,at:Date.now()}]);saveSnap()}
/* ciò che il server ha appena accettato supera le modifiche più vecchie della stessa voce ancora in coda (tutta, o solo prima dell'operazione n) */
function dropQ(ids,n){const q=getQ(),has=new Set(ids),end=n?q.findIndex(o=>o.n===n):q.length;if(!q.length||!ids.length)return;
  setQ(q.map((o,i)=>i>=end?o:{...o,up:(o.up||[]).filter(r=>!has.has(r.id)),del:(o.del||[]).filter(x=>!has.has(x))}).filter(o=>o.n===n&&n||o.up?.length||o.del?.length))}
const authFail=e=>!!e&&(['42501','PGRST301','PGRST303'].includes(e.code)||/JWT/i.test(e.message||''));
let flushing=false,noteT=0; /* noteT: «Salvato sul telefono» in arrivo; l'esito dell'invio lo supera */
/* si toglie dalla coda solo ciò che il server ha accettato. Accesso scaduto o errore del server: ci si ferma, resta tutto e si riprova.
   Un dato che il database non accetta (codici 22 e 23) resta in coda, ma non blocca gli altri */
async function flushQueue(){if(flushing||!S.uid||navigator.onLine===false||!getQ().length)return;flushing=true;let sent=0,fail=null;const skip=new Set();
  try{setQ(getQ().map(o=>o.n?o:{...o,n:nid()}));
    for(let op;(op=getQ().find(o=>!skip.has(o.n)));){let error=null;const up=op.up||[],del=op.del||[];
      if(up.length)({error}=await sb.from('vault').upsert(up,{onConflict:'user_id,id'}));
      if(!error&&del.length)({error}=await sb.from('vault').delete().eq('user_id',S.uid).in('id',del));
      if(error){if(isNetErr(error)){break}fail=error;console.warn('coda',error);if(/^2[23]/.test(error.code||'')){skip.add(op.n);continue}break}
      dropQ([...up.map(r=>r.id),...del],op.n);setQ(getQ().filter(o=>o.n!==op.n));sent++}}
  catch(e){if(!isNetErr(e))throw e}
  finally{flushing=false}
  clearTimeout(noteT);const left=getQ().length;S.held=fail?left:0;if(sent)S.offline=false;if(S.phase!=='app')return;if(sent||fail)draw();
  if(fail){toast(left===1?'1 modifica non inviata: resta sul telefono':left+' modifiche non inviate: restano sul telefono');if(authFail(fail))route()}
  else if(sent)toast(sent===1?'Inviata 1 modifica fatta offline':'Inviate '+sent+' modifiche fatte offline')}
window.addEventListener('pagehide',()=>document.body.classList.add('cloak'));window.addEventListener('pageshow',()=>document.body.classList.remove('cloak'));
window.addEventListener('online',async()=>{if(S.phase!=='app')return;await flushQueue();if(S.offline){try{await loadOnline();S.offline=false;saveSnap();draw()}catch(e){}}});

