'use strict';
if(window.top===window.self){
/* ================= utilità ================= */
const pad=n=>String(n).padStart(2,'0');
const grp=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const eur=c=>{c=Math.round(c||0);const neg=c<0;c=Math.abs(c);return (neg?'−':'')+grp(Math.floor(c/100))+','+pad(c%100)+'\u00a0€'};
const eur0=c=>{c=Math.round((c||0)/100);return (c<0?'−':'')+grp(Math.abs(c))+'\u00a0€'};
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const curYm=()=>todayStr().slice(0,7);
const addM=(ym,n)=>{let [y,m]=ym.split('-').map(Number);m+=n;while(m>12){m-=12;y++}while(m<1){m+=12;y--}return y+'-'+pad(m)};
const dim=ym=>{const [y,m]=ym.split('-').map(Number);return new Date(y,m,0).getDate()};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const mLabel=(ym,short)=>{const [y,m]=ym.split('-').map(Number);return cap(new Date(y,m-1,1).toLocaleDateString('it-IT',short?{month:'short'}:{month:'long',year:'numeric'}))};
const dLabel=d=>{const t=todayStr();if(d===t)return 'Oggi';const y=new Date();y.setDate(y.getDate()-1);const ys=y.getFullYear()+'-'+pad(y.getMonth()+1)+'-'+pad(y.getDate());if(d===ys)return 'Ieri';const [a,b,c]=d.split('-').map(Number);return cap(new Date(a,b-1,c).toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short'}))};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clone=o=>JSON.parse(JSON.stringify(o));
const parseEur=s=>{s=String(s??'').trim().replace(/[\s€]/g,'');if(!s)return 0;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=Number(s);return isFinite(n)&&n>=0?Math.round(n*100):NaN};
const toIn=c=>c?(c/100).toFixed(2).replace('.',','):'';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const addDays=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())};
const ymDiff=(a,b)=>{const [y1,m1]=a.split('-').map(Number),[y2,m2]=b.split('-').map(Number);return (y2-y1)*12+(m2-m1)};
const isNetErr=e=>(navigator.onLine===false)||/failed to fetch|networkerror|network request|load failed|timeout|fetch/i.test((e&&(e.message||String(e)))||'');
const MONTHS=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const COLORS=['#8a9a78','#c27a55','#d4a35a','#6f8f8a','#a9798f','#5f7f9a','#b9895f','#7d7a5c','#c9a3a0','#59606b','#9a6b4f','#4f6b4a'];
const NEEDS=['spesa','casa','trasporti','salute','abbonamenti'];
const GIRO='__giro';
const KINDS={conto:'Conto corrente',contanti:'Contanti',carta:'Carta di debito/prepagata',credito:'Carta di credito',risparmio:'Conto risparmio',altro:'Altro'};
const kindOf=a=>a.kind||({contanti:'contanti',carta:'carta',conto:'conto'}[a.id])||'altro';
const parseSigned=x=>{x=String(x??'').trim();const neg=/^[-−]/.test(x);const v=parseEur(x.replace(/^[-−]\s*/,''));return isNaN(v)?NaN:(neg?-v:v)};
const eurS=c=>(c>0?'+':'')+eur(c);
const DEF={v:2,emergency:0,
  accounts:[{id:'carta',name:'Carta'},{id:'contanti',name:'Contanti'},{id:'conto',name:'Conto'}],
  cats:[['spesa','Spesa alimentare'],['casa','Casa e bollette'],['trasporti','Trasporti'],['ristoranti','Ristoranti e bar'],['shopping','Shopping'],['salute','Salute'],['svago','Svago'],['abbonamenti','Abbonamenti'],['regali','Regali'],['altro','Altro']].map(([id,name],i)=>({id,name,type:'exp',budget:0,color:COLORS[i],need:NEEDS.includes(id)}))
   .concat([['stipendio','Stipendio'],['extra','Entrate extra'],['rimborsi','Rimborsi']].map(([id,name],i)=>({id,name,type:'inc',budget:0,color:COLORS[(i+3)%12]}))),
  recurring:[],goals:[]};

/* ================= stato ================= */
const CFG=window.BUDGET_CONFIG||{};
const sb=window.supabase&&CFG.url?window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const S={agDay:null,agYm:null,agDone:false,lastView:null,phase:'boot',view:'home',ym:curYm(),uid:null,settings:null,tx:new Map(),items:new Map(),byM:{},loadedFrom:null,fcat:'',auth:{mode:'login',msg:'',err:''},enroll:null};
const main=document.getElementById('main'),ov=document.getElementById('ov'),sheet=document.getElementById('sheet');

/* ================= dati ================= */
const cats=t=>(S.settings?.cats||[]).filter(c=>!t||c.type===t);
const catById=id=>id===GIRO?{id:GIRO,name:'Giroconto',color:'#8b8f84',type:'giro',budget:0}:(S.settings?.cats||[]).find(c=>c.id===id)||{name:'Senza categoria',color:'#999',type:'exp',budget:0};
const accById=id=>(S.settings?.accounts||[]).find(a=>a.id===id);
const isGiro=t=>t.cat===GIRO;
const gidOf=t=>isGiro(t)&&/^g-.+-[oi]$/.test(t.id)?t.id.slice(2,-2):null;
function giroPair(t){const g=gidOf(t);if(!g)return [t];return [S.tx.get('g-'+g+'-o'),S.tx.get('g-'+g+'-i')].filter(Boolean)}
const shown=t=>!(isGiro(t)&&gidOf(t)&&t.id.endsWith('-i'));
/* saldo = saldo allineato + movimenti registrati dopo l'allineamento
   + quelli che all'allineamento la banca aveva ancora «in attesa» (a.pend: contano anche se hanno data precedente) */
const counts=(a,date,ts,id)=>!!(a&&a.since)&&(date>a.since||(date===a.since&&(ts||0)>(a.sinceTs||0))||(!!id&&!!a.pend&&a.pend.includes(id)));
function balanceOf(a){if(!a||!a.since)return null;let b=a.initial||0;
  for(const t of S.tx.values())if(t.acc===a.id&&counts(a,t.date,t.ts,t.id))b+=t.type==='inc'?t.amount:-t.amount;return b}
/* ---------- carta di credito: spese del periodo addebitate il mese dopo sul conto collegato ---------- */
function balanceAt(a,date){if(!a||!a.since||date<a.since)return null;let b=a.initial||0;
  for(const t of S.tx.values())if(t.acc===a.id&&t.date<=date&&counts(a,t.date,t.ts,t.id))b+=t.type==='inc'?t.amount:-t.amount;return b}
const ccClose=(a,ym)=>ym+'-'+pad(a.closeDay&&a.closeDay<=28?a.closeDay:dim(ym));
const ccDebit=(a,ym)=>{const n=addM(ym,1);return n+'-'+pad(Math.min(a.payDay||15,dim(n)))};
const ccId=(a,ym)=>'cc_'+String(a.id).replace(/[^\w]/g,'')+'_'+ym.replace('-','');
/* periodo che si chiude nel mese ym: debito alla chiusura = importo da addebitare */
function ccStatement(a,ym){const close=ccClose(a,ym),b=balanceAt(a,close);if(b===null)return null;
  const prevPaid=[...S.tx.values()].filter(t=>t.acc===a.id&&isGiro(t)&&t.type==='inc'&&t.date>close&&t.date<=ccDebit(a,ym)&&!String(t.id).startsWith('g-'+ccId(a,ym))).reduce((x,t)=>x+t.amount,0);
  return {ym,close,debit:ccDebit(a,ym),amount:Math.max(0,-b-prevPaid),done:S.tx.has('g-'+ccId(a,ym)+'-o')}}
function ccInfo(a){if(kindOf(a)!=='credito'||!a.since)return null;const t=todayStr(),cy=curYm();
  /* periodo chiuso non ancora addebitato, poi periodo in corso */
  let closed=null;for(const ym of [addM(cy,-1),cy]){const st=ccStatement(a,ym);if(st&&st.close<t&&!st.done&&st.amount>0&&st.debit>=t){closed=st;break}}
  const curYmP=t<=ccClose(a,cy)?cy:addM(cy,1),bal=balanceOf(a)||0,owedClosed=closed?closed.amount:0;
  const running=Math.max(0,-bal-owedClosed);
  return {closed,running,runDebit:ccDebit(a,curYmP),runClose:ccClose(a,curYmP),used:Math.max(0,-bal),limit:a.limit||0}}
async function runCards(){if(S.offline||navigator.onLine===false)return;const t=todayStr();let n=0;
  for(const a of S.settings.accounts){if(kindOf(a)!=='credito'||!a.payFrom||!a.since)continue;const from=accById(a.payFrom);if(!from)continue;
    for(const ym of [addM(curYm(),-2),addM(curYm(),-1),curYm()]){const st=ccStatement(a,ym);if(!st||st.done||st.amount<=0)continue;if(st.debit>t||st.close<a.since)continue;
      const gid=ccId(a,ym),note='Addebito '+a.name+' · '+mLabel(ym),ts=Date.now();
      const rows=[{id:'g-'+gid+'-o',date:st.debit,amount:st.amount,type:'exp',cat:GIRO,acc:a.payFrom,note,avoid:false,rec:null,ts},{id:'g-'+gid+'-i',date:st.debit,amount:st.amount,type:'inc',cat:GIRO,acc:a.id,note,avoid:false,rec:null,ts}];
      try{await writeRecs(rows.map(recOf),[]);rows.forEach(r=>S.tx.set(r.id,r));n++}catch(e){console.warn('carta',e)}}}
  if(n){reindex();draw();toast(n===1?'Registrato l\'addebito della carta di credito':'Registrati '+n+' addebiti della carta di credito')}}
const alDay=a=>{const l=dLabel(a.since);return l==='Oggi'?'di oggi':l==='Ieri'?'di ieri':'del '+l.toLowerCase()};
function balances(){const list=(S.settings?.accounts||[]).map(a=>({a,b:balanceOf(a)}));const known=list.filter(x=>x.b!==null&&x.a.incl!==false);
  return {list,total:known.reduce((s,x)=>s+x.b,0),any:known.length>0,liquid:known.filter(x=>kindOf(x.a)!=='credito').reduce((s,x)=>s+x.b,0)}}
function monthForecast(total){const ym=curYm(),D=dim(ym),day=Number(todayStr().slice(8)),st=stats(ym),tb=totBudget();
  const pend=(S.settings.recurring||[]).filter(r=>(r.start||'0000-00')<=ym&&Math.min(r.day,D)>day);
  const recInc=pend.filter(r=>r.type==='inc').reduce((s,r)=>s+r.amount,0),recExp=pend.filter(r=>r.type!=='inc').reduce((s,r)=>s+r.amount,0);
  const varSp=st.exp-st.recExp,varLeft=day>=3?Math.round(varSp/day*(D-day)):0;
  const out=tb?Math.max(Math.max(0,tb-st.exp),recExp):recExp+varLeft;return {value:total+recInc-out,recInc,out}}
const accName=id=>(S.settings?.accounts||[]).find(a=>a.id===id)?.name||'—';
const budCats=()=>cats('exp').filter(c=>!c.fund&&!c.debt);
const totBudget=()=>budCats().reduce((s,c)=>s+(c.budget||0),0);
function reindex(){const m={};for(const t of S.tx.values()){const k=t.date.slice(0,7);(m[k]=m[k]||[]).push(t)}S.byM=m;snapSoon()}
function stats(ym){const tx=S.byM[ym]||[];let inc=0,exp=0,avoid=0,need=0,want=0,recExp=0,fundExp=0,debtExp=0,extraInc=0;const byCat={},byAcc={};
  for(const t of tx){if(isGiro(t))continue;const c=catById(t.cat);if(t.type==='inc'){inc+=t.amount;if(c.extra)extraInc+=t.amount;continue}
    exp+=t.amount;byCat[t.cat]=(byCat[t.cat]||0)+t.amount;byAcc[t.acc]=(byAcc[t.acc]||0)+t.amount;
    if(c.fund)fundExp+=t.amount;if(c.debt)debtExp+=t.amount;
    if(t.avoid)avoid+=t.amount;if(t.rec)recExp+=t.amount;if(c.need)need+=t.amount;else want+=t.amount}
  /* spesa "da budget": esclude ciò che è pagato dagli accantonamenti e le rate dei debiti */
  /* spesa confrontabile con i tetti: solo categorie che hanno un tetto (niente accantonamenti, debiti, categorie libere) */
  let budExp=0,budRec=0;const bc=new Set(budCats().filter(c=>c.budget).map(c=>c.id));for(const t of tx)if(!isGiro(t)&&t.type!=='inc'&&bc.has(t.cat)){budExp+=t.amount;if(t.rec)budRec+=t.amount}
  return {ym,tx,inc,exp,avoid,need,want,recExp,byCat,byAcc,fundExp,debtExp,extraInc,budExp,budRec,freeExp:exp-fundExp-debtExp-budExp}}
function completeMonths(n){const out=[];const first=S.firstYm||curYm();for(let i=1;i<=12&&out.length<n;i++){const ym=addM(curYm(),-i);if(ym<first)break;const st=stats(ym);if(st.tx.length)out.push(st)}return out}
const avg=(arr,f)=>arr.length?Math.round(arr.reduce((s,x)=>s+f(x),0)/arr.length):null;
const monthsTo=dl=>{if(!dl)return null;const [a,b]=curYm().split('-').map(Number),[c,d]=dl.split('-').map(Number);return Math.max(1,(c-a)*12+(d-b)+1)};
const goalQuota=g=>{const n=monthsTo(g.deadline);const left=Math.max(0,g.target-goalSaved(g));return n?Math.ceil(left/n):0};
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

/* ================= squadra di agenti (Opportunità) =================
   Gli agenti non leggono Atlas. Cifrano le proposte con la chiave pubblica ECDH di Atlas; un'automazione di GitHub
   le deposita nella cassetta "inbox" con un gettone che permette solo di depositare e di leggere le decisioni. Qui le apriamo, le salviamo nella
   cassaforte e svuotiamo la cassetta. Le tue decisioni (titolo + esito + motivo) tornano agli agenti per imparare. */
const te8=s=>new TextEncoder().encode(s);
const hexOf=buf=>[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
const agentKeys=()=>itemsOf('agentkeys')[0]||null;
const squadLearns=()=>{const k=agentKeys();return !!k&&k.tok!==false&&k.feedback!==false}; /* le decisioni partono solo con gettone attivo e feedback acceso */
const PROP_T={prodotto:'Prodotto digitale',social:'Pubblico social',contenuti:'Contenuti e affiliazioni',altro:'Altro'};
async function openSealed(priv,p){if(!p||p.v!==1)throw new Error('formato');const epk=await crypto.subtle.importKey('raw',Vault.unb64(p.epk),{name:'ECDH',namedCurve:'P-256'},false,[]);
  const bits=await crypto.subtle.deriveBits({name:'ECDH',public:epk},priv,256),hk=await crypto.subtle.importKey('raw',bits,'HKDF',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:te8('atlas-inbox-v1')},hk,{name:'AES-GCM',length:256},false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:Vault.unb64(p.iv),additionalData:te8('atlas-inbox-v1')},key,Vault.unb64(p.ct))))}
const cut=(x,n)=>String(x||'').slice(0,n);
const arr=(x,n,m)=>(Array.isArray(x)?x:[]).slice(0,n).map(y=>cut(y,m)).filter(Boolean);
function normProp(o,row){const num=x=>{const n=Number(x);return isFinite(n)?n:null};
  return {_k:'prop',id:'prop-'+row.id,kind:row.kind==='report'?'report':'proposal',at:row.created_at||new Date().toISOString(),status:'nuova',
    title:cut(o.title,120)||'Senza titolo',summary:cut(o.summary,900),type:PROP_T[o.type]?o.type:'altro',product:cut(o.product,400),audience:cut(o.audience,300),
    price:cut(o.price,80),revLow:num(o.revenue&&o.revenue.low),revHigh:num(o.revenue&&o.revenue.high),hours:num(o.hours),weeks:num(o.startWeeks),score:Math.max(0,Math.min(100,num(o.score)||0)),
    validation:cut(o.validation,500),risks:arr(o.risks,6,200),compliance:arr(o.compliance,6,200),steps:arr(o.firstSteps,8,160),
    sources:(Array.isArray(o.sources)?o.sources:[]).slice(0,8).map(s=>({t:cut(s&&s.t,100),u:/^https:\/\/[^\s"<>]+$/.test(s&&s.u||'')?cut(s.u,300):''})).filter(s=>s.t||s.u),agent:cut(o.agent,40)}}
async function squadPull(){const k=agentKeys();if(!k||S.offline||!Vault.ready())return 0;
  const {data,error}=await sb.from('inbox').select('id,kind,payload,created_at').eq('user_id',S.uid).order('created_at').limit(100);
  if(error){if(!missingTable(error))console.warn('inbox',error);return 0}if(!data||!data.length)return 0;
  const priv=await crypto.subtle.importKey('jwk',k.encPriv,{name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);const items=[],del=[];let bad=0;
  for(const r of data){try{items.push(normProp(await openSealed(priv,JSON.parse(r.payload)),r))}catch(e){bad++}del.push(r.id)}
  if(items.length&&!(await saveItems(items)))return 0;
  await sb.from('inbox').delete().eq('user_id',S.uid).in('id',del);if(bad)console.warn('proposte non leggibili',bad);
  if(items.length)toast(items.length===1?'1 nuova proposta dalla squadra':items.length+' nuove proposte dalla squadra');return items.length}
async function squadSetup(){const btn=document.querySelector('[data-act=sqsetup]');if(btn){btn.disabled=true;btn.textContent='Genero le chiavi…'}
  try{const old=agentKeys();let k=old;
    if(!k){const kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),sk=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
      k={_k:'agentkeys',id:'agentkeys',encPriv:await crypto.subtle.exportKey('jwk',kp.privateKey),encPub:Vault.b64(await crypto.subtle.exportKey('raw',kp.publicKey)),
        sigPriv:await crypto.subtle.exportKey('jwk',sk.privateKey),sigPub:await crypto.subtle.exportKey('jwk',sk.publicKey),at:todayStr(),feedback:true};
      if(!(await saveItems([k])))throw new Error('salvataggio chiavi')}
    const tok=Vault.b64(Vault.rnd(32)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),hash=hexOf(await crypto.subtle.digest('SHA-256',te8(tok)));
    let r=await sb.from('agent_pub').upsert({user_id:S.uid,enc_pub:k.encPub,sign_pub:JSON.stringify(k.sigPub),updated_at:new Date().toISOString()},{onConflict:'user_id'});if(r.error)throw r.error;
    r=await sb.from('agent_tokens').upsert({user_id:S.uid,token_hash:hash},{onConflict:'user_id'});if(r.error)throw r.error;
    if(k.tok===false)await saveItems([{...k,tok:true}]);
    logEvent('squadra',old?'nuovo gettone':'chiavi e gettone creati');S.newToken=tok;showToken()}
  catch(e){console.warn(e);toast(missingTable(e)?'Prima esegui lo script supabase/03-agents.sql su Supabase':'Non riuscito: '+(e.message||'errore'))}
  finally{draw()}}
/* annulla il gettone: da quel momento chi lo ha non deposita né legge più nulla; chiavi e proposte restano */
async function squadRevoke(){const k=agentKeys();if(!k)return;if(S.offline){toast('Serve la connessione per annullare il gettone');return}
  if(!confirm('Annullare il gettone? La consegna automatica si spegne finché non ne crei uno nuovo e lo incolli su GitHub.'))return;
  try{const {data:aal}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();if(aal?.currentLevel!=='aal2')throw new Error('rientra in Atlas con il codice'); /* senza secondo fattore il server non cancella e non lo dice */
    let r=await sb.from('agent_tokens').delete().eq('user_id',S.uid);if(r.error)throw r.error;
    r=await sb.from('agent_tokens').select('user_id').eq('user_id',S.uid);if(r.error)throw r.error;if(r.data&&r.data.length)throw new Error('il gettone è ancora attivo');
    const ok=await saveItems([{...k,tok:false}]);logEvent('squadra','gettone annullato');if(ok)toast('Gettone annullato: consegna spenta')}
  catch(e){console.warn(e);toast('Non riuscito: '+(e.message||'errore'))}finally{draw()}}
function showToken(){const t=S.newToken;if(!t)return;F={k:'sqtoken',id:null,pre:{}};E=null;
  sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Gettone della squadra</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
   <p style="margin:0 0 10px;font-size:15px">Copialo e incollalo su GitHub, nel repository <b>atlas-lab</b>: <b>Settings → Secrets and variables → Actions → New repository secret</b>, nome <code>AGENT_TOKEN</code>.</p>
   <div class="secret" style="word-break:break-all;user-select:all">${esc(t)}</div>
   <div class="btns" style="margin:12px 0"><button class="btn pri" data-e="copytok">Copia</button></div>
   <p class="note">Serve solo a depositare proposte cifrate e a leggere la chiave pubblica: con questo gettone nessuno può leggere i tuoi dati. Non lo mostrerò più; se lo perdi, ne generi uno nuovo.</p>`;
  ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open')}
async function propDecide(id,verdict){const p=getItem(id);if(!p)return;
  if(verdict==='no'){F={k:'propno',id,pre:{}};E=null;sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Perché la scarti?</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
     <p class="note" style="margin-top:0">${squadLearns()?'Il motivo insegna agli agenti cosa non riproporti.':'Il motivo resta solo in Atlas.'}</p><div class="chips">${['Richiede clienti','Troppo tempo','Mercato saturo','Guadagno troppo basso','Conflitto col lavoro','Non mi interessa'].map(r=>`<button class="chip" data-e="propwhy" data-v="${r}">${r}</button>`).join('')}</div>
     ${fld('f1','Oppure scrivi tu','maxlength="200"')}<div class="btns" style="justify-content:flex-end"><button class="btn pri" data-e="propnosave">Scarta</button></div>`;
    ov.classList.add('open');document.body.classList.add('sheet-open');return}
  if(!(await propFinish(id,'ok','')))return;openForm('opp',null);setTimeout(()=>{const set=(i,v)=>{const el=document.getElementById(i);if(el)el.value=v};set('f1',p.title.slice(0,40));set('f2',p.summary.slice(0,300));set('f5',(p.steps||[]).join('\n'))},60);
  setTimeout(()=>toast('Approvata: controlla e salva per seguirla tra le opportunità'),120)}
async function propFinish(id,verdict,reason){const p=getItem(id);if(!p)return false;
  if(!(await saveItems([{...p,status:verdict==='ok'?'approvata':'scartata',reason,decided:todayStr()}])))return false;
  if(squadLearns()&&!S.offline){const {error}=await sb.from('agent_feedback').insert({user_id:S.uid,title:p.title,verdict,reason:reason||null});if(error)console.warn(error)}return true}
function propCard(p){const rev=p.revLow!==null||p.revHigh!==null?`${p.revLow!==null?eur0(p.revLow*100):'?'}–${p.revHigh!==null?eur0(p.revHigh*100):'?'}/mese`:'';
  return `<details class="prop ${p.status}"><summary><span class="pscore" style="--s:${p.score}">${p.score}</span><span class="ptx"><b>${esc(p.title)}</b><span>${esc(PROP_T[p.type]||'')}${rev?' · '+rev:''}${p.hours!==null?' · '+p.hours+' h/sett':''}</span></span></summary>
   <div class="pbody"><p>${esc(p.summary)}</p>
   ${p.product?`<p><b>Cosa si vende.</b> ${esc(p.product)}</p>`:''}${p.audience?`<p><b>A chi.</b> ${esc(p.audience)}</p>`:''}${p.price?`<p><b>Prezzo.</b> ${esc(p.price)}</p>`:''}
   ${p.validation?`<p><b>Come validarla senza vendere.</b> ${esc(p.validation)}</p>`:''}
   ${p.risks.length?`<p class="grp-l">Rischi</p><ul>${p.risks.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
   ${p.compliance.length?`<p class="grp-l">Fisco e regole</p><ul>${p.compliance.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
   ${p.steps.length?`<p class="grp-l">Primi passi</p><ol>${p.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}
   ${p.sources.length?`<p class="grp-l">Fonti</p><ul class="src">${p.sources.map(s=>s.u?`<li><a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t||s.u)}</a></li>`:`<li>${esc(s.t)}</li>`).join('')}</ul>`:''}
   ${p.status==='nuova'?`<div class="btns"><button class="btn" data-act="propno" data-v="${p.id}">Scarta</button><button class="btn pri" data-act="propok" data-v="${p.id}">Approva</button></div>`:`<p class="note">${p.status==='approvata'?'Approvata':'Scartata'} il ${esc(shortDate(p.decided||todayStr()))}${p.reason?' · '+esc(p.reason):''}</p>`}
   </div></details>`}
function squadHtml(){const k=agentKeys(),ps=itemsOf('prop').filter(p=>p.kind==='proposal').sort((a,b)=>(b.at||'').localeCompare(a.at||'')),nuove=ps.filter(p=>p.status==='nuova').sort((a,b)=>b.score-a.score),old=ps.filter(p=>p.status!=='nuova');
  const reps=itemsOf('prop').filter(p=>p.kind==='report').sort((a,b)=>(b.at||'').localeCompare(a.at||'')).slice(0,3);
  const come='Le ricerche si chiedono in chat a Claude e il rapporto arriva lì. Se un\'idea ti convince, la aggiungi con il pulsante +.';
  if(!k)return `<section class="panel squad"><h2>Squadra AI</h2><p class="empty-s">${come}</p>
    <details class="fold sub" data-fold="sqset"${ls.get('fold.sqset')==='1'?' open':''}><summary>Consegna automatica</summary><p class="note" style="margin-top:0">Serve solo per ricevere le proposte dentro Atlas: arrivano cifrate e solo questo telefono le apre. Gli agenti non leggono i tuoi dati.</p>
    <ol class="steps"><li>Esegui <code>supabase/03-agents.sql</code> su Supabase.</li><li>Tocca il pulsante qui sotto: genero le chiavi e il gettone.</li><li>Incolla il gettone su GitHub in atlas-lab.</li></ol><button class="btn" data-act="sqsetup">Attiva la consegna</button></details></section>`;
  const on=k.tok!==false;
  return `<section class="panel squad"><h2>Squadra AI</h2>
   ${nuove.length?nuove.map(propCard).join(''):`<p class="empty-s">${come}</p>`}
   ${reps.map(r=>`<details class="prop report"><summary><span class="ptx"><b>${esc(r.title)}</b><span>Rapporto · ${esc(shortDate(r.at.slice(0,10)))}</span></span></summary><div class="pbody"><p>${esc(r.summary)}</p></div></details>`).join('')}
   ${old.length?`<details class="fold sub"><summary>Già decise (${old.length})</summary>${old.slice(0,20).map(propCard).join('')}</details>`:''}
   <details class="fold sub" data-fold="sqset"${ls.get('fold.sqset')==='1'?' open':''}><summary>Consegna automatica: ${on?'accesa':'spenta'}</summary>
   ${on?`<div class="btns"><button class="btn sm" data-act="sqpull">Controlla ora</button><button class="btn sm" data-act="sqfb">${k.feedback!==false?'Feedback agli agenti: sì':'Feedback agli agenti: no'}</button><button class="btn sm" data-act="sqtok">Nuovo gettone</button><button class="btn sm del" data-act="sqrev">Annulla gettone</button></div>
   <p class="note">Il feedback manda agli agenti titolo, esito e motivo delle tue decisioni. Un nuovo gettone annulla il precedente e va incollato su GitHub.</p>`
   :`<div class="btns"><button class="btn sm" data-act="sqtok">Nuovo gettone</button></div>
   <p class="note">Gli agenti non possono consegnare né leggere le tue decisioni. Per riaccenderla crea un gettone e incollalo su GitHub.</p>`}</details></section>`}
/* ===================== AVVISI AD APP CHIUSA =====================
   Il telefono scrive l'avviso, lo cifra per se stesso (RFC 8291) e firma il permesso di spedirlo (VAPID).
   Gli avvisi dei prossimi giorni aspettano su Supabase in buste chiuse (04-avvisi.sql); all'ora giusta la funzione «avvisi»
   li consegna ad Apple e basta: non ha chiavi, non può leggerli né scriverne altri.
   La firma si può preparare in anticipo: Apple guarda solo che scada entro un giorno dal momento della spedizione. */
const b64u=u=>Vault.b64(u).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');return Vault.unb64(s+'==='.slice((s.length+3)%4))};
const joinU8=(...l)=>{const o=new Uint8Array(l.reduce((n,x)=>n+x.length,0));let i=0;for(const x of l){o.set(x,i);i+=x.length}return o};
async function hkdf(ikm,salt,info,n){const k=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,n*8))}
/* ua, auth: chiave e segreto dell'iscrizione. Il testo è allungato a `size` byte, così la lunghezza non dice nulla. fix serve solo ai test */
async function pushSeal(text,ua,auth,size=512,fix){const pt=te8(text),EC={name:'ECDH',namedCurve:'P-256'};if(pt.length>3000)throw new Error('avviso troppo lungo');
  const kp=fix?fix.kp:await crypto.subtle.generateKey(EC,true,['deriveBits']),salt=fix?fix.salt:crypto.getRandomValues(new Uint8Array(16)),as=new Uint8Array(await crypto.subtle.exportKey('raw',kp.publicKey));
  const secret=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:await crypto.subtle.importKey('raw',ua,EC,false,[])},kp.privateKey,256));
  const ikm=await hkdf(secret,auth,joinU8(te8('WebPush: info\0'),ua,as),32),cek=await hkdf(ikm,salt,te8('Content-Encoding: aes128gcm\0'),16),iv=await hkdf(ikm,salt,te8('Content-Encoding: nonce\0'),12);
  const key=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']),pad=new Uint8Array(Math.max(0,size-pt.length));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,joinU8(pt,new Uint8Array([2]),pad)));
  return joinU8(salt,new Uint8Array([0,0,16,0,as.length]),as,ct)}
/* firma valida per spedire intorno a `at` (millisecondi) */
async function pushAuth(endpoint,at,k){const priv=await crypto.subtle.importKey('jwk',k.priv,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const part=o=>b64u(te8(JSON.stringify(o))),txt=part({typ:'JWT',alg:'ES256'})+'.'+part({aud:new URL(endpoint).origin,exp:Math.floor(at/1000)+12*3600,sub:location.origin+location.pathname});
  return `vapid t=${txt}.${b64u(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},priv,te8(txt)))}, k=${k.pub}`}
const pushMsg=(title,body)=>JSON.stringify({web_push:8030,notification:{title,body,lang:'it',navigate:location.origin+location.pathname+'#home'}});
const pushKeys=()=>itemsOf('pushkeys')[0]||null;
const pushOk=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
async function pushSub(){const r=pushOk()&&await navigator.serviceWorker.getRegistration();return r?r.pushManager.getSubscription():null}
/* un'iscrizione vale solo con la chiave con cui è nata */
const pushMine=(s,k)=>!!(s&&k&&s.options&&s.options.applicationServerKey&&b64u(s.options.applicationServerKey)===k.pub);
/* un solo dispositivo riceve gli avvisi (k.sub), ma li prepara qualunque Atlas aperto: un impegno scritto sul computer avvisa il telefono.
   k.sub: undefined = mai scelto, null = spento */
const pushDev=()=>{let d=ls.get('pushdev');if(!d)ls.set('pushdev',d=nid());return d};
const pushTarget=s=>{const j=s.toJSON();return {endpoint:s.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,dev:pushDev(),name:devName().split(' ')[0]}};
const pushSaveK=o=>saveItems([{...pushKeys(),...o}]);
async function pushCheck(){let on=false;const k=pushKeys();
  try{const s=await pushSub(),mine=pushMine(s,k);if(k&&mine&&(k.sub===undefined||k.sub&&k.sub.dev===pushDev()&&k.sub.endpoint!==s.endpoint))await pushSaveK({sub:pushTarget(s)});
    on=mine&&pushKeys()?.sub?.endpoint===s.endpoint}catch(e){console.warn('avvisi',e)}
  if(!S.push||S.push.on!==on){S.push={...S.push,on};if(S.view==='xprom')draw()}}
const pushSay=(msg,bad)=>{S.push={...S.push,msg,bad:!!bad,busy:false};if(S.view==='xprom')draw()};
async function pushOn(){if(!pushOk()||S.push?.busy)return;
  try{if(await Notification.requestPermission()!=='granted'){draw();return} /* la richiesta deve partire subito dal tocco */
    S.push={...S.push,busy:true,msg:''};draw();let k=pushKeys();
    if(!k){const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']);
      k={_k:'pushkeys',id:'pushkeys',priv:await crypto.subtle.exportKey('jwk',kp.privateKey),pub:b64u(await crypto.subtle.exportKey('raw',kp.publicKey))};
      if(!(await saveItems([k]))){pushSay('Non sono riuscito a salvare la chiave: riprova.',true);return}}
    const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('chiudi e riapri Atlas, poi riprova')),8000))]);
    let s=await reg.pushManager.getSubscription();if(s&&!pushMine(s,k)){await s.unsubscribe();s=null}
    if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:unb64u(k.pub)});
    if(!/^https:\/\/[a-z0-9.-]+\.push\.apple\.com\//.test(s.endpoint)){await s.unsubscribe();pushSay('Gli avvisi funzionano solo sui dispositivi Apple, con Safari o con Atlas nella schermata Home.',true);return}
    if(!(await pushSaveK({sub:pushTarget(s)}))){pushSay('Non sono riuscito a salvare: riprova.',true);return}
    S.push={on:true};pushSay('Attivi su questo dispositivo. Ora manda la prova.');pushPlan(true)}
  catch(e){console.warn('avvisi',e);pushSay('Attivazione non riuscita: '+(e.message||'errore')+'.',true)}}
async function pushClear(){const {error}=await sb.rpc('avvisi_programma',{p:[]});if(error&&!pushNoSql(error))throw error}
async function pushOff(){try{if(S.offline||navigator.onLine===false){pushSay('Serve la connessione per disattivarli.',true);return}
  await pushClear();if(!(await pushSaveK({sub:null}))){pushSay('Non riuscito: riprova.',true);return}const s=await pushSub();if(s)await s.unsubscribe();S.push={on:false};pushSay('Avvisi disattivati.')}catch(e){pushSay('Non riuscito: '+(e.message||'errore')+'.',true)}}
/* uscita voluta dall'account sul dispositivo che riceve: gli avvisi preparati si cancellano. L'uscita automatica per inattività non li tocca */
async function pushQuit(){if(S.push?.on)try{await Promise.race([pushClear(),new Promise(ok=>setTimeout(ok,3000))])}catch(e){console.warn('avvisi',e)}}

/* ---------- avvisi veri: quali e quando ----------
   Si preparano 14 giorni alla volta e si rifanno a ogni modifica: finché Atlas resta chiuso, i dati non cambiano e gli avvisi restano giusti. */
const PUSH_DAYS=14,PUSH_MAX=60;
const pushPref=()=>({ev:true,am:'08:00',pm:'20:30',names:false,...(pushKeys()?.pref||{})});
const atMs=(d,hm)=>new Date(d+'T'+hm+':00').getTime();
/* ciò che scade: solo il nome, mai l'importo */
function pushDues(){const out=[];for(const x of S.settings.deadlines||[])out.push({d:x.date,n:x.name});for(const b of billsOpen())out.push({d:b.due,n:billName(b)});
  for(const m of itemsOf('maint'))if(m.last&&!maintTask(m.id))out.push({d:maintNext(m),n:m.name});return out}
/* il server tiene solo gli avvisi ancora futuri per il suo orologio: quelli dell'ultimo minuto si rimandano, così rifare la coda all'ultimo istante non ne perde */
function pushList(now=Date.now()){const P=pushPref(),t=todayStr(),out=[],dues=pushDues(),ot=openTasks(),sm=calRec().m||{};
  /* un impegno già passato al calendario dell'iPhone suona da lì: niente doppione */
  const inCal=new Set(calEntries().filter(e=>e.kind==='ev'&&sm[e.uid]===e.sig).map(e=>e.uid));
  const names=l=>P.names&&l.length?': '+l.slice(0,3).map(x=>cut(x,40)).join(', ')+(l.length>3?'…':''):'';
  const add=(at,ttl,title,body)=>{if(at>now-6e4)out.push({at,ttl,t:cut(title,70),b:cut(body,230)})};
  for(let i=0;i<=PUSH_DAYS+1;i++){const d=addDays(t,i),ev=dayEvents(d);
    if(P.ev)for(const e of ev){if(!e.time||e.alert==='no'||inCal.has('ev-'+e.id))continue;const t0=atMs(d,e.time),born=e.upd||e.created||0;let lead=Number(e.alert)||30;
      /* scritto quando il suo avviso era già passato: si ripiega sul primo momento utile, invece di tacere */
      if(born>=t0-lead*6e4)lead=[30,10,0].find(m=>m<lead&&t0-m*6e4>born+6e4)??lead;
      const at=t0-lead*6e4;if(at>=now+PUSH_DAYS*864e5)continue;
      const w=lead>=1440?'Domani':lead===60?'Tra un\'ora':lead?`Tra ${lead} minuti`:'Adesso';
      add(at,Math.max(10,Math.min(lead,60))*60,P.names?e.title:w+' hai un impegno',P.names?`${w}, alle ${e.time}${e.place?' · '+e.place:''}`:`Alle ${e.time}. Apri Atlas per vedere quale.`)}
    if(i>=PUSH_DAYS)continue;
    if(P.am){const tk=ot.filter(x=>x.due===d),late=ot.filter(x=>x.due&&x.due<d),td=dues.filter(x=>x.d===d),so=dues.filter(x=>x.d===addDays(d,3)),l=[];
      if(ev.length)l.push(plur(ev.length,'1 impegno',ev.length+' impegni')+names(ev.map(e=>(e.time?e.time+' ':'')+e.title)));
      if(tk.length)l.push(plur(tk.length,'1 attività',tk.length+' attività')+names(tk.map(x=>x.title)));
      if(td.length)l.push(plur(td.length,'1 scadenza oggi',td.length+' scadenze oggi')+names(td.map(x=>x.n)));
      if(so.length)l.push(plur(so.length,'1 scadenza tra 3 giorni',so.length+' scadenze tra 3 giorni')+names(so.map(x=>x.n)));
      /* un'attività in ritardo si ricorda il giorno dopo, poi solo insieme ad altro: non ogni mattina */
      if(late.length&&(l.length||late.some(x=>x.due===addDays(d,-1))))l.push(plur(late.length,'1 attività in ritardo',late.length+' attività in ritardo'));
      const wt=waitsOpen().filter(x=>x.due===addDays(d,-1));if(wt.length)l.push(plur(wt.length,'1 cosa che aspetti non è arrivata',wt.length+' cose che aspetti non sono arrivate')+names(wt.map(x=>x.title)));
      if(l.length)add(atMs(d,P.am),14400,'La tua giornata',l.join(P.names?'\n':', ')+(P.names?'':'.'))}
    if(P.pm){const tm=addDays(d,1),e2=dayEvents(tm),td=dues.filter(x=>x.d===tm),op=ot.filter(x=>x.due===d),f=e2.find(e=>e.time),l=[];
      if(e2.length)l.push(`Domani ${plur(e2.length,'1 impegno',e2.length+' impegni')}${f?(e2.length>1?', il primo':'')+' alle '+f.time:''}${names(e2.map(e=>e.title))}.`);
      if(td.length)l.push(`${plur(td.length,'1 scadenza','Ci sono '+td.length+' scadenze')} domani${names(td.map(x=>x.n))}.`);
      if(op.length)l.push(plur(op.length,'1 attività di oggi è ancora aperta',op.length+' attività di oggi sono ancora aperte')+names(op.map(x=>x.title))+'.');
      if(l.length)add(atMs(d,P.pm),10800,'Prepara domani',l.join(P.names?'\n':' '))}}
  out.sort((a,b)=>a.at-b.at);const cutOff=out.length>PUSH_MAX,l=out.slice(0,PUSH_MAX);
  /* l'ultimo avviso dice che sono finiti: meglio saperlo che credere di essere coperti */
  if(P.ev||P.am||P.pm)l.push({at:cutOff?l[l.length-1].at+6e4:atMs(addDays(t,PUSH_DAYS),P.am||P.pm||'09:00'),ttl:14400,t:'Apri Atlas',b:'Gli avvisi preparati finiscono qui: aprilo e preparo i prossimi.',end:true});
  return l}
const pushNoSql=e=>e&&(e.code==='PGRST202'||e.code==='42883'||e.code==='PGRST205'||e.code==='42P01');
/* dopo lo sblocco e al ritorno nell'app: chi riceve, che cosa manca, com'è andata */
function pushWake(){S.pushSig='';if(S.push)S.push.last=undefined;if(pushKeys())pushCheck().then(pushSoon)}
let pushT=0,pushRun=null,pushAgain=false;
function pushSoon(){if(!pushKeys()?.sub)return;clearTimeout(pushT);pushT=setTimeout(()=>pushPlan(),1500)}
/* prepara, cifra e manda al server gli avvisi futuri, al posto di quelli di prima. Uno alla volta; se intanto cambia qualcosa, si rifà */
function pushPlan(force){clearTimeout(pushT);pushT=0;if(force)S.pushSig='';if(pushRun){pushAgain=true;return pushRun}
  pushRun=pushPlan_().catch(e=>{console.warn('avvisi',e);pushState({err:isNetErr(e)?'Senza connessione: li aggiorno appena torna.':'Non sono riuscito ad aggiornarli: '+(e.message||'errore')+'.'})}).finally(()=>{pushRun=null;if(pushAgain){pushAgain=false;pushSoon()}});return pushRun}
const pushState=o=>{S.push={...S.push,...o};if(S.view==='xprom'&&!main.contains(document.activeElement))draw()};
async function pushPlan_(){const k=pushKeys(),T=k&&k.sub;if(!T||S.phase!=='app'||S.syncing||S.offline||navigator.onLine===false)return;
  const L=pushList(),sig=JSON.stringify([T.endpoint,L]);if(sig===S.pushSig)return;
  const ua=unb64u(T.p256dh),au=unb64u(T.auth),p=[];
  for(const x of L)p.push({at:new Date(x.at).toISOString(),ttl:x.ttl,endpoint:T.endpoint,auth:await pushAuth(T.endpoint,x.at,k),body:Vault.b64(await pushSeal(pushMsg(x.t,x.b),ua,au,1100))});
  const {error}=await sb.rpc('avvisi_programma',{p});
  if(error){if(!pushNoSql(error))throw error;pushState({err:'Su Supabase manca ancora lo script 04-avvisi.sql.'});return}
  S.pushSig=sig;pushState({err:'',list:L.filter(x=>!x.end)})}
/* com'è andato l'ultimo avviso: Apple l'ha preso, l'ha rifiutato o non è mai partito */
async function pushLast(){S.push={...S.push,last:S.push?.last||null,lastAt:Date.now()};try{const {data,error}=await sb.from('avvisi_coda').select('at,stato,motivo').lt('at',new Date(Date.now()-18e4).toISOString()).order('at',{ascending:false}).limit(1);
  if(!error&&data&&data[0])pushState({last:data[0]})}catch(e){console.warn('avvisi',e)}}
const pushWhen=ms=>{const d=new Date(ms),n=daysTo(d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()));return (n===0?'oggi':n===1?'domani':n===-1?'ieri':d.toLocaleDateString('it-IT',{weekday:'long',day:'numeric'}))+' alle '+pad(d.getHours())+':'+pad(d.getMinutes())};
/* due avvisi: uno subito, che dice se la catena funziona, e uno dopo 30 secondi, da ricevere con Atlas chiuso */
async function pushTest(){if(S.push?.busy)return;S.push={...S.push,busy:true,msg:''};draw();
  try{const k=pushKeys(),s=await pushSub();if(!pushMine(s,k)){S.push={on:false};pushSay('L\'iscrizione è scaduta: attiva di nuovo gli avvisi.',true);return}
    const j=s.toJSON(),ua=unb64u(j.keys.p256dh),au=unb64u(j.keys.auth),auth=await pushAuth(s.endpoint,Date.now(),k);
    const mk=async(after,t,b)=>({after,auth,body:Vault.b64(await pushSeal(pushMsg(t,b),ua,au))});
    const items=[await mk(0,'Primo avviso arrivato','Ora chiudi Atlas: il secondo arriva tra 30 secondi.'),await mk(30,'Avviso ad app chiusa','Funziona: Atlas può avvisarti anche quando è chiuso.')];
    const {data:{session}}=await sb.auth.getSession();if(!session){pushSay('Accesso scaduto: blocca e riapri Atlas.',true);return}
    let r;try{r=await fetch(window.BUDGET_CONFIG.url+'/functions/v1/avvisi',{method:'POST',headers:{'Content-Type':'application/json',apikey:window.BUDGET_CONFIG.key,Authorization:'Bearer '+session.access_token},body:JSON.stringify({endpoint:s.endpoint,items})})}
    catch(e){pushSay(navigator.onLine===false?'Sei senza connessione.':'Non raggiungo la funzione «avvisi»: controlla che su Supabase esista con questo nome.',true);return}
    const d=await r.json().catch(()=>({}));
    if(r.status===404)pushSay('Su Supabase manca ancora la funzione «avvisi».',true);
    else if(!r.ok)pushSay(`La funzione ha risposto ${r.status}${d.errore?': '+d.errore:''}.`,true);
    else if(d.stato!==201)pushSay(`Apple ha rifiutato l'avviso: ${d.stato}${d.motivo?' '+d.motivo:''}.`,true);
    else pushSay('Apple ha accettato il primo avviso. Chiudi Atlas adesso: il secondo arriva tra 30 secondi.')}
  catch(e){console.warn('avvisi',e);pushSay('Prova non riuscita: '+(e.message||'errore')+'.',true)}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&pushT)pushPlan()});
window.addEventListener('online',()=>pushSoon());
async function pushSet(k,v){const p={...pushPref(),[k]:v};if(JSON.stringify(p)===JSON.stringify(pushPref()))return;await pushSaveK({pref:p})}
function pushPanel(){const P=S.push||{},ok=pushOk(),perm=ok?Notification.permission:'',k=pushKeys(),T=k&&k.sub;if(P.on===undefined&&ok)pushCheck();if(T&&(P.last===undefined||Date.now()-(P.lastAt||0)>6e4))pushLast();
  const on=!!T&&P.on&&perm==='granted',away=!!T&&!P.on&&T.dev!==pushDev(),msg=P.msg?`<p class="note pmsg pout${P.bad?' bad':''}" role="status">${esc(P.msg)}</p>`:'';
  const b=(act,l,c)=>`<button class="btn${c||''}" data-act="${act}"${P.busy?' disabled':''}>${l}</button>`,head=s=>`<section class="panel"><h2>Avvisi di Atlas <small>${s}</small></h2>`;
  if(!on&&!away)return head('spenti')+(
   !ok?'<p class="note" style="margin:0">Qui non sono disponibili. Apri Atlas dall\'icona nella schermata Home dell\'iPhone, non da Safari.</p>'
   :perm==='denied'?'<p class="note" style="margin:0">Sono bloccati dall\'iPhone. Apri <b>Impostazioni, Notifiche, Atlas</b> e attiva «Consenti notifiche», poi riapri Atlas.</p>'
   :`<p class="note" style="margin:0 0 12px">Arrivano anche ad app chiusa. Il testo parte già cifrato dal telefono: il server lo spedisce senza poterlo leggere.</p><div class="btns">${b('pushon',P.busy?'Attivo…':'Attiva gli avvisi',' pri')}</div>`)+msg+'</section>';
  const R=pushPref(),l=(P.list||[]).filter(x=>x.at>Date.now()),chk=(n,v,t,s)=>`<label class="check"><input type="checkbox" data-push="${n}"${v?' checked':''}><span>${t}<small>${s}</small></span></label>`;
  const day=(n,v,d,t,s)=>chk(n,v,t,s)+(v?`<input type="time" class="ptime" data-push="${n}" value="${esc(v)}" aria-label="Orario: ${t}">`:'');
  const L=P.last,bad=P.err||(L&&L.stato!==201?(L.stato?`L'ultimo avviso è stato rifiutato da Apple (${L.stato}${L.motivo?' '+L.motivo:''}).${L.stato===410||L.stato===404?' Disattiva e riattiva gli avvisi.':''}`:`L'avviso di ${pushWhen(Date.parse(L.at))} non è partito: controlla la funzione «avvisi» su Supabase.`):'');
  return head(away?'attivi su '+esc(T.name||'un altro dispositivo'):'attivi')+`<div class="pset">
   <div class="pr">${chk('ev',R.ev,'Prima di ogni impegno','30 minuti prima, o quanto hai scelto nell\'impegno')}</div>
   <div class="pr">${day('am',R.am,'08:00','La mattina','Impegni, attività e scadenze del giorno')}</div>
   <div class="pr">${day('pm',R.pm,'20:30','La sera','Domani, e ciò che oggi è rimasto aperto')}</div>
   <div class="pr">${chk('names',R.names,'Mostra i nomi','Spento, l\'avviso dice solo quanti e a che ora')}</div></div>
   ${bad?`<p class="note pmsg pnext bad" role="status">${esc(bad)}</p>`:P.list?`<p class="note pmsg pnext">${l.length?`Prossimo: <b>${esc(pushWhen(l[0].at))}</b>. ${l.length} ${plur(l.length,'preparato','preparati')} per ${PUSH_DAYS} giorni.`:`Niente da ricordarti nei prossimi ${PUSH_DAYS} giorni.`}</p>`:''}
   <div class="btns" style="margin-top:12px">${on?b('pushtest',P.busy?'Invio…':'Manda la prova'):ok&&perm!=='denied'?b('pushon','Ricevili qui'):''}${b('pushoff','Disattiva')}</div>${msg}
   <p class="note" style="margin-bottom:0">Un impegno già aggiunto al calendario dell'iPhone suona da lì, non due volte.</p></section>`}
/* ================= backup cifrato ================= */
async function backupExport(){if(!Vault.ready()||S.offline){toast('Serve la connessione');return}toast('Preparo il backup…');
  try{const rows=(await fetchVault()).map(r=>({id:r.id,k:r.k,iv:r.iv,ct:r.ct}));const keys=pickKeys(S.keys);
    const body=JSON.stringify({app:'atlas',v:1,at:new Date().toISOString(),keys,rows});
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'application/json'}));a.download='atlas-'+todayStr()+'.atlas';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);
    ls.set('lastBackup',todayStr());logEvent('backup',rows.length+' righe');draw();toast('Backup pronto: '+rows.length+' righe cifrate')}catch(e){dbFail(e,'backup')}}
async function backupImport(file){let j;try{j=JSON.parse(await file.text())}catch(e){toast('File non valido');return}
  if(!j||j.app!=='atlas'||!Array.isArray(j.rows)){toast('Non è un backup di Atlas');return}
  const sid=await Vault.rid(SET_ID),srow=j.rows.find(r=>r.id===sid);
  try{if(!srow)throw 0;await Vault.open(srow.id,srow.iv,srow.ct)}catch(e){toast('Questo backup appartiene a un\'altra cassaforte: non si può ripristinare qui');return}
  const ok=[];for(const r of j.rows){if(!/^v[\w-]{20,40}$/.test(r.id)||!['s','r'].includes(r.k))continue;try{await Vault.open(r.id,r.iv,r.ct);ok.push(r)}catch(e){}}
  const have=new Set((await fetchVault()).map(r=>r.id)),add=ok.filter(r=>r.k==='r'&&!have.has(r.id)).map(r=>({user_id:S.uid,id:r.id,k:r.k,iv:r.iv,ct:r.ct,updated_at:new Date().toISOString()}));
  for(let i=0;i<add.length;i+=300){const {error}=await sb.from('vault').upsert(add.slice(i,i+300),{onConflict:'user_id,id'});if(error){dbFail(error,'ripristino');return}}
  await loadOnline();saveSnap();if(add.length)logEvent('ripristino',add.length+' elementi');draw();toast(add.length?'Ripristinati '+add.length+' elementi mancanti':'Nessun dato mancante: è già tutto sul server')}

/* ================= migrazione dai dati in chiaro (una sola volta) ================= */
const missingTable=e=>e&&(e.code==='42P01'||e.code==='PGRST205'||/does not exist|schema cache|Could not find the table/i.test(e.message||''));
async function migratePlain(){
  const r1=await sb.from('settings').select('data,updated_at').eq('user_id',S.uid).maybeSingle();
  if(r1.error&&!missingTable(r1.error))throw r1.error;const st=r1.error?null:r1.data;
  let txs=[];
  for(let from=0;;from+=1000){const {data,error}=await sb.from('transactions').select('*').eq('user_id',S.uid).order('id').range(from,from+999);
    if(error){if(missingTable(error))break;throw error}txs=txs.concat(data);if(data.length<1000)break}
  if(!st&&!txs.length)return 0;
  const m=new Map(txs.map(r=>[r.id,{id:r.id,date:r.date,amount:Number(r.amount_cents),type:r.type,cat:r.cat,acc:r.acc,note:r.note||'',avoid:!!r.avoid,rec:r.rec||null,ts:Date.parse(r.created_at)||0}]));
  /* modifiche fatte offline con la versione precedente e mai inviate */
  try{for(const op of JSON.parse(localStorage.getItem('budget.queue.v1')||'[]')){if(op.uid!==S.uid)continue;for(const id of op.del||[])m.delete(id);
    for(const r of op.up||[])m.set(r.id,{id:r.id,date:r.date,amount:Number(r.amount_cents),type:r.type,cat:r.cat,acc:r.acc,note:r.note||'',avoid:!!r.avoid,rec:r.rec||null,ts:op.at||Date.now()})}}catch(e){}
  if(st){const row=await sealRow(normSettings(st.data),'s');const {error}=await sb.from('vault').upsert(row,{onConflict:'user_id,id'});if(error)throw error}
  const recs=[...m.values()].map(recOf);
  for(let i=0;i<recs.length;i+=300){const rows=await Promise.all(recs.slice(i,i+300).map(r=>sealRow(r,'r')));const {error}=await sb.from('vault').upsert(rows,{onConflict:'user_id,id'});if(error)throw error}
  /* verifica prima di cancellare: tutte le righe devono essere sul server e decifrabili */
  const back=await fetchVault();const have=new Set();for(const r of back){if(r.k!=='r')continue;try{const o=await Vault.open(r.id,r.iv,r.ct);have.add(o.id)}catch(e){}}
  const missing=recs.filter(r=>!have.has(r.id));if(missing.length)throw new Error('Verifica non riuscita: '+missing.length+' movimenti non confermati. Nessun dato è stato cancellato.');
  if(txs.length){const {error}=await sb.from('transactions').delete().eq('user_id',S.uid);if(error)throw error}
  if(st){const {error}=await sb.from('settings').delete().eq('user_id',S.uid);if(error)throw error}
  try{localStorage.removeItem('budget.queue.v1');localStorage.removeItem('budget.snap.v1')}catch(e){}
  return recs.length||1}

/* ================= accantonamenti (F1) ================= */
const fundQuota=f=>Math.round(f.annual/12);
function fundSpent(f,fromYm){let s=0;for(const t of S.tx.values())if(t.cat===f.cat&&t.date.slice(0,7)>=(fromYm||f.start))s+=t.type==='inc'?-t.amount:t.amount;return s}
/* ultimo mese in cui è stata pagata la spesa (almeno metà dell'importo annuo nella categoria): da lì riparte il ciclo */
function fundLastPay(f){const by={};for(const t of S.tx.values())if(t.cat===f.cat&&t.date.slice(0,7)>=f.start)by[t.date.slice(0,7)]=(by[t.date.slice(0,7)]||0)+(t.type==='inc'?-t.amount:t.amount);
  const ym=Object.keys(by).filter(k=>by[k]>=f.annual*.5).sort().pop();if(!ym)return null;
  const d=[...S.tx.values()].filter(t=>t.cat===f.cat&&t.type==='exp'&&t.date.slice(0,7)===ym).map(t=>t.date).sort().pop();return {ym,d}}
/* quota maturata: dopo un pagamento si riparte da zero il mese successivo; prima del primo pagamento conta il saldo iniziale */
function fundBal(f){const lp=fundLastPay(f);if(lp){const from=addM(lp.ym,1);return fundQuota(f)*Math.max(0,ymDiff(from,curYm())+1)-fundSpent(f,from)}
  const months=Math.max(0,ymDiff(f.start,curYm())+1);return (f.initial||0)+fundQuota(f)*months-fundSpent(f)}
function fundStatus(f){const bal=fundBal(f),m=Number(curYm().slice(5));let n=f.due-m;if(n<0)n+=12;
  {const lp=fundLastPay(f),dy=addM(curYm(),n);if(lp&&ymDiff(lp.ym,dy)>=0&&ymDiff(lp.ym,dy)<=3)n+=12} /* già pagata per questa scadenza (anche in anticipo): si guarda a quella dell'anno dopo */
  const proj=bal+fundQuota(f)*n,short=Math.max(0,f.annual-proj),need=Math.ceil(Math.max(0,f.annual-bal)/Math.max(1,n));
  return {bal,n,proj,short,need,lp:fundLastPay(f)}}
const fundsReserved=()=>(S.settings?.funds||[]).reduce((s,f)=>s+Math.max(0,fundBal(f)),0);

/* ================= debiti (F4) ================= */
function payoff(bal,r,p){if(bal<=0)return {n:0,int:0};if(!p||(r>0&&p<=bal*r))return {n:null,int:null};const n=r?Math.ceil(-Math.log(1-r*bal/p)/Math.log(1+r)):Math.ceil(bal/p);return {n,int:Math.max(0,Math.round(n*p-bal))}}
function debtState(d){const r=(d.rate||0)/10000/12,start=d.asOf.slice(0,7),cur=curYm(),pays={};
  for(const t of S.tx.values())if(t.cat===d.cat&&t.date>d.asOf){const k=t.date.slice(0,7);pays[k]=(pays[k]||0)+(t.type==='inc'?-t.amount:t.amount)}
  let bal=d.balance,ym=start,g=0;while(ym<=cur&&g++<600){if(ym>start)bal+=Math.round(bal*r);bal-=pays[ym]||0;ym=addM(ym,1)}
  bal=Math.max(0,bal);const po=payoff(bal,r,d.payment||0);return {bal,r,...po}}
const debtsTotal=()=>(S.settings?.debts||[]).reduce((s,d)=>s+debtState(d).bal,0);

/* ================= disponibile vero (F2) ================= */
/* UNICO calcolo di "puoi spendere oggi", usato in Finanze, Home, briefing e risposte:
   il più prudente tra budget rimasto / giorni del mese e soldi liberi sui conti / giorni fino alla prossima entrata */
/* La quota del giorno si calcola su com'era la situazione stamattina, poi si toglie quanto hai già speso oggi:
   così ogni spesa di oggi riduce la cifra di tutto il suo importo, non di una frazione. */
function spentToday(){const t=todayStr(),bc=new Set(budCats().filter(c=>c.budget).map(c=>c.id));let b=0,a=0;
  for(const x of S.byM[curYm()]||[]){if(x.date!==t||isGiro(x)||x.type==='inc')continue;if(bc.has(x.cat))b+=x.amount;const ac=accById(x.acc);if(!ac||(ac.incl!==false&&kindOf(ac)!=='risparmio'))a+=x.amount}
  return {b,a}}
function spendParts(){const ym=curYm(),tb=totBudget(),D=dim(ym),day=Number(todayStr().slice(8)),TA=trueAvailable(),TAok=TA&&!TA.incomplete?TA:null,td=spentToday();
  const perB=tb?Math.max(0,(tb-stats(ym).budExp+td.b)/(D-day+1)-td.b):null,perA=TAok?Math.max(0,(Math.max(0,TAok.value+td.a))/TAok.days-td.a):null;
  return {perB,perA,td}}
function spendToday(){const {perB,perA}=spendParts();const c=[perB,perA].filter(x=>x!==null);return c.length?Math.floor(Math.min(...c)/100)*100:null}
function trueAvailable(){const B=balances();if(!B.any)return null;const ym=curYm(),D=dim(ym),day=Number(todayStr().slice(8));
  const missing=B.list.filter(x=>x.b===null&&x.a.incl!==false&&kindOf(x.a)!=='risparmio').map(x=>x.a.name);if(missing.length)return {incomplete:true,missing};
  let spend=0,sav=0;for(const {a,b} of B.list){if(b===null||a.incl===false)continue;if(kindOf(a)==='risparmio')sav+=b;else spend+=b}
  const outside=Math.max(0,fundsReserved()-sav);
  const pend=S.settings.recurring.filter(r=>(r.start||'0000-00')<=ym&&Math.min(r.day,D)>day);
  const nextInc=pend.filter(r=>r.type==='inc').sort((a,b)=>a.day-b.day)[0],until=nextInc?Math.min(nextInc.day,D)-1:D;
  const lim=ym+'-'+pad(Math.max(day,until)),billPend=billsOpen().filter(b=>b.due<=lim).reduce((s,b)=>s+b.amount,0)+(S.settings.deadlines||[]).filter(x=>x.amount&&x.date<=lim).reduce((s,x)=>s+x.amount,0);
  const pendExp=pend.filter(r=>r.type!=='inc'&&Math.min(r.day,D)<=until).reduce((s,r)=>s+r.amount,0)+billPend;
  let goalPend=0;for(const g of S.settings.goals){if(!g.acc)continue;const q=goalQuota(g);if(!q)continue;const inM=(S.byM[ym]||[]).filter(t=>t.acc===g.acc&&t.type==='inc'&&isGiro(t)).reduce((s,t)=>s+t.amount,0);goalPend+=Math.max(0,q-inM)}
  const value=spend-outside-pendExp-goalPend,days=Math.max(1,until-day+1);
  return {value,spend,outside,pendExp,goalPend,days,nextInc,until}}

/* ================= fondo emergenza e obiettivi sui conti (F3) ================= */
const emerValue=()=>{const a=S.settings.emergencyAcc&&accById(S.settings.emergencyAcc);const b=a?balanceOf(a):null;return b!==null&&b!==undefined?Math.max(0,b):(S.settings.emergency||0)};
const goalSaved=g=>{const a=g.acc&&accById(g.acc);const b=a?balanceOf(a):null;return b!==null&&b!==undefined?Math.max(0,b):(g.saved||0)};

/* ================= patrimonio nel tempo (F7) ================= */
function netWorthNow(){const B=balances();if(!B.any)return null;return B.list.filter(x=>x.b!==null&&x.a.incl!==false).reduce((s,x)=>s+x.b,0)-debtsTotal()}
function snapshotNetWorth(){const v=netWorthNow();if(v===null||S.offline)return;const k=curYm(),old=S.settings.nw[k];
  if(old===undefined||Math.abs(old-v)>=100)mutateSettings(s=>{s.nw[k]=v;const ks=Object.keys(s.nw).sort();while(ks.length>36)delete s.nw[ks.shift()]})}

/* ================= accesso e 2FA ================= */
async function route(){
  if(!sb){S.phase='error';S.auth.err='Libreria di accesso non caricata. Ricarica la pagina.';draw();return}
  const {data:{session}}=await sb.auth.getSession();
  if(!session){S.phase='login';S.uid=null;draw();return}
  S.uid=session.user.id;S.email=session.user.email;
  const {data:aal,error}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if(error){if(isNetErr(error)&&S.phase!=='app'&&!Vault.ready()){const k=localKeys();if(k){S.keys=k;S.phase='unlock';draw();return}}if(S.phase!=='app'){S.phase='login';draw()}return}
  if(aal.currentLevel==='aal2'&&S.recovery){S.phase='recovery';draw();return}
  if(aal.currentLevel==='aal2'){if(!Vault.ready()){await vaultGate();return}if(S.phase!=='app'&&S.phase!=='loading'){await afterUnlock();return}draw();return}
  if(aal.nextLevel==='aal2'){S.phase='mfa';draw();setTimeout(()=>document.getElementById('code')?.focus(),60);return}
  S.phase='enroll';draw();startEnroll()}
async function startEnroll(){S.enroll=null;draw();
  const {data:f}=await sb.auth.mfa.listFactors();
  for(const x of (f?.all||[]))if(x.status!=='verified')await sb.auth.mfa.unenroll({factorId:x.id});
  const {data,error}=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Telefono '+todayStr()+' '+nid().slice(-4)});
  if(error){S.auth.err=error.message;draw();return}
  S.enroll={id:data.id,qr:data.totp.qr_code,secret:data.totp.secret,uri:data.totp.uri};draw()}
/* ================= cassaforte: frase segreta ================= */
const pickKeys=k=>({v:k.v,salt:k.salt,iter:k.iter,wrapped:k.wrapped,rsalt:k.rsalt,riter:k.riter,rwrapped:k.rwrapped});
async function fetchKeys(){const {data,error}=await sb.from('vault_keys').select('v,salt,iter,wrapped,rsalt,riter,rwrapped').eq('user_id',S.uid).maybeSingle();if(error)throw error;return data}
const localKeys=()=>{try{const j=JSON.parse(localStorage.getItem(KEYS)||'null');return j&&j.uid===S.uid?j.keys:null}catch(e){return null}};
const storeKeys=k=>{try{localStorage.setItem(KEYS,JSON.stringify({uid:S.uid,keys:pickKeys(k)}))}catch(e){}};
async function vaultGate(){ /* chiamata con sessione aal2 e cassaforte chiusa */
  if(!(window.crypto&&crypto.subtle)){S.phase='error';S.auth.err='Questo browser non permette la cifratura (serve https e un browser aggiornato).';draw();return}
  if(['vaultcode','unlock','vaultsetup','vaultrec'].includes(S.phase)&&S.keys!==undefined){draw();return}
  try{const k=await fetchKeys();if(k){S.keys=k;storeKeys(k);S.phase='unlock'}else{S.keys=null;S.phase='vaultsetup'}}
  catch(e){if(isNetErr(e)){const k=localKeys();if(k){S.keys=k;S.phase='unlock'}else{S.phase='login';S.auth.err='Nessuna connessione e nessun dato su questo dispositivo.'}}
    else if(missingTable(e)){S.phase='error';S.auth.err='Serve un aggiornamento del database: esegui lo script supabase/01-vault.sql nel pannello di Supabase (SQL Editor), poi riapri l\'app.'}
    else{S.phase='error';S.auth.err='Impossibile leggere le chiavi: '+(e.message||'errore')}}
  draw();setTimeout(()=>document.getElementById('vpass')?.focus(),60)}
async function afterUnlock(){S.phase='loading';S.auth.msg='Decifro i tuoi dati…';draw();S.fails=0;
  const method=S.unlockMethod||'frase';S.unlockMethod=null;if(method!=='faceid')ls.set('atlas.lastPass',todayStr());
  const sn=await loadSnap();
  if(sn){await applySnapQ(sn);S.phase='app';lastHidden=0;S.syncing=true;draw();
    (async()=>{try{if(navigator.onLine===false)throw new TypeError('Failed to fetch');if(!ls.get('atlas.migrated')){await migratePlain();ls.set('atlas.migrated','1')}
        await syncDelta();S.offline=false;saveSnap();flushQueue();snapshotNetWorth();squadPull().catch(()=>{})}
      catch(e){if(isNetErr(e))S.offline=true;else console.warn(e)}
      finally{S.syncing=false;if(S.phase==='app')draw();if(S.phase==='app'){logEvent('sblocco',method);pushWake()}}})();return}
  try{
    if(navigator.onLine!==false&&!ls.get('atlas.migrated')){let n=0;try{S.auth.msg='Controllo i dati da proteggere…';draw();n=await migratePlain();ls.set('atlas.migrated','1')}catch(e){if(isNetErr(e))throw e;S.phase='error';S.auth.err='Migrazione non completata: '+(e.message||e)+' I tuoi dati non sono stati toccati: riprova.';S.auth.retry=true;draw();return}
      if(n)setTimeout(()=>toast('Dati cifrati: da ora sul server ci sono solo dati illeggibili'),400)}
    await loadAll();S.phase='app';lastHidden=0;if(!S.offline)logEvent('sblocco',method);pushWake()}
  catch(e){console.warn(e);S.phase='error';S.auth.err=isNetErr(e)?'Nessuna connessione e nessun dato salvato su questo dispositivo.':'Impossibile caricare i dati: '+(e.message||'errore');S.auth.retry=true}
  draw()}
/* ---------- registro di sicurezza (cifrato come il resto) ---------- */
const devName=()=>{const u=navigator.userAgent;const d=/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Mac/.test(u)?'Mac':/Windows/.test(u)?'Windows':'Dispositivo';return d+(matchMedia('(display-mode: standalone)').matches||navigator.standalone?' · app':' · browser')};
async function logEvent(t,d){try{if(!Vault.ready()||S.phase!=='app')return;const logs=itemsOf('log').sort((a,b)=>b.at.localeCompare(a.at));const old=logs.slice(59).map(x=>x.id);
  const rec={_k:'log',id:'log-'+Date.now().toString(36)+nid().slice(-3),t,d:d||'',dev:devName(),at:new Date().toISOString()};
  S.items.set(rec.id,rec);for(const id of old)S.items.delete(id);await writeRecs([rec],old);snapSoon()}catch(e){console.warn('log',e)}}
const LOGL={squadra:'Squadra AI',sblocco:'Sblocco',frase:'Frase cambiata',codice:'Nuovo codice di recupero',faceid_on:'Face ID attivato',faceid_off:'Face ID disattivato',backup:'Backup scaricato',ripristino:'Backup ripristinato',recupero:'Recupero con codice'};
/* ---------- Face ID (passkey con estensione PRF) ---------- */
const BIO='atlas.bio.v1';
const bioGet=()=>{try{const j=JSON.parse(localStorage.getItem(BIO)||'null');return j&&j.uid===S.uid?j:null}catch(e){return null}};
const bioPassDue=()=>{const l=ls.get('atlas.lastPass');return !l||l<addDays(todayStr(),-14)};
function prfOf(cred){const x=cred&&cred.getClientExtensionResults&&cred.getClientExtensionResults();const f=x&&x.prf&&x.prf.results&&x.prf.results.first;return f?new Uint8Array(f):null}
async function bioAssert(id,salt){const a=await navigator.credentials.get({publicKey:{challenge:Vault.rnd(32),rpId:location.hostname,allowCredentials:[{type:'public-key',id}],userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:salt}}}}});return prfOf(a)}
async function bioEnable(pass){const salt=Vault.rnd(32);
  try{await Vault.bioWrap(S.keys,pass,Vault.rnd(32))}catch(e){throw new Error('Frase non corretta.')}
  const cred=await navigator.credentials.create({publicKey:{rp:{name:'Atlas',id:location.hostname},user:{id:Vault.rnd(16),name:'Atlas · '+(S.email||''),displayName:'Atlas'},challenge:Vault.rnd(32),
    pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',userVerification:'required'},timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
  let prf=prfOf(cred);const ext=cred.getClientExtensionResults?cred.getClientExtensionResults():{};
  if(!prf&&ext.prf&&ext.prf.enabled===false)throw new Error('Questo dispositivo non supporta lo sblocco biometrico per le web app (serve iOS 18 o successivo).');
  if(!prf){S.bioPending={id:new Uint8Array(cred.rawId),salt,pass};return 'confirm'}
  await bioFinish(new Uint8Array(cred.rawId),salt,pass,prf);return 'ok'}
async function bioFinish(id,salt,pass,prf){const w=await Vault.bioWrap(S.keys,pass,prf);
  localStorage.setItem(BIO,JSON.stringify({uid:S.uid,id:Vault.b64(id),salt:Vault.b64(salt),w,at:todayStr()}));S.bioPending=null;logEvent('faceid_on')}
async function bioUnlock(){const b=bioGet();if(!b)return;const btn=document.getElementById('bioBtn');if(btn)btn.disabled=true;S.auth.err='';
  try{const prf=await bioAssert(Vault.unb64(b.id),Vault.unb64(b.salt));if(!prf)throw new Error('nessun segreto');await Vault.unlockWithPrf(b.w,prf);S.unlockMethod='faceid';await afterUnlock()}
  catch(e){console.warn(e);S.auth.err=e&&e.name==='NotAllowedError'?'Face ID annullato: riprova o usa la frase.':'Face ID non riuscito: usa la frase.';if(btn)btn.disabled=false;draw()}}
/* blocco e uscita: via i dati in chiaro dalla memoria e dalla pagina, compreso ciò che si mostra una volta sola.
   Al blocco restano le cose a metà (allenamento, esercizio, pagamenti ancora da registrare); all'uscita (all) spariscono anche quelle */
function wipePlain(all){closeSheet();const T=document.getElementById('toast'),B=document.getElementById('tact');T.classList.remove('open');document.getElementById('tmsg').textContent='';B.hidden=true;B.onclick=null;
  clearTimeout(snapT);Vault.lock();S.tx=new Map();S.items=new Map();S.settings=null;S.byM={};S.memo={};S.rowMap=null;S.newCode=null;S.liveSig=null;S.held=0;S.pushSig='';S.cmd=null;S.chiedi=false;S.chiesto='';if(S.ans?.cmd)S.ans=null;if(S.push)S.push={on:S.push.on};
  if(all)for(const k of ['ans','payQ','wk','duo','duoEnd','ana','les','teo','chk','mf','drill','prac','enroll','push'])S[k]=null}
function lockNow(msg){if(!Vault.ready()&&S.phase!=='app')return;wipePlain();S.phase='unlock';S.auth.err=msg||'';S.auth.mode='pass';draw();setTimeout(()=>document.getElementById('vpass')?.focus(),60)}
let lastHidden=0;
const lockMin=()=>{const v=Number(ls.get('lockMin'));return [0,1,5,15].includes(v)?v:5};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){lastHidden=Date.now();document.body.classList.add('cloak');if(S.phase==='app')saveSnap()}
  else document.body.classList.remove('cloak');
  if(document.visibilityState==='hidden')return;
  else if(S.phase==='app'&&lastHidden&&Date.now()-lastHidden>=lockMin()*60e3)lockNow()});
setInterval(()=>{if(S.phase!=='app'||document.visibilityState!=='visible')return;const last=Number(ls.get('lastActive'))||Date.now();if(Date.now()-last>Math.max(15,lockMin())*60e3)lockNow('Bloccata dopo 15 minuti senza attività.')},30000);
/* tutte le schermate prima dell'app: stesso paesaggio e stessa sfera della Home (148), nessun dato.
   cuore: cosa c'è nella sfera; bio: la sfera diventa il pulsante di Face ID */
const AI={lucchetto:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',volto:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1.5M15 9v1.5M12 9v4.5h-1M9.5 16a4 4 0 0 0 5 0"/>',chiave:'<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3M13.5 9.5l2 2"/>'};
const aIco=k=>`<svg class="jico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AI[k]}</svg>`;
function authPage({cuore,tit,sub='',corpo='',piede='',bio=false}){const c=`${anelloHtml(true)}<span class="jcuore">${cuore}</span>`;
  return `<div class="jar jauth" id="jar"><div class="jdentro auth"><div class="jmarca">Atlas</div>
  ${bio?`<button class="jsfera" id="bioBtn" data-auth="bio" data-vetro="sfera" aria-label="Sblocca con Face ID">${c}</button>`:`<div class="jsfera" data-vetro="sfera">${c}</div>`}
  <div class="jtit"><h1>${tit}</h1>${sub?`<p>${sub}</p>`:''}</div>${corpo?`<section class="jmod" data-vetro="26">${corpo}</section>`:''}${piede?`<div class="jpiede">${piede}</div>`:''}</div></div>`}
const aLnk=(k,t)=>`<button class="jdom" data-auth="${k}" data-vetro="22">${t}</button>`;
const puntiHtml=n=>`<i class="jpunti" id="jpunti">${Array.from({length:6},(_,i)=>`<u${i<n?' class="on"':''}></u>`).join('')}</i>`;
const codInput='<input id="code" class="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required aria-label="Codice a 6 cifre" placeholder="000000">';
document.addEventListener('input',e=>{if(e.target.id!=='code')return;const n=e.target.value.replace(/\D/g,'').length;document.querySelectorAll('#jpunti u').forEach((u,i)=>u.classList.toggle('on',i<n))});
function vaultView(){const a=S.auth,err=`<p class="err">${esc(a.err)}</p>`;
  if(S.phase==='vaultsetup')return authPage({cuore:aIco('chiave'),tit:'Proteggi i tuoi dati',sub:'Scegli una <b>frase segreta</b>: cifra tutto sul telefono prima di inviarlo.',
    corpo:`<ul class="steps"><li>Almeno 14 caratteri. Meglio 4-5 parole a caso: <i>gatto lampada ottobre fiume</i>.</li><li>Non è la password dell'account e <b>non si può recuperare</b>: scrivila su carta.</li><li>Ti verrà chiesta a ogni apertura dell'app.</li><li>Sul server resta solo testo illeggibile, per chiunque.</li></ul>
    <form id="fSetup"><label class="field">Frase segreta<input id="vpass" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>
    <label class="field">Ripeti la frase<input id="vpass2" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>
    <label class="check"><input type="checkbox" id="vpaper" required>L'ho scritta su carta, in un posto sicuro</label>
    ${err}<button class="btn pri full">Crea la cassaforte</button></form>`,piede:aLnk('logout','Esci')});
  if(S.phase==='vaultcode')return authPage({cuore:aIco('chiave'),tit:'Codice di recupero',sub:'Se dimentichi la frase, è l\'<b>unico</b> modo per rientrare.',
    corpo:`<p>Scrivilo su carta insieme alla frase. Non lo mostrerò più.</p><div class="secret big">${esc(S.newCode||'')}</div>
    <form id="fCode"><label class="check"><input type="checkbox" required>Ho scritto il codice su carta</label><button class="btn pri full">Continua</button></form>`});
  if(S.phase==='vaultrec')return authPage({cuore:aIco('chiave'),tit:'Usa il codice di recupero',sub:'Inserisci il codice di 24 caratteri e scegli una nuova frase segreta.',
    corpo:`<form id="fRec"><label class="field">Codice di recupero<input id="vcode" autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="XXXX-XXXX-XXXX-…"></label>
    <label class="field">Nuova frase segreta<input id="vpass" type="password" autocomplete="off" required></label><label class="field">Ripeti la frase<input id="vpass2" type="password" autocomplete="off" required></label>
    ${err}<button class="btn pri full">Imposta e sblocca</button></form>`,piede:aLnk('vunlock','Torna alla frase')});
  const b=bioGet(),due=b&&bioPassDue(),bio=!!b&&!due;
  return authPage({bio,cuore:bio?aIco('volto')+'<span>Tocca per sbloccare</span>':aIco('lucchetto'),tit:'Bentornato',
    sub:bio?'Tocca la sfera per usare Face ID, oppure scrivi la frase.':due?'Ogni 14 giorni ti chiedo la frase, così resta nella memoria. Poi torna Face ID.':'Inserisci la frase segreta per decifrare i dati su questo dispositivo.',
    corpo:`<form id="fUnlock"><label class="field">Frase segreta<input id="vpass" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>
    ${err}<button class="btn pri full">Sblocca</button></form>`,piede:aLnk('vrec','Ho perso la frase')+aLnk('logout',"Esci dall'account")})}
async function onVaultSubmit(id){const a=S.auth;a.err='';const btn=main.querySelector('form button');if(btn){btn.disabled=true;btn.textContent='Un attimo…'}
  try{
    if(id==='fUnlock'){const p=document.getElementById('vpass').value;
      try{await Vault.unlock(S.keys,p)}catch(e){S.fails=(S.fails||0)+1;if(S.fails>=5){await logout('local','Troppi tentativi: accedi di nuovo.');return}throw new Error('Frase non corretta.')}
      await afterUnlock();return}
    if(id==='fSetup'||id==='fRec'){const p=document.getElementById('vpass').value,p2=document.getElementById('vpass2').value;
      if(!Vault.passOk(p))throw new Error('Troppo debole: almeno 14 caratteri vari, meglio 4-5 parole a caso.');if(p.trim()!==p2.trim())throw new Error('Le due frasi non coincidono.');
      if(id==='fSetup'){const {keys,code}=await Vault.create(p);const {error}=await sb.from('vault_keys').insert({user_id:S.uid,...keys});
        if(error){Vault.lock();if(error.code==='23505'){S.keys=await fetchKeys();S.phase='unlock';throw new Error('La cassaforte esiste già (creata da un altro dispositivo): usa quella frase.')}throw error}
        S.keys=keys;storeKeys(keys);S.newCode=code;S.phase='vaultcode';draw();return}
      const code=document.getElementById('vcode').value;let nk;try{nk=await Vault.rewrap(S.keys,'code',code,p)}catch(e){throw new Error('Codice di recupero non corretto.')}
      const {error}=await sb.from('vault_keys').update({salt:nk.salt,iter:nk.iter,wrapped:nk.wrapped,updated_at:new Date().toISOString()}).eq('user_id',S.uid);if(error)throw error;
      S.keys=nk;storeKeys(nk);await Vault.unlock(nk,p);S.unlockMethod='codice di recupero';await afterUnlock();setTimeout(()=>logEvent('recupero'),1500);return}
    if(id==='fCode'){S.newCode=null;await afterUnlock();return}
  }catch(e){a.err=e.message||String(e)}
  draw()}
function authView(){const a=S.auth,err=`<p class="err">${esc(a.err)}</p>`;if(['vaultsetup','vaultcode','unlock','vaultrec'].includes(S.phase))return vaultView();
  if(S.phase==='boot'||S.phase==='loading')return authPage({cuore:'<em class="jatt">Un attimo</em>',tit:S.phase==='loading'?esc(a.msg||'Carico i tuoi dati…'):'Avvio…'});
  if(S.phase==='error')return authPage({cuore:aIco('lucchetto'),tit:'Qualcosa non va',sub:esc(a.err),corpo:a.retry?'<button class="btn pri full" data-auth="retry">Riprova</button>':'',piede:aLnk('logout','Esci')});
  if(S.phase==='recovery')return authPage({cuore:aIco('chiave'),tit:'Nuova password',sub:'Scegli una password di almeno 12 caratteri.',
    corpo:`<form id="fRecover"><label class="field">Nuova password<input id="pw" type="password" autocomplete="new-password" minlength="12" required></label>${err}<button class="btn pri full">Salva password</button></form>`});
  if(S.phase==='mfa')return authPage({cuore:`<small>Codice</small>${puntiHtml(0)}<span>6 cifre</span>`,tit:'Codice di verifica',sub:"Apri l'app di autenticazione e inserisci il codice a 6 cifre.",
    corpo:`<form id="fMfa">${codInput}${err}<button class="btn pri full">Verifica</button></form>`,piede:aLnk('logout','Esci e usa un altro account')});
  if(S.phase==='enroll'){const e=S.enroll;return authPage({cuore:`<small>Codice</small>${puntiHtml(0)}<span>6 cifre</span>`,tit:'Attiva il secondo fattore',
    corpo:`<ol class="steps"><li>Installa un'app di autenticazione (Google Authenticator, Microsoft Authenticator, 1Password…).</li><li>Aggiungi un account scansionando il codice QR, oppure copia la chiave.</li><li>Inserisci qui il codice a 6 cifre che compare.</li></ol>
    ${e?`<img class="qr" src="${esc(e.qr)}" alt="Codice QR per l'app di autenticazione"><p>Chiave manuale:</p><div class="secret">${esc(e.secret)}</div>
    <div class="btns"><button class="btn sm" data-auth="copysecret">Copia chiave</button><a class="btn sm" href="${esc(e.uri)}">Apri nell'app</a></div>
    <form id="fEnroll">${codInput}${err}<button class="btn pri full">Attiva e accedi</button></form>`:'<p>Preparo il codice…</p>'}`,piede:aLnk('logout','Esci')})}
  const reg=a.mode==='signup',fg=a.mode==='forgot';
  return authPage({cuore:aIco('lucchetto'),tit:reg?'Crea il tuo account':fg?'Recupera la password':'Bentornato',
   sub:reg?'Un solo account: dopo la creazione le registrazioni si chiudono. Servirà anche un codice dal telefono.':fg?'Ti mandiamo un link per scegliere una nuova password.':'Accedi con email, password e codice dal telefono.',
   corpo:`<form id="fLogin"><label class="field">Email<input id="em" type="email" autocomplete="username" required value="${esc(a.email||'')}"></label>
   ${fg?'':`<label class="field">Password<input id="pw" type="password" autocomplete="${reg?'new-password':'current-password'}" ${reg?'minlength="12"':''} required></label>`}
   ${a.msg?`<p class="ok">${esc(a.msg)}</p>`:''}${err}
   <button class="btn pri full">${reg?'Crea account':fg?'Invia il link':'Accedi'}</button></form>`,
   piede:a.mode==='login'?aLnk('forgot','Password dimenticata?')+aLnk('signup',"Primo accesso? Crea l'account"):aLnk('login',"Torna all'accesso")})}
const redirect=()=>location.origin+location.pathname;
async function onAuthSubmit(id){const a=S.auth;a.err='';a.msg='';const btn=main.querySelector('form button');if(btn)btn.disabled=true;
  try{
  if(id==='fLogin'){const email=document.getElementById('em').value.trim();a.email=email;
    if(a.mode==='forgot'){const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:redirect()});if(error)throw error;a.msg='Se l\'email è corretta, riceverai un link a breve.'}
    else if(a.mode==='signup'){const pw=document.getElementById('pw').value;if(pw.length<12)throw new Error('La password deve avere almeno 12 caratteri.');
      const {data,error}=await sb.auth.signUp({email,password:pw,options:{emailRedirectTo:redirect()}});if(error)throw error;
      if(data.session){await route();return}a.mode='login';a.msg='Ti ho inviato una email di conferma: aprila, poi torna qui e accedi.'}
    else{const pw=document.getElementById('pw').value;const {error}=await sb.auth.signInWithPassword({email,password:pw});if(error)throw error;touch();await route();return}}
  else if(id==='fMfa'||id==='fEnroll'){const code=document.getElementById('code').value.replace(/\D/g,'');
    if(code.length!==6)throw new Error('Il codice ha 6 cifre.');
    let ids;if(id==='fEnroll')ids=[S.enroll.id];else{const {data}=await sb.auth.mfa.listFactors();ids=(data?.totp||[]).filter(f=>f.status==='verified').map(f=>f.id)}
    if(!ids.length)throw new Error('Nessun dispositivo configurato.');
    /* con più dispositivi 2FA il codice può appartenere a uno qualsiasi: li provo tutti */
    let last=null;for(const factorId of ids){const {error}=await sb.auth.mfa.challengeAndVerify({factorId,code});if(!error){S.enroll=null;await route();return}last=error;if(/rate limit|too many/i.test(error.message||''))break}
    throw last}
  else if(id==='fRecover'){const pw=document.getElementById('pw').value;if(pw.length<12)throw new Error('Almeno 12 caratteri.');const {error}=await sb.auth.updateUser({password:pw});if(error)throw error;S.recovery=false;toast('Password aggiornata');S.phase='boot';await route();return}
  }catch(e){a.err=authErr(e)}
  draw()}
function authErr(e){const m=(e&&e.message)||'';
  if(/Invalid login/i.test(m))return 'Email o password non corretti.';
  if(/Email not confirmed/i.test(m))return 'Conferma prima l\'email dal link che ti è arrivato.';
  if(/Registrazioni chiuse|Database error saving new user/i.test(m))return 'Registrazioni chiuse: esiste già un account.';
  if(/Invalid TOTP|invalid.*code|expired/i.test(m))return 'Codice non valido o scaduto: riprova con quello nuovo.';
  if(/rate limit|too many/i.test(m))return 'Troppi tentativi: attendi qualche minuto.';
  return m||'Errore imprevisto.'}

/* ================= viste ================= */
/* memo: i calcoli pesanti si fanno una volta per disegno (e per ciclo di aggiornamento) */
const memo=(k,f)=>{const M=S.memo||(S.memo={});return k in M?M[k]:(M[k]=f())};
function draw(){S.memo={};if(LIS.cur&&!(S.les&&S.view in EDU_VIEW))lisStop(true);
  const app=S.phase==='app';
  if(rec&&!(app&&S.view==='home'))micStop();
  document.getElementById('nav').hidden=!app;
  if(app&&S.view!=='home')Jar.smonta();if(!app||S.view!=='home')S.chiedi=S.scrivi=false
  if(!app){main.innerHTML=authView();Jar.monta();return}
  const a=document.activeElement;if(a&&main.contains(a)&&/INPUT|SELECT/.test(a.tagName)){if(!a.dataset.wait){a.dataset.wait='1';a.addEventListener('blur',()=>{delete a.dataset.wait;draw()},{once:true})}return}
  const ar0=areaOf(S.view);document.body.dataset.area=S.view==='home'||S.view==='punto'?'home':ar0==='home'?'set':ar0;
  /* stessa schermata ridisegnata (una spunta, un salvataggio): si resta dove si era. Chi vuole l'inizio pagina chiama scrollTo dopo.
     I riquadri fuori schermo, appena ridisegnati, valgono 320 px finti: la pagina si accorcia e Safari risale. Per due fotogrammi si misurano davvero */
  const y=S.lastView===S.view?scrollY:0;
  if(S.lastView!==S.view){S.ans=null;document.body.classList.remove('fab-off');main.dataset.enter='1';clearTimeout(S.enterT);S.enterT=setTimeout(()=>{delete main.dataset.enter},1100);S.lastView=S.view;}
  if(main.dataset.enter==='1'){let n=0;for(const el of main.querySelectorAll('.rise')){if(n>=8){el.classList.remove('rise')}n++}}
  let html=V[S.view]();const say=!html.includes('data-hub=')&&areaOf(S.view)!=='cre'&&AREA_SAY[S.view]&&AREA_SAY[S.view]();if(say)html=html.replace('</header>',`</header><p class="asay rise" id="asay">${esc(say)}</p>`);if(y)main.classList.add('misura');const jy=document.getElementById('jar')?.scrollTop||0;main.innerHTML=subtabsHtml()+html;
  {const si=main.querySelector('.subtabs .st-in'),on=si&&si.querySelector('.on');if(on&&si.scrollWidth>si.clientWidth)si.scrollLeft=Math.max(0,on.offsetLeft-si.offsetLeft-(si.clientWidth-on.offsetWidth)/2)}
  document.getElementById('nav').innerHTML=navHtml();if(S.view==='home'){document.getElementById('jar').scrollTop=jy;Jar.monta()}
  if(y){if(Math.abs(scrollY-y)>1)window.scrollTo(0,y);const n=S.misN=(S.misN||0)+1;requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(n===S.misN)main.classList.remove('misura')})))}else main.classList.remove('misura');
  if(S.quiet)main.classList.add('quiet');else main.classList.remove('quiet');clearTimeout(S.sigT);S.sigT=setTimeout(()=>{try{S.liveSig=liveSig();S.liveView=S.view}catch(e){}},1200)
}
const monthNav=k=>`<header class="top"><button class="ib" data-act="prev" aria-label="Mese precedente">‹</button><h1><span class="kick">${k}</span>${mLabel(S.ym)}</h1><button class="ib" data-act="next" aria-label="Mese successivo" ${S.ym>=curYm()?'disabled':''}>›</button></header>`;
const initials=s=>esc((s||'?').trim().slice(0,2));
function txRow(t,signed){const c=catById(t.cat);const inc=t.type==='inc';
  if(isGiro(t)){const p=giroPair(t),o=p.find(x=>x.type==='exp'),i=p.find(x=>x.type==='inc');
    const route=o&&i?esc(accName(o.acc))+' → '+esc(accName(i.acc)):(inc?'verso ':'da ')+esc(accName(t.acc));
    return `<button class="tx" data-act="edit" data-id="${esc(t.id)}"><span class="ic" style="background:${c.color}">⇄</span>
    <span><span class="t1">${esc(t.note||'Giroconto')}</span><span class="t2">${route}</span></span>
    <span class="am num">${signed?(inc?'+':'−'):'⇄ '}${eur(t.amount)}</span></button>`}
  return `<button class="tx" data-act="edit" data-id="${esc(t.id)}"><span class="ic" style="background:${c.color}">${initials(c.name)}</span>
  <span><span class="t1">${esc(t.note||c.name)}</span><span class="t2">${esc(t.note?c.name+' · ':'')}${esc(accName(t.acc))}${t.rec?'<span class="tag">ricorrente</span>':''}${t.avoid?'<span class="tag">evitabile</span>':''}${(S.settings.detr||[]).includes(t.id)?'<span class="tag">730</span>':''}</span></span>
  <span class="am num ${inc?'inc':''}">${inc?'+':'−'}${eur(t.amount)}</span></button>`}
function balancesBody(){const B=balances();const isCur=S.ym===curYm();
  if(!B.list.some(x=>x.b!==null))return `<p style="margin:0 0 12px;font-size:15px">Inserisci il saldo reale di ogni conto: da lì l'app lo aggiorna a ogni spesa, entrata o giroconto.</p><div class="btns">${B.list.map(({a})=>`<button class="btn sm" data-act="form" data-k="acc" data-id="${esc(a.id)}">${esc(a.name)}</button>`).join('')}</div>`;
  const fc=isCur?monthForecast(B.total):null;
  return `<p style="margin:0;font:600 30px/1.1 Fraunces,Georgia,serif;${B.total<0?'color:var(--bad)':''}" class="num">${eur(B.total)}</p>
   <p class="note" style="margin:2px 0 10px">Totale dei conti inclusi${fc?` · previsione a fine mese <b class="num" style="${fc.value<0?'color:var(--bad)':'color:var(--ink)'}">${eur(fc.value)}</b>`:''}</p>
   ${B.list.map(({a,b})=>`<button class="tx" data-act="acct" data-id="${esc(a.id)}"><span class="ic" style="background:var(--olive)">${initials(a.name)}</span><span><span class="t1">${esc(a.name)}</span><span class="t2">${esc(KINDS[kindOf(a)])}${a.incl===false?' · escluso dal totale':''}${ccLine(a)}</span></span><span class="am num" style="${b!==null&&b<0&&kindOf(a)!=='credito'?'color:var(--bad)':''}">${b===null?'<span class="tag">imposta saldo</span>':eur(b)}</span></button>${ccBar(a)}`).join('')}`}
function ccLine(a){const c=ccInfo(a);if(!c)return kindOf(a)==='credito'&&!a.payFrom?' · <b>collega il conto di addebito</b>':'';
  return (c.closed?` · <b>${eur(c.closed.amount)}</b> il ${esc(shortDate(c.closed.debit))}`:'')+(c.running?` · in corso ${eur(c.running)} (addebito ${esc(shortDate(c.runDebit))})`:'')}
function ccBar(a){const c=ccInfo(a);if(!c||!c.limit)return '';const p=Math.min(100,Math.round(c.used/c.limit*100));return `<div class="ccbar ${p>=90?'over':p>=75?'warn':''}" aria-label="Plafond usato ${p}%"><i style="width:${p}%"></i><span>Plafond ${eur0(c.used)} di ${eur0(c.limit)}</span></div>`}
const offlineBanner=()=>S.offline?`<div class="alert info"><span><b>Offline</b>: stai vedendo i dati salvati sul telefono${S.snapAt?' ('+new Date(S.snapAt).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+')':''}. Le spese che registri partono appena torna la connessione${getQ().length?' · in attesa: '+getQ().length:''}.</span></div>`:S.held?`<div class="alert"><span><b>${S.held===1?'1 modifica non è':S.held+' modifiche non sono'} ancora sul server</b>: ${S.held===1?'è salvata':'sono salvate'} su questo telefono. Atlas riprova da solo a ogni apertura.</span></div>`:'';
function barCls(sp,b){const p=b?sp/b:0;return b&&p>=1?'over':b&&p>=.8?'warn':''}
function donut(st){const parts=cats('exp').map(c=>({c,v:st.byCat[c.id]||0})).filter(x=>x.v).sort((a,b)=>b.v-a.v);
  if(!parts.length)return '<p class="empty">Nessuna uscita in questo mese.</p>';
  const R=60,C=2*Math.PI*R;let off=0;const segs=parts.map(({c,v})=>{const L=v/st.exp*C;const s=`<circle r="${R}" cx="75" cy="75" fill="none" stroke="${c.color}" stroke-width="20" stroke-dasharray="${Math.max(0,L-2).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"/>`;off+=L;return s}).join('');
  return `<div class="donutwrap"><div class="donut"><svg viewBox="0 0 150 150"><circle r="${R}" cx="75" cy="75" fill="none" stroke="var(--soft)" stroke-width="20"/>${segs}</svg><div class="c"><b class="num">${eur0(st.exp)}</b><span>uscite</span></div></div>
   <div class="leg"><span class="leg-h">Tocca una voce per vedere i movimenti</span></div></div>
   <div class="dcats">${parts.map(({c,v})=>{return `<button class="dcat" data-act="dcat" data-v="${c.id}"><span class="dot" style="background:${c.color}"></span><span class="dn">${esc(c.name)}</span><b class="num">${eur0(v)}</b><em class="num">${pct(v,st.exp)}%</em><i class="bar"><s style="width:${Math.max(2,pct(v,parts[0].v))}%;background:${c.color}"></s></i></button>`}).join('')}</div>`}

const fold=(key,title,body,def)=>{const open=(ls.get('fold.'+key)??(def?'1':'0'))==='1';return `<details class="panel fold" data-fold="${key}" ${open?'open':''}><summary><h2>${title}</h2></summary><div class="fb">${body}</div></details>`};
const linkUses=id=>{if(!id)return 0;let n=S.settings.emergencyAcc===id?1:0;for(const g of S.settings.goals)if(g.acc===id)n++;return n};
const dupNote=id=>linkUses(id)>1?` <b style="color:var(--warn)">· conto usato anche altrove: i soldi sono contati due volte</b>`:'';
const finBackNav=title=>backNav(S.finBack?AREAS[areaOf(S.finBack)].name:'Altro',title,S.finBack||'altro');
const backNav=(kick,title,to='altro')=>`<header class="top"><button class="ib" data-go="${to}" aria-label="${to==='altro'?'Torna ad Altro':'Indietro'}">‹</button><h1><span class="kick">${kick}</span>${title}</h1><span style="width:44px"></span></header>`;

/* ================= V4.1 · Atlas: macroaree ================= */
const AREAS={
  fin:{name:'Finanze',tabs:[['oggi','Riepilogo','sun'],['movimenti','Movimenti','list'],['piano','Piano','gauge'],['consulente','Consulente','bars']]},
  ag:{name:'Agenda',tabs:[['agenda','Giornata','sun'],['agcal','Calendario','cal'],['agtodo','Attività','check']]},
  casa:{name:'Casa',tabs:[['casa','Stato','house'],['cman','Interventi','wrench'],['cute','Utenze','bolt'],['cdom','Domotica','spark']]},
  cre:{name:'Crescita',tabs:[['crescita','Oggi','orbit'],['coach','Coach','fit'],['salute','Salute','heart'],['pianoforte','Piano','music'],['chitarra','Chitarra','music'],['inglese','Inglese','book']]}};
const NI={eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',fit:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',music:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',book:'<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v16H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M4 20.5A1.5 1.5 0 0 0 5.5 22H20v-3"/>',vol:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',orbit:'<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"/>',coin:'<circle cx="12" cy="12" r="9"/><path d="M15 9.2A3.6 3.6 0 0 0 9 12a3.6 3.6 0 0 0 6 2.8M7.5 11h5M7.5 13.2h5"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  check:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',house:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3.5 17.3a1.8 1.8 0 0 0 2.5 2.5l5.8-5.8a4 4 0 0 0 5.2-5.4l-2.4 2.4-2.2-.6-.6-2.2z"/>',bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  spark:'<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  list:'<path d="M4 6h16M4 12h16M4 18h10"/>',gauge:'<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>',bars:'<path d="M5 20V11M12 20V5M19 20v-6"/>',
  dots:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',box:'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',plug:'<path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5"/>',
  thermo:'<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',cam:'<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 11l5-3v8l-5-3"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  speaker:'<rect x="6" y="3" width="12" height="18" rx="3"/><circle cx="12" cy="14" r="3"/><circle cx="12" cy="7.5" r="1"/>',sensor:'<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
  drop:'<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/>',flame:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.5 3 2.5 3-1-3 0-6 0-8z"/>',
  wifi:'<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  play:'<path d="M7 4.5v15l13-7.5z"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'};
const ico=(k,cls)=>`<svg class="${cls||''}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${NI[k]||''}</svg>`;
function areaOf(v){for(const [k,a] of Object.entries(AREAS))if(a.tabs.some(t=>t[0]===v))return k;if(v==='cinv')return 'casa';if(v==='teoria')return 'cre';return 'home'}
const SET_VIEWS=['altro','xauto','opportunita','xconti','xver','xric','xcat','xdati','xsic','xprom','xvoce'];
function navHtml(){const ar=areaOf(S.view),cur=SET_VIEWS.includes(S.view)?'set':S.view==='home'?'home':ar;S.lastTab=S.lastTab||{};if(AREAS[ar]&&S.view!=='home')S.lastTab[ar]=S.view;
  const it=[['home','home','Home','orbit'],['fin',S.lastTab.fin||'oggi','Finanze','coin'],['ag',S.lastTab.ag||'agenda','Agenda','cal'],null,['casa',S.lastTab.casa||'casa','Casa','house'],['cre',S.lastTab.cre||'crescita','Crescita','fit'],['set','altro','Altro','dots']];
  return it.map(x=>x?`<button data-go="${x[1]}" class="${x[0]===cur?'on':''}"${x[0]===cur?' aria-current="page"':''}>${ico(x[3])}${x[2]}</button>`:`<button class="navplus" id="fab" data-plus="1" aria-label="${plusLabel()}"><span>+</span></button>`).join('')}
function plusLabel(){const ar=areaOf(S.view);if(ar==='cre')return S.view==='coach'||S.view==='crescita'?'Inizia allenamento':S.view==='salute'?'Aggiorna da Apple Watch':'Apri la prossima lezione';return ar==='ag'?(S.view==='agtodo'?'Nuova attività':'Nuovo impegno'):ar==='casa'?(S.view==='cdom'?'Nuovo dispositivo':S.view==='cinv'?'Nuovo oggetto':S.view==='cute'&&itemsOf('util').length?'Nuova bolletta':S.view==='cute'?'Nuova utenza':'Nuova manutenzione'):ar==='fin'?'Nuovo movimento':'Aggiungi'}
/* linguette dell'area, in alto */
function subtabsHtml(){const ar=areaOf(S.view);if(!AREAS[ar]||S.view==='cinv')return '';const nm=userName();return `<div class="subtabs" role="navigation" aria-label="${AREAS[ar].name}"><span class="st-in${AREAS[ar].tabs.length>5?' many':''}">${AREAS[ar].tabs.map(([v,l])=>`<button data-go="${v}" class="${v===S.view?'on':''}"${v===S.view?' aria-current="page"':''}>${l}</button>`).join('')}</span><button class="st-av" data-go="altro" aria-label="Altro e impostazioni">${esc((nm||'A')[0].toUpperCase())}</button></div>`}
const daysTo=d=>Math.round((new Date(d+'T12:00:00')-new Date(todayStr()+'T12:00:00'))/864e5);
const inDays=n=>n<0?(n===-1?'da ieri':'da '+(-n)+' giorni'):n===0?'oggi':n===1?'domani':'tra '+n+' giorni';
const itemsOf=k=>[...S.items.values()].filter(i=>i._k===k);
const addMonths=(d,n)=>{const [y,m,dd]=d.split('-').map(Number);const ym=addM(y+'-'+pad(m),n);return ym+'-'+pad(Math.min(dd,dim(ym)))};
const shortDate=d=>{if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d/.test(d))return '';const n=daysTo(d);if(n===0)return 'oggi';if(n===1)return 'domani';if(n===-1)return 'ieri';return new Date(d+'T12:00:00').toLocaleDateString('it-IT',d.slice(0,4)===todayStr().slice(0,4)?{day:'numeric',month:'short'}:{day:'numeric',month:'short',year:'numeric'})};
const longDay=d=>cap(new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'}));

/* ---------- panoramiche d'area stile Atlas (Finanze, Agenda, Casa) ----------
   Stesso disegno della Crescita: un nucleo con un arco per indicatore, un nodo per arco che porta alla scheda,
   il brief dell'area (toccando l'altoparlante lo legge). Ogni arco è «più pieno = meglio». */
const HUB_R=[98,86,74,62,50];
function hubHtml(o){const nodes=o.nodes.filter(Boolean);
  return `<section class="crehero hub${o.mini?' mini-hub':''} rise" style="--i:0" data-hub="${o.area}"><div class="crecore"><div class="hx-glow"></div><div class="hx-ring r1"></div><div class="hx-ring r2"></div><div class="hx-ring r3"></div>
    <svg class="hx-arcs" viewBox="0 0 220 220" aria-hidden="true"><circle class="ticks" cx="110" cy="110" r="108"/>${nodes.map((n,i)=>creArc(HUB_R[i],n.frac,n.col,150+i*140)).join('')}</svg>
    <div class="crec${String(o.big).length>5?' long':''}"><b class="num">${o.big}${o.small?`<small>${o.small}</small>`:''}</b><span>${esc(o.label)}</span></div></div>
   <div class="crenodes">${nodes.map((n,i)=>`<button class="cnode" data-go="${n.go}"${n.sec?` data-sec="${n.sec}"`:''} style="--cc:${n.col};--d:${400+i*90}ms" aria-label="${esc(n.label+': '+n.val+(n.aria?', '+n.aria:''))}"><i>${ico(n.ic)}</i><span>${esc(n.label)}</span><em class="num">${esc(n.val)}</em></button>`).join('')}</div>
   ${o.say?`<div class="hubsay"><p class="cresay">${esc(o.say)}</p><button class="ib sm" data-act="hubspeak" aria-label="Ascolta il brief">${ico('vol')}</button></div>`:''}</section>`}
const clamp01=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));

/* Finanze: quanto puoi spendere oggi al centro */
function finHub(st,tb,TAok,day,D){const left=tb-st.budExp,A=analyze(),em=A.emMonths,sp=spendToday();
  return hubHtml({area:'fin',mini:true,big:sp!==null?eur0(sp):'—',label:sp!==null?'puoi spendere oggi':'da configurare',nodes:[
    tb?{go:'piano',label:'Budget',ic:'gauge',col:'#7FCF9F',frac:clamp01(left/tb),val:Math.round(clamp01(left/tb)*100)+'%',aria:'del budget ancora libero'}:{go:'piano',label:'Budget',ic:'gauge',col:'#7FCF9F',frac:0,val:'imposta'},
    {go:'piano',sec:'pemer',label:'Fondo',ic:'coin',col:'#D9B77C',frac:clamp01((em||0)/6),val:em==null?'—':fmt1(Math.min(em,99))+' mesi',aria:'mesi di spese essenziali coperti, obiettivo 6'},
    {go:'consulente',label:'Salute',ic:'bars',col:'#8FC7B5',frac:clamp01(A.score/100),val:A.score+'/100'}]})}

/* Agenda di oggi: quello che resta della giornata al centro */
function agHub(d){const t=todayStr(),plan=dayPlan(d),left=plan.filter(x=>!x.past).length,tdone=itemsOf('task').filter(x=>x.done&&x.doneAt===t).length,tdue=openTasks().filter(x=>x.due&&x.due<=t).length,
    cal=calEntries().length,pend=calPending().length;
  let free=0;for(let i=1;i<=7;i++)if(!dayEvents(addDays(t,i)).some(e=>e.time&&evEnd(e)>'18:00'))free++;
  return hubHtml({area:'ag',mini:true,big:String(left),small:plan.length?'/'+plan.length:'',label:left?'ancora oggi':plan.length?'giornata chiusa':'giornata libera',nodes:[
    {go:'agtodo',label:'Attività',ic:'check',col:'#8FADDE',frac:tdone+tdue?tdone/(tdone+tdue):1,val:tdone+tdue?tdone+'/'+(tdone+tdue):'ok',aria:'attività di oggi completate'},
    {go:'agcal',label:'Sere libere',ic:'sun',col:'#E8A065',frac:free/7,val:free+'/7',aria:'sere senza impegni nei prossimi 7 giorni'},
    {go:'agenda',sec:'agics',label:'iPhone',ic:'spark',col:'#9FD0E0',frac:cal?1-pend/cal:1,val:pend?'+'+pend:'in pari',aria:pend?'voci da aggiungere al calendario del telefono':'calendario del telefono aggiornato'}]})}

/* Casa: le cose che richiedono attenzione al centro */
function casaHub(n,lbl){const cm=itemsOf('maint').filter(m=>m.last),mok=cm.filter(m=>maintState(m).n>=0).length,open=billsOpen(),late=open.filter(b=>b.pay!=='rid'&&daysTo(b.due)<0).length,
    ut=itemsOf('util'),rd=ut.filter(u=>{const r=(u.readings||[]).map(x=>x.d).sort().pop();return r&&-daysTo(r)<=utilCycle(u)*31}).length;
  return hubHtml({area:'casa',mini:true,big:String(n),label:lbl,nodes:[
    {go:'cman',label:'Interventi',ic:'wrench',col:'#E8A065',frac:cm.length?mok/cm.length:1,val:cm.length?mok+'/'+cm.length:'—',aria:'manutenzioni in regola'},
    {go:'cute',label:'Bollette',ic:'coin',col:'#E58A9A',frac:open.length?1-late/open.length:1,val:open.length?(late?late+' scad.':open.length+' aperte'):'pagate',aria:'bollette aperte non scadute'},
    ut.length?{go:'cute',label:'Letture',ic:'bolt',col:'#D9B77C',frac:rd/ut.length,val:rd+'/'+ut.length,aria:'contatori letti nel ciclo in corso'}:{go:'cute',label:'Letture',ic:'bolt',col:'#D9B77C',frac:0,val:'aggiungi',aria:'nessuna utenza: aggiungine una'}]})}
/* ---------- Agenda ---------- */
const EVCAT={personale:['Personale','var(--a-ag)'],lavoro:['Lavoro','#7A6A9A'],famiglia:['Famiglia','var(--a-casa)'],salute:['Salute','#3F8A7A'],crescita:['Crescita','#B58BD6'],altro:['Altro','var(--muted)']};
function occursOn(e,d){if(d<e.date)return false;if(e.until&&d>e.until)return false;if((e.skip||[]).includes(d))return false;if(d===e.date)return true;const r=e.rep||'none';
  if(r==='daily')return true;if(r==='weekly')return Math.round((new Date(d+'T12:00:00')-new Date(e.date+'T12:00:00'))/864e5)%7===0;
  if(r==='monthly'){const dd=Number(e.date.slice(8));return Number(d.slice(8))===Math.min(dd,dim(d.slice(0,7)))}
  if(r==='yearly')return d.slice(5)===e.date.slice(5)||(e.date.slice(5)==='02-29'&&d.slice(5)==='02-28'&&dim(d.slice(0,7))===28);return false}
const dayEvents=d=>itemsOf('ev').filter(e=>occursOn(e,d)).sort((a,b)=>(a.time||'00:00').localeCompare(b.time||'00:00'));
const openTasks=()=>itemsOf('task').filter(t=>!t.done);
/* un'attività nata da una manutenzione («Metti per sabato») la chiude quando la spunti: restituisce le voci da salvare */
function taskClose(t){const m=!t.done&&t.mref&&getItem(t.mref),d=todayStr();
  return [{...t,done:!t.done,doneAt:t.done?'':d},...(m?[{...m,last:d,hist:[...(m.hist||[]).filter(h=>h.d!==d),{d}].slice(-30)}]:[])]}
const maintTask=id=>openTasks().some(x=>x.mref===id);
const taskRank=t=>(t.due?(t.due<todayStr()?0:t.due===todayStr()?1:2):3)*10-(t.prio||0);
const nowHM=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
function taskRow(t){const od=t.due&&t.due<todayStr()&&!t.done,
    sub=[t.done?(t.doneAt?'Fatta '+shortDate(t.doneAt):''):od?'Scaduta '+shortDate(t.due):t.due&&t.due>todayStr()?'Entro '+shortDate(t.due):'',t.area==='casa'?'Casa':t.area==='fin'?'Finanze':''].filter(Boolean).join(' · ');
  return `<div class="task${t.done?' done':''}${od?' late':''}"><button class="tchk" data-act="tdone" data-v="${t.id}" aria-label="${t.done?'Segna da fare':'Segna fatta'}" aria-pressed="${!!t.done}">${ico('check')}</button>
   <button class="ttx" data-act="form" data-k="task" data-id="${t.id}"><b>${t.prio?'<span class="prio">!</span> ':''}${esc(t.title)}</b>${sub?`<span>${sub}</span>`:''}</button></div>`}
function agDayNav(d){return `<header class="top"><button class="ib" data-act="agday" data-v="${addDays(d,-1)}" aria-label="Giorno precedente">‹</button><h1><span class="kick">Agenda</span>${d===todayStr()?'Oggi':d===addDays(todayStr(),1)?'Domani':cap(new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric'}))}</h1><button class="ib" data-act="agday" data-v="${addDays(d,1)}" aria-label="Giorno successivo">›</button></header>`}
function upcomingDue(days){const out=[];
  for(const x of S.settings.deadlines||[]){const n=daysTo(x.date);if(n<=days)out.push({d:x.date,t:x.name+(x.amount?' · '+eur0(x.amount):''),a:x.area==='casa'?'casa':'fin',go:x.area==='casa'?'casa':'piano'})}
  for(const m of itemsOf('maint')){const nd=maintNext(m),n=daysTo(nd);if(n<=days)out.push({d:nd,t:m.name,a:'casa',go:'cman'})}
  for(const b of itemsOf('bill')){if(b.paid||daysTo(b.due)>days)continue;out.push({d:b.due,t:'Bolletta '+billName(b)+' · '+eur(b.amount),a:'casa',go:'cute'})}
  return out.sort((a,b)=>a.d.localeCompare(b.d))}

/* ---------- Casa ---------- */
const MAINT_PRESETS=[
  ['caldaia','Caldaia: manutenzione','flame',12,'Obbligatoria secondo il libretto d\'impianto; di solito ogni anno.'],
  ['fumi','Caldaia: controllo fumi (bollino)','flame',24,'La frequenza dipende da Regione e potenza: verifica sul libretto.'],
  ['clima-filtri','Condizionatori: pulizia filtri','wrench',6,'Prima dell\'estate e prima dell\'inverno.'],
  ['clima-san','Condizionatori: sanificazione e controllo','wrench',24,''],
  ['fumo','Rilevatori fumo/gas: test e batterie','sensor',12,'Premi il tasto di prova; cambia le batterie una volta l\'anno.'],
  ['salvavita','Salvavita: prova del tasto "T"','bolt',6,'Se non scatta, chiama un elettricista.'],
  ['lavatrice','Lavatrice: filtro e lavaggio a vuoto caldo','drop',3,''],
  ['lavastoviglie','Lavastoviglie: pulizia filtro','drop',1,''],
  ['frigo','Frigorifero: guarnizioni e griglia posteriore','wrench',6,''],
  ['cappa','Cappa: lavaggio filtri antigrasso','wrench',3,'Filtri al carbone: sostituzione ogni 6-12 mesi.'],
  ['aeratori','Rubinetti: aeratori e calcare','drop',6,''],
  ['scarichi','Scarichi: pulizia sifoni','drop',3,''],
  ['addolcitore','Depuratore / addolcitore: filtri','drop',6,''],
  ['infissi','Infissi: guarnizioni e binari','house',12,''],
  ['grondaie','Grondaie e pluviali','house',12,'Meglio in autunno, dopo la caduta delle foglie.'],
  ['camino','Camino / stufa: pulizia canna fumaria','flame',12,'Solo se presente.']];
const UTIL_KINDS={luce:['Luce','bulb','kWh'],gas:['Gas','flame','Smc'],acqua:['Acqua','drop','m³'],internet:['Internet','wifi',''],altro:['Altro','plug','']};
const DEV_TYPES={luce:['Luce','bulb'],presa:['Presa','plug'],clima:['Clima / termostato','thermo'],sensore:['Sensore','sensor'],camera:['Videocamera','cam'],serratura:['Serratura','lock'],altoparlante:['Echo / altoparlante','speaker'],altro:['Altro','spark']};
const maintNext=m=>m.last?addMonths(m.last,m.every||12):todayStr();
const maintState=m=>{const n=daysTo(maintNext(m));return {n,tone:!m.last?'info':n<0?'bad':n<=14?'warn':'ok'}};
const warrantyEnd=i=>i.bought?addMonths(i.bought,i.warrantyM||24):null;
const devBatNext=d=>d.battery&&d.batLast?addMonths(d.batLast,d.batEvery||12):null;
function utilStats(u){const r=(u.readings||[]).slice().sort((a,b)=>a.d.localeCompare(b.d));if(r.length<2)return {r,last:r[r.length-1]||null};
  const per=[];for(let i=1;i<r.length;i++){const days=Math.max(1,daysTo(r[i].d)-daysTo(r[i-1].d)),q=r[i].v-r[i-1].v;per.push({d:r[i].d,day:q/days})}
  const cur=per[per.length-1],prev=per[per.length-2];return {r,last:r[r.length-1],per:per.slice(-6),avg:cur.day,month:cur.day*30,trend:prev&&prev.day>0?Math.round((cur.day/prev.day-1)*100):null}}
const fmtQ=(n,dec)=>n===null||n===undefined||!isFinite(n)?'—':n.toLocaleString('it-IT',{maximumFractionDigits:dec===undefined?1:dec});
function catSpend12(cat){if(!cat)return null;const from=addM(curYm(),-11);let s=0,months=new Set();for(const t of S.tx.values()){if(t.cat!==cat||t.type!=='exp'||t.date.slice(0,7)<from)continue;s+=t.amount;months.add(t.date.slice(0,7))}return {tot:s,avg:months.size?Math.round(s/Math.max(1,Math.min(12,ymDiff(from,curYm())+1))):0,n:months.size}}

/* ---------- casa: bollette, pagamenti e costi ----------
   Una bolletta è un pagamento con importo, scadenza, periodo e consumo fatturato.
   Pagata → diventa un movimento in Finanze (stessa categoria e conto): i numeri di Casa e Finanze coincidono.
   Non pagata → è già impegnata: «puoi spendere» la toglie finché non la paghi. */
const UTIL_CYCLE={luce:2,gas:2,acqua:3,internet:1,altro:1};
const utilCycle=u=>Number(u&&u.cycle)||UTIL_CYCLE[(u&&u.kind)||'altro']||1;
const billsOf=uid=>itemsOf('bill').filter(b=>b.uid===uid).sort((a,b)=>a.due.localeCompare(b.due));
const billsOpen=()=>itemsOf('bill').filter(b=>!b.paid).sort((a,b)=>a.due.localeCompare(b.due));
const billName=b=>{const u=b.uid&&getItem(b.uid);return u?u.name:(b.name||'Bolletta')};
const casaDl=()=>(S.settings.deadlines||[]).filter(x=>x.area==='casa').sort((a,b)=>a.date.localeCompare(b.date));
const defAcc=()=>{const a=(S.settings.accounts||[]).find(a=>kindOf(a)!=='risparmio'&&a.incl!==false)||(S.settings.accounts||[])[0];return a?a.id:null};
/* costo di un'utenza: media mensile su 12 mesi, costo effettivo per unità, stima della prossima */
function utilCost(u){const t=todayStr(),from=addDays(t,-365),bl=billsOf(u.id),yr=bl.filter(b=>b.due>=from&&b.due<=addDays(t,60)),cyc=utilCycle(u);
  const last=bl.filter(b=>b.due<=addDays(t,60)).pop()||null;if(!yr.length)return {n:0,last,cyc};
  const sum=yr.reduce((s,b)=>s+b.amount,0),withP=yr.filter(b=>b.from&&b.to&&b.to>b.from);
  let monthly;if(withP.length===yr.length){const days=withP.reduce((s,b)=>s+(daysTo(b.to)-daysTo(b.from)+1),0);monthly=sum/days*30.44}else monthly=sum/(yr.length*cyc);
  const q=yr.filter(b=>b.qty>0),unit=q.length?q.reduce((s,b)=>s+b.amount,0)/q.reduce((s,b)=>s+b.qty,0):null;
  const st=utilStats(u),trend=st.trend!=null&&Math.abs(st.trend)<=50?st.trend:0;
  const next=Math.round(monthly*cyc*(1+trend/100)),nextDue=last?addMonths(last.due,cyc):null;
  return {n:yr.length,sum,monthly:Math.round(monthly),unit,last,cyc,next,nextDue,trend}}
/* quanto costa la casa al mese, voce per voce */
function casaCosts(){const t=todayStr(),out=[];
  for(const u of itemsOf('util')){const c=utilCost(u);if(c.n)out.push({k:'u',n:u.name,m:c.monthly,src:`media di ${c.n} ${plur(c.n,'bolletta','bollette')} in 12 mesi`})}
  const other={};for(const b of itemsOf('bill')){if(b.uid||b.due<addDays(t,-365)||b.due>t)continue;(other[b.name||'Altro']=other[b.name||'Altro']||[]).push(b)}
  for(const [n,l] of Object.entries(other))out.push({k:'b',n,m:Math.round(l.reduce((s,b)=>s+b.amount,0)/12),src:'pagamenti degli ultimi 12 mesi'});
  for(const x of casaDl()){if(!x.amount)continue;const m=x.repeat==='monthly'?x.amount:x.repeat==='yearly'?x.amount/12:(Math.abs(daysTo(x.date))<=365?x.amount/12:0);if(m)out.push({k:'d',n:x.name,m:Math.round(m),src:x.repeat==='monthly'?'ogni mese':x.repeat==='yearly'?'una volta l\'anno, diviso per 12':'una tantum, diviso per 12'})}
  let mc=0;for(const m of itemsOf('maint'))for(const h of m.hist||[])if(h.c&&h.d>=addDays(t,-365))mc+=h.c;if(mc)out.push({k:'m',n:'Manutenzioni',m:Math.round(mc/12),src:'costi segnati negli ultimi 12 mesi'});
  out.sort((a,b)=>b.m-a.m);return {list:out,tot:out.reduce((s,x)=>s+x.m,0)}}
/* tutto quello che la casa chiede nei prossimi giorni, in un solo elenco */
function casaAgenda(days){const t=todayStr(),lim=addDays(t,days),out=[];
  for(const b of billsOpen()){if(b.due>lim)continue;const n=daysTo(b.due);out.push({d:b.due,n,k:'bill',tone:n<0?'bad':n<=3?'warn':'info',t:`${billName(b)}: ${eur(b.amount)}`,s:b.pay==='rid'?(n<=0?'Addebito previsto: confermi?':'Addebito automatico '+inDays(n)):(n<0?'Da pagare: scaduta '+inDays(n):'Da pagare '+inDays(n)),btn:[b.pay==='rid'&&n>0?'':'billpay',b.id,b.pay==='rid'?'Addebitata':'Pagata']})}
  for(const x of casaDl()){if(x.date>lim)continue;const n=daysTo(x.date);out.push({d:x.date,n,k:'dl',tone:n<0?'bad':n<=3?'warn':'info',t:x.name+(x.amount?': '+eur(x.amount):''),s:(n<0?'Scaduta ':'Scade ')+inDays(n),btn:[x.amount?'dlpaid':'dldone',x.id,x.amount?'Pagata':'Fatto']})}
  for(const m of itemsOf('maint')){if(!m.last||maintTask(m.id))continue;const nd=maintNext(m);if(nd>lim)continue;const n=daysTo(nd);out.push({d:nd,n,k:'maint',tone:n<0?'bad':n<=7?'warn':'info',t:m.name,s:n<0?'In ritardo di '+(-n)+' '+plur(-n,'giorno','giorni'):'Da fare '+inDays(n),btn:['mfatto',m.id,'Fatto']})}
  for(const u of itemsOf('util')){if(!u.unit||u.kind==='internet')continue;const st=utilStats(u),l=st.last;const nd=l?addDays(l.d,30):t;if(nd>lim)continue;const n=Math.max(0,daysTo(nd));out.push({d:l?nd:t,n,k:'read',tone:'info',t:`Lettura ${u.name.toLowerCase()}`,s:l?`Ultima: ${shortDate(l.d)}`:'Con due letture calcolo i consumi',btn:['reading',u.id,'+ Lettura']})}
  for(const k of openTasks().filter(x=>x.area==='casa')){if(k.due&&k.due>lim)continue;const n=k.due?daysTo(k.due):null;out.push({d:k.due||'9999',n:n??99,k:'task',tone:n!=null&&n<0?'bad':'info',t:k.title,s:k.due?(n<0?'In ritardo '+inDays(n):'Entro '+shortDate(k.due)):'Senza data',btn:['tdone',k.id,'Fatta']})}
  for(const d of itemsOf('dev')){const b=devBatNext(d);if(!b||b>lim)continue;const n=daysTo(b);out.push({d:b,n,k:'bat',tone:n<0?'bad':'warn',t:'Batterie: '+d.name,s:n<0?'Da cambiare da '+(-n)+' '+plur(-n,'giorno','giorni'):'Da cambiare '+inDays(n),btn:['batdone',d.id,'Cambiate']})}
  for(const i of itemsOf('inv')){const w=warrantyEnd(i);if(!w||w>lim||w<t)continue;const n=daysTo(w);out.push({d:w,n,k:'war',tone:'info',t:'Garanzia: '+i.name,s:'Finisce '+inDays(n)+': se qualcosa non va, fallo controllare ora',btn:['',i.id,'']})}
  return out.sort((a,b)=>a.d.localeCompare(b.d)||(a.tone==='bad'?-1:1))}
/* letture di una bolletta incollata (email o PDF copiato): importo, scadenza, periodo, consumo, domiciliazione */
function parseBill(txt){const s=String(txt||'').replace(/\s+/g,' '),o={};
  const num=x=>{x=x.replace(/\s/g,'');if(/,\d{1,2}$/.test(x))x=x.replace(/\./g,'').replace(',','.');else if(/\.\d{3}$/.test(x))x=x.replace(/\./g,'');return parseFloat(x)};
  const dt=x=>{const m=x.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);if(!m)return null;const y=m[3].length===2?'20'+m[3]:m[3];const d=`${y}-${pad(+m[2])}-${pad(+m[1])}`;return /^\d{4}-\d\d-\d\d$/.test(d)&&+m[2]<=12&&+m[1]<=31?d:null};
  let m=s.match(/(?:totale (?:da pagare|bolletta|fattura)|importo (?:da pagare|totale|bolletta)|da pagare)[^\d€]{0,40}(?:€|eur)?\s*(\d{1,3}(?:\.\d{3})*,\d{2}|\d+[.,]\d{2})/i)||s.match(/(?:€|eur)\s*(\d{1,3}(?:\.\d{3})*,\d{2}|\d+[.,]\d{2})/i)||s.match(/(\d{1,3}(?:\.\d{3})*,\d{2})\s*(?:€|euro)/i);
  if(m){const v=num(m[1]);if(v>0&&v<100000)o.amount=Math.round(v*100)}
  m=s.match(/(?:scadenza|scade il|entro il|da pagare entro|data di scadenza|pagare entro)[^\d]{0,25}(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})/i);if(m)o.due=dt(m[1]);
  m=s.match(/(?:periodo|dal)\D{0,25}(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})\s*(?:al|-|–)\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})/i);if(m){o.from=dt(m[1]);o.to=dt(m[2])}
  m=s.match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?\s*(kwh|smc|m3|m³|mc)\b/i);if(m){const v=num(m[1]+(m[2]?','+m[2]:''));if(v>0)o.qty=v}
  if(/domiciliat|addebito (?:diretto|su conto|in conto)|\bsdd\b|\brid\b/i.test(s))o.pay='rid';
  if(/stimat[oaei]/i.test(s)&&/lettur|consum/i.test(s))o.est=true;
  return o}
/* registra in Finanze il pagamento di una bolletta o di una scadenza della casa */
async function casaPay(kind,id,date){const t=date||todayStr();
  if(kind==='bill'){const b=getItem(id);if(!b||b.paid)return false;const u=b.uid&&getItem(b.uid),cat=(u&&u.cat)||b.cat||'casa',acc=(u&&u.acc)||defAcc();
    const same=(S.byM[t.slice(0,7)]||[]).concat(S.byM[addM(t.slice(0,7),-1)]||[]).find(x=>x.type==='exp'&&x.cat===cat&&Math.abs(x.amount-b.amount)<=100&&Math.abs(daysTo(x.date)-daysTo(t))<=10&&!itemsOf('bill').some(y=>y.txId===x.id));
    const tx=same||{id:nid(),date:t,amount:b.amount,type:'exp',cat,acc,note:'Bolletta '+billName(b)+(b.from&&b.to?' '+shortDate(b.from)+'–'+shortDate(b.to):''),avoid:false,rec:null,ts:Date.now()};
    if(!same&&!(await saveRows([tx],[])))return false;await saveItems([{...b,paid:t,txId:tx.id,txOwn:!same}]);
    toast(same?`Pagata: collegata al movimento già registrato del ${shortDate(same.date)}`:`Pagata: ${eur(b.amount)} registrati in Finanze`);return true}
  if(kind==='dl'){const x=(S.settings.deadlines||[]).find(y=>y.id===id);if(!x)return false;const nx=nextDate(x.date,x.repeat);
    if(x.amount){const tx={id:nid(),date:t,amount:x.amount,type:'exp',cat:x.cat||'casa',acc:defAcc(),note:x.name,avoid:false,rec:null,ts:Date.now()};if(!(await saveRows([tx],[])))return false}
    mutateSettings(st=>{const y=st.deadlines.find(z=>z.id===id);if(!y)return;if(nx)y.date=nx;else st.deadlines=st.deadlines.filter(z=>z.id!==id)});
    toast((x.amount?`Pagata: ${eur(x.amount)} in Finanze`:'Fatto')+(nx?' · prossima '+shortDate(nx):''));return true}}
/* voci ricorrenti di Finanze che duplicano le bollette seguite qui */
function casaDupRec(){const out=[];for(const u of itemsOf('util')){if(!billsOf(u.id).length)continue;const re=new RegExp('\\b('+[u.name,UTIL_KINDS[u.kind]?.[0]].filter(Boolean).map(x=>x.toLowerCase().replace(/[^a-zà-ù ]/g,'')).join('|')+'|bollett)','i');
  for(const r of S.settings.recurring||[])if(r.type!=='inc'&&re.test(r.desc||'')&&!out.some(x=>x.r.id===r.id))out.push({u,r})}return out}
const eur3=c=>(c/100).toLocaleString('it-IT',{minimumFractionDigits:3,maximumFractionDigits:3})+'\u00a0€';
function pagParts(){const t=todayStr(),open=billsOpen(),dl=casaDl().filter(x=>x.amount),items=[...open.map(b=>({d:b.due,b})),...dl.map(x=>({d:x.date,x}))].sort((a,b)=>a.d.localeCompare(b.d));
  const paid=itemsOf('bill').filter(b=>b.paid&&b.paid>=addDays(t,-365)).sort((a,b)=>b.paid.localeCompare(a.paid)),byM={};for(const b of paid)(byM[b.paid.slice(0,7)]=byM[b.paid.slice(0,7)]||[]).push(b);
  const toPay=open.reduce((s,b)=>s+b.amount,0)+dl.filter(x=>daysTo(x.date)<=30).reduce((s,x)=>s+x.amount,0);
  return {open:`<section class="panel rise ag-new" style="--i:0"><h2>Da pagare <small>${toPay?eur(toPay):'niente'}</small></h2>${items.map(x=>x.b?billRow(x.b):dlPayRow(x.x)).join('')}
    <div class="btns" style="margin-top:12px"><button class="btn sm${items.length?'':' pri'}" data-act="billpaste">Incolla una bolletta</button><button class="btn sm" data-act="form" data-k="bill">+ Bolletta</button></div>${itemsOf('bill').length?'':'<p class="note" style="margin:10px 0 0">Copia il testo dell\'email o del PDF: leggo io importo, scadenza, periodo e consumi.</p>'}</section>`,
   paid:paid.length?fold('casapag',`Pagate in 12 mesi <small>${eur0(paid.reduce((s,b)=>s+b.amount,0))}</small>`,Object.entries(byM).map(([ym,l])=>`<div class="pm"><span>${cap(mLabel(ym))}</span><b class="num">${eur(l.reduce((s,b)=>s+b.amount,0))}</b></div>${l.map(b=>`<button class="tx" data-act="form" data-k="bill" data-id="${b.id}"><span class="ic a-casa">${ico('check')}</span><span><span class="t1">${esc(billName(b))}</span><span class="t2">pagata ${esc(shortDate(b.paid))}${b.from&&b.to?' · '+esc(shortDate(b.from))+'–'+esc(shortDate(b.to)):''}</span></span><span class="am num">${eur(b.amount)}</span></button>`).join('')}`).join('')):''}}
/* toccare la riga apre la voce, il pulsante la chiude */
const CASA_FORM={bill:'bill',dl:'dl',maint:'maint',read:'util',task:'task',bat:'dev',war:'inv'};
function casaRow(x){const b=x.btn||[];return `<div class="crw ${x.tone}"><span class="crd"><b>${x.n<0?'!':x.n===0?'oggi':x.n===1?'dom':x.d==='9999'?'—':esc(shortDate(x.d).replace(/ \d{4}$/,''))}</b></span><button class="crt" data-act="form" data-k="${CASA_FORM[x.k]}" data-id="${b[1]}"><b>${esc(x.t)}</b><em>${esc(x.s)}</em></button>${b[0]?`<button class="btn sm${x.tone==='bad'||x.k==='bill'?' pri':''}" data-act="${b[0]}" data-v="${b[1]}">${b[2]}</button>`:''}</div>`}
function billRow(b){const n=daysTo(b.due),tone=b.paid?'ok':n<0?'bad':n<=3?'warn':'info',rid=b.pay==='rid';
  return `<div class="crw ${tone} bill"><button class="crt" data-act="form" data-k="bill" data-id="${b.id}"><b>${esc(billName(b))} · ${eur(b.amount)}</b><em>${rid?(n>0?'Addebito automatico '+inDays(n):'Addebito previsto '+(n===0?'oggi':inDays(n))+': confermi?'):(n<0?'Scaduta '+inDays(n):'Scade '+inDays(n))}${b.from&&b.to?' · '+esc(shortDate(b.from))+'–'+esc(shortDate(b.to)):''}${b.est?' · consumi stimati':''}</em></button>${rid&&n>0?'':`<button class="btn sm pri" data-act="billpay" data-v="${b.id}">${rid?'Addebitata':'Pagata'}</button>`}</div>`}
function dlPayRow(x){const n=daysTo(x.date),tone=n<0?'bad':n<=3?'warn':'info';
  return `<div class="crw ${tone}"><button class="crt" data-act="form" data-k="dl" data-id="${x.id}"><b>${esc(x.name)} · ${eur(x.amount)}</b><em>${n<0?'Scaduta '+inDays(n):'Scade '+inDays(n)}${x.repeat==='monthly'?' · ogni mese':x.repeat==='yearly'?' · ogni anno':''}</em></button><button class="btn sm pri" data-act="dlpaid" data-v="${x.id}">Pagata</button></div>`}

/* ---------- briefing generale ---------- */
function homeBrief(){return memo('hb',homeBrief_)}
function homeBrief_(){const out=[],t=todayStr(),hm=nowHM();
  for(const x of briefing())out.push({...x,area:'fin',p:x.p+(x.p<=1?0:1)});
  for(const e of dayEvents(t)){if(!e.time||e.time<hm)continue;const [h,m]=e.time.split(':').map(Number),mins=h*60+m-(new Date().getHours()*60+new Date().getMinutes());
    if(mins<=180){out.push({area:'ag',p:0,tone:'info',ic:'cal',t:`Tra ${mins<60?mins+' min':Math.floor(mins/60)+' h'+(mins%60?' '+(mins%60)+' min':'')}: ${esc(e.title)}`,s:`Alle ${e.time}${e.place?' · '+esc(e.place):''}.`,go:'agenda'});break}}
  const today=dayEvents(t);if(today.length)out.push({area:'ag',p:3,tone:'info',ic:'cal',t:today.length===1?'1 impegno oggi':today.length+' impegni oggi',s:today.slice(0,3).map(e=>(e.time?e.time+' ':'')+esc(e.title)).join(' · '),go:'agenda'});
  const ot=openTasks(),late=ot.filter(x=>x.due&&x.due<t),due=ot.filter(x=>x.due===t);
  if(late.length)out.push({area:'ag',p:1,tone:'bad',ic:'check',t:late.length===1?'1 attività in ritardo':late.length+' attività in ritardo',s:late.slice(0,2).map(x=>esc(x.title)).join(' · '),go:'agtodo'});
  if(due.length)out.push({area:'ag',p:2,tone:'warn',ic:'check',t:due.length===1?'1 attività per oggi':due.length+' attività per oggi',s:due.slice(0,2).map(x=>esc(x.title)).join(' · '),go:'agtodo'});
  {const np=itemsOf('prop').filter(p=>p.kind==='proposal'&&p.status==='nuova').length;if(np)out.push({area:'fin',p:3,tone:'info',ic:'alert',t:np===1?'1 proposta dalla squadra AI':np+' proposte dalla squadra AI',s:'Approva o scarta in Opportunità.',go:'opportunita'})}
  for(const m of itemsOf('maint')){if(!m.last)continue;const st=maintState(m);if(st.n>7||maintTask(m.id))continue; /* già messa tra le attività: compare lì */
    out.push({area:'casa',c:'manut',go:'cman',p:st.n<0?2:4,tone:st.n<0?'bad':'warn',ic:'alert',t:`${esc(m.name)}`,s:st.n<0?`Da fare ${inDays(st.n)}.`:`Da fare ${inDays(st.n)}.`,btn:['mdone',m.id,'Fatto']})}
  for(const b of billsOpen()){const n=daysTo(b.due);if(n>5)continue;const rid=b.pay==='rid';
    out.push({area:'casa',c:'bollette',p:n<0?1:n<=3?2:4,tone:n<0?'bad':n<=3?'warn':'info',ic:'coin',t:`${rid?'Addebito':'Bolletta'} ${esc(billName(b))}: ${eur(b.amount)}`,s:rid?(n>0?`Addebito automatico ${inDays(n)}: tieni i soldi sul conto.`:`Addebito previsto ${n===0?'oggi':inDays(n)}: confermi che è passato?`):(n<0?`Scaduta ${inDays(n)}: pagala per evitare more.`:`Da pagare ${inDays(n)}.`),...(rid&&n>0?{go:'cute'}:{btn:['billpay',b.id,rid?'Addebitata':'Pagata']})})}
  for(const x of S.settings.deadlines||[]){if(x.area!=='casa'||!x.amount)continue;const n=daysTo(x.date);if(n>5)continue;out.push({area:'casa',c:'bollette',go:'casa',p:n<0?1:n<=3?2:4,tone:n<0?'bad':n<=3?'warn':'info',ic:'coin',t:`${esc(x.name)}: ${eur(x.amount)}`,s:n<0?`Scaduta ${inDays(n)}.`:`Da pagare ${inDays(n)}.`,btn:['dlpaid',x.id,'Pagata']})}
  for(const d of itemsOf('dev')){const b=devBatNext(d);if(b&&daysTo(b)<=7)out.push({area:'casa',go:'cdom',p:4,tone:'warn',ic:'alert',t:`Batterie: ${esc(d.name)}`,s:`Da cambiare ${inDays(daysTo(b))}.`,btn:['batdone',d.id,'Cambiate']})}
  for(const i of itemsOf('inv')){const w=warrantyEnd(i);if(!w)continue;const n=daysTo(w);if(n>=0&&n<=30)out.push({area:'casa',p:5,tone:'info',ic:'alert',t:`Garanzia in scadenza: ${esc(i.name)}`,s:`Finisce ${inDays(n)}: se qualcosa non va, fallo controllare ora.`,go:'cinv'})}
  for(const u of itemsOf('util')){if(!UTIL_KINDS[u.kind]?.[2])continue;const l=(u.readings||[]).slice().sort((a,b)=>b.d.localeCompare(a.d))[0];if(!l||daysTo(l.d)<-35)out.push({area:'casa',c:'letture',go:'cute',p:6,tone:'info',ic:'bolt',t:`Lettura ${esc(u.name)}`,s:l?`L'ultima è del ${shortDate(l.d)}: bastano 10 secondi.`:'Registra la prima lettura del contatore.',btn:['reading',u.id,'Registra']})}
  return out.sort((a,b)=>a.p-b.p)}
const AREA_LBL={fin:'Finanze',ag:'Agenda',casa:'Casa',set:'Sicurezza',cre:'Crescita'};
function briefCards(list){return list.map((x,i)=>`<div class="bcard ${x.tone} rise" style="--i:${i}"${lnkA(x)}><span class="bic a-${x.area}" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[x.ic]||NI[x.ic]||''}</svg></span><div class="btx"><em class="ap a-${x.area}">${AREA_LBL[x.area]||''}</em><b>${x.t}</b><span>${x.s}</span></div>${x.btn?`<div class="bbtn">${x.btn2?`<button class="btn sm" data-act="${x.btn2[0]}">${x.btn2[2]}</button>`:''}<button class="btn sm" data-act="${x.btn[0]}" data-v="${esc(x.btn[1])}">${x.btn[2]}</button></div>`:''}</div>`).join('')}
/* ===================== COSA CONTA ADESSO =====================
   Solo dati, niente grafica: momento del giorno, numero di ogni area, controlli fatti.
   Un segnale ha un'area (`area`) e un controllo (`c`): la Home li mostra, chi verrà dopo (avvisi) legge le stesse cose. */
const EVE_H=20; /* da quest'ora la Home guarda a domani */
const dayPhase=()=>{const h=new Date().getHours();return h>=EVE_H?'sera':h<13?'mattina':'giorno'};
/* segnale del cervello → controllo: la prima parte della sua chiave dice da quale regola nasce */
const BRAIN_C={wait:'attese',ov:'sovrapp',late:'ritardo',eod:'oggi',busy:'domani',spend:'spesa',dlm:'scad',maint:'manut',fit:'allen',rdy:'allen',rt:'allen',duo:'inglese'};
const brainC=x=>BRAIN_C[x.key.split(':')[0]]||'';
const spentOn=d=>(S.byM[d.slice(0,7)]||[]).reduce((s,x)=>s+(x.date===d&&x.type==='exp'&&!isGiro(x)?x.amount:0),0);
/* attività di oggi ancora aperta, se prima del prossimo impegno c'è almeno un'ora */
function freeNow(){const t=todayStr(),hm=nowHM(),ev=dayEvents(t).filter(e=>e.time);if(ev.some(e=>e.time<=hm&&evEnd(e)>hm))return null;
  const nx=ev.find(e=>e.time>hm);if(!nx||mm(nx.time)-mm(hm)<60)return null;
  return openTasks().filter(k=>k.due===t).sort((a,b)=>(b.prio||0)-(a.prio||0)||(a.created||0)-(b.created||0))[0]||null}
/* le quattro aree: v = numero, s = cosa conta, go = dove porta */
function areaNums(){const t=todayStr(),eve=dayPhase()==='sera',daily=spendToday(),p=fitP();
  const evs=dayPlan(eve?addDays(t,1):t).filter(x=>x.k==='ev'),left=evs.filter(x=>!x.past).length,nc=casaAgenda(14).length;
  return [eve?{k:'fin',go:'oggi',v:eur0(spentOn(t)),s:'spesi oggi'}:daily!==null?{k:'fin',go:'oggi',v:eur0(daily),s:'per oggi'}:{k:'fin',go:'oggi',v:eur0(stats(curYm()).exp),s:'spesi nel mese'},
   {k:'ag',go:'agenda',v:String(left),s:eve?plur(left,'impegno domani','impegni domani'):left<evs.length?plur(left,'impegno rimasto','impegni rimasti'):plur(left,'impegno oggi','impegni oggi')},
   {k:'casa',go:'casa',v:String(nc),s:plur(nc,'cosa in 14 giorni','cose in 14 giorni')},
   p?{k:'cre',go:'coach',v:fitWeekDone()+'/'+fitFreq(p),s:'allenamenti'}:{k:'cre',go:'crescita',v:'–',s:'coach da avviare'}]}
/* i controlli di ogni area: [chiave, nome, esito quando non c'è nulla da segnalare]. null = mancano i dati per controllare */
const CHECKS={
 fin:()=>[['addeb','Addebiti dei prossimi giorni',balances().any?'Nessuno senza copertura.':null,'Imposta i saldi dei conti e controllo la copertura.'],
  ['scad','Scadenze','Nessuna nei prossimi 7 giorni. Quelle di casa sono in Casa.'],
  ['tetti','Tetti di spesa',totBudget()?'Tutti sotto l\'80%.':null,'Imposta un tetto nel Piano e ti avviso prima.'],
  ['spesa','Spese della settimana',S.tx.size?'Nessuna categoria molto sopra il solito.':null,'Servono alcune settimane di movimenti.']],
 ag:()=>{const t=todayStr(),n=openTasks().filter(x=>x.due===t).length,d=dayEvents(addDays(t,1)).length,nw=waitsOpen().length;
  return [['sovrapp','Sovrapposizioni','Nessuna nei prossimi 7 giorni.'],['ritardo','Attività in ritardo','Nessuna.'],
   ['oggi','Attività di oggi',n?`${n} ${plur(n,'ancora aperta','ancora aperte')}.`:'Nessuna aperta.'],
   ['domani','Domani',d?`${d} ${plur(d,'impegno','impegni')}, giornata gestibile.`:'Nessun impegno.'],
   ['attese','Cose che aspetti',nw?`${nw}, ancora nei tempi.`:'Nessuna.'],
   ['calend','Calendario dell\'iPhone','Niente da riportare.']]},
 casa:()=>[['bollette','Bollette e pagamenti','Niente da pagare entro 5 giorni.'],
  ['manut','Manutenzioni',itemsOf('maint').some(m=>m.last)?'Nessuna entro 7 giorni.':null,'Segna l\'ultima volta di ogni manutenzione in Casa, Interventi.'],
  ['letture','Letture dei contatori',itemsOf('util').some(u=>UTIL_KINDS[u.kind]?.[2])?'Aggiornate.':null,'Aggiungi un\'utenza con il contatore in Casa, Utenze.']],
 cre:()=>{const p=fitP(),A=p&&anaOf(p),pl=A?fitPlannedThisWeek().length:0,st=duoStreak(duoRec());
  return [['allen','Allenamenti',A?`${fitWeekDone()} su ${fitFreq(p)} questa settimana${pl?', '+pl+' in agenda':''}.`:null,'Rispondi alle domande del coach e seguo la settimana.'],
   ['inglese','Inglese',st?`Serie di ${st} ${plur(st,'giorno','giorni')}.`:null,'Nessuna serie in corso.']]}};
/* esito di un'area: prima ciò che è da decidere, poi i controlli a posto. st: 'dec' da decidere, 'mute' rimandato da te, 'na' dati mancanti, 'ok' */
function areaChecks(k,todo){const dec=todo.filter(x=>x.area===k),has=new Set(dec.map(x=>x.c)),d=brainRec().d||{},t=todayStr(),mute={};
  for(const x of brainRules())if(x.area===k&&d[x.key]>=t){const c=brainC(x);if(c&&(!mute[c]||d[x.key]<mute[c]))mute[c]=d[x.key]}
  return [...dec.map(x=>({st:'dec',t:x.t,s:x.s})),
   ...CHECKS[k]().filter(x=>!has.has(x[0])).map(([c,n,ok,na])=>mute[c]?{st:'mute',t:n,s:`Rimandato da te: ne riparliamo ${dayName(addDays(mute[c],1))}.`}:ok===null?{st:'na',t:n,s:na}:{st:'ok',t:n,s:ok})]}
/* ===================== CERVELLO A REGOLE =====================
   Tutto sul telefono, nessuna IA esterna. Ogni regola osserva i dati e, se serve, propone UNA azione concreta:
   tu approvi o ignori. Ciò che ignori resta silenzioso per un periodo (record cifrato 'brain'). */
const brainRec=()=>itemsOf('brain')[0]||{_k:'brain',id:'brain',d:{}};
const nextSat=from=>{let d=addDays(from||todayStr(),1);while(new Date(d+'T12:00:00').getDay()!==6)d=addDays(d,1);return d};
const dayLoad=d=>dayEvents(d).filter(e=>e.time).length+openTasks().filter(x=>x.due===d).length;
function freeDay(from,maxLoad){for(let i=1;i<=10;i++){const d=addDays(from||todayStr(),i);if(dayLoad(d)<=(maxLoad??1))return d}return addDays(from||todayStr(),1)}
const dayName=d=>{const n=daysTo(d);return n===0?'oggi':n===1?'domani':n===2?'dopodomani':new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric'})};
function brainRules(){const t=todayStr(),out=[],hm=nowHM(),H=new Date().getHours(),ot=openTasks();
  /* 1. impegni sovrapposti nei prossimi 7 giorni */
  for(let i=0;i<7;i++){const d=addDays(t,i),ev=dayEvents(d).filter(e=>e.time);for(let a=0;a<ev.length;a++)for(let b=a+1;b<ev.length;b++){const A=ev[a],B=ev[b];
    if(A.time<evEnd(B)&&B.time<evEnd(A)&&!(i===0&&evEnd(B)<=hm))out.push({key:'ov:'+d+':'+A.id+':'+B.id,area:'ag',ic:'cal',tone:'warn',p:1,
      t:`«${A.title.length>18?cut(A.title,17)+'…':A.title}» e «${B.title.length>18?cut(B.title,17)+'…':B.title}» si sovrappongono ${dayName(d)}`,s:`«${A.title}» ${A.time}–${evEnd(A)} e «${B.title}» ${B.time}–${evEnd(B)}.`,
      acts:[['Sposta «'+(B.title.length>16?cut(B.title,15)+'…':B.title)+'»',{do:'openev',id:B.id}],['Va bene così',{do:'mute',days:60}]]})}}
  /* 2. attività in ritardo: le ripianifico nel primo giorno leggero */
  for(const k of ot.filter(x=>x.due&&x.due<t).sort((a,b)=>(b.prio||0)-(a.prio||0)||a.due.localeCompare(b.due)).slice(0,3)){const nd=freeDay(t,1),late=-daysTo(k.due);
    out.push({key:'late:'+k.id+':'+k.due,area:'ag',ic:'check',tone:'bad',p:1,t:`«${k.title}» è in ritardo di ${late} ${late===1?'giorno':'giorni'}`,s:`${cap(dayName(nd))} hai poco in agenda: la sposto lì?`,
      acts:[['Sposta a '+dayName(nd),{do:'due',id:k.id,date:nd}],['Fatta',{do:'tdone',id:k.id}],['Ignora',{do:'mute',days:3}]]})}
  /* 16. cose attese dagli altri e non arrivate in tempo */
  for(const w of waitsOpen().filter(w=>w.due<t).slice(0,3))out.push({key:'wait:'+w.id+':'+w.due,area:'ag',ic:'eye',tone:'warn',p:1,t:`Aspetti ancora «${w.title}»`,s:`${w.who?w.who+', ':''}${waitDays(w)}. Doveva arrivare entro ${shortDate(w.due)}.`,
    acts:[['Arrivato',{do:'wdone',id:w.id}],['Sollecita oggi',{do:'wnudge',id:w.id}],['Altri 7 giorni',{do:'wmore',id:w.id,days:7}]]});
  /* 3. manutenzioni in ritardo: le metto in agenda per sabato */
  for(const m of itemsOf('maint')){if(!m.last)continue;const st=maintState(m);if(st.n>=0)continue;if(maintTask(m.id))continue;const sat=nextSat(addDays(t,-1));
    out.push({key:'maint:'+m.id+':'+maintNext(m),area:'casa',ic:'wrench',tone:'warn',p:2,t:`${m.name}: in ritardo di ${-st.n} ${-st.n===1?'giorno':'giorni'}`,s:`La metto tra le attività per ${dayName(sat)}${dayLoad(sat)<=1?', che sei libero':''}?`,
      acts:[['Metti per '+dayName(sat),{do:'maintask',id:m.id,date:sat}],['Già fatta',{do:'mdone',id:m.id}],['Ignora',{do:'mute',days:14}]]})}
  /* 4. domani è pieno: alleggerisco */
  {const tm=addDays(t,1),ev=dayEvents(tm).filter(e=>e.time),mins=ev.reduce((a,e)=>{const [h1,m1]=e.time.split(':').map(Number),[h2,m2]=evEnd(e).split(':').map(Number);return a+(h2*60+m2-h1*60-m1)},0),tk=ot.filter(x=>x.due===tm);
    if(ev.length>=4||mins>=360){const mv=tk.sort((a,b)=>(a.prio||0)-(b.prio||0))[0],nd=freeDay(tm,1);
      out.push({key:'busy:'+tm,area:'ag',ic:'cal',tone:'info',p:3,t:`Domani giornata piena: ${ev.length} impegni, ${Math.round(mins/60)} ore`,s:mv?`Sposto «${mv.title}» a ${dayName(nd)}?`:'Ti conviene preparare stasera quello che serve.',
        acts:mv?[['Sposta a '+dayName(nd),{do:'due',id:mv.id,date:nd}],['Lascia',{do:'mute',days:1}]]:[['Vedi domani',{do:'agday',date:tm}],['Ok',{do:'mute',days:1}]]})}}
  /* 5. stasera libera: chiudo un'attività senza data */
  if(H>=12&&H<20){const eve=dayEvents(t).some(e=>e.time&&e.time>='18:00');const nd=ot.filter(x=>!x.due).sort((a,b)=>(b.prio||0)-(a.prio||0)||(a.created||0)-(b.created||0))[0];
    if(!eve&&nd)out.push({key:'eve:'+t+':'+nd.id,area:'ag',ic:'check',tone:'info',p:4,t:'Stasera sei libero',s:`Chiudiamo «${nd.title}»? La metto per oggi.`,acts:[['Mettila per oggi',{do:'due',id:nd.id,date:t}],['Non stasera',{do:'mute',days:1}]]})}
  /* 15. sera: ciò che oggi è rimasto aperto passa a domani (o al primo giorno leggero, se domani è pieno) */
  if(dayPhase()==='sera'){const tm=addDays(t,1),nd=dayLoad(tm)<=4?tm:freeDay(tm,1);for(const k of ot.filter(x=>x.due===t).sort((a,b)=>(b.prio||0)-(a.prio||0)).slice(0,3))
    out.push({key:'eod:'+k.id+':'+t,area:'ag',ic:'check',tone:'info',p:1,t:`«${k.title}» è ancora aperta`,s:`La passo a ${dayName(nd)}?`,acts:[['Sposta a '+dayName(nd),{do:'due',id:k.id,date:nd}],['Fatta',{do:'tdone',id:k.id}],['Lascia',{do:'mute',days:0}]]})}
  /* 6. attività senza data ferme da 3 settimane */
  for(const k of ot.filter(x=>!x.due&&x.created&&Date.now()-x.created>21*864e5).slice(0,2)){const sat=nextSat(t);
    out.push({key:'old:'+k.id,area:'ag',ic:'check',tone:'info',p:5,t:`«${k.title}» aspetta da ${Math.floor((Date.now()-k.created)/864e5/7)} settimane`,s:'Le do una data o la chiudiamo?',acts:[['Entro '+dayName(sat),{do:'due',id:k.id,date:sat}],['Chiudila',{do:'tdone',id:k.id}],['Più avanti',{do:'mute',days:14}]]})}
  /* 7. spesa anomala: ultimi 7 giorni contro la media delle 8 settimane prima */
  {const from=addDays(t,-6),pf=addDays(t,-62),pt=addDays(t,-7),cur={},prev={};for(const x of S.tx.values()){if(x.type!=='exp'||isGiro(x))continue;if(x.date>=from&&x.date<=t)cur[x.cat]=(cur[x.cat]||0)+x.amount;else if(x.date>=pf&&x.date<=pt)prev[x.cat]=(prev[x.cat]||0)+x.amount}
    for(const [c,v] of Object.entries(cur)){const avg=(prev[c]||0)/8;if(avg<500||v<avg*1.8||v-avg<3000)continue;const cn=catById(c).name;
      out.push({key:'spend:'+c+':'+t.slice(0,8)+Math.floor(Number(t.slice(8))/7),area:'fin',ic:'coin',tone:'warn',p:2,t:`${cn}: ${eur0(v)} in 7 giorni`,s:`È ${(Math.round(v/avg*10)/10).toLocaleString('it-IT')} volte una settimana normale (${eur0(avg)}).`,acts:[['Vedi i movimenti',{do:'mov',cat:c,per:'d7',type:'exp',label:cn+' · ultimi 7 giorni'}],['Era previsto',{do:'mute',days:7}]]})}}
  /* 8. scadenza con importo entro 5 giorni: quanto hai sui conti */
  {const TA=trueAvailable();for(const x of S.settings.deadlines||[]){if(!x.amount)continue;const n=daysTo(x.date);if(n<0||n>5)continue;
    const ok=TA&&!TA.incomplete?TA.value>=x.amount:null;out.push({key:'dlm:'+x.id+':'+x.date,area:'fin',ic:'coin',tone:ok===false?'bad':'info',p:ok===false?0:3,t:`${x.name}: ${eur0(x.amount)} ${dayName(x.date)}`,s:ok===null?'Controlla che sul conto ci siano i soldi.':ok?'Ci sono abbastanza soldi liberi sui conti.':'Non hai abbastanza soldi liberi: sposta qualcosa o rimanda spese.',acts:[['Ok',{do:'mute',days:30}]]})}}
  /* 10. coach: allenamenti indietro nella settimana */
  {const p=fitP();if(p&&anaOf(p)){const wd=(new Date(t+'T12:00:00').getDay()+6)%7,done=fitWeekDone(),pl=fitPlannedThisWeek().length,tg=fitFreq(p);
    if(wd>=2&&done+pl<tg){const sl=fitSuggestSlots(1)[0];if(sl)out.push({key:'fit:'+weekStartOf(t)+':'+(done+pl),area:'cre',ic:'fit',tone:'info',p:2,t:`Allenamenti: ${done} su ${tg} questa settimana`,s:`${cap(dayName(sl.d))} alle ${sl.time} sei libero: lo metto in agenda?`,acts:[['Sì, '+dayName(sl.d)+' '+sl.time,{do:'growth',g:'wkplan',v:sl.d+'|'+sl.time}],['Non questa settimana',{do:'mute',days:7-wd}]]})}}}
  /* 12. coach: recupero basso e allenamento in agenda oggi */
  {const p=fitP(),rd=p&&anaOf(p)?readiness():null;if(rd&&rd.lvl==='low'&&dayEvents(t).some(e=>/^Allenamento/i.test(e.title)))out.push({key:'rdy:'+t,area:'cre',ic:'fit',tone:'warn',p:1,t:'Recupero basso: seduta leggera oggi',s:`${cap(rd.why.join(', '))}. Il coach ha già alleggerito la seduta.`,acts:[['Apri il coach',{do:'go',view:'coach'}],['Va bene',{do:'mute',days:1}]]})}
  /* 13. coach: fine ciclo, ritest */
  {const p=fitP();if(p&&anaOf(p)&&fitCycle(p).over)out.push({key:'rt:'+fitCycle(p).n,area:'cre',ic:'fit',tone:'info',p:2,t:`Fine del ciclo ${fitCycle(p).n}: ripeti i test`,s:'Quattro prove da 5 minuti: il coach confronta i risultati e prepara il ciclo successivo.',acts:[['Apri i test',{do:'go',view:'coach'}],['Più tardi',{do:'mute',days:2}]]})}
  /* 14. salute: dati dell'orologio fermi */
  {const w=itemsOf('daylog').filter(x=>x.src==='watch').sort((a,b)=>a.date.localeCompare(b.date)).pop();if(w&&-daysTo(w.date)>=3&&-daysTo(w.date)<=30)out.push({key:'hk:'+w.date,area:'cre',ic:'heart',tone:'info',p:3,t:'Aggiorna i dati dell\'Apple Watch',s:`L'ultimo import è di ${dayName(w.date)}. Un tocco su «Aggiorna da Apple Watch».`,acts:[['Apri Salute',{do:'go',view:'salute'}],['Non ora',{do:'mute',days:3}]]})}
  /* 11. inglese: non perdere la serie */
  if(GR.edu.inglese&&GR.edu.inglese.duo){const r=duoRec(),st=duoStreak(r),H=new Date().getHours();if(H>=17&&!(r.days[t]>0)&&(st>0||Object.keys(r.days).length))
    out.push({key:'duo:'+t,area:'cre',ic:'book',tone:'info',p:2,t:st?`Inglese: non perdere la serie di ${st} ${plur(st,'giorno','giorni')}`:'Inglese: 5 minuti oggi?',s:'Una sessione da 5 minuti basta per tenere viva la serie.',acts:[['Inizia',{do:'go',view:'inglese'}],['Oggi no',{do:'mute',days:1}]]})}
  /* 9. backup mensile: la difesa contro cancellazioni o perdita del telefono */
  {const lb=ls.get('lastBackup'),n=lb?-daysTo(lb):null;if(S.items.size+S.tx.size>0&&(n===null||n>=30))
    out.push({key:'backup:'+(lb||'mai')+':'+t.slice(0,7),area:'set',ic:'box',tone:n===null||n>=45?'warn':'info',p:n===null||n>=45?1:3,t:n===null?'Non hai ancora un backup':`L'ultimo backup è di ${n} giorni fa`,
      s:'Un file cifrato con tutti i tuoi dati: ti protegge se qualcuno cancella i dati o perdi il telefono. Salvalo in File o iCloud.',acts:[['Scarica il backup ora',{do:'backup'}],['Tra una settimana',{do:'mute',days:7}]]})}
  return out}
function brainList(){return memo('bl',brainList_)}
function brainList_(){const d=brainRec().d||{},t=todayStr();return brainRules().filter(x=>!(d[x.key]&&d[x.key]>=t)).sort((a,b)=>a.p-b.p)}
async function brainDo(key,i){const x=brainRules().find(y=>y.key===key);if(!x)return;const a=x.acts[i][1];
  const mute=async(days)=>{const r=brainRec(),d={...(r.d||{})};const t=todayStr();for(const k of Object.keys(d))if(d[k]<t)delete d[k];d[key]=addDays(t,days);await saveItems([{...r,d}])};
  if(a.do==='mov'){openMov(a);return}
  if(a.do==='mute'){await mute(a.days);toast('Ok, non te lo ripropongo per un po\'');return}
  if(a.do==='due'){const k=getItem(a.id);if(k&&await saveItems([{...k,due:a.date}]))calOffer('task-'+k.id,'Spostata a '+dayName(a.date));return}
  if(a.do==='tdone'){const k=getItem(a.id);if(k)await saveItems(taskClose(k));toast('Fatta');return}
  if(a.do==='mdone'){const m=getItem(a.id);if(m)await saveItems([{...m,last:todayStr(),hist:[...(m.hist||[]).filter(h=>h.d!==todayStr()),{d:todayStr()}].slice(-30)}]);toast('Segnata come fatta');return}
  if(a.do==='maintask'){const m=getItem(a.id);if(!m)return;const o={_k:'task',id:nid(),title:m.name,due:a.date,prio:0,area:'casa',mref:m.id,done:false,created:Date.now()};if(await saveItems([o]))calOffer('task-'+o.id,'In agenda per '+dayName(a.date));return}
  if(a.do==='wdone'){await waitToggle(a.id);return}
  if(a.do==='wnudge'){await waitNudge(a.id);return}
  if(a.do==='wmore'){await waitMore(a.id,a.days);return}
  if(a.do==='openev'){openForm('ev',a.id);return}
  if(a.do==='agday'){go('agenda',{day:a.date});return}
  if(a.do==='go'){go(a.view);return}
  if(a.do==='backup'){await backupExport();return}
  if(a.do==='growth'){await growthAct(a.g,a.v);return}}
function brainCards(list){return list.map((x,i)=>`<div class="bcard br ${x.tone} rise" style="--i:${i}"><span class="bic a-${x.area}" aria-hidden="true">${ico(x.ic)}</span><div class="btx"><em class="ap a-${x.area}">${AREA_LBL[x.area]||''}</em><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div>
  <div class="bbtn">${x.acts.map((a,j)=>`<button class="btn sm${j===0?' pri':''}" data-act="brain" data-v="${esc(x.key)}" data-n="${j}">${esc(a[0])}</button>`).join('')}</div></div>`).join('')}

/* ===================== TENGO D'OCCHIO =====================
   Ciò che aspetti dagli altri: risposte, rimborsi, consegne. Record cifrato `wait`: title, who, since, due, done.
   Resta in silenzio fino a `due`; dal giorno dopo diventa una cosa da decidere (regola del cervello) e un avviso del mattino. */
const waitsOpen=()=>itemsOf('wait').filter(w=>!w.done).sort((a,b)=>a.due.localeCompare(b.due)||a.title.localeCompare(b.title));
const waitDays=w=>{const n=-daysTo(w.since||todayStr());return n<1?'da oggi':n===1?'da ieri':`da ${n} giorni`};
const waitTasks=id=>openTasks().filter(k=>k.wref===id);
/* arrivata (o di nuovo aperta): si chiudono anche i solleciti rimasti tra le attività */
const waitClose=w=>[{...w,done:!w.done,doneAt:w.done?'':todayStr()},...(w.done?[]:waitTasks(w.id).map(k=>({...k,done:true,doneAt:todayStr()})))];
async function waitToggle(id){const w=getItem(id);if(!w)return;const l=waitClose(w),old=l.map(x=>getItem(x.id));if(await saveItems(l))toast(l[0].done?'Arrivato: '+w.title:'Lo tengo di nuovo d\'occhio',()=>saveItems(old))}
/* sollecito: un'attività per oggi, e tre giorni di pazienza in più */
async function waitNudge(id){const w=getItem(id);if(!w)return;const due=addDays(todayStr(),3),has=waitTasks(id).length;
  const k={_k:'task',id:nid(),title:cut('Sollecitare: '+w.title,100),due:todayStr(),prio:0,area:'ag',wref:id,note:w.who||'',done:false,created:Date.now()};
  if(await saveItems([{...w,due},...(has?[]:[k])]))toast(`${has?'Il sollecito è già':'Sollecito messo'} tra le attività. Ne riparliamo dopo ${dayName(due)}`,()=>saveItems([w],has?[]:[k.id]))}
async function waitMore(id,days){const w=getItem(id);if(!w)return;const due=addDays(todayStr(),days);if(await saveItems([{...w,due}]))toast('Aspetto fino a '+dayName(due),()=>saveItems([w]))}
/* «aspetto il rimborso entro venerdì», «tieni d'occhio la consegna»: cosa e quando. Con un orario è un impegno, non un'attesa */
const WAIT_RE=/^\s*(?:(?:sto |stiamo )?(?:aspettando|aspetto|attendo|attendendo)|(?:sono )?in attesa(?=\s+d)|(?:tieni|tienimi|tengo|tenere) d['’ ]\s*occhio)\s+/i;
function parseWait(raw){const m=String(raw||'').match(WAIT_RE);if(!m)return null;
  const w=parseWhen(raw.slice(m[0].length).replace(/(\d)\.(\d\d)(?=\s*(?:€|euro))/gi,'$1,$2').replace(/[.!]+\s*$/,''));if(w.time)return null;
  const title=w.title.replace(/^(?:di |del |della |dell['’]|dello |dei |degli |delle |che (?=arriv))?(?:arrivi(?:no)? )?(?:il |lo |la |l['’]\s*|i |gli |le |un['’]\s*|un |uno |una )?/i,'').trim();
  return title?{title:cap(title),due:w.date||''}:null}
function waitRow(w,i){const t=todayStr(),late=!w.done&&w.due<t;
  return `<div class="pl-row k-wait${late?' late':''}${w.done?' past':''} rise" style="--i:${i}"><span class="pl-t nx">${w.done?`<b>${planDay(w.doneAt||w.due)}</b>`:`<i>entro</i><b>${planDay(w.due)}</b>`}</span><span class="pl-dot">${ico('eye')}</span>
   <button class="pl-x" data-act="form" data-k="wait" data-id="${w.id}"><b>${esc(w.title)}</b><span>${esc([w.who,w.done?'arrivato':'aspetti '+waitDays(w)].filter(Boolean).join(' · '))}</span></button><button class="pl-chk" data-act="wdone" data-v="${w.id}" aria-label="${w.done?'Riapri':'Segna arrivato'}: ${esc(w.title)}">${ico('check')}</button></div>`}
/* Home: una riga chiusa con i nomi; ciò che è già in «Da decidere» non si ripete */
function waitHome(skip){const l=waitsOpen().filter(w=>!skip.has(w.id));if(!l.length)return '';const one=l.length===1,open=one||S.waitOpen;
  return `<section class="hx-plan hm-plan hm-wait"><div class="bh"><h2>Tengo d'occhio</h2>${one?'':`<span>${l.length}</span>`}</div>${open?`<div class="pl">${l.map(waitRow).join('')}</div>`:''}${one?'':`<button class="hm-more" data-act="waitall">${open?'<b>Chiudi l\'elenco</b>':`<b>${l.length} cose</b><span>${esc(l.map(w=>w.title).join(' · '))}</span>`}</button>`}</section>`}
/* Agenda, Attività: l'elenco completo e il punto da cui aggiungere */
function waitPanel(done){const l=done?itemsOf('wait').filter(w=>w.done).sort((a,b)=>(b.doneAt||'').localeCompare(a.doneAt||'')).slice(0,20):waitsOpen();if(done&&!l.length)return '';
  return `<section class="panel rise ag-wait" style="--i:3"><h2>${done?'Arrivate':'Tengo d\'occhio <button class="btn sm" data-act="form" data-k="wait">+ Nuova</button>'}</h2>${l.length?`<div class="pl">${l.map(waitRow).join('')}</div>`:'<p class="note" style="margin:0">Risposte, rimborsi e consegne che aspetti dagli altri. Puoi scriverlo anche nella barra in Home: «aspetto il rimborso entro venerdì».</p>'}</section>`}
function waitSay(){const l=waitsOpen();return l.length?`Aspetti ${l.length===1?'una cosa':l.length+' cose'}: ${l.slice(0,4).map(w=>`${w.title}${w.who?' ('+w.who+')':''}, ${w.due<todayStr()?'doveva arrivare entro '+shortDate(w.due):'entro '+dayName(w.due)}`).join('; ')}.`:'Non aspetti nulla da nessuno.'}
/* ===================== VOCE =====================
   Parla: sintesi vocale dell'iPhone (sul telefono). Ascolta: riconoscimento vocale del sistema, se disponibile;
   altrimenti il microfono della tastiera. Le domande hanno risposte calcolate qui, senza IA esterna. */
let itVoice=null;const vScore=v=>(/premium/i.test(v.name)?30:/enhanced|avanzat|migliorat/i.test(v.name)?20:0)+(/\b(Alice|Federica|Luca|Paola)\b/.test(v.name)?8:0)-(/eloquence|\b(Eddy|Flo|Grandma|Grandpa|Nonna|Nonno|Reed|Rocko|Sandy|Shelley)\b/i.test(v.name+' '+v.voiceURI)?15:0)+(v.default?2:0)+(v.localService?1:0);
const itVoices=()=>speechSynthesis.getVoices().filter(v=>/^it/i.test(v.lang)).sort((a,b)=>vScore(b)-vScore(a));
function pickVoice(){const vs=itVoices(),pref=ls.get('voice');itVoice=vs.find(v=>v.voiceURI===pref)||vs[0]||null;if(S.view==='xvoce')draw()}
if('speechSynthesis' in window){pickVoice();speechSynthesis.onvoiceschanged=pickVoice}
function speak(txt){if(!('speechSynthesis' in window)){toast('Questo telefono non supporta la lettura ad alta voce');return}speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(String(txt).replace(/€/g,' euro').replace(/«|»/g,''));u.lang='it-IT';if(itVoice)u.voice=itVoice;u.rate=Number(ls.get('vrate'))||1;u.pitch=1;
  document.body.classList.add('speaking');clearTimeout(vozT);u.onend=u.onerror=()=>{clearTimeout(vozT);document.body.classList.remove('speaking')};vozT=setTimeout(u.onend,5000+u.text.length*120);speechSynthesis.speak(u)} /* il limite serve se il telefono non conferma la fine */
let vozT=0;
/* vero se stava parlando: il tocco è servito a farlo tacere */
function voceStop(){if(!document.body.classList.contains('speaking')||!speechSynthesis.speaking)return false;clearTimeout(vozT);speechSynthesis.cancel();document.body.classList.remove('speaking');return true}
const greetNow=()=>{const h=new Date().getHours();return h<5?'Buonanotte':h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera'};
function daySay(d){const ev=dayEvents(d),tk=openTasks().filter(x=>x.due===d),lbl=dayName(d);
  if(!ev.length&&!tk.length)return `${cap(lbl)} non hai niente in programma.`;
  return `${cap(lbl)} hai ${ev.length?ev.length+' '+plur(ev.length,'impegno','impegni')+': '+ev.slice(0,4).map(e=>(e.time?'alle '+e.time+' ':'')+e.title).join(', '):'nessun impegno'}.${tk.length?' Attività: '+tk.slice(0,3).map(x=>x.title).join(', ')+'.':''}`}
/* ---------- comprensione delle domande: tutto sul telefono ----------
   normalizza il testo, riconosce l'intento con parole chiave e sinonimi, estrae data, periodo e categoria. */
const nrm=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9€,.\s]/g,' ').replace(/\s+/g,' ').trim();
const STOP=new Set('il lo la i gli le un una uno di a da in con su per tra fra e o ho ha hai sono e quando dove come cosa che chi mi ti ci si devo dovrei al alla allo ai agli alle del della dello dei degli delle nel nella prossimo prossima questo questa mio mia miei'.split(' '));
const deEnt=x=>String(x||'').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
const HELP_CHIPS=['Cosa ho domani?','Sono libero venerdì?','Quanto posso spendere?','Quanto ho speso in ristoranti?','Cosa devo fare?','Quali scadenze ho?'];
function periodOf(t){const td=todayStr();if(/\bieri\b/.test(t))return {from:addDays(td,-1),to:addDays(td,-1),lbl:'ieri'};if(/\boggi\b/.test(t))return {from:td,to:td,lbl:'oggi'};
  if(/settimana scorsa/.test(t))return {from:addDays(td,-13),to:addDays(td,-7),lbl:'la settimana scorsa'};if(/settimana|7 giorni/.test(t))return {from:addDays(td,-6),to:td,lbl:'negli ultimi 7 giorni'};
  if(/mese scorso/.test(t)){const ym=addM(curYm(),-1);return {from:ym+'-01',to:ym+'-'+pad(dim(ym)),lbl:'il mese scorso'}}if(/\banno\b/.test(t))return {from:td.slice(0,4)+'-01-01',to:td,lbl:'quest\'anno'};
  return {from:curYm()+'-01',to:td,lbl:'questo mese'}}
function catIn(t,type){let best=null,sc=0;const GEN=new Set(['spesa','altro','varie','bollette']);for(const c of cats(type)){const w=nrm(c.name).split(' ').filter(x=>x.length>=4&&!STOP.has(x)&&!GEN.has(x));const h=w.filter(x=>new RegExp('\\b'+x.slice(0,Math.max(5,x.length-2))).test(t)).length;if(h>sc){sc=h;best=c}}
  const syn={ristoranti:/ristorant|pizz|bar\b|cena fuori|aperitiv/,spesa:/supermercat|spesa alimentare|alimentari/,trasporti:/benzin|carburant|treno|autostrad|trasport/,casa:/bollett|luce|gas\b|affitto/,svago:/svago|cinema|divertiment/,abbonamenti:/abbonament|netflix|spotify/,salute:/farmac|medic|salute/};
  for(const [id,re] of Object.entries(syn))if(re.test(t)){const c=cats(type).find(c=>c.id===id);if(c)return c}return best}
function freeSay(d){const ev=dayEvents(d).filter(e=>e.time),lbl=dayName(d),all=dayEvents(d).filter(e=>!e.time);
  if(!ev.length)return `Sì, ${lbl} sei libero${all.length?' (c\'è solo «'+all[0].title+'» tutto il giorno)':''}.`;
  const gaps=[];let cur='08:00';for(const e of ev){if(e.time>cur&&mm(e.time)-mm(cur)>=60)gaps.push(cur+'–'+e.time);if(evEnd(e)>cur)cur=evEnd(e)}if(cur<'21:00'&&mm('21:00')-mm(cur)>=60)gaps.push(cur+'–21:00');
  return `${cap(lbl)} hai ${ev.length} ${plur(ev.length,'impegno','impegni')}: ${ev.map(e=>e.time+' '+e.title).join(', ')}.${gaps.length?' Sei libero '+gaps.slice(0,3).join(', ')+'.':' Non ci sono buchi di almeno un\'ora.'}`}
const mm=x=>{const [h,m]=x.split(':').map(Number);return h*60+m};
function findSay(t){const words=t.split(' ').filter(w=>w.length>=3&&!STOP.has(w)&&!/^(quando|scade|scadenza|appuntamento|impegno|devo|fare)$/.test(w));if(!words.length)return null;const td=todayStr(),hit=x=>words.some(w=>nrm(x).includes(w));
  for(let i=0;i<120;i++){const d=addDays(td,i);const e=dayEvents(d).find(e=>hit(e.title));if(e)return `${e.title}: ${dayName(d)}${e.time?' alle '+e.time:''}${e.place?', '+e.place:''}.`}
  const k=openTasks().find(x=>hit(x.title));if(k)return `«${k.title}» è tra le attività${k.due?(k.due<td?', in ritardo da '+shortDate(k.due):', entro '+dayName(k.due)):', senza data'}.`;
  const wt=waitsOpen().find(x=>hit(x.title+' '+(x.who||'')));if(wt)return `«${wt.title}» lo aspetti ${waitDays(wt)}, entro ${wt.due<td?shortDate(wt.due):dayName(wt.due)}.`;
  const dl=(S.settings.deadlines||[]).find(x=>hit(x.name));if(dl)return `${dl.name}: scade ${dayName(dl.date)}${dl.amount?', '+eur0(dl.amount):''}.`;
  const m=itemsOf('maint').find(x=>hit(x.name));if(m)return `${m.name}: ${m.last?'prossima '+dayName(maintNext(m)):'non hai ancora segnato l\'ultima volta'}.`;
  return `Non trovo «${words.join(' ')}» in agenda, tra le attività o le scadenze.`}
function answer(q){const t=nrm(q),td=todayStr(),TA=trueAvailable(),w=parseWhen(String(q).replace(/[?!.,;]+/g,' '));
  const R=(text,chips)=>({text,chips:chips||[]});
  if(!t)return null;
  if(/\b(aiuto|cosa sai fare|cosa puoi fare|come funzion|help)\b/.test(t))return R('Posso dirti cosa hai in agenda, se sei libero, quando hai un appuntamento, quanto puoi spendere, quanto hai speso e dove, i saldi, le attività e le scadenze. So anche spostare, chiudere e togliere, sempre chiedendoti conferma: «sposta il dentista a venerdì», «segna fatta la spesa», «annulla la cena di domani». Prova:',HELP_CHIPS);
  if(/\b(aspetto|aspettando|in attesa|attese|d occhio)\b/.test(t))return R(waitSay());
  if(/\b(crescita|giornata di crescita|come sto crescendo)/.test(t))return R(creBrief());
  if(/\b(mangi|calori|protein|alimentazion|dieta|cibo|abitudin)/.test(t)){const p=fitP(),T=p?nutTargets(p):null;if(!T)return R('Completa l\'anamnesi del coach per avere i numeri guida dell\'alimentazione.');const N=nutState(p);
    return R(`Stima indicativa: ${T.kcal[0].toLocaleString('it-IT')}–${T.kcal[1].toLocaleString('it-IT')} calorie e ${T.prot[0]}–${T.prot[1]} grammi di proteine al giorno. Abitudine di adesso: ${N.cur.t.toLowerCase()}, rispettata ${N.yes} ${plur(N.yes,'giorno','giorni')} su 14.`)}
  if(/\b(battito|hrv|salute|pressione|recupero|prontezza|apple watch|orologio)/.test(t)){const rd=readiness(),r=AREA_SAY.salute();return R(rd?`${rd.label}: ${rd.why.join(', ')}. ${rd.tip}`:r)}
  if(/\b(allenament|palestra|coach|peso|passi|dormito|sonno)/.test(t)){const p=fitP();if(!p||!anaOf(p))return R('Il coach non è ancora configurato: vai in Crescita, Coach, e fai l\'anamnesi.');const w=weightTrend(),lb=bodyLogs().filter(x=>x.weight).pop();
    return R(`${AREA_SAY.coach()}${lb?' Ultimo peso '+String(lb.weight).replace('.',',')+' kg'+(w?', '+(w.per>=0?'+':'')+w.per.toFixed(1).replace('.',',')+' kg a settimana':'')+'.':''}`)}
  {const k=/pianoforte|\bpiano\b/.test(t)?'piano':/chitarra/.test(t)?'chitarra':/inglese|english/.test(t)?'inglese':null;if(k)return R(eduSay(k))}
  if(/\b(briefing|riassunto|come va|situazione|com e la giornata|novita|aggiornami)\b/.test(t))return R(hudLine(homeBrief(),userName(),greetNow()));
  if(/\b(proposte|consigli|consigliami|suggerisci|suggerimenti)\b/.test(t)){const b=brainList();return R(b.length?`Ho ${b.length} ${plur(b.length,'proposta','proposte')}: `+b.slice(0,3).map(x=>x.t).join('; ')+'. Le trovi in Home, sotto «Atlas propone».':'Nessuna proposta: è tutto in ordine.')}
  if(/\b(libero|libera|liberi|impegnato|occupato|occupata|buchi|tempo libero)\b/.test(t)&&!/soldi|euro/.test(t))return R(freeSay(w.date||td));
  if(/\b(speso|spese|spendo|spendendo|uscite|costato|costa)\b/.test(t)){const p=periodOf(t),c=catIn(t,'exp');let sum=0,n=0;const by={};
    for(const x of S.tx.values()){if(x.type!=='exp'||isGiro(x)||x.date<p.from||x.date>p.to)continue;if(c&&x.cat!==c.id)continue;sum+=x.amount;n++;by[x.cat]=(by[x.cat]||0)+x.amount}
    if(c)return R(`${cap(p.lbl)} hai speso ${eur0(sum)} in ${c.name} (${n} ${plur(n,'movimento','movimenti')}).`);
    const top=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>catById(k).name+' '+eur0(v));return R(`${cap(p.lbl)} hai speso ${eur0(sum)}${top.length?'. Le voci più alte: '+top.join(', '):''}.`)}
  if(/\b(entrate|guadagnato|incassato|stipendio)\b/.test(t)){const p=periodOf(t);let sum=0;for(const x of S.tx.values())if(x.type==='inc'&&!isGiro(x)&&x.date>=p.from&&x.date<=p.to)sum+=x.amount;return R(`${cap(p.lbl)} sono entrati ${eur0(sum)}.`)}
  if(/(posso spendere|budget|disponibil|mi resta|restano|quanto spendere)/.test(t))return R(spendToday()!==null?`Oggi puoi spendere ${eur0(spendToday())}.${w.date&&w.date>td?' Per i giorni dopo la cifra si ricalcola con quello che spendi oggi.':''}${TA&&!TA.incomplete?' Sui conti hai '+eur0(TA.value)+' liberi fino alla prossima entrata.':''}`:'Per dirtelo mi servono i saldi dei conti: impostali in Altro, Conti e metodi.');
  if(/\b(saldo|saldi|sul conto|conti|quanto ho)\b/.test(t)){const l=S.settings.accounts.map(a=>[a.name,balanceOf(a)]).filter(x=>x[1]!==null);return R(l.length?l.map(([n,b])=>`${n}: ${eur0(b)}`).join(', ')+'.':'Non hai ancora impostato i saldi dei conti.')}
  if(/\bquando\b/.test(t)){const f=findSay(t);if(f&&!/^Non trovo/.test(f))return R(f);if(f&&!/scadenz|scade/.test(t))return R(f)}
  if(/\b(scadenz|scade|scadono|bollett|da pagare)/.test(t)){const l=upcomingDue(30);return R(l.length?'Nei prossimi 30 giorni: '+l.slice(0,5).map(x=>deEnt(x.t)+' '+dayName(x.d)).join('; ')+'.':'Nessuna scadenza nei prossimi 30 giorni.')}
  if(/\b(prossimo|prossima|dopo cosa|cosa c e dopo)\b/.test(t)){const n=nextEvent();return R(n?`Il prossimo è ${n.e.title}, ${n.d===td?'alle '+n.e.time+' ('+untilTxt(n.d,n.e.time)+')':untilTxt(n.d,n.e.time)}.`:'Non hai impegni nei prossimi 14 giorni.')}
  if(/\b(da fare|attivita|compiti|devo fare|in ritardo|cose da fare)\b/.test(t)){const ot=openTasks(),late=ot.filter(x=>x.due&&x.due<td),dd=ot.filter(x=>x.due===(w.date||td));
    if(!late.length&&!dd.length)return R(ot.length?`Niente in scadenza${w.date?' '+dayName(w.date):''}. Hai ${ot.length} ${plur(ot.length,'attività aperta','attività aperte')}: ${ot.slice(0,3).map(x=>x.title).join(', ')}.`:'Non hai attività aperte.');
    return R(`${late.length?'In ritardo: '+late.slice(0,3).map(x=>x.title).join(', ')+'. ':''}${dd.length?(w.date&&w.date!==td?cap(dayName(w.date)):'Per oggi')+': '+dd.slice(0,3).map(x=>x.title).join(', ')+'.':''}`)}
  if(/\bsettimana\b/.test(t)&&/\b(cosa|che|impegni|programma|agenda|ho)\b/.test(t)){const out=[];for(let i=0;i<7;i++){const d=addDays(td,i),ev=dayEvents(d);if(ev.length)out.push(cap(dayName(d))+': '+ev.map(e=>(e.time?e.time+' ':'')+e.title).join(', '))}return R(out.length?out.join('. ')+'.':'Settimana libera: nessun impegno nei prossimi 7 giorni.')}
  if(/\b(casa|manutenzion|caldaia|filtri|lettur)/.test(t)){const nx=itemsOf('maint').filter(m=>m.last).sort((a,b)=>maintNext(a).localeCompare(maintNext(b)))[0];return R(AREA_SAY.casa()+(nx?` La prossima: ${nx.name}, ${dayName(maintNext(nx))}.`:''))}
  if((w.date&&isQuestion(q))||/\b(oggi|agenda|impegni|programma|appuntamenti|giornata)\b/.test(t)&&/\b(cosa|che|quali|quanti|ho|programma|agenda|impegni|appuntamenti)\b/.test(t))return R(daySay(w.date||td));
  return null}
const isQuestion=q=>/\?\s*$/.test(q)||/^(cosa|che|quanto|quanti|quanta|quando|dove|come|chi|quale|quali|perche|ho |sono |c e|devo|posso)\b/.test(nrm(q));
function ansHtml(a){return a?`${esc(a.text)}${a.chips&&a.chips.length?`<span class="chips">${a.chips.map(c=>typeof c==='string'?`<button data-act="askq" data-v="${esc(c)}">${esc(c)}</button>`:`<button class="${c.cls||''}" data-act="${c.act}" data-v="${esc(c.v)}">${esc(c.l)}</button>`).join('')}</span>`:''}`:''}
function showAns(a){S.ans=a;const el=document.getElementById('hxans');const html=`${esc(a.text)}${a.chips&&a.chips.length?`<span class="chips">${a.chips.map(c=>typeof c==='string'?`<button data-act="askq" data-v="${esc(c)}">${esc(c)}</button>`:`<button class="${c.cls||''}" data-act="${c.act}" data-v="${esc(c.v)}">${esc(c.l)}</button>`).join('')}</span>`:''}`;
  if(el){el.hidden=false;el.innerHTML=html;jarRisposta(S.chiesto)}else toast(a.text)}
/* una sola porta d'ingresso per la barra: domanda → risposta; spesa o data → modulo; altrimenti chiedo */
const isTaskLike=q=>/^(\w+(are|ere|ire|arsi|ersi|irsi))\b/.test(nrm(q))&&!/^(fare il punto|ricordare cosa)/.test(nrm(q));
function handleSay(q,voice){S.chiesto=q;const Q=isQuestion(q),w=parseWhen(String(q).replace(/[?!]+/g,' ')),r=parseSay(q);
  if(cmdReply(q,voice)||cmdSay(q,voice))return;
  if(!Q&&parseWait(q)){routeText(q);return}
  if(!Q&&r&&r.amount){routeText(q);return}
  if(!Q&&(w.date||w.time)){routeText(q);return}
  if(!Q&&isTaskLike(q)){showAns({text:`Vuoi che aggiunga «${cap(q)}» alle attività?`,chips:[{act:'addtask',v:q,l:'Sì, aggiungi',cls:'pri'},{act:'askq',v:'aiuto',l:'No, era una domanda'}]});if(voice)speak('Vuoi che lo aggiunga alle attività?');return}
  const a=answer(q);if(a){showAns(a);if(voice||S.voiceReply)speak(a.text);return}
  if(isQuestion(q)){const a2={text:'Non ho capito la domanda. Posso risponderti su agenda, spese, saldi, attività e scadenze. Prova così:',chips:HELP_CHIPS.slice(0,4)};showAns(a2);if(voice)speak('Non ho capito. Prova a chiedermelo in un altro modo.');return}
  showAns({text:`Vuoi che aggiunga «${cap(q)}» alle attività?`,chips:[{act:'addtask',v:q,l:'Sì, aggiungi',cls:'pri'},{act:'askq',v:'aiuto',l:'No, era una domanda'}]});if(voice)speak('Vuoi che lo aggiunga alle attività?')}
/* microfono della barra: su iPhone il riconoscimento può accendersi e non rispondere mai (WebKit 321436), quindi ogni ascolto ha un limite.
   Prima che parta c'è più tempo, perché il telefono può chiedere il permesso; poi conta il silenzio.
   iPhone può anche chiudere l'ascolto senza dire che la frase è finita: se ha sentito qualcosa (recTxt), vale come frase. */
const MIC_MS=8000,MIC_START_MS=15000,MIC_PAUSA=2500;let rec=null,recT=null,recEnding=false,recTxt='';
/* chiude subito, senza aspettare conferme: una risposta in ritardo di questo ascolto viene ignorata */
function micStop(finito){clearTimeout(recT);const r=rec;rec=null;recEnding=false;recTxt='';document.body.classList.remove('listening');if(r){r.onstart=r.onresult=r.onerror=r.onend=null;try{finito?r.stop():r.abort()}catch(e){}}}
function micStart(inputId,ripresa){const SR=window.SpeechRecognition||window.webkitSpeechRecognition,field=()=>document.getElementById(inputId);
  if(!SR){toast('Qui il microfono di Atlas non è disponibile: tocca il campo e usa il microfono della tastiera');field()?.focus();return}
  /* fine dell'ascolto: se c'è una frase si risponde, altrimenti lo si dice; zitto solo se l'ha chiuso chi parlava */
  const chiudi=()=>{const q=recTxt.trim(),voluto=recEnding;micStop(!!q);if(q){const f=field();if(f)f.value='';handleSay(q,true)}else if(!voluto){jarMuto(true);toast('Non ti ho sentito: riprova o tocca il campo e usa il microfono della tastiera')}};
  if(rec){if(recEnding){chiudi();return} /* secondo tocco: finisci; se il telefono non conferma, chiudi lo stesso */
    recEnding=true;clearTimeout(recT);recT=setTimeout(chiudi,recTxt?700:1500);try{rec.stop()}catch(e){chiudi()}return}
  const wait=ms=>{clearTimeout(recT);recT=setTimeout(chiudi,ms)};let partito=0;
  /* subito dopo una risposta a voce l'iPhone può rifiutare il microfono, ancora occupato: si riprova una volta sola */
  const riprova=()=>{if(ripresa||recEnding||recTxt||partito&&Date.now()-partito>1200)return false;micStop();document.body.classList.add('listening');recT=setTimeout(()=>{document.body.classList.remove('listening');if(field()&&document.visibilityState==='visible')micStart(inputId,true)},400);return true};
  jarMuto(false);rec=new SR();rec.lang='it-IT';rec.interimResults=true;rec.maxAlternatives=1;document.body.classList.add('listening');wait(MIC_START_MS);
  rec.onstart=()=>{partito=Date.now();if(!recEnding)wait(MIC_MS)};
  rec.onresult=e=>{let txt='';for(const r of e.results)txt+=r[0].transcript;recTxt=txt;const inp=field();if(inp)inp.value=txt;if(e.results[e.results.length-1].isFinal)chiudi();else if(!recEnding)wait(txt.trim()?MIC_PAUSA:MIC_MS)};
  rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){micStop();toast('Permesso del microfono negato: usa il microfono della tastiera')}else if(!riprova())chiudi()};
  rec.onend=()=>{if(!riprova())chiudi()};try{rec.start()}catch(e){if(!riprova())chiudi()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')micStop()});
/* ===================== COMANDI =====================
   «sposta il dentista a venerdì», «segna fatta la spesa», «annulla la cena di domani»: agiscono su voci che esistono già.
   Tre passi separati: `parseCmd` capisce la frase, `cmdFind` trova le voci, `cmdAsk` chiede. Si modifica solo in `cmdRun`, dopo il sì. */
const CMD_SI=/^(?:si|ok|okay|va bene|conferma|confermo|procedi|certo|esatto)\b/,CMD_NO=/^(?:no|lascia stare|lascia perdere|niente|annulla)$/;
const CMD_GEN=/^(?:impegn[oi]|appuntament[oi]|event[oi]|attivita|compit[oi]|promemoria|scadenza|scadenze|voce)$/;
const CMD_NUM={un:1,"un'":1,una:1,uno:1,due:2,tre:3,quattro:4,cinque:5,sei:6,sette:7,otto:8,dieci:10,quindici:15,venti:20,trenta:30};
/* una destinazione è valida solo se, tolti giorno e ora, non resta altro */
function cmdWhen(x){let s=' '+x.trim()+' ';const sera=/\b(?:sera|stasera|pomeriggio)\b/.test(s);
  if(/^ (?:la |alla )?(?:prossima settimana|settimana prossima) $/.test(s))return {date:addDays(todayStr(),7),time:null};
  s=s.replace(/^ al (?=\d)/,' il ').replace(/^ (?:al|a|per|entro) /,' ').replace(/^ le (?=\d)/,' alle ');
  const w=parseWhen(s.trim());if(!w.date&&!w.time)return null;
  if(w.title.toLowerCase().replace(/\b(?:prossim[oa]|di|del|della|mattina|mattino|pomeriggio|sera|il|la|alle|e)\b/g,'').trim())return null;
  if(w.time&&sera&&w.time<'12:00')w.time=pad(Number(w.time.slice(0,2))+12)+w.time.slice(2);
  return {date:w.date,time:w.time}}
function cmdTo(rest,verb){const back=/^anticip/.test(verb)||/\bindietro\b/.test(rest);
  const r=rest.match(/^(.*?)\s*(?:\b(?:in )?(?:avanti|indietro)\s+)?\b(di|tra|fra)\s+(mezz['a]\s*|un['ao]?\s*|\d+\s*|due |tre |quattro |cinque |sei |sette |otto |dieci |quindici |venti |trenta )(ora|ore|minut[oi]|giorn[oi]|settiman[ae]|mes[ei])$/);
  if(r){const m=/^mezz/.test(r[3]),n=m?.5:CMD_NUM[r[3].trim()]||Number(r[3])||1,u=r[4],s=back?-1:1;
    const days=/^giorn/.test(u)?n:/^settiman/.test(u)?n*7:0,mon=/^mes/.test(u)?n:0,mins=/^or/.test(u)?n*60:/^min/.test(u)?n:0;
    if(r[2]!=='di'){if(!mins)return {what:r[1],to:{date:mon?addMonths(todayStr(),mon):addDays(todayStr(),days)}}}
    else return {what:r[1],to:{rel:{days:s*days,mon:s*mon,mins:s*mins}}}}
  const re=/(?:^|\s)(a|al|alla|alle|per|entro)\s+/g;let m;
  while((m=re.exec(rest))){const w=cmdWhen(m[1]+' '+rest.slice(m.index+m[0].length));if(w)return {what:rest.slice(0,m.index),to:w};re.lastIndex=m.index+1}
  if(/\b(?:di|del|dell'|delle|della)\s*(?:oggi|domani|dopodomani|luned|marted|mercoled|gioved|venerd|sabato|domenica|\d)/.test(rest))return {what:rest,to:null};
  const w=parseWhen(rest);return w.date?{what:w.title,to:{date:w.date,time:w.time}}:{what:rest,to:null}}
/* → {verb:'mov'|'done'|'del', what, to, sure, only}. `sure` falso: la frase vale come comando solo se trova la voce */
function parseCmd(raw){let q=String(raw||'').toLowerCase().replace(/[’`]/g,"'").replace(/[.!]+\s*$/,'').replace(/\s+/g,' ').trim(),gen=false;
  q=q.replace(/^(?:ehi |ok )?atlas,? /,'').replace(/^per favore,? /,'').replace(/,? per favore$/,'');
  q=q.replace(/^(?:puoi|potresti|vorrei|voglio)\s+(?=(?:spost|rimand|rinvi|postic|antic|annull|cancell|elimin)\w*re\b|toglier[ei]?\b)/,()=>{gen=true;return ''});
  if(/\?$/.test(q)){if(!gen)return null;q=q.replace(/\s*\?+$/,'')}
  if(/€|\beuro\b/.test(q))return null;let m;const I=gen?'(?:re)?':'';
  if((m=q.match(new RegExp(`^(sposta${I}|spostami|rimanda${I}|rimandami|rinvia${I}|posticipa${I}|anticipa${I})(?:\\s+(.*))?$`))))return {verb:'mov',sure:true,...cmdTo(m[2]||'',m[1])};
  if((m=q.match(new RegExp(`^(annulla${I}|cancella${I}|elimina${I}|disdici|rimuovi|togli(?:ere)?)\\s+(.+)$`))))return {verb:'del',sure:true,what:m[2]};
  const K=w=>/^arriv/.test(w)?['wait']:/^pagat/.test(w)?['dl','bill','task']:null,P='(fatt|complet[a]?t|finit|arrivat|pagat|chius)[oaie]';
  if((m=q.match(new RegExp(`^(?:segna|segnami|metti)\\s+(?:come )?${P}\\s+(.+)$`))))return {verb:'done',sure:true,what:m[2],only:K(m[1])};
  if((m=q.match(new RegExp(`^(?:segna|segnami|metti)\\s+(.+?)\\s+(?:come )?${P}$`))))return {verb:'done',sure:true,what:m[1],only:K(m[2])};
  if((m=q.match(/^(?:spunta|completa)\s+(.+)$/)))return {verb:'done',sure:true,what:m[1]};
  if(/\d/.test(q))return null;
  if((m=q.match(new RegExp(`^(?:ho |abbiamo |è |e' |sono )?${P}\\s+(.+)$`)))||(m=q.match(/^(chiud)i\s+(.+)$/)))return {verb:'done',sure:false,what:m[2],only:K(m[1])};
  if((m=q.match(new RegExp(`^(.+?)\\s+(?:è |e' |sono )?${P}$`))))return {verb:'done',sure:false,what:m[1],only:K(m[2])};
  return null}
function cmdFind(c){const t=todayStr(),w=parseWhen(c.what.replace(/\b(?:delle|dalle|dell')\s*(?=\d)/g,'alle ')),all=nrm(w.title).split(' ').filter(x=>x.length>=3&&!STOP.has(x));
  const words=all.filter(x=>!CMD_GEN.test(x)),gen=all.find(x=>CMD_GEN.test(x))||'',kinds=c.only||(/^(?:impegn|appunt|event)/.test(gen)?['ev']:/^(?:attiv|compit)/.test(gen)?['task']:/^scad/.test(gen)?['dl','bill','maint']:null);
  if(!words.length&&!w.date&&!w.time)return {words,list:[],empty:true};
  const sc=x=>{const ws=nrm(x).split(/[ .,]+/);return words.reduce((s,q)=>s+(ws.includes(q)?1:ws.some(y=>y.length>=3&&y.startsWith(q.length>4?q.slice(0,-1):q))?.9:0),0)};
  const need=c.sure?Math.max(.9,words.length/2):words.length*.9,out=[],add=(k,it,title,d,extra)=>{const s=sc(title+' '+(extra||''));if(words.length?s>=need:k==='ev'||!w.time)out.push({k,id:it.id,it,title,d:d||'',time:k==='ev'?it.time||'':'',s})};
  const run=from=>{const on=d=>!from||(d&&(d===from||(from===addDays(t,7)&&d===t))),ok=k=>!kinds||kinds.includes(k);out.length=0;
    if(ok('ev')&&c.verb!=='done')for(const e of itemsOf('ev')){if(w.time&&from!==undefined&&e.time!==w.time)continue;const a=e.date>t?e.date:t;let d='';for(let i=0;i<(e.rep&&e.rep!=='none'?370:1);i++){const x=addDays(a,i);if(occursOn(e,x)&&on(x)){d=x;break}}if(d)add('ev',e,e.title,d,e.place)}
    if(ok('task'))for(const x of openTasks())if(on(x.due))add('task',x,x.title,x.due);
    if(ok('wait'))for(const x of waitsOpen())if(on(x.due))add('wait',x,x.title,x.due,x.who);
    if(ok('dl'))for(const x of S.settings.deadlines||[])if(on(x.date))add('dl',x,x.name,x.date);
    if(ok('bill'))for(const x of itemsOf('bill'))if(!x.paid&&on(x.due))add('bill',x,'Bolletta '+billName(x),x.due);
    if(ok('maint'))for(const x of itemsOf('maint'))if(on(maintNext(x)))add('maint',x,x.name,maintNext(x));return out.length};
  let miss=false;if(!run(w.date||null)&&words.length&&(w.date||w.time)&&c.sure){miss=!!run(undefined)}
  /* chiudere un sollecito non chiude l'attesa: vale la voce, non la sua copia */
  let l=out.filter(x=>!(x.it.wref&&out.some(y=>y.id===x.it.wref)));if(c.verb==='mov'&&c.to&&!c.to.date&&(c.to.time||c.to.rel?.mins))l=l.filter(x=>x.k==='ev');
  const top=Math.max(0,...l.map(x=>x.s));l=l.filter(x=>x.s===top).sort((a,b)=>(a.d||'9').localeCompare(b.d||'9')||a.time.localeCompare(b.time));
  return {words,list:l,miss}}
const cmdAt=(d,time)=>(d?dayName(d):'senza data')+(time?' alle '+time:'');
/* dove finisce la voce: giorno, ora e fine con la stessa durata */
function cmdDest(x,to){const t=todayStr(),r=to.rel;let d=to.date||x.d||t,time=x.time?to.time||x.time:to.time||'';
  if(r){if(x.k!=='ev'&&d<t)d=t;if(r.mon)d=addMonths(d,r.mon);if(r.days)d=addDays(d,r.days);if(r.mins&&x.time){const n=mm(x.time)+r.mins,o=Math.floor(n/1440),z=n-o*1440;if(o)d=addDays(d,o);time=pad(Math.floor(z/60))+':'+pad(z%60)}}
  let end='';if(x.k==='ev'&&time&&x.it.end&&x.time&&x.it.end>x.time){const e=mm(time)+mm(x.it.end)-mm(x.time);if(e<1440)end=pad(Math.floor(e/60))+':'+pad(e%60)}
  return {d,time:x.k==='ev'?time:'',end}}
const cmdRep=x=>x.k==='ev'&&x.it.rep&&x.it.rep!=='none';
const cmdLive=x=>x.k==='dl'?(S.settings.deadlines||[]).find(y=>y.id===x.id):getItem(x.id);
function cmdShow(c,text,chips,voice){S.cmd=c;const a={cmd:true,text,chips:chips||[]};
  if(document.getElementById('hxans'))showAns(a);else{go('home');setTimeout(()=>{S.cmd=c;showAns(a)},450)}
  if(voice)speak(text)}
function cmdEnd(text){S.cmd=null;S.ans=null;const el=document.getElementById('hxans');if(el)el.hidden=true;if(text)toast(text)}
const CMD_NOCHIP={act:'cmdno',v:'',l:'No'};
/* vero se la frase era un comando e ha avuto risposta */
function cmdSay(q,voice){const c=parseCmd(q);if(!c)return false;const f=cmdFind(c);if(!f.list.length&&!c.sure)return false;
  if(f.empty){cmdShow(null,c.verb==='mov'?'Cosa devo spostare? Per esempio: «sposta il dentista a venerdì».':c.verb==='del'?'Cosa devo togliere? Per esempio: «annulla la cena di domani».':'Cosa hai fatto? Per esempio: «segna fatta la spesa».',[],voice);return true}
  if(!f.list.length){cmdShow(null,`Non trovo «${f.words.join(' ')||cut(c.what,40)}» in ${c.verb==='mov'||c.verb==='del'?'agenda o tra le attività':'ciò che hai da fare'}. Non ho cambiato nulla.`,[{act:'addtask',v:q,l:'Aggiungi come attività'}],voice);return true}
  c.list=f.list.slice(0,4);c.more=f.list.length-c.list.length;c.miss=f.miss;
  if(f.list.length>1){cmdShow(c,`Quale? Ne ho trovate ${f.list.length}${c.more?', ecco le più vicine':''}.`,[...c.list.map((x,i)=>({act:'cmdpick',v:String(i),l:cap(x.d?shortDate(x.d):'senza data')+(x.time?' '+x.time:'')+' · '+x.title})),{act:'cmdno',v:'',l:'Nessuna'}],voice);return true}
  cmdAsk(c,c.list[0],voice);return true}
function cmdAsk(c,x,voice){c.x=x;const pre=c.miss?'In quella data non la trovo, ma c\'è questa. ':'',T=`«${x.title}»`,solo=cmdRep(x)?' Cambia solo questa volta, le altre restano.':'';
  if(c.verb!=='done'&&['dl','bill','maint'].includes(x.k)){S.cmd=c;cmdShow(c,`${pre}${T} è una ${x.k==='maint'?'manutenzione':'scadenza da pagare'}, prevista ${cmdAt(x.d)}: si cambia dalla sua scheda.`,[{act:'cmdopen',v:'',l:'Apri la scheda',cls:'pri'},CMD_NOCHIP],voice);return}
  if(c.verb==='mov'){if(!c.to){const t=todayStr();cmdShow(c,`${pre}${T} è ${cmdAt(x.d,x.time)}. Per quando?`,[[1,'Domani'],[2,cap(dayName(addDays(t,2)))],[7,'Tra una settimana']].map(([n,l])=>({act:'cmdto',v:addDays(t,n),l})).concat({...CMD_NOCHIP,l:'Lascia stare'}),voice);return}
    const n=cmdDest(x,c.to);if(n.d===x.d&&n.time===x.time){cmdShow(null,`${T} è già ${cmdAt(x.d,x.time)}. Non ho cambiato nulla.`,[],voice);return}
    c.n=n;const hit=x.k==='ev'&&n.time?dayEvents(n.d).find(e=>e.id!==x.id&&e.time&&e.time<(n.end||n.time+'z')&&(evEnd(e)>n.time||e.time===n.time)):null,past=n.d<todayStr()||(n.d===todayStr()&&n.time&&n.time<nowHM());
    cmdShow(c,`${pre}Sposto ${T} da ${cmdAt(x.d,x.time)} a ${cmdAt(n.d,n.time)}?${solo}${hit?` Attenzione: a quell'ora hai già «${hit.title}».`:''}${past?' Attenzione: è un momento già passato.':''}${c.to.time&&x.k!=='ev'?' Qui non c\'è un orario, cambio solo il giorno.':''}`,[{act:'cmdgo',v:'',l:'Sì, sposta',cls:'pri'},CMD_NOCHIP],voice);return}
  if(c.verb==='del'){cmdShow(c,`${pre}Tolgo ${T}, ${cmdAt(x.d,x.time)}?${solo}`,[{act:'cmdgo',v:'',l:'Sì, togli',cls:'pri'},CMD_NOCHIP],voice);return}
  const pay=['dl','bill'].includes(x.k)&&x.it.amount;
  cmdShow(c,`${pre}${x.k==='wait'?`Segno arrivato ${T}?`:pay?`Segno pagata oggi ${T}, ${eur(x.it.amount)}? La spesa finisce anche in Finanze.`:`Segno fatta oggi ${T}?`}`,[{act:'cmdgo',v:'',l:x.k==='wait'?'Sì, arrivato':pay?'Sì, pagata':'Sì, fatta',cls:'pri'},CMD_NOCHIP],voice)}
/* risposta scritta o detta a una conferma aperta: sì, no, oppure la data che mancava */
function cmdReply(q,voice){const c=S.cmd;if(!c||!S.ans?.cmd)return false;const t=nrm(q).replace(/[.,]+$/,'');
  if(CMD_NO.test(t)){cmdEnd('Non ho cambiato nulla');return true}
  if(c.x&&c.verb==='mov'&&!c.to){const w=cmdWhen(q.toLowerCase());if(w&&(w.date||c.x.k==='ev')){c.to=w;cmdAsk(c,c.x,voice);return true}return false}
  if(c.x&&S.ans.chips.some(b=>b.act==='cmdgo')&&CMD_SI.test(t)&&t.split(' ').length<=3){cmdRun();return true}
  return false}
async function cmdRun(){const c=S.cmd;if(!c||!c.x)return;const x=c.x,it=cmdLive(x);cmdEnd();
  if(!it||it.done||it.paid||JSON.stringify(it)!==JSON.stringify(x.it)){toast('Nel frattempo è cambiata: riprova');return}
  if(c.verb==='done'){if(x.k==='task')await areaAct('tdone',x.id);else if(x.k==='wait')await waitToggle(x.id);else if(x.k==='maint')await areaAct('mdone',x.id);else if(x.k==='bill')await casaPay('bill',x.id);
    else if(!x.it.amount){const nx=dlClose(x.id);if(nx!==undefined)toast(nx?'Fatto: prossima '+dayName(nx):'Scadenza completata')}
    else if(x.it.area==='casa')await casaPay('dl',x.id);else openEntry(null,{type:'exp',cat:x.it.cat||null,note:x.it.name,buf:toIn(x.it.amount).replace(/,00$/,''),more:false,dl:x.id});return}
  const uid=x.k+'-'+x.id,inCal=(calRec().m||{})[uid],rep=cmdRep(x);
  if(c.verb==='del'){if(rep){if(await saveItems([{...it,skip:[...(it.skip||[]),x.d],upd:Date.now()}]))toast('Saltato '+dayName(x.d)+': '+x.title,()=>saveItems([it]))}
    else if(await saveItems([],[x.id]))toast(inCal?'Tolto qui: toglilo anche dal calendario dell\'iPhone':'Tolto: '+x.title,()=>saveItems([it]));return}
  const n=c.n,msg=`Spostato: ${x.title}, ${cmdAt(n.d,n.time)}`,up=Date.now();
  if(x.k!=='ev'){if(await saveItems([{...it,due:n.d}])){if(inCal)calOffer(uid,msg);else toast(msg,()=>saveItems([it]))}return}
  const mv={date:n.d,time:n.time,end:n.end,upd:up};
  if(rep){const k={...it,...mv,id:nid(),rep:'none',until:'',skip:[],created:up};if(await saveItems([{...it,skip:[...(it.skip||[]),x.d],upd:up},k])){if(inCal)calOffer(uid,msg);else toast(msg,()=>saveItems([it],[k.id]))}return}
  if(await saveItems([{...it,...mv}])){if(inCal)calOffer(uid,msg);else toast(msg,()=>saveItems([it]))}}
function cmdAct(act,val){const c=S.cmd;if(act==='cmdno'){cmdEnd('Non ho cambiato nulla');return}if(!c)return;
  if(act==='cmdpick'){const x=c.list[Number(val)];if(x)cmdAsk(c,x)}
  else if(act==='cmdto'){c.to={date:val,time:null};cmdAsk(c,c.x)}
  else if(act==='cmdopen'){const x=c.x;cmdEnd();openForm(x.k,x.id)}
  else cmdRun()}
/* ===================== SCENA E VETRO =====================
   Il paesaggio della Home con la profondità e le lastre di Liquid Glass, in un solo contesto WebGL2. Niente dati: solo pixel.
   Il canvas è alto il doppio: sopra la scena, sotto le lastre, che 148 copia nel canvas che scorre insieme al testo.
   `disegna` = scena in una texture con le sue versioni ridotte (servono per sfocare); `lastre` = vetri che pescano da lì.
   Le immagini in `scena/` sono disegnate da noi (modello in Blender): otto momenti del giorno e una mappa di profondità. */
const VS_QUAD=`#version 300 es
in vec2 a;uniform vec4 q;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(q.xy+a*q.zw,0.,1.);}`;
const FS_BASE=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 R;uniform float T;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`;
const FS_SCENA=FS_BASE+`
uniform sampler2D A,B,Z;uniform float M,stelle,foschia;uniform vec2 tilt;uniform vec3 luna;uniform float fase;uniform vec3 luce,velo;uniform float ar,gua;uniform vec2 dice;
float prof(vec2 u){return texture(Z,u).r*2.7;}
void main(){
 vec2 p=vec2(v.x,1.-v.y);                       // 0,0 in alto a sinistra
 float k=(R.x/R.y)/ar;vec2 u=k<1.?vec2(.5+(p.x-.5)*k,p.y):vec2(p.x,(p.y-.35)/k+.35);
 u=.5+(u-.5)*.93;vec2 w=u;
 for(int i=0;i<5;i++)w=u+tilt*prof(w)*vec2(.055,.03);
 float z=prof(w),z2=prof(w+vec2(0,.004));
 float sky=1.-smoothstep(.02,.06,z);
 // riflessi vivi sull'acqua e vapori che scorrono
 float giu=smoothstep(.60,.72,w.y);w.x+=giu*(ns(vec2(w.x*50.,w.y*260.+T*.9))-.5)*.0035;
 vec3 c=mix(texture(A,w).rgb,texture(B,w).rgb,M);c=1.-pow(1.-c,vec3(gua));
 if(stelle>.01){vec2 g=u*vec2(R.x/R.y,1.)*95.,i=floor(g);float h=h1(i);vec2 f=fract(g)-.5-(vec2(h1(i+7.),h1(i+13.))-.5)*.7;
  float s=step(.80,h)*pow(h1(i+3.),5.)*exp(-dot(f,f)*190.)*(.7+.3*sin(T*(1.+3.*h)+h*40.));c+=sky*stelle*s*2.6*mix(vec3(1,.85,.7),vec3(.75,.87,1),h1(i+5.))*smoothstep(.40,.12,u.y);
  float vl=fb(vec2(u.x*2.+u.y*1.6,u.y*3.-u.x*1.5)*2.);c+=sky*stelle*vec3(.05,.06,.11)*pow(vl,2.)*exp(-pow((u.x*.9+u.y*1.5-.72)*5.,2.))*1.7;}
 vec2 lp=(p-luna.xy)*vec2(R.x/R.y,1.)/.024;float r=length(lp);
 if(luna.z>.01){float e=smoothstep(1.,.93,r),nz=sqrt(max(0.,1.-r*r));float l=smoothstep(-.06,.2,dot(vec3(lp,nz),vec3(sin(fase),0.,cos(fase))));
  c=mix(c,vec3(.95,.93,.86)*(.62+.38*fb(lp*2.3+4.))*l+vec3(.02,.025,.04),e*sky*luna.z);c+=sky*luna.z*vec3(.42,.5,.66)*(.22*exp(-r*.62)+.05*exp(-r*.16));}
 float nb=fb(vec2(w.x*3.2-T*.012+tilt.x*.3,w.y*9.+T*.004));nb=smoothstep(.42,.85,nb)*smoothstep(.12,.3,z)*smoothstep(.98,.5,z);
 c=mix(c,luce*(.35+.65*dot(c,vec3(.33))+.12),nb*foschia);
 c*=mix(vec3(1),velo,smoothstep(.42,.0,p.y)*.75);
 float bz=max(0.,abs(p.y-dice.x)-dice.y)/.055,mb=exp(-bz*bz)*(.72+.28*smoothstep(.62,.3,abs(p.x-.5)));float lb=dot(c,vec3(.3,.59,.11));c*=mix(1.,min(.72,.30/max(lb,.001)),mb);
 c*=mix(1.,.72,smoothstep(.6,1.,p.y));c+=luce*luce*.13*pow(smoothstep(.72,1.,p.y),1.6)*(1.-.5*abs(p.x-.5)*2.);
 o=vec4(c+(h1(gl_FragCoord.xy+fract(T))-.5)/255.,1.);}`;
const FS_VETRO=FS_BASE+`
uniform sampler2D S;uniform vec4 box;uniform float rad,px,tipo,voce,fuoco;uniform vec2 L;uniform vec3 luce,tinta;
vec3 pr(vec2 p,float l){return textureLod(S,vec2(p.x/R.x,1.-p.y/R.y),l).rgb;}
vec3 sf(vec2 p,float l,float d){vec3 c=pr(p,l)*2.;for(int i=0;i<8;i++){float a=float(i)*.7854+.3;c+=pr(p+vec2(cos(a),sin(a))*d,l);}return c/10.;}
float sd(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
void main(){
 float pad=40.;vec2 hs=box.zw*.5,c0=box.xy+hs,p=box.xy-pad+vec2(v.x,1.-v.y)*(box.zw+2.*pad),q=p-c0;
 if(tipo>.5){ // la sfera
  float Rr=hs.x,r=length(q)/Rr;vec2 n=q/max(length(q),.001);float aa=1.5/Rr/px;
  if(r>1.){float s=exp(-pow(max(0.,length((q-vec2(0,14))/Rr)-.86)*3.6,2.))*.5;vec3 al=luce*exp(-(r-1.)*9.)*(.10+.35*voce);o=vec4(al*(1.-s),max(s,0.)*smoothstep(1.4,1.05,r))*smoothstep(1.42,1.15,r);return;}
  float on=sin(r*24.-T*7.)*voce*smoothstep(0.,.3,r);
  float nz=sqrt(max(0.,1.-r*r));float f=r*(1.+1.15*pow(r,5.))+on*.05;
  vec2 cs=vec2(R.x*.5,R.y*.40);vec3 c;for(int i=0;i<3;i++){float ca=1.+float(i-1)*.035*r*r;c[i]=pr(cs+n*f*Rr*1.95*ca,.6)[i];}
  c*=1.15;float ce=smoothstep(1.0,.72,r);float lc=dot(c,vec3(.3,.59,.11));c*=mix(1.,min(1.,.20/max(lc,.001)),ce);c=mix(c,tinta*.6,smoothstep(.95,.35,r)*.60);
  float fr=pow(1.-nz,3.2);vec3 am=sf(c0+n*Rr*1.25,4.,26.);c+=am*fr*.75+luce*fr*.16;
  vec3 N=vec3(n*r,nz);vec3 l3=normalize(vec3(L*1.25,.30));vec2 lq=vec2(dot(n*r,L)-.845,dot(n*r,vec2(-L.y,L.x)));float s=exp(-lq.x*lq.x*900.-lq.y*lq.y*60.);c+=vec3(1)*s*.75+luce*pow(max(0.,dot(N,l3)),7.)*.10;
  vec3 l4=normalize(vec3(-L,.30));c+=luce*pow(max(0.,dot(N,l4)),11.)*(.42+voce*.5);
  float rim=smoothstep(.965,.99,r)*(.25+.75*pow(abs(dot(n,L)),2.));c+=mix(luce,vec3(1),.5)*rim*.55;
  c+=luce*voce*.16*(.5+.5*on/max(voce,.01))*smoothstep(1.,.2,r);
  float al=smoothstep(1.,1.-aa,r);o=vec4(c*al,al);return;}
 float d=sd(q,hs,rad);vec2 e=vec2(.6,0);vec2 n=normalize(vec2(sd(q+e.xy,hs,rad)-sd(q-e.xy,hs,rad),sd(q+e.yx,hs,rad)-sd(q-e.yx,hs,rad))+1e-5);
 if(d>.7){float s=.40*exp(-pow(max(0.,sd(q-vec2(0,12),hs-4.,rad))/17.,2.));s*=smoothstep(40.,26.,d);o=vec4(0,0,0,s*fuoco);return;}
 float bz=min(20.,min(hs.x,hs.y)*.62),t=clamp(-d/bz,0.,1.),pend=pow(1.-t,2.3);   // pendenza del bordo
 vec2 of=-n*pend*bz*2.5;vec2 b=p+of;
 vec3 nit=vec3(pr(b-n*pend*3.2,.8).r,pr(b,.8).g,pr(b+n*pend*3.2,.8).b);
 vec3 sfo=sf(p+(c0-p)*.03,3.1*1.,11.);
 vec3 c=mix(sfo,nit,smoothstep(.12,.75,pend));
 float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,1.45);
 float cap=mix(.155,.40,smoothstep(.15,.9,pend));c*=min(1.,cap/max(lu,.001)*.85+.15*cap);
 c=mix(c,tinta,mix(.46,.05,smoothstep(.0,.8,pend)));
 float nl=dot(n,L);float filo=smoothstep(2.1,.6,-d)*smoothstep(-.1,-.9,d-.5)+smoothstep(1.7,.4,-d)*.35;
 c+=mix(luce,vec3(1),.55)*filo*(.05+.80*pow(max(nl,0.),3.)+.34*pow(max(-nl,0.),4.))*(.55+.45*smoothstep(-1.,1.,dot(q/hs,L)));
 c+=luce*pend*(.07*pow(max(nl,0.),2.)+.12*pow(max(-nl,0.),2.));
 float ri=exp(-pow((dot(q,vec2(.86,-.5))/hs.x+.55-L.x*.3)*3.4,2.));c+=vec3(1)*ri*.022;
 float al=smoothstep(.7,-.7,d)*fuoco;o=vec4(c*al,al);}`;
class Vetro{
 constructor(cv){this.cv=cv;const g=this.g=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)throw new Error('WebGL2 assente');
  const pr=(f)=>{const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS_QUAD],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));g.attachShader(P,h)}g.bindAttribLocation(P,0,'a');g.linkProgram(P);const u={};for(let i=0,n=g.getProgramParameter(P,g.ACTIVE_UNIFORMS);i<n;i++){const a=g.getActiveUniform(P,i).name;u[a]=g.getUniformLocation(P,a)}return{P,u}};
  this.s=pr(FS_SCENA);this.v=pr(FS_VETRO);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);this.t={};this.f=g.createFramebuffer();this.ft=g.createTexture()}
 immagine(k,src){if(this.t[k])return this.t[k].p;const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([8,12,24,255]));
  const o=this.t[k]={t};o.p=new Promise(r=>{const i=new Image;i.onerror=()=>{if(this.t[k]===o)delete this.t[k];r()};i.onload=()=>{if(this.t[k]!==o)return r();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);o.ok=true;o.ar=i.width/i.height;r()};i.src=src});return o.p}
 misura(w,h,s){if(this.w===w&&this.h===h&&this.S===s)return;Object.assign(this,{w,h,S:s});this.pw=Math.round(w*s);this.ph=Math.round(h*s);this.cv.width=this.pw;this.cv.height=this.ph*2;const g=this.g;g.bindTexture(g.TEXTURE_2D,this.ft);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,this.pw,this.ph,0,g.RGBA,g.UNSIGNED_BYTE,null);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.MIRRORED_REPEAT],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);g.bindFramebuffer(g.FRAMEBUFFER,this.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.ft,0)}
 usa(p,U){const g=this.g;g.useProgram(p.P);for(const k in U){const l=p.u[k];if(!l)continue;const x=U[k];typeof x==='number'?g.uniform1f(l,x):g['uniform'+x.length+'fv'](l,x)}}
 scena(o){const g=this.g,{w,h}=this,W=this.pw,H=this.ph;g.disable(g.BLEND);
  const tx=(i,t)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t)};
  this.usa(this.s,{...o,R:[w,h],q:[0,0,1,1],ar:this.t[o.a].ar||.4617});tx(0,this.t[o.a].t);tx(1,this.t[o.b].t);tx(2,this.t.z.t);g.uniform1i(this.s.u.A,0);g.uniform1i(this.s.u.B,1);g.uniform1i(this.s.u.Z,2);
  g.bindFramebuffer(g.FRAMEBUFFER,this.f);g.viewport(0,0,W,H);g.drawArrays(g.TRIANGLE_STRIP,0,4);
  g.bindFramebuffer(g.READ_FRAMEBUFFER,this.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,null);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.blitFramebuffer(0,0,W,H,0,H,W,2*H,g.COLOR_BUFFER_BIT,g.NEAREST);g.bindFramebuffer(g.FRAMEBUFFER,null);
  tx(0,this.ft);g.generateMipmap(g.TEXTURE_2D)}
 lastre(o,lastre){const g=this.g,{w,h,S}=this,W=this.pw,H=this.ph;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.ft);g.viewport(0,0,W,H);g.enable(g.SCISSOR_TEST);g.scissor(0,0,W,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  this.usa(this.v,{R:[w,h],T:o.T,px:S,L:o.L,luce:o.luce,tinta:o.tinta});g.uniform1i(this.v.u.S,0);
  for(const l of lastre){const P=40,x=l.x-P,y=l.y-P,a=l.w+2*P,b=l.h+2*P;if(y>h||y+b<0)continue;this.usa(this.v,{q:[(x+a/2)/w*2-1,1-(y+b/2)/h*2,a/w,b/h],box:[l.x,l.y,l.w,l.h],rad:Math.min(l.r,l.h/2),tipo:l.sfera?1:0,voce:l.voce||0,fuoco:l.f??1});g.drawArrays(g.TRIANGLE_STRIP,0,4)}
  g.disable(g.SCISSOR_TEST)}
}
/* ===================== HOME: LA SFERA =====================
   In quest'ordine: la sfera con il prossimo impegno, il punto a parole, saldo, prossimi tre impegni, scadenze.
   Tutto il resto (cose da decidere, attività, aree, «Tengo d'occhio») sta un tocco più in là, nella scheda «Il punto» (150).
   Toccare la sfera accende il microfono; la tastiera in alto a destra apre la stessa barra senza microfono. */
const nextEvents=n=>{const t=todayStr(),hm=nowHM(),out=[];for(let i=0;i<14&&out.length<n;i++){const d=addDays(t,i);for(const e of dayEvents(d))if(i||!e.time||evEnd(e)>hm)out.push({e,d})}return out.slice(0,n)};
/* scadenze e bollette aperte nei prossimi 30 giorni, le scadute per prime */
function nextDue(){const lim=addDays(todayStr(),30),out=[];
  for(const x of S.settings.deadlines||[])if(x.date<=lim)out.push({k:'dl',id:x.id,d:x.date,t:x.name,a:x.amount||0});
  for(const b of billsOpen())if(b.due<=lim)out.push({k:'bill',id:b.id,d:b.due,t:(b.pay==='rid'?'Addebito ':'Bolletta ')+billName(b),a:b.amount});
  return out.sort((a,b)=>a.d.localeCompare(b.d))}
const minsTo=(d,time)=>Math.max(1,Math.round((new Date(d+'T'+time+':00')-new Date())/6e4));
const durBreve=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60:'');
const durVoce=m=>{const h=Math.floor(m/60),r=m%60;return !h?(r===1?'un minuto':r+' minuti'):(h===1?"un'ora":h+' ore')+(r?r===1?' e un minuto':` e ${r} minuti`:'')};
/* la frase della Home; ** ** segna le parole in evidenza */
function homeSay(){const t=todayStr(),hm=nowHM(),name=userName(),g=greetNow()+(name?' '+name:''),ev=dayEvents(t).filter(e=>e.time),cur=ev.find(e=>e.time<=hm&&evEnd(e)>hm),nx=nextEvent(),oggi=nx&&nx.d===t,left=ev.filter(e=>e.time>hm).length,fr=freeNow();
  if(cur)return `${g}. Adesso **${cur.title}**, fino alle ${evEnd(cur)}.`+(oggi?` Poi ${nx.e.title} alle ${nx.e.time}.`:'');
  if(oggi){const m=minsTo(t,nx.e.time),dopo=ev.length>left;
    if(m<=45)return `${g}. ${m===1?'Manca':'Mancano'} **${durVoce(m)}**: è ora di prepararti.`;
    return (left===1?`${g}, oggi ${dopo?'ti resta':'hai'} un solo impegno, fra **${durVoce(m)}**.`:`${g}, oggi ti ${dopo?'restano':'aspettano'} **${left} impegni**. Il ${dopo?'prossimo':'primo'} è fra **${durVoce(m)}**.`)+(fr?` Intanto: «${fr.title.length>40?cut(fr.title,39)+'…':fr.title}».`:'')}
  const sera=dayPhase()==='sera',fine=sera||ev.length?'per oggi hai finito':'oggi niente orari';
  return nx?`${g}, ${fine}. ${nx.d===addDays(t,1)?`Domani si comincia alle **${nx.e.time}**.`:`Il prossimo impegno è **${new Date(nx.d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})}** alle ${nx.e.time}.`}`:`${g}, ${fine}. Niente in vista.`}
const homeLine=()=>homeSay().replace(/\*\*/g,'');
const homeLineHtml=()=>esc(homeSay()).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function cuoreHtml(){const n=nextEvent();if(!n)return `<small>Oggi</small><b class="num">${nowHM()}</b><span>Niente in vista</span>`;
  const g=daysTo(n.d);return `<small>${g===0?'Fra '+durBreve(minsTo(n.d,n.e.time)):g===1?'Domani':cap(shortDate(n.d))}</small><b class="num">${n.e.time}</b><span class="l2">${esc(n.e.title)}</span>`}
/* la giornata sull'anello: 24 ore in senso orario, mezzanotte in basso, un punto per impegno */
const oreNow=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60};
function anelloHtml(vuoto){const ora=oreNow(),pt=(o,r)=>{const a=o/12*Math.PI+Math.PI/2;return [106+r*Math.cos(a),106+r*Math.sin(a)].map(v=>v.toFixed(1))};let s='';
  for(let i=0;i<96;i++){const o=i/4,g=i%24===0,m=i%4===0,[a,b]=pt(o,g?95:m?98:100),[c,d]=pt(o,103),su=o<=ora;s+=`<path d="M${a} ${b}L${c} ${d}" stroke="${su?'var(--luce)':'#fff'}" stroke-width="${g?1.8:1}" opacity="${su?(m?1:.7):(m?.6:.3)}"/>`}
  if(!vuoto)for(const e of dayEvents(todayStr()))if(e.time){const o=mm(e.time)/60,[x,y]=pt(o,99.5);s+=`<circle cx="${x}" cy="${y}" r="5.5" fill="${o<=ora?'var(--luce)':'#0c1222'}" stroke="#fff" stroke-width="1.8"/>`}
  const [x,y]=pt(ora,108),[u,w]=pt(ora,92);return `<svg viewBox="0 0 212 212" aria-hidden="true" stroke-linecap="round">${s}<path d="M${u} ${w}L${x} ${y}" stroke="var(--luce)" stroke-width="3.2"/></svg>`}
const SFERA_CHIEDI=['Quanto posso spendere?','Quali scadenze ho?','Cosa ho domani?'];
const TASTI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>';
function homeView(){const t=todayStr(),todo=todoList(),urg=todo.some(x=>x.p<=1),fare=openTasks().filter(x=>x.due&&x.due<=t).length,B=balances(),sp=spendToday(),cn=B.list.filter(x=>x.a.incl!==false),noti=cn.filter(x=>x.b!==null).length,sal=B.any?eur(B.total):'',ev=nextEvents(3),due=nextDue(),n=due.length;
  const pil=todo.length?todo.length+' da decidere':fare?fare+' da fare':'Tutto a posto';
  return `<div class="jar${S.chiedi?' chiedi':''}${S.scrivi?' scrive':''}" id="jar"><div class="jdentro">
  <header class="jtop"><button class="jpil${urg?' urg':''}" data-go="punto" data-vetro="22">${pil}</button><p class="hm-date">${S.offline?'<i class="off"></i>Offline':esc(new Date(t+'T12:00:00').toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short'}))}</p><button class="jtas" data-act="scrivi" data-vetro="22" aria-label="${S.chiedi?'Chiudi la barra':'Scrivi ad Atlas'}">${S.chiedi?'<span aria-hidden="true">×</span>':TASTI}</button></header>
  <button class="jsfera" data-act="mic" data-v="say2" data-vetro="sfera" aria-label="Parla con Atlas">${anelloHtml()}<span class="jcuore" id="jcuore">${cuoreHtml()}</span><span class="jcuore asc"><em>Ti ascolto</em></span><span class="jcuore chi"><em>Tocca e parla</em></span><span class="jcuore par"><em>Tocca per fermarmi</em></span></button>
  <p class="hm-line" id="hmline">${homeLineHtml()}</p><div class="hx-ans" id="hxans"${S.ans?'':' hidden'}>${ansHtml(S.ans)}</div>
  <div class="jchiedi"><label class="say hx-cmd" data-vetro="24"><input id="say2" placeholder="Scrivi qui" enterkeyhint="go" autocomplete="off" aria-label="Chiedi o comanda"><button class="clipb" data-act="clip" aria-label="Incolla da Apple Pay o Siri"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9.5 11h5M9.5 15h3"/></svg></button><button class="go" data-act="say2" aria-label="Esegui">→</button></label>
   ${SFERA_CHIEDI.map(q=>`<button class="jdom" data-act="askq" data-v="${q}" data-vetro="23">${q}</button>`).join('')}<button class="jdom" data-act="speak" data-vetro="23">Leggimi il punto</button></div>
  <div class="jlastre"><button class="jl jsal${sal.length>12?' lungo':''}" data-vetro="26" data-k="s" data-go="${noti&&noti===cn.length?'oggi':'xconti'}"><span><small>Saldo${B.any&&noti<cn.length?` · ${noti} ${plur(noti,'conto','conti')} su ${cn.length}`:''}</small>${B.any?`<b class="num">${sal}</b>`:'<b class="no">Imposta i saldi</b>'}</span>${sp!==null?`<span class="og"><small>Per oggi</small><b class="num">${eur0(sp)}</b></span>`:''}</button>
   <section class="jl" data-vetro="26" data-k="i" aria-label="Prossimi impegni">${ev.map(({e,d})=>{const g=daysTo(d),lab=g===0?'':g===1?'Domani':cap(new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'short',day:'numeric'}));return `<button class="jr${e.title.length>24?' giu':''}" data-act="form" data-k="ev" data-id="${e.id}" data-v="${d}"><span class="num">${e.time||'Tutto'}</span><span class="l2">${esc(e.title)}</span><small>${lab}</small></button>`}).join('')||'<button class="jr vuota" data-go="agenda"><span class="l2">Nessun impegno nei prossimi 14 giorni</span></button>'}</section>
   <section class="jl" data-vetro="26" data-k="c" aria-label="Scadenze">${due.slice(0,n===3?3:2).map(x=>{const a=x.a?eur(x.a):'';return `<button class="jr sd${a.length>9?' giu':''}" data-act="form" data-k="${x.k}" data-id="${x.id}"><span class="num${x.d<t?' tardi':''}">${x.d<t?'Scaduta':esc(cap(shortDate(x.d)))}</span><span class="l2">${esc(x.t)}</span><small class="num">${a}</small></button>`}).join('')}${n>3?`<button class="jr vuota" data-go="piano" data-sec="pscad2"><span class="l2">Altre ${n-2} entro 30 giorni</span></button>`:n?'':'<button class="jr vuota" data-go="piano" data-sec="pscad2"><span class="l2">Nessuna scadenza nei prossimi 30 giorni</span></button>'}</section></div></div></div>`}
/* barra aperta o chiusa, senza ridisegnare: su iPhone la tastiera si apre solo dentro il tocco */
/* con la tastiera aperta restano barra e suggerimenti, in alto: così l'iPhone non ha motivo di spostare la pagina */
const jarScrive=on=>{S.scrivi=on;document.getElementById('jar')?.classList.toggle('scrive',on)};
const jarMuto=on=>{const e=document.querySelector('.jcuore.chi em');if(e)e.textContent=on?'Non ti ho sentito. Riprova':'Tocca e parla'};
function jarChiedi(on,scrivi){S.chiedi=on;const j=document.getElementById('jar');if(!j)return;jarScrive(!!(on&&scrivi));jarMuto(false);j.classList.toggle('chiedi',on);const b=j.querySelector('.jtas');b.setAttribute('aria-label',on?'Chiudi la barra':'Scrivi ad Atlas');b.innerHTML=on?'<span aria-hidden="true">×</span>':TASTI;
  if(on){cmdEnd();jarFuoco('');j.scrollTop=0;if(scrivi)document.getElementById('say2').focus()}else micStop();Jar.sveglia()}
/* la lastra di cui parla la risposta viene avanti, le altre arretrano */
const jarTema=q=>{const t=nrm(q||'');return /(spend|speso|spes|saldo|budget|resta|conti)/.test(t)?'s':/(scad|bollett|pagare)/.test(t)?'c':/(oggi|domani|agenda|impegn|giornata|libero|appuntament|settimana|lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica)/.test(t)?'i':''};
function jarFuoco(k){document.querySelectorAll('.jl').forEach(l=>{l.classList.toggle('ind',!!k&&l.dataset.k!==k);l.style.order=k&&l.dataset.k===k?-1:0})}
function jarRisposta(q){if(!document.getElementById('jar'))return;S.chiedi=false;const j=document.getElementById('jar');jarChiudi(j);j.scrollTop=0;jarFuoco(jarTema(q));Jar.sveglia()}
function jarChiudi(j){jarScrive(false);j.classList.remove('chiedi');const b=j.querySelector('.jtas');b.innerHTML=TASTI;b.setAttribute('aria-label','Scrivi ad Atlas')}
/* ogni mezzo minuto: testi che dipendono dall'ora */
function jarOra(){const c=document.getElementById('jcuore');if(!c)return;const h=cuoreHtml();if(c.innerHTML!==h)c.innerHTML=h;const s=c.parentElement.querySelector('svg');if(s)s.outerHTML=anelloHtml();Jar.sveglia()}

/* ---------- l'ora vera: dove sono sole e luna a Roma, e quale scena ne viene ---------- */
/* momento: [scena, luce, tinta del vetro, direzione della luce, stelle, foschia, luminosità] */
const SCENE={notte:['notte',[1,.72,.44],[.022,.036,.075],[-.5,.86],1,.10,1],aurora:['aurora',[1,.70,.56],[.03,.05,.13],[-.6,.8],.35,.35,1],alba:['alba',[1,.66,.52],[.085,.06,.13],[-.93,.36],0,.5,1],mattina:['mattina',[1,.86,.70],[.03,.055,.085],[-.8,.6],0,.3,1.4],mezzogiorno:['mezzogiorno',[1,.93,.80],[.03,.06,.075],[-.35,.94],0,.06,1.3],pomeriggio:['pomeriggio',[1,.82,.58],[.035,.055,.07],[.75,.66],0,.1,1.4],tramonto:['tramonto',[1,.62,.42],[.05,.05,.115],[.94,.34],0,.2,1.12],crepuscolo:['crepuscolo',[1,.68,.5],[.028,.042,.11],[.6,.8],.4,.2,1]};
function soleRoma(now){const G=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5),b=2*Math.PI*(G-81)/364,dec=-.4091*Math.cos(2*Math.PI*(G+10)/365),eq=(9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b))/60,LAT=.7313;
  const noon=12-now.getTimezoneOffset()/60-12.5/15-eq,half=Math.acos((Math.sin(-.0145)-Math.sin(LAT)*Math.sin(dec))/(Math.cos(LAT)*Math.cos(dec)))*12/Math.PI;return {noon,alba:noon-half,tram:noon+half}}
const faseLuna=now=>((+now/864e5-10962.76)/29.530588%1+1)%1*2*Math.PI; /* 0 nuova, π piena */
function jarMomento(now){const {noon,alba,tram}=soleRoma(now),ora=now.getHours()+now.getMinutes()/60,Q=[[alba-1.7,'notte'],[alba-.55,'aurora'],[alba+.3,'alba'],[alba+1.9,'mattina'],[noon,'mezzogiorno'],[tram-1.5,'pomeriggio'],[tram-.1,'tramonto'],[tram+.7,'crepuscolo'],[tram+1.8,'notte']];
  const t=ora<Q[0][0]?ora+24:ora;let i=Q.length-1;while(i>0&&t<Q[i][0])i--;const A=SCENE[Q[i][1]],B=SCENE[(Q[i+1]||Q[0])[1]],k=i===Q.length-1?0:Math.min(1,(t-Q[i][0])/(Q[i+1][0]-Q[i][0])),n=(a,b)=>a+(b-a)*k,v=j=>A[j].map((x,z)=>n(x,B[j][z])),L=v(3),m=Math.hypot(...L);
  const nott=((ora<12?ora+24:ora)-(tram+.3))/(alba+24-tram-.6),st=n(A[4],B[4]);
  return {a:A[0],b:B[0],M:k,luce:v(1),tinta:v(2),L:[L[0]/m,L[1]/m],stelle:st,foschia:n(A[5],B[5]),gua:n(A[6],B[6]),fase:faseLuna(now),velo:[.42,.46,.6],luna:[.935-.045*nott,.27-.10*Math.sin(Math.PI*nott),nott>0&&nott<1?Math.min(1,st*1.6):0]}}

/* ---------- il motore: disegna solo quando serve ----------
   Movimento o voce: ogni fotogramma. Home ferma: circa 30 al secondo, e dopo 40 secondi senza tocchi si ferma del tutto.
   Non gira mai con un foglio aperto, in un'altra scheda, con l'app in secondo piano, con «Riduci movimento» o con la scena «ferma».
   Se il telefono non ce la fa abbassa la risoluzione; senza WebGL restano immagine fissa e vetro CSS (classe `jfisso`). */
const Jar=(()=>{let V=null,box,gl,ve,cn,C=null,W=0,H=0,sc=1,qual=2,lenti=0,T=0,ult=0,raf=0,toccoT=0,voce=0,persi=false,pronto=false,minuto='';const til=[0,0],mira=[0,0],op=new WeakMap();
  const ferma=()=>ls.get('scena')==='ferma'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const attiva=()=>(S.phase!=='app'||S.view==='home')&&document.visibilityState==='visible'&&!ov.classList.contains('open')&&!!document.getElementById('jar');
  const fisso=()=>{document.body.classList.toggle('jfisso',!pronto);if(C)box.style.backgroundImage=`url(scena/${C.M<.5?C.a:C.b}.webp)`};
  function crea(){box=document.createElement('div');box.id='jscena';box.setAttribute('aria-hidden','true');document.body.prepend(box);cn=document.createElement('canvas');cn.id='jnav';cn.setAttribute('aria-hidden','true');document.body.append(cn);ve=document.createElement('canvas');ve.className='jvetri';ve.setAttribute('aria-hidden','true');motore()}
  function motore(){V=null;pronto=false;W=0;if(gl)gl.remove();gl=document.createElement('canvas');box.append(gl);
    gl.addEventListener('webglcontextlost',e=>{e.preventDefault();V=null;pronto=false;persi=true;fisso();if(document.visibilityState==='visible')setTimeout(ripara,300)});
    try{V=new Vetro(gl)}catch(e){gl.remove();gl=null}}
  function ripara(){if(persi&&attiva()){persi=false;motore();momento(true);sveglia()}}
  function momento(forza){const n=new Date(),k=n.getHours()*60+n.getMinutes();if(!forza&&k===minuto)return;minuto=k;C=jarMomento(n);const r=document.body.style,l=C.luce.map(x=>Math.round((x+(1-x)*.16)*255)).join(' ');r.setProperty('--luce',`rgb(${l})`);if(V){for(const x of Object.keys(V.t))if(x!=='z'&&x!==C.a&&x!==C.b){V.g.deleteTexture(V.t[x].t);delete V.t[x]}V.immagine('z','scena/profondita.png').then(sveglia);for(const x of [C.a,C.b])V.immagine(x,`scena/${x}.webp`).then(sveglia)}fisso()}
  function monta(){if(!box)crea();document.body.classList.add('jhome');const j=document.getElementById('jar');j.prepend(ve);j.onscroll=sveglia;momento();ripara();sveglia()}
  function smonta(){if(!box)return;document.body.classList.remove('jhome');cancelAnimationFrame(raf);raf=0}
  function sveglia(){toccoT=performance.now();if(!raf&&attiva())raf=requestAnimationFrame(giro)}
  function giro(t){raf=0;if(!attiva())return;if(t<ult||t<toccoT-1000)ult=toccoT=t;const dt=t-ult,quieto=t-toccoT,f=ferma(),parla=document.body.classList.contains('speaking')||document.body.classList.contains('listening');
    if(f&&quieto>120||!f&&quieto>40000&&!parla)return;
    raf=requestAnimationFrame(giro);if(dt<(quieto<1500||voce>.03||parla?15:31))return;
    if(dt<300&&quieto<1500){lenti=Math.max(0,lenti+(dt>34?1:-1));if(lenti>40&&qual>1){qual-=.5;lenti=0}}
    if(!f)T+=Math.min(dt,60)/1000;ult=t;momento();quadro(t,f)}
  function quadro(t,f=ferma()){const j=document.getElementById('jar');if(!V||!C||!j||!V.t.z?.ok||!V.t[C.a]?.ok||!V.t[C.b]?.ok)return;const w=box.clientWidth,h=box.clientHeight;if(!w||!h||h>innerHeight*1.5)return; /* senza foglio di stile il riquadro crescerebbe a ogni fotogramma */
    const s=Math.min(qual,devicePixelRatio||1,Math.sqrt(1.9e6/(w*h))),O=j.getBoundingClientRect(),nr=document.getElementById('nav').getBoundingClientRect(),nav={left:nr.left-O.left,top:nr.top-O.top,width:nr.width,height:nr.height},nh=nr.width?Math.ceil(h-nav.top+40):1;
    if(w!==W||h!==H||s!==sc||!ve.width){W=w;H=h;sc=s;V.misura(w,h,s);gl.style.cssText=`width:${w}px;height:${2*h}px`;ve.style.width=w+'px';ve.style.height=h+'px';ve.width=gl.width;ve.height=V.ph;cn.style.width=w+'px'}
    if(cn.width!==gl.width||cn.style.height!==nh+'px'){cn.width=gl.width;cn.height=Math.round(nh*V.ph/h);cn.style.height=nh+'px'}
    const b=document.body.classList,vv=f?0:b.contains('speaking')?.55+.35*Math.sin(T*9)*Math.sin(T*3.7):b.contains('listening')?.35+.15*Math.sin(T*5):0;voce+=(vv-voce)*.14;
    for(let i=0;i<2;i++)til[i]+=((f?0:mira[i]+(i?Math.cos(T*.12)*.25:Math.sin(T*.16)*.42))-til[i])*.07;
    const y=j.scrollTop,la=[];for(const e of j.querySelectorAll('[data-vetro]')){const r=e.getBoundingClientRect(),rx=r.left-O.left,ry=r.top-O.top;if(!r.width||ry>h||ry+r.height<0)continue;const sf=e.dataset.vetro==='sfera',m=sf?16:0,a=e.classList.contains('ind')?.85:1,x=(op.get(e)??a);op.set(e,f?a:x+(a-x)*.12);la.push({x:rx+m,y:ry+m,w:r.width-2*m,h:r.height-2*m,r:Number(e.dataset.vetro)||0,sfera:sf,voce,f:op.get(e)})}
    const q=[...j.querySelectorAll('#hxans,#hmline,.jtit')].map(e=>e.getBoundingClientRect()).find(r=>r.height)||{top:-h,height:1},g=til[0]*.5,L=C.L,par={...C,T,tilt:[til[0],til[1]+y*.0016],L:[L[0]*Math.cos(g)+L[1]*Math.sin(g),L[1]*Math.cos(g)-L[0]*Math.sin(g)],dice:[(q.top-O.top+q.height/2)/h,q.height/2/h*.85]};
    V.scena(par);V.lastre(par,la);const c=ve.getContext('2d');ve.style.transform=`translate3d(0,${y}px,0)`;c.clearRect(0,0,ve.width,ve.height);c.drawImage(gl,0,V.ph,gl.width,V.ph,0,0,ve.width,ve.height);
    if(nr.width)V.lastre(par,[{x:nav.left,y:nav.top,w:nav.width,h:nav.height,r:32}]);else V.lastre(par,[]);const d=cn.getContext('2d');d.clearRect(0,0,cn.width,cn.height);d.drawImage(gl,0,2*V.ph-cn.height,gl.width,cn.height,0,0,cn.width,cn.height);if(!pronto){pronto=true;fisso()}}
  addEventListener('pointermove',e=>{if(!raf&&!attiva()||e.pointerType!=='mouse'&&!e.isPrimary)return;mira[0]=(e.clientX/innerWidth-.5)*2;mira[1]=(e.clientY/innerHeight-.5)*1.4;sveglia()},{passive:true});
  addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')mira[0]=mira[1]=0},{passive:true});
  /* con la tastiera l'iPhone fa scorrere tutta la pagina, anche gli elementi fissi: le misure sopra sono perciò relative a `jar`,
     e qui la pagina torna al suo posto. --kb è lo spazio coperto, così si può scorrere fino in fondo */
  const vv=window.visualViewport;if(vv){const t=()=>{const k=Math.max(0,Math.round(innerHeight-vv.height));document.body.classList.toggle('kb',k>120);document.body.style.setProperty('--kb',(k>120?k:0)+'px');if(k>120&&document.body.classList.contains('jhome')&&vv.scale<1.05&&(scrollY||vv.offsetTop))window.scrollTo(0,0);sveglia()};vv.addEventListener('resize',t);vv.addEventListener('scroll',t)}
  addEventListener('focusin',e=>{if(e.target.id==='say2')jarScrive(true)});
  for(const k of ['pointerdown','resize'])addEventListener(k,()=>sveglia(),{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){ripara();sveglia()}});
  new MutationObserver(sveglia).observe(document.body,{attributes:true,attributeFilter:['class']});
  return {monta,smonta,sveglia,ferma}})();
/* ===== briefing parlato per area: si ricalcola a ogni disegno ===== */
const plur=(n,a,b)=>n===1?a:b;
const AREA_SAY={
 agenda(){const d=S.agDay||todayStr(),t=todayStr(),ev=dayEvents(d),hm=nowHM();if(d!==t)return ''; /* degli altri giorni parla già l'elenco */
  const left=ev.filter(e=>e.time&&e.time>hm),cur=ev.filter(e=>e.time&&e.time<=hm&&evEnd(e)>hm),timed=ev.filter(e=>e.time).length,ot=openTasks(),late=ot.filter(x=>x.due&&x.due<t).length,due=ot.filter(x=>x.due===t).length,nx=nextEvent();
  const st=[cur.length?(cur.length===1&&ev.length===1?'in corso adesso':cur.length+' in corso'):'',left.length?left.length+' ancora da fare':''].filter(Boolean).join(', ');
  let s=ev.length?`Oggi ${ev.length} ${plur(ev.length,'impegno','impegni')}${st?', '+st:timed?plur(ev.length,', già passato',', tutti alle spalle'):''}.`:'Oggi nessun impegno.';
  if(nx)s+=` Prossimo: ${nx.e.title}, ${nx.d===t?'alle '+nx.e.time:untilTxt(nx.d,nx.e.time)}.`;
  if(late)s+=` ${late} ${plur(late,'attività in ritardo','attività in ritardo')}.`;if(due)s+=` ${due} da chiudere oggi.`;
  const pn=calPending().length;if(pn)s+=` ${pn} ${plur(pn,'voce non è','voci non sono')} nel calendario dell'iPhone.`;return s},
 oggi(){const st=stats(curYm()),tb=totBudget();let s='';
  if(spendToday()!==null)s+=`Oggi puoi spendere ${eur0(spendToday())}.`;else s+='Imposta tetti o saldi dei conti per sapere quanto puoi spendere.';
  if(tb)s+=` Budget del mese al ${pct(st.budExp,tb)}%.`;const b=briefing().filter(x=>x.p<=2);s+=b.length?` Da guardare: ${deEnt(b[0].t).replace(/\.$/,'')}${b.length>1?' (e altre '+(b.length-1)+')':''}.`:' Conti in ordine.';return s},
 casa(){const cm=itemsOf('maint');if(!cm.length&&!itemsOf('util').length)return 'Configura la casa: ti dirò io quando pagare, leggere i contatori e fare ogni manutenzione.';
  const ob=billsOpen(),late0=ob.filter(b=>daysTo(b.due)<0),soon0=ob.filter(b=>daysTo(b.due)>=0&&daysTo(b.due)<=7);let pre='';
  if(late0.length)pre+=`${plur(late0.length,'Una bolletta è scaduta','Ci sono '+late0.length+' bollette scadute')}: ${late0.map(b=>billName(b)).join(', ')}. `;
  if(soon0.length)pre+=`Da pagare entro 7 giorni: ${soon0.map(b=>billName(b)+' '+eur(b.amount)).join(', ')}. `;
  const late=cm.filter(m=>m.last&&maintState(m).n<0).length,soon=cm.filter(m=>m.last&&maintState(m).n>=0&&maintState(m).n<=30).length,nod=cm.filter(m=>!m.last).length;
  let s=late?`${late} ${plur(late,'manutenzione è','manutenzioni sono')} in ritardo.`:'Nessuna manutenzione in ritardo.';if(soon)s+=` ${soon} nei prossimi 30 giorni.`;if(nod)s+=` ${nod} ${plur(nod,'voce senza','voci senza')} data dell'ultima volta.`;return pre+s}};
/* aggiornamento vivo: ogni 30 s e al ritorno nell'app ricalcola testi e conti alla rovescia;
   ridisegna tutto solo se è cambiato qualcosa di sostanziale */
const liveSig=()=>{if(S.view==='home'||S.view==='punto'){const p=dayPlan(todayStr());return JSON.stringify([dayPhase(),areaNums().map(x=>x.v+x.s),p.map(x=>x.id+(x.past?1:0)+(x.now?1:0)),calPending().length,nextEvents(3).map(x=>x.e.id+x.d+x.e.time+x.e.title),balances().total,homeBrief().map(x=>x.t),brainList().map(x=>x.key),waitsOpen().map(x=>x.id+x.due+x.title)])}if(AREA_SAY[S.view])return AREA_SAY[S.view]();return ''};
function liveTick(){S.memo={};if(S.phase!=='app'||document.visibilityState!=='visible'||ov.classList.contains('open')||portalBusy)return;
  const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))return;
  const sig=liveSig();if(S.liveSig!==undefined&&S.liveView===S.view&&sig!==S.liveSig){const y=scrollY;S.quiet=true;draw();S.quiet=false;scrollTo(0,y)}
  else{const el=document.getElementById('hmline');if(el){if(el.textContent!==homeLine())el.innerHTML=homeLineHtml();jarOra()}}
  S.liveSig=liveSig();S.liveView=S.view}
setInterval(liveTick,30000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(liveTick,400)});
/* piano della giornata: impegni, attività, casa e scadenze in un'unica linea del tempo */
function evEnd(e){if(e.end&&e.end>e.time)return e.end;const [h,m]=e.time.split(':').map(Number),x=Math.min(1439,h*60+m+60);return pad(Math.floor(x/60))+':'+pad(x%60)}
function dayPlan(d){const t=todayStr(),hm=nowHM(),out=[];
  for(const e of dayEvents(d)){const c=EVCAT[e.cat||'personale']||EVCAT.altro;out.push({k:'ev',time:e.time||'',end:e.time?evEnd(e):'',title:e.title,sub:[e.place,c[0]].filter(Boolean).join(' · '),col:c[1],id:e.id,past:d===t&&e.time&&evEnd(e)<=hm,now:d===t&&e.time&&e.time<=hm&&evEnd(e)>hm})}
  if(d!==t)for(const k of openTasks())if(k.due===d)out.push({k:'task',time:'',title:k.title,sub:'Da fare',prio:k.prio,id:k.id});
  if(d===t){for(const k of openTasks()){if(!k.due||k.due>t)continue;out.push({k:'task',time:'',title:k.title,sub:k.due<t?'In ritardo · era '+shortDate(k.due):'Da fare oggi',late:k.due<t,prio:k.prio,id:k.id})}
    }
  /* manutenzioni, scadenze e bollette: nel loro giorno; se passate restano su oggi finché non le chiudi */
  const on=x=>x===d||d===t&&x<t,was=x=>x<t?' · era '+shortDate(x):'';
  for(const m of itemsOf('maint')){if(!m.last||maintTask(m.id))continue;const nd=maintNext(m);if(on(nd))out.push({k:'maint',time:'',title:m.name,sub:'Manutenzione'+was(nd),late:nd<t,id:m.id})}
  for(const x of S.settings.deadlines||[])if(on(x.date))out.push({k:'dl',time:'',title:x.name,sub:'Scadenza'+(x.amount?' · '+eur0(x.amount):'')+was(x.date),late:x.date<t,id:x.id,ok:!x.amount?'dldone':x.area==='casa'?'dlpaid':'dlpay'});
  for(const b of billsOpen())if(on(b.due)){const rid=b.pay==='rid';out.push({k:'bill',time:'',title:(rid?'Addebito ':'Bolletta ')+billName(b),sub:eur(b.amount)+was(b.due),late:b.due<t&&!rid,id:b.id,ok:rid&&b.due>t?'':'billpay'})}
  return out.sort((a,b)=>(a.time?1:0)-(b.time?1:0)||(a.time||'').localeCompare(b.time||'')||(b.late?1:0)-(a.late?1:0))}
function nextEvent(){const t=todayStr(),hm=nowHM();
  for(let i=0;i<14;i++){const d=addDays(t,i);for(const e of dayEvents(d)){if(!e.time)continue;if(i===0&&e.time<=hm)continue;return {e,d}}}return null}
const untilTxt=(d,time)=>{const ms=new Date(d+'T'+time+':00')-new Date(),m=Math.round(ms/6e4);if(m<60)return 'tra '+Math.max(1,m)+' min';if(m<24*60)return 'tra '+Math.floor(m/60)+' h'+(m%60?' '+(m%60)+' min':'');return shortDate(d)+' alle '+time};
const planDay=d=>{const n=daysTo(d);return n===0?'Oggi':n===1?'Domani':cap(new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'short',day:'numeric'}))};
/* toccare la riga apre la voce; il cerchio la chiude (attività, manutenzioni, pagamenti). `next`: la prima colonna dice il giorno */
function planRow(x,i,d,next){const ic={ev:'cal',task:'check',maint:'wrench',dl:'coin',bill:'bolt'}[x.k];
  const act=`data-act="form" data-k="${x.k}" data-id="${x.id}"${x.k==='ev'?` data-v="${d}"`:''}`;
  const ok=x.k==='task'?'tdone':x.k==='maint'?'mdone':x.ok,chk=ok?`<button class="pl-chk" data-act="${ok}" data-v="${x.id}" aria-label="${/pay|paid/.test(ok)?'Segna pagata':'Segna fatta'}: ${esc(x.title)}">${ico('check')}</button>`:'';
  return `<div class="pl-row k-${x.k}${x.past?' past':''}${x.now?' now':''}${x.late?' late':''} rise" style="--i:${i}${x.col?';--c:'+x.col:''}">
   <span class="pl-t${next?' nx':''}">${next?`<b>${planDay(d)}</b>${x.time?`<i class="num">${x.time}</i>`:''}`:x.time?`<b class="num">${x.time}</b><i class="num">${x.end}</i>`:x.k==='ev'?'<b>Tutto</b><i>il giorno</i>':`<b>${planDay(d)}</b>`}</span>
   <span class="pl-dot">${ico(ic)}</span>
   <button class="pl-x" ${act}><b>${x.prio?'<span class="prio">!</span> ':''}${esc(x.title)}</b><span>${esc(x.sub||'')}</span></button>${chk}</div>`}
function planHtml(d,only){const all=only||dayPlan(d),past=only?all.filter(x=>x.past).length:0,plan=past&&!S.planPast?all.filter(x=>!x.past):all,isT=d===todayStr(),hm=nowHM();let rows='',done=!isT,i=0;
  for(const x of plan){if(!done&&x.time&&!x.past&&!x.now){rows+=`<div class="pl-nowline" aria-hidden="true"><span class="num">${hm}</span></div>`;done=true}rows+=planRow(x,i++,d)}
  if(!done&&plan.some(x=>x.time))rows+=`<div class="pl-nowline" aria-hidden="true"><span class="num">${hm}</span></div>`;
  const pb=past?`<button class="pl-old" data-act="planpast">${S.planPast?'Nascondi i passati':past===1?'1 impegno già passato':past+' impegni già passati'}</button>`:'';
  return plan.length||pb?`<div class="pl">${rows}${pb}</div>`:`<p class="pl-empty">${!isT?'Niente in programma.':only&&dayPlan(d).length?'Nient\'altro in programma oggi.':'Giornata libera: niente impegni, attività o scadenze.'}</p>`}
function hudLine(all,name,greet){const t=todayStr(),evs=dayEvents(t),hm=nowHM(),left=evs.filter(e=>e.time&&e.time>hm),ot=openTasks(),late=ot.filter(x=>x.due&&x.due<t).length,due=ot.filter(x=>x.due===t).length,nx=nextEvent();
  const p=[];
  if(evs.length)p.push(evs.length===1?'Oggi hai un impegno':`Oggi hai ${evs.length} impegni`+(left.length&&left.length<evs.length?(left.length===1?', ne resta uno':`, ne restano ${left.length}`):''));else p.push('Oggi non hai impegni');
  let s=`${greet}${name?' '+name:''}. ${p.join('')}.`;
  {const cur=evs.find(e=>e.time&&e.time<=hm&&evEnd(e)>hm);if(cur)s+=` Adesso: ${cur.title}, fino alle ${evEnd(cur)}.`}
  if(nx)s+=` Il prossimo è ${nx.e.title}, ${nx.d===t?'alle '+nx.e.time+' ('+untilTxt(nx.d,nx.e.time)+')':untilTxt(nx.d,nx.e.time)}.`;
  if(late)s+=` ${late===1?'Un\'attività è':late+' attività sono'} in ritardo.`;else if(due)s+=` ${due===1?'Un\'attività':due+' attività'} da chiudere oggi.`;
  if(spendToday()!==null)s+=` Puoi spendere ${eur0(spendToday())}.`;
  {const gl=growthLine();if(gl)s+=' '+gl}
  {const nb=brainList().length;if(nb)s+=` Ho ${nb===1?'una proposta':nb+' proposte'} per te.`}
  const urg=all.filter(x=>x.p<=1&&x.area!=='ag');if(urg.length)s+=` Da guardare: ${urg.slice(0,2).map(x=>deEnt(x.t).replace(/\.$/,'')).join('; ')}${urg.length>2?' e altre '+(urg.length-2):''}.`;else if(!late)s+=' Tutto sotto controllo.';
  return s}

/* Il punto: la scheda dietro la pillola della Home. Aree, una sola lista di cose da decidere, la giornata, «Tengo d'occhio».
   Regola: una cosa da decidere compare UNA volta sola; il dettaglio sta nella sua sezione. La Home vera è in 148. */
/* proposte del cervello, segnali e calendario in un'unica lista ordinata per urgenza, senza doppioni:
   se la stessa cosa (scadenza, manutenzione) arriva da più parti resta la voce con cui si può agire */
function todoList(area){const sig=homeBrief().filter(x=>area?x.area===area:x.area!=='ag'),ref=x=>x.btn&&x.btn[1]?String(x.btn[1]):'',out=[],seen=new Map();
  for(const b of brainList()){if(area&&b.area!==area)continue;const k=b.key.split(':'),id=['late','maint','dlm','eod','wait'].includes(k[0])?k[1]:'';if(k[0]==='dlm'&&sig.some(x=>ref(x)===id))continue;if(id)seen.set(id,1);out.push({p:b.p,id,area:b.area,c:brainC(b),t:b.t,s:b.s,html:()=>brainCards([b])})}
  for(const x of sig.slice().sort((a,b)=>(a.btn&&a.btn[0]==='dlpaid'?0:1)-(b.btn&&b.btn[0]==='dlpaid'?0:1))){const id=ref(x);if(id&&seen.has(id))continue;if(id)seen.set(id,1);out.push({p:x.p,pay:x.btn&&/pay|paid/.test(x.btn[0])?0:1,id,area:x.area,c:x.c||'',t:deEnt(x.t),s:deEnt(x.s),html:()=>briefCards([x])})}
  const n=area?0:calPending().length;if(n){const x={area:'ag',tone:'info',ic:'cal',t:`${n===1?'1 voce non è':n+' voci non sono'} nel calendario dell'iPhone`,s:'Le aggiungo io, con gli avvisi.',btn:['calsync','','Aggiungi']};out.push({p:4,id:'',area:'ag',c:'calend',t:'calendario dell\'iPhone',s:x.t+'.',html:()=>briefCards([x])})}
  return out.sort((a,b)=>a.p-b.p||(a.pay??1)-(b.pay??1))}
const todoOpen=todo=>S.brainAll===S.view?todo.length:Math.max(1,Math.min(3,todo.filter(x=>x.p<=1).length));
function todoHtml(todo){if(!todo.length)return '';const all=S.brainAll===S.view,open=todoOpen(todo),rest=todo.slice(open);
  return `<section class="brief hm-todo"><div class="bh"><h2>Da decidere</h2><span>${todo.length}</span></div>${todo.slice(0,open).map(x=>x.html()).join('')}${rest.length||all&&todo.length>1?`<button class="hm-more" data-act="brainall">${all?'<b>Mostra solo le urgenti</b>':`<b>${rest.length===1?'Un\'altra':'Altre '+rest.length}</b><span>${esc(rest.map(x=>x.t).join(' · '))}</span>`}</button>`:''}</section>`}
const ST_ICO={ok:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',mute:'<svg viewBox="0 0 24 24"><path d="M8 6v12M16 6v12"/></svg>',na:'<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>'};
/* foglio di un'area: cosa ho controllato e con quale esito */
function areaSheet(k){const n=areaNums().find(x=>x.k===k);if(!n)return;F=null;E=null;sheet.classList.remove('entry');
  sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Cosa controllo in ${AREA_LBL[k]}</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
   <ul class="ak">${areaChecks(k,todoList()).map(x=>`<li class="${x.st}"><i aria-hidden="true">${x.st==='dec'?'!':ST_ICO[x.st]}</i><div><b>${esc(cap(x.t))}</b><span>${esc(x.s)}</span></div></li>`).join('')}</ul>
   <button class="btn pri" data-act="areago" data-v="${n.go}">Apri ${AREA_LBL[k]}</button>`;
  ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open')}
function puntoView(){const t=todayStr(),tm=addDays(t,1),eve=dayPhase()==='sera',todo=todoList(),ids=new Set(todo.map(x=>x.id).filter(Boolean));
  const plan=dayPlan(t).filter(x=>!((x.late||x.k==='task')&&ids.has(x.id))&&!(['dl','bill'].includes(x.k)&&ids.has(x.id))),tom=dayPlan(tm).filter(x=>x.k==='ev');
  /* nessun numero = niente da decidere; il trattino = Atlas non ha ancora i dati per controllare */
  const cnt=k=>todo.filter(x=>x.area===k).length,blind=k=>areaChecks(k,todo).every(x=>x.st==='na');
  return `<header class="top"><button class="ib" data-go="home" aria-label="Torna alla Home">‹</button><h1><span class="kick">${esc(longDay(t))}${S.offline?' · offline':S.syncing?' · sincronizzo':''}</span>Il punto</h1><button class="hx-spk" data-act="speak" aria-label="Leggi il briefing ad alta voce">${ico('vol')}</button></header>
  <div class="hm-nums">${areaNums().map(x=>{const n=cnt(x.k),na=!n&&blind(x.k);return `<button class="a-${x.k}" data-act="arealook" data-v="${x.k}" aria-label="${AREA_LBL[x.k]}: ${x.v} ${x.s}. ${n?n+' da decidere':na?'Mancano i dati per controllare':'Niente da decidere'}"><b class="num">${x.v}</b><i class="${n?'hot':na?'na':''}">${n||(na?ST_ICO.na:ST_ICO.ok)}</i><span>${x.s}</span></button>`}).join('')}</div>
  ${todoHtml(todo)}
  ${eve&&!plan.some(x=>!x.past)?'':`<section class="hx-plan hm-plan"><div class="bh"><h2>Oggi</h2><button class="lnk" data-go="agenda">Agenda</button></div>${planHtml(t,plan)}
   ${!eve&&tom.length?`<p class="pl-tom">Domani: ${tom.length===1?'1 impegno':tom.length+' impegni'}${tom[0].time?', il primo alle '+tom[0].time:''} · ${esc(tom[0].title)}</p>`:''}</section>`}
  ${eve?`<section class="hx-plan hm-plan hm-tom"><div class="bh"><h2>Domani</h2><button class="lnk" data-act="agopen" data-v="${tm}">Agenda</button></div>${planHtml(tm)}</section>`:''}
  ${waitHome(ids)}`}
{let lastY=0,tk=false;addEventListener('scroll',()=>{if(tk)return;tk=true;requestAnimationFrame(()=>{const y=scrollY,d=y-lastY;if(Math.abs(d)>6){document.body.classList.toggle('fab-off',d>0&&y>120&&innerHeight+y<document.documentElement.scrollHeight-40)}lastY=y;tk=false})},{passive:true})}
/* ---------- navigazione fluida (solo transform/opacity: composited) ---------- */
const tabIdx=v=>{const a=AREAS[areaOf(v)];return a?a.tabs.findIndex(t=>t[0]===v):-1};
function animateMain(kind,dir){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;main.style.opacity='0';requestAnimationFrame(()=>requestAnimationFrame(()=>{main.style.opacity='';animateMain_(kind,dir)}))}
function animateMain_(kind,dir){if(S.view==='home'){main.animate([{opacity:0},{opacity:1}],{duration:320});return} /* la Home è fissa allo schermo: una trasformazione di `main` la sposterebbe */
  const fr=kind==='tab'?[{opacity:0,transform:`translate3d(${dir*22}px,0,0)`},{opacity:1,transform:'none'}]:kind==='out'?[{opacity:0,transform:'scale(1.03)'},{opacity:1,transform:'none'}]:[{opacity:0,transform:'translate3d(0,10px,0)'},{opacity:1,transform:'none'}];
  main.animate(fr,{duration:kind==='tab'?240:320,easing:'cubic-bezier(.2,.8,.2,1)'})}
let portalBusy=false;
function portal(el,area,swap){const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,W=innerWidth,H=innerHeight,size=Math.max(56,Math.min(r.width,r.height));
  const R=Math.hypot(Math.max(cx,W-cx),Math.max(cy,H-cy)),s=(R*2.05)/size;portalBusy=true;
  const o=document.createElement('div');o.className='portal a-'+area;o.style.cssText=`left:${cx-size/2}px;top:${cy-size/2}px;width:${size}px;height:${size}px`;document.body.appendChild(o);
  el.classList.add('hit');
  const a=o.animate([{transform:'scale(.6)',opacity:.0},{transform:'scale(1.15)',opacity:1,offset:.22},{transform:`scale(${s})`,opacity:1}],{duration:480,easing:'cubic-bezier(.65,0,.25,1)',fill:'forwards'});
  const done=()=>{swap();requestAnimationFrame(()=>{o.animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease-out',fill:'forwards'}).onfinish=()=>{o.remove();portalBusy=false}})};
  a.onfinish=done;setTimeout(()=>{if(o.isConnected&&portalBusy&&a.playState!=='finished'){a.cancel();done()}},900)}

/* inserimento universale dalla Home */
const WD=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
/* «15 gennaio» e «alle 18 e mezza» diventano 15/1 e 18:30 prima di cercare giorno e ora */
const WM='gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
function parseWhen(text){text=text.replace(new RegExp('\\b(\\d{1,2})[°º]?\\s+(?:di )?('+WM.join('|')+')(?:\\s+(\\d{4}))?\\b','i'),(m,d,mo,y)=>d+'/'+(WM.indexOf(mo.toLowerCase())+1)+(y?'/'+y:'')).replace(/\b(alle|ore|le)\s+(\d{1,2}) e (mezz[ao]|un quarto|\d{2})\b/i,(m,a,h,x)=>a+' '+h+':'+(/^m/i.test(x)?'30':/^u/i.test(x)?'15':x));
  let low=' '+text.toLowerCase().replace(/lunedi\b/g,'lunedì').replace(/martedi\b/g,'martedì').replace(/mercoledi\b/g,'mercoledì').replace(/giovedi\b/g,'giovedì').replace(/venerdi\b/g,'venerdì')+' ';let date=null,time=null;const used=[];
  const tm=low.match(/\b(?:alle|ore|per le|dalle)\s+(\d{1,2})(?:[:.](\d{2}))?\b|\b(\d{1,2})[:.](\d{2})\b/);if(tm){const h=Number(tm[1]||tm[3]),m=Number(tm[2]||tm[4]||0);if(h<24&&m<60){time=pad(h)+':'+pad(m);used.push(tm[0])}}
  if(/\bdopodomani\b/.test(low)){date=addDays(todayStr(),2);used.push('dopodomani')}else if(/\bdomani\b/.test(low)){date=addDays(todayStr(),1);used.push('domani')}else if(/\boggi\b|\bstasera\b|\bstamattina\b/.test(low)){date=todayStr();used.push((low.match(/\boggi\b|\bstasera\b|\bstamattina\b/))[0])}
  if(!date){for(let i=0;i<7;i++){const re=new RegExp('\\b(?:(?:il|di|questo|prossimo)\\s+)?'+WD[i]+'(?:\\s+prossimo)?(?=\\s)');const mm=low.match(re);if(mm){let n=(i-new Date(todayStr()+'T12:00:00').getDay()+7)%7;if(n===0)n=7;date=addDays(todayStr(),n);used.push(mm[0]);break}}}
  if(!date){const dm=low.match(/\b(?:il\s+)?(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\b/);if(dm&&!(tm&&tm[0].includes(dm[0]))){let y=dm[3]?Number(dm[3].length===2?'20'+dm[3]:dm[3]):Number(todayStr().slice(0,4));const d=y+'-'+pad(Number(dm[2]))+'-'+pad(Number(dm[1]));if(!dm[3]&&d<todayStr())y++;date=y+'-'+pad(Number(dm[2]))+'-'+pad(Number(dm[1]));used.push(dm[0])}}
  if(!date){const dm=low.match(/\bil\s+(\d{1,2})\b(?!\s*(?:€|euro))/);if(dm&&Number(dm[1])>=1&&Number(dm[1])<=31){let ym=curYm();if(Number(dm[1])<Number(todayStr().slice(8)))ym=addM(ym,1);date=ym+'-'+pad(Math.min(Number(dm[1]),dim(ym)));used.push(dm[0])}}
  let title=' '+text+' ';for(const u of used)title=title.replace(new RegExp(u.trim().replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&'),'i'),' ');
  title=title.replace(/\s+(alle|ore|il|di|per|entro|da|a)\s*$/i,' ').replace(/^\s*(ricordami di|ricorda(mi)?|devo|appuntamento( con| dal| dalla)?)\s+/i,'').replace(/\s+/g,' ').trim();
  return {date,time,title:cap(title||'')}}
function say2Go(){const el=document.getElementById('say2');if(!el)return;const raw=el.value.trim();if(!raw)return;el.value='';el.blur();if(/^ATLAS\|/i.test(raw)){handleAtlasText(raw);return}handleSay(raw)}
function routeText(raw){const wt=parseWait(raw);if(wt){openForm('wait',null,wt);return}
  const w=parseWhen(raw),money=/€|\beuro\b|\bspeso\b|\bpagato\b|\bieri\b/i.test(raw);
  if((w.time||w.date)&&!money){if(w.time||/\b(appuntamento|visita|riunione|cena|pranzo|incontro|call|dentista|medico)\b/i.test(raw))openForm('ev',null,{title:w.title,date:w.date||todayStr(),time:w.time||''});else openForm('task',null,{title:w.title,due:w.date});return}
  const r=parseSay(raw);if(r){openEntry(null,{type:r.type,buf:toIn(r.amount).replace(/,00$/,''),cat:r.cat,acc:r.acc||E_defaultAcc(),date:r.date,note:r.note,more:!r.cat||r.date!==todayStr()});if(!r.cat)setTimeout(()=>toast('Scegli la categoria e premi Registra'),60);return}
  openForm('task',null,{title:cap(raw)})}
/* ---------- Apple Pay e Siri: arrivano dagli appunti, tutto resta sul telefono ---------- */
function parseAmt(x){let t=String(x||'').replace(/[^\d,.\-]/g,'');if(!t)return 0;const c=t.lastIndexOf(','),d=t.lastIndexOf('.');
  if(c>=0&&d>=0){t=c>d?t.replace(/\./g,'').replace(',','.'):t.replace(/,/g,'')}else if(c>=0)t=t.replace(/\./g,'').replace(',','.');else if(d>=0&&/\.\d{3}$/.test(t)&&t.split('.').length>=2&&!/\.\d{1,2}$/.test(t))t=t.replace(/\./g,'');
  const n=Math.round(Math.abs(parseFloat(t))*100);return isFinite(n)?n:0}
function parseAtlasClip(txt){const out=[];for(const line of String(txt||'').split(/\r?\n/)){const p=line.split('|').map(x=>x.trim());if((p[0]||'').toUpperCase()!=='ATLAS')continue;
    if(/^say$/i.test(p[1]||'')){const t=p.slice(2).join(' ').trim();if(t)out.push({say:t});continue}
    const amount=parseAmt(p[1]);if(!amount||amount>10000000)continue;out.push({amount,merchant:(p[2]||'').slice(0,60),card:(p[3]||'').slice(0,40)})}return out}
/* conto della carta usata con Apple Pay: nome identico, altrimenti il nome di conto più lungo contenuto nel nome della carta
   (così «Carta Intesa» non finisce sul conto «Intesa» se esiste un conto chiamato proprio «Carta Intesa») */
function cardAcc(card){const c=String(card||'').toLowerCase().trim(),A=S.settings.accounts;if(c){const n=a=>a.name.toLowerCase().trim();
    const a=A.find(a=>n(a)===c)||A.filter(a=>n(a)&&c.includes(n(a))).sort((x,y)=>n(y).length-n(x).length)[0]||A.filter(a=>n(a).includes(c)).sort((x,y)=>n(x).length-n(y).length)[0];if(a)return a.id}
  return (A.find(a=>kindOf(a)==='carta')||A.find(a=>a.id===E_defaultAcc())||A[0])?.id}
function openPay(x){if(!x)return;if(x.say){if(!cmdSay(x.say))routeText(x.say);return}
  const g=parseSay((x.merchant||'spesa')+' '+(x.amount/100).toFixed(2).replace('.',','));
  const lc=learnedCat(x.merchant);openEntry(null,{type:'exp',buf:toIn(x.amount).replace(/,00$/,''),cat:lc||g&&g.cat||null,acc:cardAcc(x.card),date:todayStr(),note:x.merchant?cap(x.merchant.toLowerCase()).slice(0,60):'',more:!(lc||g&&g.cat)});
  setTimeout(()=>toast(lc||g&&g.cat?'Da Apple Pay: controlla e registra':'Da Apple Pay: scegli la categoria'+(S.payQ&&S.payQ.length?' · altre '+S.payQ.length+' in coda':'')),80)}
function handleAtlasText(t){const list=parseAtlasClip(t);if(!list.length){toast('Negli appunti non c\'è niente per Atlas');return false}
  let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;const key=String(h>>>0);if(ls.get('atlas.clip')===key){toast('Queste spese sono già state importate');return true}ls.set('atlas.clip',key);
  S.payQ=list.slice(1);openPay(list[0]);return true}
async function clipImport(){let t='';try{t=await navigator.clipboard.readText()}catch(e){toast('iPhone non ha dato il permesso: tieni premuto nella barra e scegli Incolla');return}
  if(handleAtlasText(t)){try{await navigator.clipboard.writeText('')}catch(e){}}}

/* ---------- viste Agenda ----------
   Giornata = oggi e la settimana che arriva; Calendario = il mese; Attività = tutto l'elenco.
   L'impegno si aggiunge con il «+» in basso, che usa il giorno mostrato. */
const agTools=d=>`<span class="btns">${d===todayStr()?'':`<button class="btn sm" data-act="agday" data-v="${todayStr()}">Oggi</button>`}<button class="btn sm" data-act="form" data-k="task" data-v="${d}">+ Attività</button></span>`;
/* i 7 giorni dopo oggi in un solo elenco: impegni, attività, scadenze, bollette, manutenzioni. Ciò che si ripete compare una volta */
function agNext(){const t=todayStr(),seen=new Set(),all=[];for(let i=1;i<=7;i++){const d=addDays(t,i);for(const x of dayPlan(d)){if(seen.has(x.id))continue;seen.add(x.id);all.push({x,d})}}
  if(!all.length)return '';const rest=all.length-6;
  return `<section class="panel rise ag-next" style="--i:2"><h2>Prossimi 7 giorni</h2><div class="pl">${all.slice(0,6).map(({x,d},i)=>planRow(x,i,d,true)).join('')}</div>${rest>0?`<button class="lnk" data-go="agcal">${rest===1?'Un\'altra voce':'Altre '+rest+' voci'} nel Calendario</button>`:''}</section>`}
const AGV={
agenda(){const t=todayStr(),d=S.agDay||t,isT=d===t,free=isT?openTasks().filter(x=>!x.due).sort((a,b)=>(b.prio||0)-(a.prio||0)):[],pn=isT?calPending().length:0;
  return agDayNav(d)+(isT?agHub(d):'')+`<section class="panel rise ag-day" style="--i:1"><h2>${isT?`La giornata <button class="hx-spk" data-act="hubspeak" aria-label="Ascolta il brief">${ico('vol')}</button>`:'Programma'} ${agTools(d)}</h2>${planHtml(d,isT?dayPlan(d):null)}</section>
   ${free.length?`<button class="hm-more ag-free" data-go="agtodo"><b>${free.length} senza data</b><span>${esc(free.map(x=>x.title).join(' · '))}</span></button>`:''}
   ${isT?agNext()+fold('agics',`Calendario dell'iPhone <small>${pn?pn+' da aggiungere':'in pari'}</small>`,`<p class="note" style="margin-top:0">Atlas prepara un file con impegni, attività, manutenzioni e scadenze, avvisi compresi: tu lo confermi sul telefono.</p>
     <div class="btns">${pn?`<button class="btn pri" data-act="calsync">Aggiungi le voci mancanti</button>`:''}<label class="btn">Importa .ics<input type="file" id="icsimp" accept=".ics,text/calendar" hidden></label><button class="btn" data-act="evicsall">Riesporta tutto</button></div>`):''}`},
agcal(){const t=todayStr(),ym=S.agYm||(S.agDay||t).slice(0,7),D=dim(ym),first=(new Date(ym+'-01T12:00:00').getDay()+6)%7,sel=S.agDay||t;let cells='';
  for(let i=0;i<first;i++)cells+='<span aria-hidden="true"></span>';
  for(let d=1;d<=D;d++){const ds=ym+'-'+pad(d),pl=dayPlan(ds),ev=pl.filter(x=>x.k==='ev'),n=pl.length-ev.length;
    cells+=`<button class="agd${ds===t?' td':''}${ds===sel?' sel':''}" data-act="agpick" data-v="${ds}" aria-label="${d}, ${ev.length} ${plur(ev.length,'impegno','impegni')}${n?', '+n+' da fare':''}"><b>${d}</b><span class="dots">${ev.slice(0,3).map(e=>`<i style="background:${e.col}"></i>`).join('')}${n?'<i class="tk"></i>':''}</span></button>`}
  return `<header class="top"><button class="ib" data-act="agym" data-v="${addM(ym,-1)}" aria-label="Mese precedente">‹</button><h1><span class="kick">Calendario</span>${mLabel(ym)}</h1><button class="ib" data-act="agym" data-v="${addM(ym,1)}" aria-label="Mese successivo">›</button></header>
   <section class="panel rise" style="--i:0"><div class="agcal"><div class="wk">${['L','M','M','G','V','S','D'].map(x=>`<span>${x}</span>`).join('')}</div><div class="grid">${cells}</div></div></section>
   <section class="panel rise ag-day" style="--i:1"><h2>${planDay(sel)} ${agTools(sel)}</h2>${planHtml(sel)}</section>`},
agtodo(){const t=todayStr(),all=itemsOf('task'),done=S.agDone,list=all.filter(x=>!!x.done===!!done);
  const g=done?[['Completate',list.sort((a,b)=>(b.doneAt||'').localeCompare(a.doneAt||'')).slice(0,60)]]:[['In ritardo',list.filter(x=>x.due&&x.due<t)],['Oggi',list.filter(x=>x.due===t)],['Prossime',list.filter(x=>x.due&&x.due>t)],['Senza data',list.filter(x=>!x.due)]].map(([n,l])=>[n,l.sort((a,b)=>taskRank(a)-taskRank(b)||(a.due||'').localeCompare(b.due||''))]);
  const full=g.filter(([,l])=>l.length);
  return `<form id="fTask" class="say rise ag-new" style="--i:0">${ico('check')}<input id="tnew" placeholder="«idraulico venerdì»" aria-label="Nuova attività" autocomplete="off" enterkeyhint="done"><button class="go" aria-label="Aggiungi">+</button></form><p class="hx-ans" id="hxans"${S.ans?'':' hidden'}>${ansHtml(S.ans)}</p>
   <div class="seg3 rise" style="--i:1"><button class="${done?'':'on'}" data-act="agdone" data-v="">Da fare · ${all.filter(x=>!x.done).length}</button><button class="${done?'on':''}" data-act="agdone" data-v="1">Completate</button></div>
   ${full.length?`<section class="panel rise ag-todo" style="--i:2">${full.map(([n,l])=>`<h2>${n} <small>${l.length}</small></h2>${l.map(taskRow).join('')}`).join('')}</section>`:`<p class="empty">${done?'Ancora nessuna attività completata.':'Niente da fare. Goditela.'}</p>`}${waitPanel(done)}`}};
/* ---------- viste Casa ---------- */
const CASAV={
casa(){const cm=itemsOf('maint'),setup=S.settings.home&&S.settings.home.setup;
  if(!setup&&!cm.length)return `<header class="top"><span style="width:44px"></span><h1><span class="kick">Casa</span>La tua casa</h1><span style="width:44px"></span></header>
   <section class="hero casa-hero rise" style="--i:0"><p class="lbl">Configura in un minuto</p><h2 style="margin:4px 0 8px;color:#fff">Scegli cosa c'è in casa: penso io a ricordarti il resto</h2><p class="sub">Bollette e pagamenti, manutenzioni con le frequenze giuste, letture dei contatori, scadenze come TARI e assicurazione, garanzie degli elettrodomestici.</p><button class="btn pri light" data-act="form" data-k="casasetup">Inizia</button></section>`;
  const ag=casaAgenda(14),urgent=ag.filter(x=>!['read','war'].includes(x.k)&&(x.n<=3||x.tone==='bad')) /* le attività senza data restano in fondo e non contano come urgenti */,open=billsOpen(),due30=open.filter(b=>daysTo(b.due)<=30).reduce((s,b)=>s+b.amount,0)+casaDl().filter(x=>x.amount&&daysTo(x.date)<=30&&daysTo(x.date)>=-30).reduce((s,x)=>s+x.amount,0);
  const C=casaCosts(),never=cm.filter(m=>!m.last),inv=itemsOf('inv'),wsoon=inv.filter(i=>{const w=warrantyEnd(i);return w&&daysTo(w)>=0&&daysTo(w)<=90}),fin=catSpend12('casa'),dup=casaDupRec();
  const have=new Set(casaDl().map(x=>x.name.toLowerCase().split(' ')[0]));const sugg=[['Assicurazione casa','yearly'],['TARI','none'],['Condominio','monthly'],['IMU','yearly']].filter(([n])=>!have.has(n.toLowerCase().split(' ')[0]));
  const costs=`${C.list.length?`<div class="costl">${C.list.map(x=>`<div class="cl"><span><b>${esc(x.n)}</b><em>${esc(x.src)}</em></span><b class="num">${eur0(x.m)}<small>/mese</small></b><i style="width:${Math.round(x.m/C.list[0].m*100)}%"></i></div>`).join('')}</div>
     ${fin&&fin.n?`<p class="note" style="margin:12px 0 0">In Finanze, categoria «${esc(catById('casa')?.name||'Casa')}»: ${eur0(fin.avg)} al mese. ${Math.abs(fin.avg-C.tot)>Math.max(3000,C.tot*0.2)?'La differenza di solito sono spese segnate solo da una delle due parti.':'I due conti tornano.'}</p>`:''}`:'<p class="empty-s">Aggiungi bollette e scadenze: calcolo io il costo mensile.</p>'}`;
  const dls=`${casaDl().map(x=>`<button class="tx" data-act="form" data-k="dl" data-id="${x.id}"><span class="ic a-casa">${ico('cal')}</span><span><span class="t1">${esc(x.name)}</span><span class="t2">${x.repeat==='yearly'?'ogni anno':x.repeat==='monthly'?'ogni mese':'una volta'}${x.amount?' · '+eur(x.amount):''}</span></span><span class="am">${daysTo(x.date)<0?'<span class="tag bad">scaduta</span>':esc(shortDate(x.date))}</span></button>`).join('')}
    <div class="chips" style="margin-top:12px"><button class="chip" data-act="form" data-k="dl" data-v="casa">+ Nuova</button>${sugg.map(([n,rp])=>`<button class="chip" data-act="casadl" data-v="${n}|${rp}">+ ${n}</button>`).join('')}</div>${sugg.some(([n])=>n==='IMU'||n==='TARI')?'<p class="note" style="margin:8px 0 0">TARI e IMU: inserisci ogni rata con la data del Comune. Sulla prima casa non di lusso l\'IMU non si paga.</p>':''}`;
  return `<header class="hm-top"><p class="hm-date">${due30?eur0(due30)+' da pagare in 30 giorni':'Nessun pagamento in arrivo'}</p><button class="hx-spk" data-act="hubspeak" aria-label="Ascolta il brief">${ico('vol')}</button></header>
   ${casaHub(urgent.length||ag.length,urgent.length?'da fare in 3 giorni':ag.length?'in 2 settimane':'casa in ordine')}
   ${dup.length?`<section class="panel rise" style="--i:1"><div class="cnote warn"><b>Stessa spesa contata due volte?</b><span>In Finanze hai ${dup.length===1?'la voce ricorrente':'le voci ricorrenti'} ${dup.map(x=>'«'+esc(x.r.desc)+'»').join(', ')}, ma le bollette ora le segue Casa con gli importi veri. Toglila dalle ricorrenti, altrimenti «puoi spendere» la sottrae due volte.</span></div><button class="btn sm" data-go="xric">Apri le ricorrenti</button></section>`:''}
   <section class="panel rise" style="--i:2"><h2>Prossimi 14 giorni</h2>${ag.length?ag.map(casaRow).join(''):'<p class="empty-s">Niente da fare: la casa è in ordine.</p>'}</section>
   ${never.length?`<button class="hm-more ag-free" data-go="cman"><b>${never.length} senza data</b><span>${esc(never.map(m=>m.name).join(' · '))}</span></button>`:''}
   ${fold('casacosti',`Quanto costa <small>${C.tot?eur0(C.tot)+' al mese':'—'}</small>`,costs)}
   ${fold('casadl',`Scadenze della casa <small>${casaDl().length||'nessuna'}</small>`,dls)}
   <button class="hm-more ag-free" data-go="cinv"><b>Garanzie</b><span>${inv.length?`${inv.length} ${plur(inv.length,'oggetto','oggetti')}${wsoon.length?` · ${wsoon.length} in scadenza entro 90 giorni`:''}`:'Registra gli elettrodomestici'}</span></button>`},
cman(){const cm=itemsOf('maint').map(m=>({m,st:maintState(m)})),t=todayStr();
  const G=[['In ritardo',cm.filter(x=>x.m.last&&x.st.n<0)],['Questo mese',cm.filter(x=>x.m.last&&x.st.n>=0&&x.st.n<=30)],['Prossimi 3 mesi',cm.filter(x=>x.m.last&&x.st.n>30&&x.st.n<=92)],['Più avanti',cm.filter(x=>x.m.last&&x.st.n>92)],['Senza data',cm.filter(x=>!x.m.last)]];
  let spent=0;for(const x of cm)for(const h of x.m.hist||[])if(h.c&&h.d>=addDays(t,-365))spent+=h.c;
  const full=G.filter(([,l])=>l.length);
  return `${full.length?`<section class="panel rise ag-todo ag-new" style="--i:0">${full.map(([n,l])=>`<h2>${n} <small>${l.length}</small></h2>${l.sort((a,b)=>a.st.n-b.st.n).map(x=>maintRow(x.m,true)).join('')}`).join('')}</section>`:'<p class="empty">Nessuna manutenzione. Parti dai suggerimenti.</p>'}
   <div class="btns" style="margin-bottom:12px"><button class="btn${full.length?'':' pri'}" data-act="form" data-k="casasetup">Aggiungi dai suggerimenti</button></div>
   ${spent?`<p class="note">Spesi in manutenzioni negli ultimi 12 mesi: <b>${eur0(spent)}</b>.</p>`:''}`},
cute(){const us=itemsOf('util'),P=pagParts();
  /* un'utenza = un riquadro chiuso con il costo nel titolo; le bollette aperte stanno solo in «Da pagare» */
  const st=(l,x,em)=>x?`<div><span>${l}</span><b class="num">${x}</b>${em?`<em>${em}</em>`:''}</div>`:'';
  const bars=(l,lbl,h,tip,d)=>l.length>1?`<p class="grp-l">${lbl}</p><div class="ubars" aria-label="${lbl}">${l.map(x=>`<span title="${tip(x)}"><i style="height:${Math.max(6,h(x))}%"></i><em>${esc(shortDate(d(x)).replace(/ \d{4}$/,''))}</em></span>`).join('')}</div>`:'';
  const card=u=>{const s2=utilStats(u),k=UTIL_KINDS[u.kind]||UTIL_KINDS.altro,unit=u.unit||k[2],C=utilCost(u),per=s2.per||[],mx=Math.max(...per.map(p=>p.day),0)||1,ce=u.contractEnd?daysTo(u.contractEnd):null,tb=billsOf(u.id).slice(-6),bmx=Math.max(...tb.map(b=>b.amount),1),old=unit&&(!s2.last||daysTo(s2.last.d)<-30),open=billsOf(u.id).some(b=>!b.paid);
    const stats=[st('Prossima stimata',C.n?'~'+eur0(C.next):'',C.nextDue&&!open?'verso '+esc(shortDate(C.nextDue)):''),st('Costo per '+esc(unit),unit&&C.unit?eur3(C.unit):''),st('Consumo al mese',unit&&s2.month!==undefined?fmtQ(s2.month,0)+' '+esc(unit):''),st('Rispetto a prima',unit&&s2.trend!=null?(s2.trend>0?'+':'')+s2.trend+'%':'')].join('');
    return fold('ut-'+u.id,`${esc(u.name)} <small>${ce!==null&&ce<=60?(ce<0?'offerta scaduta':'offerta in scadenza'):C.n?eur0(C.monthly)+' al mese':old?'da leggere':'nessuna bolletta'}</small>`,
      `<p class="note" style="margin:0 0 10px">${u.provider?esc(u.provider)+' · ':''}${({1:'ogni mese',2:'ogni 2 mesi',3:'ogni 3 mesi',6:'ogni 6 mesi',12:'una volta l\'anno'})[C.cyc]||'ogni '+C.cyc+' mesi'} · ${u.pay==='rid'?'addebito automatico':'pagamento manuale'}</p>
      ${ce!==null?`<p class="note" style="margin:0 0 10px">${ce<0?'<b>Offerta scaduta.</b> ':ce<=60?`<b>L'offerta scade ${inDays(ce)}.</b> `:'Offerta valida fino al '+esc(shortDate(u.contractEnd))+'. '}${ce<=60&&['luce','gas'].includes(u.kind)?'<a href="https://www.ilportaleofferte.it" target="_blank" rel="noopener noreferrer">Confronta le tariffe sul Portale Offerte</a>, il sito pubblico di ARERA.':''}</p>`:''}
      ${stats?`<div class="ustats two">${stats}</div>`:''}
      ${bars(tb,'Ultime bollette',b=>Math.round(b.amount/bmx*100),b=>eur(b.amount),b=>b.due)}${bars(unit?per:[],'Consumo al giorno',p=>Math.round(p.day/mx*100),p=>fmtQ(p.day,2)+' '+esc(unit)+'/giorno',p=>p.d)}
      ${unit?`<p class="note" style="margin:10px 0 0">${s2.last?`Ultima lettura: <b>${fmtQ(s2.last.v,1)} ${esc(unit)}</b> · ${esc(shortDate(s2.last.d))}${old?' · <b>è ora di rifarla</b>':''}`:'Con due letture del contatore calcolo i consumi.'}</p>`:''}
      <div class="btns" style="margin-top:12px">${unit?`<button class="btn sm${old?' pri':''}" data-act="reading" data-v="${u.id}">+ Lettura</button>`:''}<button class="btn sm" data-act="form" data-k="bill" data-v="${u.id}">+ Bolletta</button>${(u.readings||[]).length?`<button class="btn sm" data-act="form" data-k="readings" data-id="${u.id}">Letture</button>`:''}<button class="btn sm" data-act="form" data-k="util" data-id="${u.id}">Modifica</button></div>`)};
  return `${P.open}${us.map(card).join('')||'<section class="panel"><p style="margin:0">Aggiungi luce, gas, acqua e internet: vedi quanto spendi, quando pagare e quanto consumi.</p></section>'}
   <div class="btns" style="margin-bottom:12px"><button class="btn${us.length?'':' pri'}" data-act="form" data-k="util">+ Utenza</button></div>
   ${P.paid}
   ${us.length?'<p class="note">Ogni pagamento segnato qui diventa un movimento in Finanze; le bollette aperte sono già tolte da «puoi spendere».</p>':''}`},

cdom(){const rs=itemsOf('rout').sort((a,b)=>(a.order||0)-(b.order||0)),ds=itemsOf('dev'),rooms={};for(const d of ds)(rooms[d.room||'Senza stanza']=rooms[d.room||'Senza stanza']||[]).push(d);
  return `<header class="top"><span style="width:44px"></span><h1><span class="kick">Casa</span>Domotica</h1><span style="width:44px"></span></header>
   <section class="panel rise" style="--i:0"><h2>Routine Alexa <button class="btn sm" data-act="form" data-k="rout">+ Routine</button></h2>
    ${rs.length?`<div class="routs">${rs.map(r=>`<div class="rout"><button class="rgo" data-act="rrun" data-v="${r.id}">${ico('play')}<b>${esc(r.name)}</b><span>${r.shortcut?'Avvia':'Copia comando'}</span></button><button class="redit" data-act="form" data-k="rout" data-id="${r.id}" aria-label="Modifica ${esc(r.name)}">${ico('dots')}</button></div>`).join('')}</div>`:'<p class="empty-s">Aggiungi le tue routine (es. «Buonanotte», «Esco di casa»).</p>'}</section>
   <section class="panel rise" style="--i:1"><h2>Dispositivi <button class="btn sm" data-act="form" data-k="dev">+ Dispositivo</button></h2>
    ${ds.length?Object.entries(rooms).map(([room,l])=>`<p class="grp-l">${esc(room)}</p>${l.map(d=>{const t=DEV_TYPES[d.type]||DEV_TYPES.altro,b=devBatNext(d),n=b?daysTo(b):null;return `<button class="tx" data-act="form" data-k="dev" data-id="${d.id}"><span class="ic a-casa">${ico(t[1])}</span><span><span class="t1">${esc(d.name)}</span><span class="t2">${esc(t[0])}${d.battery?' · a batteria':''}</span></span><span class="am">${n!==null?`<span class="tag ${n<0?'bad':n<=14?'warn':''}">${n<0?'batterie da cambiare':'batt. '+esc(shortDate(b))}</span>`:''}</span></button>`}).join('')}`).join(''):'<p class="empty-s">Elenca i dispositivi: per quelli a batteria ti ricordo quando cambiarle.</p>'}</section>
   <details class="panel fold" data-fold="alexa"${ls.get('fold.alexa')==='1'?' open':''}><summary><h2>Come far partire Alexa da qui</h2></summary><div class="fb"><ol class="steps">
    <li>Nell'app Alexa crea la routine (es. «Buonanotte»: luci spente, termostato a 18°).</li>
    <li>Alexa non accetta comandi diretti dalle app web. Il ponte affidabile è un servizio di "pulsanti virtuali" (es. Voice Monkey): attiva la skill e crea un pulsante; nella routine Alexa scegli quel pulsante come avvio.</li>
    <li>Su iPhone, in <b>Comandi rapidi</b> crea un comando con lo stesso nome che apre l'indirizzo del pulsante (azione "Ottieni contenuto dell'URL").</li>
    <li>Qui in Atlas, nella routine, scrivi il <b>nome esatto del comando rapido</b>: il tasto lo avvierà.</li></ol>
    <p class="note">La chiave del servizio resta nel Comando rapido, non in Atlas. Senza comando rapido, il tasto copia la frase da dire ad Alexa.</p></div></details>`},
cinv(){const inv=itemsOf('inv').sort((a,b)=>(warrantyEnd(a)||'9').localeCompare(warrantyEnd(b)||'9')),rooms={};for(const i of inv)(rooms[i.room||'Altro']=rooms[i.room||'Altro']||[]).push(i);
  return `<header class="top"><button class="ib" data-go="casa" aria-label="Torna a Casa">‹</button><h1><span class="kick">Casa</span>Inventario</h1><span style="width:44px"></span></header>
   ${inv.length?Object.entries(rooms).map(([room,l],i)=>`<section class="panel rise" style="--i:${i}"><h2>${esc(room)}</h2>${l.map(x=>{const w=warrantyEnd(x),n=w?daysTo(w):null;return `<button class="tx" data-act="form" data-k="inv" data-id="${x.id}"><span class="ic a-casa">${ico('box')}</span><span><span class="t1">${esc(x.name)}</span><span class="t2">${[x.brand?esc(x.brand):'',x.bought?'acquistato '+esc(shortDate(x.bought)):''].filter(Boolean).join(' · ')}</span></span><span class="am">${n===null?'':n<0?'<span class="tag">fuori garanzia</span>':`<span class="tag ${n<=90?'warn':'good'}">fino al ${esc(shortDate(w))}</span>`}</span></button>`}).join('')}</section>`).join(''):'<section class="panel"><p style="margin:0 0 12px">Registra elettrodomestici e dispositivi con la data d\'acquisto: ti avviso prima che scada la garanzia.</p><button class="btn pri" data-act="form" data-k="inv">+ Oggetto</button></section>'}
   <p class="note">Garanzia legale in Italia: di norma 24 mesi dalla consegna per gli acquisti da consumatore. Conserva lo scontrino (anche in foto).</p>`}};
function maintRow(m,full){const st=maintState(m),nd=maintNext(m),pr=m.last?Math.max(0,Math.min(1,(daysTo(m.last)*-1)/Math.max(1,daysTo(nd)-daysTo(m.last)))):0;
  return `<div class="mrow ${st.tone}"><button class="mtx" data-act="form" data-k="maint" data-id="${m.id}"><b>${esc(m.name)}</b><span>${m.last?(st.n<0?'In ritardo di '+(-st.n)+' gg':'Prossima '+shortDate(nd)):'Mai segnata'} · ogni ${m.every} ${m.every===1?'mese':'mesi'}</span>${full&&m.last?`<span class="mbar"><i style="width:${Math.round(pr*100)}%"></i></span>`:''}</button><button class="btn sm" data-act="${full?'mfatto':'mdone'}" data-v="${m.id}">Fatto</button></div>`}

/* ---------- moduli delle aree ---------- */
const sel=(id,opts,val)=>`<select id="${id}">${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(val)===String(k)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const getItem=id=>id?S.items.get(id):null;
const AF={
 ev:{title:x=>x.id?'Modifica impegno':'Nuovo impegno',html:x=>fld('f1','Titolo',`value="${esc(x.title||'')}" maxlength="80" placeholder="es. Dentista"`)
   +`<div class="grid2">${fld('f2','Data',`type="date" value="${x.date||todayStr()}"`)}<label class="field">Categoria${sel('f8',Object.entries(EVCAT).map(([k,v])=>[k,v[0]]),x.cat||'personale')}</label></div>`
   +`<div class="grid2">${fld('f3','Inizio',`type="time" value="${x.time||''}"`)}${fld('f4','Fine',`type="time" value="${x.end||''}"`)}</div><p class="note" style="margin:-4px 0 10px">Senza ora di inizio l'impegno dura tutto il giorno.</p>`
   +fld('f5','Luogo',`value="${esc(x.place||'')}" maxlength="80"`)
   +`<div class="grid2"><label class="field">Si ripete${sel('f6',[['none','No'],['daily','Ogni giorno'],['weekly','Ogni settimana'],['monthly','Ogni mese'],['yearly','Ogni anno']],x.rep||'none')}</label><label class="field">Avviso${sel('f7',[['','30 min prima'],['no','Nessuno'],['10','10 min prima'],['60','1 ora prima'],['1440','1 giorno prima']],x.alert==='30'?'':x.alert||'')}</label></div>`
   +fld('f9','Note',`value="${esc(x.note||'')}" maxlength="200"`)+(x.id?`<div class="btns" style="margin:4px 0 8px"><button class="btn sm" data-act="evics" data-v="${x.id}">Aggiungi al calendario del telefono</button>${x.rep&&x.rep!=='none'&&F.pre&&F.pre.date&&occursOn(x,F.pre.date)?`<button class="btn sm" data-act="evskip" data-v="${x.id}|${F.pre.date}">Salta solo ${esc(dayName(F.pre.date))}</button>`:''}</div>`:''),
   pre:p=>({title:p.title||'',date:p.date||S.agDay||todayStr(),time:p.time||''}),
   async save(F){const title=v('f1').trim(),date=v('f2');if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(date)){toast('Servono titolo e data');return}
     const o={...(getItem(F.id)||{_k:'ev',id:nid(),created:Date.now()}),title,date,time:v('f3'),end:v('f4')&&v('f3')?v('f4'):'',place:v('f5').trim(),rep:v('f6'),alert:v('f7'),cat:v('f8'),note:v('f9').trim(),upd:Date.now()};
     closeSheet();if(await saveItems([o]))calOffer('ev-'+o.id,(F.id?'Impegno aggiornato':'Impegno aggiunto · '+shortDate(date)+(o.time?' alle '+o.time:'')))}},
 task:{title:x=>x.id?'Modifica attività':'Nuova attività',html:x=>fld('f1','Cosa fare',`value="${esc(x.title||'')}" maxlength="100"`)
   +`<div class="grid2">${fld('f2','Entro il (facoltativo)',`type="date" value="${x.due||''}"`)}<label class="field">Priorità${sel('f3',[['0','Normale'],['1','Alta']],x.prio||0)}</label></div>`
   +`<label class="field">Area${sel('f4',[['ag','Agenda'],['casa','Casa'],['fin','Finanze']],x.area||'ag')}</label>`+fld('f5','Note',`value="${esc(x.note||'')}" maxlength="200"`),
   pre:p=>({title:p.title||'',due:p.due||'',area:p.area||'ag'}),
   async save(F){const title=v('f1').trim();if(!title){toast('Scrivi cosa fare');return}
     const o={...(getItem(F.id)||{_k:'task',id:nid(),done:false,created:Date.now()}),title,due:v('f2'),prio:Number(v('f3'))||0,area:v('f4'),note:v('f5').trim()};
     closeSheet();if(await saveItems([o])){if(o.due)calOffer('task-'+o.id,F.id?'Attività aggiornata':'Attività aggiunta · entro '+shortDate(o.due));else toast(F.id?'Attività aggiornata':'Attività aggiunta')}}},
 wait:{title:x=>x.id?'Cosa che aspetti':'Tengo d\'occhio',html:x=>fld('f1','Cosa aspetti',`value="${esc(x.title||'')}" maxlength="80" placeholder="es. Rimborso del biglietto"`)
   +`<div class="grid2">${fld('f2','Da chi (facoltativo)',`value="${esc(x.who||'')}" maxlength="40"`)}${fld('f3','Entro il',`type="date" value="${x.due||addDays(todayStr(),7)}"`)}</div>`
   +'<p class="note" style="margin:-4px 0 10px">Se quel giorno passa e non è arrivato, te ne riparlo la mattina dopo.</p>'+fld('f4','Note',`value="${esc(x.note||'')}" maxlength="200"`),
   pre:p=>({title:p.title||'',due:p.due||''}),
   async save(F){const title=v('f1').trim(),due=v('f3');if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(due)){toast('Servono cosa aspetti e una data');return}
     const o={...(getItem(F.id)||{_k:'wait',id:nid(),since:todayStr(),done:false,created:Date.now()}),title,who:v('f2').trim(),due,note:v('f4').trim()};
     closeSheet();if(await saveItems([o]))toast(o.done?'Salvata':'Lo tengo d\'occhio fino a '+dayName(due))}},
 maint:{title:x=>x.id?'Manutenzione':'Nuova manutenzione',html:x=>fld('f1','Cosa',`value="${esc(x.name||'')}" maxlength="60"`)
   +`<div class="grid2">${fld('f2','Ogni quanti mesi',`inputmode="numeric" value="${x.every||12}"`)}${fld('f3','Ultima volta',`type="date" value="${x.last||''}" max="${todayStr()}"`)}</div>`
   +fld('f4','Note (ditta, telefono, costo indicativo…)',`value="${esc(x.note||'')}" maxlength="200"`)+(x.tip?`<p class="note">${esc(x.tip)}</p>`:'')
   +((x.hist||[]).length?`<p class="note" style="margin:10px 0 4px">Storico</p><ul class="hist">${x.hist.slice(-8).reverse().map(h=>`<li>${esc(shortDate(h.d))}${h.n?' · '+esc(h.n):''}</li>`).join('')}</ul>`:''),
   async save(F){const name=v('f1').trim(),every=Math.round(Number(v('f2')));if(!name||!every||every<1||every>120){toast('Servono nome e frequenza (1-120 mesi)');return}
     const old=getItem(F.id),last=v('f3');const o={...(old||{_k:'maint',id:nid(),hist:[]}),name,every,last,note:v('f4').trim()};if(last&&(!old||old.last!==last))o.hist=[...(o.hist||[]).filter(h=>h.d!==last),{d:last}];
     closeSheet();if(await saveItems([o]))toast('Salvata')}},
 util:{title:x=>x.id?'Utenza':'Nuova utenza',html:x=>`<label class="field">Tipo${sel('f1',Object.entries(UTIL_KINDS).map(([k,v2])=>[k,v2[0]]),x.kind||'luce')}</label>`
   +`<div class="grid2">${fld('f2','Nome',`value="${esc(x.name||'')}" maxlength="30" placeholder="es. Luce"`)}${fld('f3','Fornitore',`value="${esc(x.provider||'')}" maxlength="30"`)}</div>`
   +`<div class="grid2">${fld('f4','Unità del contatore',`value="${esc(x.unit||'')}" maxlength="8" placeholder="kWh, Smc, m³"`)}${fld('f5','Fine offerta (facoltativa)',`type="date" value="${x.contractEnd||''}"`)}</div>`
   +`<div class="grid2"><label class="field">Bolletta ogni${sel('f7',[['1','mese'],['2','2 mesi'],['3','3 mesi'],['6','6 mesi'],['12','anno']],x.cycle||UTIL_CYCLE[x.kind||'luce']||1)}</label><label class="field">Pagamento${sel('f8',[['man','Da pagare io'],['rid','Addebito automatico']],x.pay||'man')}</label></div>`
   +`<div class="grid2"><label class="field">Categoria in Finanze${sel('f6',[['','Nessuna'],...cats('exp').filter(c=>!c.debt&&!c.fund).map(c=>[c.id,c.name])],x.cat||'casa')}</label><label class="field">Conto di pagamento${sel('f9',(S.settings.accounts||[]).map(a=>[a.id,a.name]),x.acc||defAcc())}</label></div><p class="note">Niente codici POD/PDR o numeri cliente: non servono.</p>`,
   async save(F){const kind=v('f1'),k=UTIL_KINDS[kind]||UTIL_KINDS.altro,name=v('f2').trim()||k[0];
     const o={...(getItem(F.id)||{_k:'util',id:nid(),readings:[]}),kind,name,provider:v('f3').trim(),unit:v('f4').trim()||k[2],contractEnd:v('f5'),cat:v('f6'),cycle:Number(v('f7'))||UTIL_CYCLE[kind]||1,pay:v('f8'),acc:v('f9')||defAcc()};closeSheet();if(await saveItems([o]))toast('Utenza salvata')}},
 reading:{title:()=>'Nuova lettura',html:x=>{const u=getItem(x.uid),k=UTIL_KINDS[u?.kind]||UTIL_KINDS.altro,l=(u?.readings||[]).slice().sort((a,b)=>b.d.localeCompare(a.d))[0];
     return `<p style="margin:0 0 10px;font-size:15px"><b>${esc(u?.name||'')}</b>${l?` · ultima: ${fmtQ(l.v,1)} ${esc(u.unit||k[2])} (${esc(shortDate(l.d))})`:''}</p><div class="grid2">${fld('f1','Valore sul contatore',`inputmode="decimal" placeholder="${l?fmtQ(l.v,0):'es. 12345'}"`)}${fld('f2','Data',`type="date" value="${todayStr()}" max="${todayStr()}"`)}</div>`},
   pre:p=>({uid:p.uid}),noDel:true,
   async save(F){const u=getItem(F.pre.uid);const val=Number(String(v('f1')).replace(/\./g,'').replace(',','.')),d=v('f2');if(!u||!isFinite(val)||!d){toast('Valore non valido');return}
     const prev=(u.readings||[]).filter(r=>r.d<d).sort((a,b)=>b.d.localeCompare(a.d))[0];if(prev&&val<prev.v){toast('Il valore è più basso della lettura precedente: controlla');return}
     const o={...u,readings:[...(u.readings||[]).filter(r=>r.d!==d),{d,v:val}].sort((a,b)=>a.d.localeCompare(b.d)).slice(-60)};closeSheet();if(await saveItems([o]))toast('Lettura registrata')}},
 readings:{title:()=>'Storico letture',html:x=>`<ul class="hist">${(x.readings||[]).slice().reverse().map(r=>`<li>${esc(shortDate(r.d))} · <b>${fmtQ(r.v,1)}</b> <button class="lnk" data-act="rdel" data-v="${x.id}|${r.d}">elimina</button></li>`).join('')}</ul>`,noDel:true,async save(){closeSheet()}},
 bill:{title:x=>x.id?(x.paid?'Bolletta pagata':'Bolletta'):'Nuova bolletta',html:x=>{const us=itemsOf('util'),u=x.uid&&getItem(x.uid);
     return `${x.id?'':`<details class="cue" ${x.paste?'open':''}><summary>Incolla il testo della bolletta</summary><textarea id="fbt" rows="4" class="qf" placeholder="Copia qui l'email o il testo del PDF: leggo io importo, scadenza, periodo e consumi"></textarea><button class="btn sm" data-act="billread" style="margin-top:6px">Leggi</button></details>`}
     <div class="grid2"><label class="field">Utenza${sel('f1',[...us.map(u=>[u.id,u.name]),['','Altro (condominio, TARI…)']],x.uid||'')}</label>${fld('f2','Nome (se Altro)',`value="${esc(x.name||'')}" maxlength="30" placeholder="es. Condominio"`)}</div>
     <div class="grid2">${fld('f3','Importo (€)',`inputmode="decimal" value="${x.amount?toIn(x.amount):''}" placeholder="0,00"`)}${fld('f4','Scadenza',`type="date" value="${x.due||''}"`)}</div>
     <div class="grid2">${fld('f5','Periodo dal',`type="date" value="${x.from||''}"`)}${fld('f6','al',`type="date" value="${x.to||''}"`)}</div>
     <div class="grid2">${fld('f7','Consumo fatturato'+(u&&u.unit?' ('+esc(u.unit)+')':''),`inputmode="decimal" value="${x.qty?String(x.qty).replace('.',','):''}" placeholder="facoltativo"`)}<label class="field">Pagamento${sel('f8',[['man','Da pagare io'],['rid','Addebito automatico']],x.pay||(u&&u.pay)||'man')}</label></div>
     <label class="check"><input type="checkbox" id="f9" ${x.est?'checked':''}>Consumi stimati dal fornitore (non letture reali)</label>
     ${x.paid?`<p class="note">Pagata il ${esc(shortDate(x.paid))}${x.txId?', registrata in Finanze':''}. <button class="lnk" data-act="billunpay" data-v="${x.id}">Segna come non pagata</button></p>`:''}
     <p class="note">Il periodo serve per il costo al mese preciso; il consumo fatturato per il costo per ${u&&u.unit?esc(u.unit):'unità'}. Bollette con consumi stimati: fai una lettura e comunicala al fornitore.</p>`},
   pre:p=>{const u=p.uid&&getItem(p.uid),lb=u?billsOf(u.id).pop():null,from=lb&&lb.to?addDays(lb.to,1):'';return {uid:p.uid||'',due:addDays(todayStr(),14),pay:(u&&u.pay)||'man',from,to:from&&u?addDays(addMonths(from,utilCycle(u)),-1):'',paste:p.paste,...(p.parsed||{})}},
   async save(F){const uid=v('f1'),name=v('f2').trim(),amount=parseEur(v('f3')),due=v('f4'),from=v('f5'),to=v('f6'),qty=parseFloat(String(v('f7')).replace(/\./g,'').replace(',','.'))||null;
     if(!amount||amount<=0){toast('Inserisci l\'importo');return}if(!/^\d{4}-\d\d-\d\d$/.test(due)){toast('Inserisci la scadenza');return}if(!uid&&!name){toast('Scegli l\'utenza o scrivi il nome');return}if(from&&to&&to<from){toast('Il periodo finisce prima di iniziare');return}
     const old=getItem(F.id),o={...(old||{_k:'bill',id:nid(),created:Date.now()}),uid,name:uid?'':name,amount,due,from,to,qty,pay:v('f8'),est:!!document.getElementById('f9')?.checked,cat:uid?(getItem(uid)?.cat||'casa'):(old&&old.cat)||'casa'};
     closeSheet();if(old&&old.paid&&old.txOwn&&old.amount!==amount){const tx=S.tx.get(old.txId);if(tx)await saveRows([{...tx,amount}],[tx])}
     if(await saveItems([o])){const n=daysTo(due);if(!o.paid)calOffer('bill-'+o.id,`Bolletta salvata: ${eur(amount)} ${n<0?'scaduta':'entro '+shortDate(due)}`);else toast('Salvata')}}},
 mfatto:{title:()=>'Manutenzione fatta',noDel:true,html:x=>{const m=getItem(x.mid);return `<p style="margin:0 0 10px;font-size:15px"><b>${esc(m?.name||'')}</b></p>
     <div class="grid2">${fld('f1','Quando',`type="date" value="${todayStr()}" max="${todayStr()}"`)}${fld('f2','Costo (facoltativo)',`inputmode="decimal" placeholder="0,00"`)}</div>
     ${fld('f3','Chi l\'ha fatta (facoltativo)',`maxlength="60" placeholder="es. Termoidraulica Rossi" value="${esc(((m?.hist||[]).filter(h=>h.n).pop()||{}).n||'')}"`)}
     <p class="note">Se indichi il costo lo registro anche in Finanze, categoria Casa. La prossima data si calcola da questa.</p>`},
   pre:p=>({mid:p.mid}),
   async save(F){const m=getItem(F.pre.mid),d=v('f1'),c=parseEur(v('f2'))||0,n=v('f3').trim();if(!m||!/^\d{4}-\d\d-\d\d$/.test(d)){toast('Data non valida');return}
     const o={...m,last:!m.last||d>=m.last?d:m.last,hist:[...(m.hist||[]).filter(h=>h.d!==d),{d,...(c?{c}:{}),...(n?{n}:{})}].sort((a,b)=>a.d.localeCompare(b.d)).slice(-30)};closeSheet();
     if(c>0){const tx={id:nid(),date:d,amount:c,type:'exp',cat:'casa',acc:defAcc(),note:'Manutenzione: '+m.name+(n?' ('+n+')':''),avoid:false,rec:null,ts:Date.now()};if(!(await saveRows([tx],[])))return}
     if(await saveItems([o]))toast('Fatto. Prossima: '+shortDate(maintNext(o))+(c?' · '+eur(c)+' in Finanze':''),()=>saveItems([m]))}},
 inv:{title:x=>x.id?'Oggetto':'Nuovo oggetto',html:x=>fld('f1','Cosa',`value="${esc(x.name||'')}" maxlength="50" placeholder="es. Lavatrice"`)
   +`<div class="grid2">${fld('f2','Stanza',`value="${esc(x.room||'')}" maxlength="24" list="rooms" placeholder="es. Cucina"`)}${fld('f3','Marca e modello',`value="${esc(x.brand||'')}" maxlength="50"`)}</div>`
   +`<div class="grid2">${fld('f4','Data d\'acquisto',`type="date" value="${x.bought||''}" max="${todayStr()}"`)}${fld('f5','Garanzia (mesi)',`inputmode="numeric" value="${x.warrantyM||24}"`)}</div>`
   +fld('f6','Note (negozio, dove sta lo scontrino…)',`value="${esc(x.note||'')}" maxlength="200"`)+roomsList(),
   async save(F){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const wm=Math.round(Number(v('f5'))||24);
     const o={...(getItem(F.id)||{_k:'inv',id:nid()}),name,room:v('f2').trim(),brand:v('f3').trim(),bought:v('f4'),warrantyM:Math.max(0,Math.min(120,wm)),note:v('f6').trim()};closeSheet();if(await saveItems([o]))toast('Salvato')}},
 dev:{title:x=>x.id?'Dispositivo':'Nuovo dispositivo',html:x=>fld('f1','Nome',`value="${esc(x.name||'')}" maxlength="40" placeholder="es. Luce soggiorno"`)
   +`<div class="grid2">${fld('f2','Stanza',`value="${esc(x.room||'')}" maxlength="24" list="rooms"`)}<label class="field">Tipo${sel('f3',Object.entries(DEV_TYPES).map(([k,v2])=>[k,v2[0]]),x.type||'luce')}</label></div>`
   +`<label class="check"><input type="checkbox" id="f4" ${x.battery?'checked':''}>Funziona a batterie</label><div class="grid2">${fld('f5','Batterie cambiate il',`type="date" value="${x.batLast||''}" max="${todayStr()}"`)}${fld('f6','Durata (mesi)',`inputmode="numeric" value="${x.batEvery||12}"`)}</div>`
   +fld('f7','Note',`value="${esc(x.note||'')}" maxlength="200"`)+roomsList(),
   async save(F){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const bat=!!document.getElementById('f4')?.checked;
     const o={...(getItem(F.id)||{_k:'dev',id:nid()}),name,room:v('f2').trim(),type:v('f3'),battery:bat,batLast:bat?v('f5'):'',batEvery:Math.max(1,Math.min(60,Math.round(Number(v('f6'))||12))),note:v('f7').trim()};closeSheet();if(await saveItems([o]))toast('Salvato')}},
 rout:{title:x=>x.id?'Routine':'Nuova routine',html:x=>fld('f1','Nome',`value="${esc(x.name||'')}" maxlength="30" placeholder="es. Buonanotte"`)
   +fld('f2','Cosa dire ad Alexa',`value="${esc(x.phrase||'')}" maxlength="80" placeholder="es. Alexa, buonanotte"`)
   +fld('f3','Nome del Comando rapido (facoltativo)',`value="${esc(x.shortcut||'')}" maxlength="60" placeholder="es. Buonanotte"`)+'<p class="note">Con il comando rapido il tasto avvia la routine. Vedi "Come far partire Alexa da qui".</p>',
   async save(F){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const o={...(getItem(F.id)||{_k:'rout',id:nid(),order:Date.now()}),name,phrase:v('f2').trim(),shortcut:v('f3').trim()};closeSheet();if(await saveItems([o]))toast('Routine salvata')}},
 casasetup:{title:()=>'Configura la casa',noDel:true,html:()=>{const have=new Set(itemsOf('maint').map(m=>m.preset)),hu=new Set(itemsOf('util').map(u=>u.kind));
     return `<p class="note" style="margin-top:0">Spunta quello che c'è in casa tua. Le frequenze sono quelle consigliate: puoi cambiarle dopo.</p><p class="grp-l">Manutenzioni</p>${MAINT_PRESETS.map(([k,n,,e])=>`<label class="check"><input type="checkbox" data-mp="${k}" ${have.has(k)?'checked disabled':['caldaia','clima-filtri','fumo','salvavita','lavatrice','lavastoviglie','cappa'].includes(k)?'checked':''}>${esc(n)} <small>· ogni ${e} ${e===1?'mese':'mesi'}</small></label>`).join('')}
      <p class="grp-l">Utenze</p>${['luce','gas','acqua','internet'].map(k=>`<label class="check"><input type="checkbox" data-uk="${k}" ${hu.has(k)?'checked disabled':'checked'}>${UTIL_KINDS[k][0]}</label>`).join('')}`},
   async save(){const mk=[...document.querySelectorAll('#sheet [data-mp]:checked:not(:disabled)')].map(x=>x.dataset.mp),uk=[...document.querySelectorAll('#sheet [data-uk]:checked:not(:disabled)')].map(x=>x.dataset.uk);
     const add=[...mk.map(k=>{const p=MAINT_PRESETS.find(x=>x[0]===k);return {_k:'maint',id:nid(),preset:k,name:p[1],every:p[3],tip:p[4],last:'',hist:[]}}),...uk.map(k=>({_k:'util',id:nid(),kind:k,name:UTIL_KINDS[k][0],unit:UTIL_KINDS[k][2],cat:'casa',readings:[]}))];
     closeSheet();if(add.length&&!(await saveItems(add)))return;if(!(S.settings.home&&S.settings.home.setup))mutateSettings(st=>{st.home={...(st.home||{}),setup:true,type:'proprieta'}});toast(add.length?plur(add.length,'Aggiunta 1 voce','Aggiunte '+add.length+' voci')+': ora indica quando le hai fatte l\'ultima volta':'Fatto')}}};
function roomsList(){const r=new Set([...itemsOf('inv'),...itemsOf('dev')].map(x=>x.room).filter(Boolean));['Cucina','Soggiorno','Camera','Bagno','Ingresso','Studio','Balcone','Garage'].forEach(x=>r.add(x));return `<datalist id="rooms">${[...r].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`}
function openAF(k,id,pre){const def=AF[k],x=id?(getItem(id)||{}):(def.pre?def.pre(pre):{...pre});F={k,id,pre};E=null;
  sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">${def.title(x)}</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>${def.html(x)}
   <div class="btns" style="justify-content:space-between">${id&&!def.noDel?'<button class="btn del" data-e="fdel">Elimina</button>':'<span></span>'}<button class="btn pri" data-e="fsave">${k==='readings'?'Chiudi':'Salva'}</button></div>`;
  ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open');setTimeout(()=>{const f=document.getElementById('f1');if(f&&!id&&f.tagName==='INPUT'&&!f.value)f.focus()},80)}
async function delAF(F){const it=getItem(F.id);if(!it){closeSheet();return}closeSheet();const inCal=(it._k==='ev'||it._k==='task')&&(calRec().m||{})[it._k+'-'+it.id];if(await saveItems([],[it.id]))toast(inCal?'Eliminato qui: toglilo anche dal calendario dell\'iPhone':'Eliminato',()=>saveItems([it],[]))}

/* azioni delle aree (chiamate dal gestore dei click) */
const AREA_ACTS=new Set(['cmdgo','cmdno','cmdpick','cmdto','cmdopen','wdone','waitall','vpick','vtest','askq','addtask','brain','brainall','planpast','speak','mic','scrivi','scena','calsync','sqsetup','sqpull','sqtok','sqrev','sqfb','propok','propno','updcheck','clip','cliptest','bkexp','agday','agpick','agym','agdone','tdone','mdone','batdone','reading','rdel','rrun','growth','crego','crespeak','hubspeak','accver','hkrun','casadl','billpay','dlpaid','billread','billpaste','billunpay','mfatto','evics','evicsall','evskip','say2','arealook','areago','agopen','pushon','pushoff','pushtest']);
function quickTask(){const el=document.getElementById('tnew');const raw=(el?.value||'').trim();if(!raw)return;const cm=parseCmd(raw);if(cm&&cmdFind(cm).list.length){el.value='';el.blur();cmdSay(raw);return}if(parseWait(raw)){el.value='';el.blur();routeText(raw);return}const w=parseWhen(raw);el.value='';el.blur();if(w.time){openForm('ev',null,{title:w.title,date:w.date||todayStr(),time:w.time});return} /* un orario appartiene a un impegno */
  saveItems([{_k:'task',id:nid(),title:w.title||cap(raw),due:w.date||'',prio:0,area:'ag',done:false,created:Date.now()}]).then(ok=>{if(ok){toast('Aggiunta'+(w.date?' · entro '+shortDate(w.date):''));setTimeout(()=>document.getElementById('tnew')?.focus(),50)}})}
async function areaAct(act,val,el){
  /* agDay nullo = oggi: così a mezzanotte la giornata avanza da sola */
  if(act==='agday'){S.agDay=val===todayStr()?null:val;S.agYm=null;draw();return true}
  if(act==='agpick'){S.agDay=val===todayStr()?null:val;draw();return true}
  if(act==='agym'){S.agYm=val;S.agDay=val===curYm()?null:val+'-01';draw();return true}
  if(act==='agdone'){S.agDone=!!val;draw();return true}
  if(act==='tdone'){const t=getItem(val);if(!t)return true;const l=taskClose(t),old=[t,...l.slice(1).map(x=>getItem(x.id))];el?.closest('.task')?.classList.add('flash');setTimeout(()=>saveItems(l).then(ok=>{if(ok&&l[0].done)toast('Fatta: '+t.title+(l[1]?' · prossima '+shortDate(maintNext(l[1])):''),()=>saveItems(old))}),l[0].done?260:0);return true}
  if(/^cmd/.test(act)){cmdAct(act,val);return true}
  if(act==='wdone'){await waitToggle(val);return true}
  if(act==='waitall'){S.waitOpen=!S.waitOpen;draw();return true}
  if(act==='mdone'){const m=getItem(val);if(!m)return true;const o={...m,last:todayStr(),hist:[...(m.hist||[]).filter(h=>h.d!==todayStr()),{d:todayStr()}].slice(-30)};if(await saveItems([o]))toast('Fatto. Prossima: '+shortDate(maintNext(o)),()=>saveItems([m]));return true}
  if(act==='batdone'){const d=getItem(val);if(!d)return true;const o={...d,batLast:todayStr()};if(await saveItems([o]))toast('Prossimo cambio: '+shortDate(devBatNext(o)),()=>saveItems([d]));return true}
  if(act==='reading'){openForm('reading',null,{uid:val});return true}
  if(act==='growth'){const i=val.indexOf('|'),g=val.slice(0,i),v2=val.slice(i+1);await growthAct(g,v2);if((g==='wkstart'||g==='rtopen')&&S.view!=='coach')go('coach');if(/^duo(start|rev)$/.test(g)&&S.duo&&S.view!=='inglese'){S.engTab='duo';go('inglese')}if(g==='hkpaste'&&S.hkManual&&S.view!=='salute')go('salute');return true}
  if(act==='crego'){const [v1,tab,sec]=val.split('|');if(tab)S.coachTab=tab;go(v1,sec?{sec}:null);return true}
  if(act==='crespeak'){if(document.body.classList.contains('speaking')){speechSynthesis.cancel();document.body.classList.remove('speaking')}else speak(creBrief());return true}
  if(act==='accver'){S.verAcc=val;go('xver');return true}
  if(act==='hubspeak'){if(document.body.classList.contains('speaking')){speechSynthesis.cancel();document.body.classList.remove('speaking')}else{const f=AREA_SAY[S.view];if(f)speak(f())}return true}
  if(act==='hkrun'){await growthAct('hkrun');return true}
  if(act==='billpay'){await casaPay('bill',val);return true}
  if(act==='dlpaid'){await casaPay('dl',val);return true}
  if(act==='mfatto'){openForm('mfatto',null,{mid:val});return true}
  if(act==='billpaste'){let txt='';try{txt=await navigator.clipboard.readText()}catch(e){}const p=txt?parseBill(txt):{};
    if(!p.amount&&!p.due){openForm('bill',null,{paste:true});if(txt)toast('Non ho trovato importo e scadenza: incolla il testo qui');return true}
    const u=itemsOf('util').find(u=>new RegExp('\\b('+[u.name,UTIL_KINDS[u.kind]?.[0],u.provider].filter(Boolean).map(x=>x.replace(/[^\wà-ù ]/g,'')).join('|')+')\\b','i').test(txt));
    openForm('bill',null,{uid:u?u.id:'',parsed:p});toast('Letta: controlla i campi e salva');return true}
  if(act==='billread'){const p=parseBill(document.getElementById('fbt')?.value||'');if(!p.amount&&!p.due){toast('Non trovo importo e scadenza in questo testo');return true}
    const set=(id,v2)=>{const el=document.getElementById(id);if(el&&v2!=null&&v2!=='')el.value=v2};set('f3',p.amount?toIn(p.amount):'');set('f4',p.due);set('f5',p.from);set('f6',p.to);set('f7',p.qty?String(p.qty).replace('.',','):'');if(p.pay)set('f8',p.pay);if(p.est){const c=document.getElementById('f9');if(c)c.checked=true}
    toast('Ho compilato '+['importo','scadenza','periodo','consumo'].filter((k,i)=>[p.amount,p.due,p.from,p.qty][i]).join(', ')+': controlla e salva');return true}
  if(act==='billunpay'){const b=getItem(val);if(!b)return true;closeSheet();const tx=b.txOwn&&S.tx.get(b.txId);if(tx&&!(await saveRows([],[tx])))return true;const o={...b,paid:'',txId:null,txOwn:false};if(await saveItems([o]))toast(tx?'Non pagata: tolto anche il movimento da Finanze':'Segnata come non pagata');return true}
  if(act==='rdel'){const [id,d]=val.split('|');const u=getItem(id);if(!u)return true;const o={...u,readings:(u.readings||[]).filter(r=>r.d!==d)};closeSheet();if(await saveItems([o]))toast('Lettura eliminata',()=>saveItems([u]));return true}
  if(act==='rrun'){const r=getItem(val);if(!r)return true;if(r.shortcut){location.href='shortcuts://run-shortcut?name='+encodeURIComponent(r.shortcut);return true}
    const p=r.phrase||('Alexa, '+r.name.toLowerCase());try{await navigator.clipboard.writeText(p)}catch(e){}toast('Di\' ad Alexa: «'+p+'»');return true}
  if(act==='casadl'){const [n,rp]=val.split('|');openForm('dl',null,{name:n,repeat:rp,area:'casa',date:n==='IMU'?(todayStr()<=todayStr().slice(0,4)+'-06-16'?todayStr().slice(0,4)+'-06-16':todayStr()<=todayStr().slice(0,4)+'-12-16'?todayStr().slice(0,4)+'-12-16':(Number(todayStr().slice(0,4))+1)+'-06-16'):addDays(todayStr(),30)});return true}
  if(act==='evics'){calAdd(['ev-'+val],true);return true}
  if(act==='evicsall'){calAdd(null,true);return true}
  if(act==='evskip'){const [id,d]=val.split('|');const e=getItem(id);if(!e)return true;const o={...e,skip:[...(e.skip||[]),d]};closeSheet();if(await saveItems([o]))toast('Saltato '+dayName(d),()=>saveItems([e]));return true}
  if(act==='say2'){say2Go();return true}
  if(act==='bkexp'){backupExport();return true}
  if(act==='clip'){clipImport();return true}
  if(act==='cliptest'){ls.set('atlas.clip','');navigator.clipboard.writeText(CLIP_TEST).then(()=>toast('Copiata: ora tocca Incolla'),()=>toast('Tieni premuto sulla riga e scegli Copia'));return true}
  if(act==='sqsetup'||act==='sqtok'){squadSetup();return true}
  if(act==='sqrev'){await squadRevoke();return true}
  if(act==='sqpull'){const n=await squadPull();if(!n)toast('Nessuna proposta nuova');return true}
  if(act==='sqfb'){const k=agentKeys();if(k){await saveItems([{...k,feedback:k.feedback===false}]);toast(k.feedback===false?'Feedback attivo':'Feedback disattivato: gli agenti non vedranno le tue decisioni')}return true}
  if(act==='propok'){propDecide(val,'ok');return true}
  if(act==='propno'){propDecide(val,'no');return true}
  if(act==='calsync'){calAdd();return true}
  if(act==='brain'){brainDo(val,Number(el?.dataset.n||0));return true}
  if(act==='pushon'){pushOn();return true}
  if(act==='pushoff'){pushOff();return true}
  if(act==='pushtest'){pushTest();return true}
  if(act==='arealook'){areaSheet(val);return true}
  if(act==='areago'){closeSheet();go(val);return true}
  if(act==='agopen'){go('agenda',{day:val});return true}
  if(act==='planpast'){S.planPast=!S.planPast;draw();return true}
  if(act==='brainall'){S.brainAll=S.brainAll===S.view?null:S.view;draw();return true}
  if(act==='speak'){if(document.body.classList.contains('speaking')){speechSynthesis.cancel();document.body.classList.remove('speaking')}else speak(hudLine(homeBrief(),userName(),greetNow()));return true}
  if(act==='mic'){if(voceStop())return true;if(!S.chiedi)jarChiedi(true);micStart(val||'say2');return true}
  if(act==='scrivi'){jarChiedi(!S.chiedi,true);return true}
  if(act==='scena'){ls.set('scena',ls.get('scena')==='ferma'?'viva':'ferma');draw();return true}
  if(act==='askq'){handleSay(val);return true}
  if(act==='vpick'){ls.set('voice',val);pickVoice();speak('Ciao, sono Atlas. Questa è la mia voce.');draw();return true}
  if(act==='vtest'){speak(hudLine(homeBrief(),userName(),greetNow()));return true}
  if(act==='addtask'){S.ans=null;document.getElementById('hxans')?.setAttribute('hidden','');openForm('task',null,{title:cap(parseWhen(val).title||val)});return true}
  if(act==='updcheck'){if(S.newV)doUpdate();else manualUpdate();return true}
  return false}
function evToIcs(e){const lines=[];const dd=icsDate(e.date);
  if(e.time){lines.push('DTSTART:'+dd+'T'+e.time.replace(':','')+'00');const end=e.end&&e.end>e.time?e.end:(()=>{const [h,m]=e.time.split(':').map(Number),x=Math.min(23*60+59,h*60+m+60);return pad(Math.floor(x/60))+':'+pad(x%60)})();lines.push('DTEND:'+dd+'T'+end.replace(':','')+'00')}
  else{lines.push('DTSTART;VALUE=DATE:'+dd,'DTEND;VALUE=DATE:'+icsDate(addDays(e.date,1)))}
  if(e.rep&&e.rep!=='none'){lines.push('RRULE:FREQ='+{daily:'DAILY',weekly:'WEEKLY',monthly:'MONTHLY',yearly:'YEARLY'}[e.rep]+(e.until?';UNTIL='+icsDate(e.until)+(e.time?'T235959':''):''));
    for(const d of e.skip||[])lines.push(e.time?'EXDATE:'+icsDate(d)+'T'+e.time.replace(':','')+'00':'EXDATE;VALUE=DATE:'+icsDate(d))}
  if(e.place)lines.push('LOCATION:'+icsEsc(e.place));
  return {uid:'ev-'+e.id,title:e.title,desc:e.note||'',lines,triggers:e.alert==='no'?[]:e.time?[...new Set([e.alert?'-PT'+e.alert+'M':'-PT30M','PT0M'])]:['-PT15H','PT8H']}}
/* ===== calendario del telefono: tutto ciò che ha una data, con avvisi, in un tocco =====
   Atlas non può scrivere da sola nel calendario dell'iPhone: prepara un file .ics e ricorda cosa ci hai già messo. */
const calSig=a=>{const s=JSON.stringify(a);let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return (h>>>0).toString(36)};
const calRec=()=>itemsOf('calsync')[0]||{_k:'calsync',id:'calsync',m:{}};
function calEntries(){const t=todayStr(),out=[];
  for(const e of itemsOf('ev')){if(!(e.date>=t||(e.rep&&e.rep!=='none')))continue;out.push({...evToIcs(e),kind:'ev',d:e.date,sig:calSig([e.date,e.time,e.end,e.title,e.place,e.rep,e.alert,...(e.until||(e.skip||[]).length?[e.until||'',e.skip||[]]:[])])})}
  for(const k of openTasks()){if(!k.due||k.due<t)continue;out.push({uid:'task-'+k.id,kind:'task',d:k.due,title:'Atlas · '+k.title,desc:'Attività da completare.',lines:['DTSTART:'+icsDate(k.due)+'T090000','DURATION:PT15M'],triggers:['-PT15H','PT0M'],sig:calSig([k.due,k.title])})}
  for(const m of itemsOf('maint')){if(!m.last)continue;const nd=maintNext(m);if(nd<t)continue;out.push({uid:'maint-'+m.id+'-'+nd,kind:'maint',d:nd,title:'Casa · '+m.name,desc:'Manutenzione da Atlas. Segnala "Fatto" nell\'app.',lines:['DTSTART:'+icsDate(nd)+'T090000','DURATION:PT15M'],triggers:['-P2DT15H','PT0M'],sig:calSig([nd,m.name])})}
  for(const x of S.settings.deadlines||[]){if(x.date<t)continue;out.push({uid:'dl-'+x.id+'-'+x.date,kind:'dl',d:x.date,title:'Scadenza · '+x.name+(x.amount?' · '+eur0(x.amount):''),desc:'Scadenza da Atlas.',lines:['DTSTART;VALUE=DATE:'+icsDate(x.date),'DTEND;VALUE=DATE:'+icsDate(addDays(x.date,1))],triggers:['-P3DT15H','PT8H'],sig:calSig([x.date,x.name,x.amount])})}
  for(const b of billsOpen()){if(b.due<t)continue;const nm=billName(b);out.push({uid:'bill-'+b.id,kind:'bill',d:b.due,title:(b.pay==='rid'?'Addebito · ':'Bolletta · ')+nm+' · '+eur(b.amount),desc:b.pay==='rid'?'Addebito automatico: tieni i soldi sul conto. Confermalo in Atlas.':'Da pagare. Segnala «Pagata» in Atlas.',lines:['DTSTART;VALUE=DATE:'+icsDate(b.due),'DTEND;VALUE=DATE:'+icsDate(addDays(b.due,1))],triggers:['-P2DT15H','PT9H'],sig:calSig([b.due,nm,b.amount,b.pay])})}
  return out.sort((a,b)=>a.d.localeCompare(b.d))}
function calPending(){return memo('cp',calPending_)}
function calPending_(){const m=calRec().m||{};return calEntries().filter(e=>m[e.uid]!==e.sig).map(e=>({...e,changed:!!m[e.uid]}))}
async function calAdd(uids,force){const list=(force?calEntries():calPending()).filter(e=>!uids||uids.includes(e.uid));if(!list.length){toast('Il calendario è già aggiornato');return}
  icsDownload(list.length===1?'atlas-'+list[0].kind+'.ics':'atlas-calendario.ics',list,true);
  const r=calRec(),before={...(r.m||{})},m={...before};for(const e of list)m[e.uid]=e.sig;
  for(const k of Object.keys(m))if(!k.startsWith('ev-')&&!k.startsWith('task-')&&!calEntries().some(e=>e.uid===k))delete m[k];
  await saveItems([{...r,m}]);
  toast(list.length===1?'Tocca «Aggiungi al calendario» nel file':'Tocca «Aggiungi tutti» nel file ('+list.length+')',async()=>{await saveItems([{...calRec(),m:before}]);draw()},'Non l\'ho aggiunto');if(S.view==='home')draw()}
function calOffer(uid,msg){setTimeout(()=>{if(calPending().some(e=>e.uid===uid))toast(msg,()=>calAdd([uid]),'Al calendario');else toast(msg)},60)}
/* importazione .ics: tutto in locale, nessun invio */
function parseIcs(txt){const raw=txt.replace(/\r\n[ \t]/g,'').replace(/\n[ \t]/g,'').split(/\r?\n/);const out=[];let cur=null;
  const un=s=>s.replace(/\\n/gi,' ').replace(/\\([,;\\])/g,'$1');
  const dt=(k,v)=>{const m=v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);if(!m)return null;if(m[4]&&m[7]){const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]));return {date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),time:pad(d.getHours())+':'+pad(d.getMinutes())}}return {date:m[1]+'-'+m[2]+'-'+m[3],time:m[4]?m[4]+':'+m[5]:''}};
  for(const line of raw){if(line==='BEGIN:VEVENT'){cur={};continue}if(line==='END:VEVENT'){if(cur&&cur.date&&cur.title)out.push(cur);cur=null;continue}if(!cur)continue;
    const i=line.indexOf(':');if(i<0)continue;const key=line.slice(0,i).split(';')[0].toUpperCase(),val=line.slice(i+1);
    if(key==='SUMMARY')cur.title=un(val).slice(0,80);else if(key==='LOCATION')cur.place=un(val).slice(0,80);else if(key==='UID')cur.uid=val.slice(0,120);
    else if(key==='DTSTART'){const d=dt(key,val);if(d){cur.date=d.date;cur.time=d.time}}else if(key==='DTEND'){const d=dt(key,val);if(d&&d.time)cur.end=d.time}
    else if(key==='RRULE'){const f=(val.match(/FREQ=(\w+)/)||[])[1];cur.rep={DAILY:'daily',WEEKLY:'weekly',MONTHLY:'monthly',YEARLY:'yearly'}[f]||'none';const u=val.match(/UNTIL=(\d{4})(\d{2})(\d{2})/);if(u)cur.until=u[1]+'-'+u[2]+'-'+u[3]}
    else if(key==='EXDATE')for(const x of val.split(',')){const d=dt(key,x);if(d)(cur.skip=cur.skip||[]).push(d.date)}}
  return out}
async function importIcs(file){const list=parseIcs(await file.text()),from=addDays(todayStr(),-30);
  const keep=list.filter(e=>e.date>=from||(e.rep&&e.rep!=='none'&&(!e.until||e.until>=from))).slice(0,500);if(!keep.length){toast('Nessun impegno recente nel file');return}
  const ids=new Set(itemsOf('ev').map(e=>e.id));const items=[];for(const e of keep){let h=0;const s=(e.uid||'')+e.date+e.title;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;const id='ics-'+(h>>>0).toString(36);
    items.push({...(getItem(id)||{}),_k:'ev',id,title:e.title,date:e.date,time:e.time||'',end:e.end||'',place:e.place||'',rep:e.rep||'none',...(e.until?{until:e.until}:{}),...(e.skip?{skip:e.skip}:{}),cat:'personale',imported:true})}
  const nw=items.filter(i=>!ids.has(i.id)).length;if(await saveItems(items))toast(plur(items.length,'Importato 1 impegno','Importati '+items.length+' impegni')+' ('+nw+' '+plur(nw,'nuovo','nuovi')+')')}

const V={
oggi(){const st=stats(S.ym),isCur=S.ym===curYm(),tb=totBudget(),D=dim(S.ym),day=isCur?Number(todayStr().slice(8)):D;
  const left=tb-st.budExp,TA=isCur?trueAvailable():null,TAok=TA&&!TA.incomplete?TA:null;
  const SP=isCur?spendParts():null,perB=tb&&isCur?SP.perB:null,tdAll=SP?Math.max(SP.td.a,SP.td.b):0;
  const until=TAok&&TAok.nextInc?`fino a «${esc(cut(TAok.nextInc.desc,18))}» del ${TAok.nextInc.day}`:'fino a fine mese';
  const head=`<header class="hm-top"><p class="hm-date">${isCur?until:'Mese passato'}</p>${isCur?`<button class="hx-spk" data-act="hubspeak" aria-label="Ascolta il brief">${ico('vol')}</button>`:''}</header>`;
  if(!isCur)return head+monthNav('Panoramica')+offlineBanner()+pastMonthHero(st,tb)+foldsBelow(st);
  let hero;
  if(!tb&&!TAok)hero=finHub(st,tb,TAok,day,D)+`<section class="hero"><p class="lbl">Speso questo mese</p><p class="big num">${eur(st.exp)}</p><p class="sub">Imposta i tetti e i saldi dei conti per sapere ogni giorno quanto puoi spendere davvero.</p><button class="cta" data-go="piano">Vai al Piano</button></section>`;
  else{const p=tb?st.budExp/tb*100:0,rc=Math.min(st.budRec,tb),expPace=tb?rc+(tb-rc)*day/D:0,diff=expPace-st.budExp;
    const mini=[tb?`<div class="mini"><span>Budget del mese</span><b class="num">${eur0(Math.max(0,left))} <small>${left>=0?'rimasti':'oltre'}</small></b></div>`:'',
      TAok?`<div class="mini"><span>Sui conti</span><b class="num">${eur0(TAok.value)} <small>liberi</small></b></div>`:TA&&TA.incomplete?`<button class="mini" data-go="xconti"><span>Sui conti</span><b>imposta i saldi</b></button>`:''].join('');
    const note=tb?(diff>=0?`Sei ${eur0(diff)} sotto il ritmo previsto.`:`Sei ${eur0(-diff)} sopra il ritmo previsto: rallenta un po'.`):'';
    hero=finHub(st,tb,TAok,day,D)+`<section class="hero hub-sub">${mini?`<div class="minis">${mini}</div>`:''}
     ${tb?`<div class="meter" role="img" aria-label="Speso il ${p.toFixed(0)}% del budget"><div class="fill ${p>100?'over':''}" style="width:${Math.min(100,p).toFixed(1)}%"></div><div class="pace" style="left:${Math.min(100,expPace/tb*100).toFixed(1)}%"></div></div>`:''}
     ${note?`<p class="sub">${note}${st.freeExp>0?` Più ${eur0(st.freeExp)} in categorie senza tetto.`:''}</p>`:''}
     ${TAok?`<details class="why"><summary>Come lo calcolo</summary><table class="sumtable mini"><tr><td>Sui conti (escluso risparmio)</td><td class="num">${eur(TAok.spend)}</td></tr>${TAok.outside?`<tr><td>Accantonamenti non separati</td><td class="num">−${eur(TAok.outside)}</td></tr>`:''}${TAok.pendExp?`<tr><td>Ricorrenti in arrivo</td><td class="num">−${eur(TAok.pendExp)}</td></tr>`:''}${TAok.goalPend?`<tr><td>Quote obiettivi da versare</td><td class="num">−${eur(TAok.goalPend)}</td></tr>`:''}<tr class="tot"><td>Liberi per ${TAok.days} ${TAok.days===1?'giorno':'giorni'}</td><td class="num">${eur(TAok.value)}</td></tr>${tdAll?`<tr><td>Già speso oggi</td><td class="num">${eur(tdAll)}</td></tr>`:''}${perB!==null?`<tr><td>Budget rimasto per oggi</td><td class="num">${eur(Math.floor(perB))}</td></tr>`:''}</table><p style="margin:8px 0 0;font-size:13px;opacity:.85">Ti mostro il più basso tra budget e liquidità.</p></details>`:''}</section>`}
  const quick=quickList()[0]?.t;
  return head+offlineBanner()+hero+`<label class="say"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/></svg><input id="say" placeholder="«pizza 18 carta»" autocomplete="off" enterkeyhint="send" aria-label="Scrivi una spesa"><button class="clipb" data-act="clip" aria-label="Incolla da Apple Pay o Siri"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9.5 11h5M9.5 15h3"/></svg></button><button data-act="say" aria-label="Registra">→</button></label>`
   +todoHtml(todoList('fin'))
   +`<section class="acts three" aria-label="Azioni rapide"><button data-act="newgiro"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 7h12l-3-3M17 17H5l3 3"/></svg>Giroconto</button>${quick?`<button data-act="quick0"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M13 3L4 14h7l-1 7 9-11h-7z"/></svg>${esc((quick.note||catById(quick.cat).name).slice(0,10))} ${eur0(quick.amount).replace(' €','')}</button>`:`<button data-act="newinc"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>Entrata</button>`}<button data-go="xconti"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></svg>Allinea saldo</button></section>`
   +upcomingFold()+foldsBelow(st,true)},

piano(){const s=S.settings,st=stats(S.ym),tb=totBudget(),cm=completeMonths(3);
  const recInc=s.recurring.filter(r=>r.type==='inc'&&!catById(r.cat).extra).reduce((a,r)=>a+r.amount,0);
  const curInc=st.inc-st.extraInc,ai=avg(cm,x=>x.inc-x.extraInc)||0,incP=recInc||curInc||ai,src=recInc?'ricorrenti':curInc?'incassate questo mese':'media 3 mesi';
  const fq=s.funds.reduce((a,f)=>a+fundQuota(f),0),dq=s.debts.reduce((a,d)=>a+(debtState(d).bal>0?(d.payment||0):0),0),gq=s.goals.reduce((a,g)=>a+goalQuota(g),0),free=incP-tb-fq-dq-gq;
  const row=c=>{const sp=st.byCat[c.id]||0,b=c.budget||0,a=cm.length?avg(cm,x=>x.byCat[c.id]||0):null;
    return `<div class="row prow1"><div class="nm"><span class="dot" style="background:${c.color}"></span><button class="lnk" data-act="dcat" data-v="${c.id}" aria-label="${esc(c.name)}: vedi i movimenti">${esc(c.name)}<small class="num">${sp?`speso ${eur0(sp)}${b?` · ${pct(sp,b)}%`:''}`:'niente speso'}</small></button></div>
    <input class="binput num" inputmode="decimal" data-bud="${c.id}" value="${toIn(b)}" placeholder="0,00" aria-label="Tetto ${esc(c.name)}">
    ${b?`<div class="bar"><div class="${barCls(sp,b)}" style="width:${Math.min(100,sp/b*100).toFixed(1)}%"></div></div>`:''}${a&&Math.abs(a-b)>=500?`<div class="rowmeta"><span>Media ${eur0(a)} al mese</span><button class="btn sm" data-act="useavg" data-cat="${c.id}" data-v="${a}">Usa la media</button></div>`:''}</div>`};
  const used=budCats().filter(c=>c.budget||st.byCat[c.id]),free0=budCats().filter(c=>!c.budget&&!st.byCat[c.id]),shownC=used.length?used:budCats();
  const rows=shownC.map(row).join('')+(used.length&&free0.length?`<details class="fold sub" data-fold="ptetti0"${ls.get('fold.ptetti0')==='1'?' open':''}><summary>${free0.length===1?'Un\'altra categoria':'Altre '+free0.length+' categorie'} senza tetto né spese</summary>${free0.map(row).join('')}</details>`:'');
  const funds=s.funds.map(f=>{const x=fundStatus(f);const okp=Math.min(100,Math.max(0,x.bal/f.annual*100));
    return `<div class="goal"><div class="gh"><span>${esc(f.name)}</span><span class="num">${eur0(x.bal)} / ${eur0(f.annual)}</span></div>
     <p>Scadenza a ${MONTHS[f.due-1]} · quota ${eur(fundQuota(f))}/mese${x.lp?` · pagata il ${esc(shortDate(x.lp.d))}, ${x.bal?'maturati da '+MONTHS[Number(addM(x.lp.ym,1).slice(5))-1].toLowerCase():'si riparte da '+MONTHS[Number(addM(x.lp.ym,1).slice(5))-1].toLowerCase()}`:''}${x.short?` · <b style="color:var(--bad)">alla scadenza mancheranno ${eur0(x.short)}</b>`:''}</p>
     <div class="bar" style="margin-bottom:10px"><div style="width:${okp.toFixed(1)}%;background:${x.short?'var(--warn)':'var(--good)'}"></div></div>
     <div class="btns"><button class="btn sm pri" data-act="fundpay" data-id="${f.id}">Registra il pagamento</button><button class="btn sm" data-act="form" data-k="fund" data-id="${f.id}">Modifica</button></div></div>`}).join('');
  const debts=[...s.debts].map(d=>({d,x:debtState(d)})).sort((a,b)=>(b.d.rate||0)-(a.d.rate||0));
  const debtsH=debts.map(({d,x},i)=>{const end=x.n===null?null:addM(curYm(),x.n);
    return `<div class="goal"><div class="gh"><span>${esc(d.name)}${x.bal>0&&i===0&&debts.length>1?' <span class="tag">rimborsa prima questo</span>':''}</span><span class="num">${eur0(x.bal)}</span></div>
     <p>Tasso ${((d.rate||0)/100).toLocaleString('it-IT')}% · rata ${eur(d.payment||0)}${x.bal===0?' · <b style="color:var(--good)">estinto</b>':x.n===null?' · <b style="color:var(--bad)">la rata non copre gli interessi</b>':` · fine ${mLabel(end).toLowerCase()} · interessi futuri ${eur0(x.int)}`}</p>
     <div class="btns"><button class="btn sm pri" data-act="debtpay" data-id="${d.id}">+ Rata</button><button class="btn sm" data-act="form" data-k="debt" data-id="${d.id}">Modifica</button></div></div>`}).join('');
  const g=s.goals;
  return monthNav('Piano')+offlineBanner()+`<section class="panel"><h2>Il piano del mese</h2><table class="sumtable"><tr><td>Entrate previste <small class="mut">(${src})</small></td><td class="num">${eur(incP)}</td></tr>
    <tr><td>Tetti di spesa</td><td class="num">−${eur(tb)}</td></tr>${fq?`<tr><td>Accantonamenti</td><td class="num">−${eur(fq)}</td></tr>`:''}${dq?`<tr><td>Rate dei debiti</td><td class="num">−${eur(dq)}</td></tr>`:''}<tr><td>Quote obiettivi</td><td class="num">−${eur(gq)}</td></tr>
    <tr class="tot"><td>Non assegnato</td><td class="num" style="${free<0?'color:var(--bad)':''}">${eur(free)}</td></tr></table>
    <p class="note">${free<0?'Stai pianificando più di quanto entra: abbassa qualche tetto o allunga un obiettivo.':incP?'Ogni euro non assegnato tende a sparire: destinalo a un obiettivo o al fondo emergenza.':'Aggiungi lo stipendio tra le voci ricorrenti.'}${st.extraInc?` Questo mese hai ricevuto ${eur(st.extraInc)} di mensilità aggiuntiva: il consulente ti suggerisce dove metterla.`:''}</p><div class="btns" style="margin-top:12px"><button class="btn sm" data-go="xric">Voci ricorrenti</button><button class="btn sm" data-go="xcat">Categorie</button></div></section>
   ${fold('ptetti','Tetti per categoria <small>al mese</small>',rows+'<p class="note">Lascia vuoto per nessun tetto. Accantonamenti e rate dei debiti sono gestiti a parte.</p>',true)}
   ${fold('pfondi',`Accantonamenti${fq?` <small class="num">${eur0(fq)} al mese</small>`:' <small>spese annuali</small>'}`,(funds||'<p class="empty">Assicurazione auto, bollo, regali di Natale, manutenzioni: dividi la spesa annuale in quote mensili e non arriva più come una sorpresa.</p>')+'<button class="btn sm" data-act="form" data-k="fund" style="margin-top:8px">+ Nuovo accantonamento</button>',false)}
   ${fold('pemer',`Fondo emergenza <small class="num">${eur0(emerValue())}</small>`,`<p style="margin:0;font:600 26px Fraunces,Georgia,serif" class="num">${eur(emerValue())}</p><p class="note">${s.emergencyAcc?'Collegato al conto <b>'+esc(accName(s.emergencyAcc))+'</b>: si aggiorna da solo.'+dupNote(s.emergencyAcc):'Inserito a mano. Collegalo a un conto risparmio per non aggiornarlo più.'}</p><button class="btn sm" data-act="form" data-k="emer" style="margin-top:8px">Modifica</button>`,false)}
   ${fold('pobi',`Obiettivi${gq?` <small class="num">${eur0(gq)} al mese</small>`:''}`,(g.length?g.map(x=>{const sv=goalSaved(x),p=x.target?Math.min(1,sv/x.target):0,q=goalQuota(x),n=monthsTo(x.deadline);
     return `<div class="goal"><div class="gh"><span>${esc(x.name)}</span><span class="num">${eur0(sv)} / ${eur0(x.target)}</span></div>
     <p>${sv>=x.target?'Obiettivo raggiunto.':n?`Metti da parte <b class="num">${eur(q)}</b> al mese per ${n} ${n===1?'mese':'mesi'}.`:'Nessuna scadenza.'}${x.acc?' · sul conto '+esc(accName(x.acc))+dupNote(x.acc):''}</p>
     <div class="bar" style="margin-bottom:10px"><div style="width:${(p*100).toFixed(1)}%;background:var(--good)"></div></div>
     <div class="btns"><button class="btn sm pri" data-act="${x.acc?'goalgiro':'form'}" data-k="contrib" data-id="${x.id}">+ Versa</button><button class="btn sm" data-act="form" data-k="goal" data-id="${x.id}">Modifica</button></div></div>`}).join(''):'<p class="empty">Dai un nome e una cifra a quello per cui risparmi: l\'app calcola la quota mensile.</p>')+'<button class="btn sm" data-act="form" data-k="goal" style="margin-top:8px">+ Nuovo obiettivo</button>',false)}
   ${fold('pscad2',`Scadenze <small>${(s.deadlines||[]).length||'bollo, tasse, rinnovi'}</small>`,deadlinesBody(),false)}
   ${fold('pdebiti2',`Debiti${debts.length?` <small class="num">${eur0(debtsTotal())}</small>`:' <small>rate e finanziamenti</small>'}`,(debtsH||'<p class="empty">Nessun debito registrato. Se hai un finanziamento, rate o una carta revolving, inseriscili: l\'app calcola quando finiscono e quanto costano.</p>')+'<button class="btn sm" data-act="form" data-k="debt" style="margin-top:8px">+ Nuovo debito</button>',false)}`},

consulente(){return monthNav('Consulente')+advisorCompact()},

opportunita(){return oppView()},

/* ---------- Altro: prima ciò che protegge i dati, poi le impostazioni di Finanze, poi gli strumenti. Ogni riga dice già come stanno le cose ---------- */
altro(){const s=S.settings,lb=ls.get('lastBackup'),old=!lb||-daysTo(lb)>=45,C=secState(),rx=s.recurring.filter(x=>x.type!=='inc').reduce((a,x)=>a+x.amount*12,0),
    np=itemsOf('prop').filter(x=>x.kind==='proposal'&&x.status==='nuova').length+s.opps.filter(o=>o.status==='proposta').length,na=s.opps.filter(o=>o.status==='attiva').length;
  const G=[['Protezione',[['xdati','box','Backup e dati',lb?'Ultimo backup '+shortDate(lb):'Nessun backup ancora',old],['xsic','lock','Sicurezza',`Face ID ${bioGet()?'attivo':'non attivo'} · controlli ${C.ok} su ${C.all.length}`]]],
   ['Impostazioni di Finanze',[['xconti','coin','Conti e metodi',plur(s.accounts.length,'1 conto',s.accounts.length+' conti')],['xric','list','Voci ricorrenti',s.recurring.length?plur(s.recurring.length,'1 voce',s.recurring.length+' voci')+(rx?` · ${eur0(rx)} l'anno`:''):'Stipendio, affitto, abbonamenti'],['xcat','dots','Categorie',s.cats.filter(c=>!c.fund&&!c.debt&&!c.opp).length+' categorie']]],
   ['Strumenti',[['opportunita','spark','Opportunità',np?np+' da valutare':na?plur(na,'1 attiva',na+' attive'):'Entrate extra e valore del tempo'],['xauto','bolt','Apple Pay e Siri','Spese dal pagamento o a voce'],['xprom','cal','Promemoria',pushKeys()?.sub?'Avvisi attivi':'Avvisi sul telefono'],['xvoce','vol','Voce di Atlas',itVoice?itVoice.name:'Voce e velocità']]]];
  return `<header class="top"><h1 style="text-align:left"><span class="kick">Impostazioni e strumenti</span>Altro</h1></header>
   ${G.map(([g,l])=>`<section class="panel menu"><h2>${g}</h2>${l.map(([k,ic,n,d,w])=>`<button class="tx" data-go="${k}"><span class="ic">${ico(ic)}</span><span><span class="t1">${n}</span><span class="t2${w?' w':''}">${esc(d)}</span></span><span class="am" aria-hidden="true">›</span></button>`).join('')}</section>`).join('')}
  <section class="panel ver"><div><b>Paesaggio della Home</b><span>${ls.get('scena')==='ferma'?'fermo: consuma meno batteria':'si muove e segue il dito'}</span></div><button class="btn sm" data-act="scena">${ls.get('scena')==='ferma'?'Anima':'Ferma'}</button></section>
  <section class="panel ver"><div><b>Atlas ${APP_V}</b><span>${S.newV?'disponibile '+esc(S.newV):'versione installata'}</span></div><button class="btn sm${S.newV?' pri':''}" data-act="updcheck">${S.newV?'Aggiorna':'Controlla'}</button></section>`},

xvoce(){const vs='speechSynthesis' in window?itVoices():[],cur=itVoice&&itVoice.voiceURI,rate=Number(ls.get('vrate'))||1,fx=vs.filter(v=>vScore(v)<0),nat=vs.filter(v=>vScore(v)>=0);
  const row=v=>`<button class="tx vrow${v.voiceURI===cur?' on':''}" data-act="vpick" data-v="${esc(v.voiceURI)}"><span class="ic" style="background:var(--olive)">${ico('vol')}</span><span><span class="t1">${esc(v.name)}</span><span class="t2">${v===nat[0]?'la più naturale disponibile':vScore(v)<0?'voce di effetto':'voce di sistema'}${v.voiceURI===cur?' · in uso':''}</span></span><span class="am">${v.voiceURI===cur?'✓':'Prova'}</span></button>`;
  return backNav('Altro','Voce di Atlas')+`<section class="panel"><h2>Voci italiane</h2>
   ${vs.length?(nat.length?nat:fx).map(row).join(''):'<p class="empty-s">Nessuna voce italiana disponibile in questo momento.</p>'}
   <label class="field" style="margin-top:12px">Velocità <input type="range" id="vrate" min="0.8" max="1.2" step="0.05" value="${rate}"></label>
   <button class="btn pri" style="margin-top:10px" data-act="vtest">Ascolta una prova</button></section>
  ${nat.length&&fx.length?fold('vfx',`Voci di effetto <small>${fx.some(v=>v.voiceURI===cur)?'in uso':fx.length}</small>`,fx.map(row).join(''),false):''}
  ${fold('vwhy','Perché non trovi la voce scaricata','<p class="note" style="margin-top:0">Apple non concede alle web app le voci scaricate (Premium e Avanzate) né quella di Siri: Atlas può usare solo le voci di sistema di questo elenco. Scaricarne altre non lo cambia.</p>',false)}`},
xconti(){const s=S.settings;return finBackNav('Conti e metodi')+`<section class="panel wrap2"><h2>Conti <button class="btn sm" data-act="form" data-k="acc">+ Nuovo</button></h2>${s.accounts.map(a=>{const b=balanceOf(a);return `<button class="tx" data-act="form" data-k="acc" data-id="${a.id}"><span class="ic" style="background:var(--olive)">${initials(a.name)}</span><span><span class="t1">${esc(a.name)}</span><span class="t2">${esc(KINDS[kindOf(a)]).replace('/','/<wbr>')}${a.since?' · allineato '+esc(shortDate(a.since)):''}</span></span><span class="am num">${b===null?'<span class="tag">imposta saldo</span>':eur(b)}</span></button>`}).join('')}<button class="btn full" data-act="accver" data-v="${esc((s.accounts.find(a=>kindOf(a)==='conto')||s.accounts[0]||{}).id||'')}" style="margin-top:10px">Il saldo non torna? Verifica</button><p class="note">Solo nomi generici: mai IBAN o numeri di carta. Usa il tipo "Conto risparmio" per i soldi messi da parte: non entrano nel disponibile di tutti i giorni.</p></section>`},

xric(){const r=S.settings.recurring,recExp=r.filter(x=>x.type!=='inc'),annual=recExp.reduce((a,x)=>a+x.amount*12,0);
  return finBackNav('Voci ricorrenti')+`<section class="panel wrap2"><h2>Ogni mese <button class="btn sm" data-act="form" data-k="rec">+ Nuova</button></h2>${r.length?[...r].sort((a,b)=>b.amount-a.amount).map(x=>`<button class="tx" data-act="form" data-k="rec" data-id="${x.id}"><span class="ic" style="background:${catById(x.cat).color}">${initials(x.desc)}</span><span><span class="t1">${esc(x.desc)}</span><span class="t2">Giorno ${x.day} · ${esc(catById(x.cat).name)} · ${esc(accName(x.acc))}</span></span><span class="am num ${x.type==='inc'?'inc':''}">${x.type==='inc'?'+':''}${eur(x.amount)}${x.type!=='inc'?`<span class="t2" style="font-weight:500">${eur0(x.amount*12)}/anno</span>`:''}</span></button>`).join('')+(recExp.length?`<p class="note">Le uscite ricorrenti costano <b class="num">${eur(annual)}</b> l'anno.</p>`:''):'<p class="empty">Affitto, bollette, abbonamenti, stipendio, rate: inseriti una volta, registrati da soli ogni mese.</p>'}</section>`},

xcat(){return finBackNav('Categorie')+`<section class="panel"><h2>Categorie <button class="btn sm" data-act="form" data-k="cat">+ Nuova</button></h2>
   <p class="note" style="margin:0 0 6px">Uscite</p><div class="chips">${cats('exp').filter(c=>!c.fund&&!c.debt&&!c.opp).map(c=>`<button class="chip" data-act="form" data-k="cat" data-id="${c.id}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</button>`).join('')}</div>
   <p class="note" style="margin:12px 0 6px">Entrate</p><div class="chips">${cats('inc').filter(c=>!c.opp).map(c=>`<button class="chip" data-act="form" data-k="cat" data-id="${c.id}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</button>`).join('')}</div>
   <p class="note">Le categorie di accantonamenti, debiti e opportunità si gestiscono dalle rispettive sezioni.</p></section>`},

xauto(){const step=(n,t,d)=>`<li><b>${t}</b>${d?`<span>${d}</span>`:''}</li>`;
  return backNav('Altro','Apple Pay e Siri')+`<section class="panel"><h2>Come funziona</h2><p style="margin:0;font-size:15px">Un <b>Comando rapido</b> dell'iPhone copia i dati del pagamento. In Home tocchi <b>Incolla</b> nella barra e la spesa è già compilata: controlli e registri. Tutto resta sul telefono.</p></section>
  ${fold('apay','Apple Pay <small>5 passi</small>',`<ol class="steps big">
   ${step(1,'Apri Comandi rapidi → Automazione → +','Scegli <b>Wallet</b> (su iOS 17-25 si chiama <b>Transazione</b>), seleziona le carte, imposta <b>Esegui immediatamente</b> e tocca Avanti.')}
   ${step(2,'Nuova automazione vuota → aggiungi l\'azione «Testo»','Scrivi <code>ATLAS|</code> poi inserisci la variabile <b>Input comando rapido → Importo</b>, poi <code>|</code>, la variabile <b>Esercente</b>, poi <code>|</code> e la variabile <b>Carta</b>. Risultato: <code>ATLAS|Importo|Esercente|Carta</code>')}
   ${step(3,'Aggiungi «Ottieni appunti», poi «Se»','Condizione: <b>Appunti</b> contiene <code>ATLAS|</code>. Dentro "Se": azione <b>Testo</b> con Appunti, a capo, e il Testo del passo 2. In "Altrimenti": il Testo del passo 2. Così più pagamenti si accumulano.')}
   ${step(4,'Aggiungi «Copia negli appunti»','Usa il risultato di "Se".')}
   ${step(5,'Facoltativo: «Mostra notifica»','Es. "Spesa di [Importo] da registrare in Atlas".')}</ol>
   <p class="note">Versione semplice: salta il passo 3 e copia direttamente il Testo del passo 2 (tiene solo l'ultimo pagamento).</p>`,false)}
  ${fold('asiri','«Ehi Siri, spesa Atlas» <small>4 passi</small>',`<ol class="steps big">
   ${step(1,'Comandi rapidi → + → rinomina in «Spesa Atlas»','Il nome è la frase da dire a Siri.')}
   ${step(2,'Azione «Detta testo»','Lingua italiano.')}
   ${step(3,'Azione «Testo»','<code>ATLAS|SAY|</code> seguito dalla variabile <b>Testo dettato</b>.')}
   ${step(4,'«Copia negli appunti» e «Mostra notifica»','Poi apri Atlas e tocca Incolla: capisce spese («pizza 18 carta»), impegni («dentista domani alle 15») e attività.')}</ol>
   <p class="note">Limite di iOS: un Comando rapido non può aprire direttamente una web app installata sulla Home (aprirebbe Safari, dove non hai effettuato l'accesso). Per questo passiamo dagli appunti.</p>`,false)}
  <section class="panel"><h2>Prova adesso</h2><p class="note" style="margin:0 0 10px">Copia la riga di prova e incollala: si apre una spesa già compilata. Poi chiudila senza registrare.</p><div class="secret">${CLIP_TEST}</div>
   <div class="btns" style="margin-top:10px"><button class="btn" data-act="cliptest">Copia</button><button class="btn pri" data-act="clip">Incolla</button></div></section>`},
xprom(){const row=(k,l,d)=>`<div class="prow one"><label class="field">${l}<input id="t-${k}" type="time" value="${esc(ls.get('ics.'+k)||d)}"></label><button class="btn pri" data-act="icsday" data-v="${k}" aria-label="Aggiungi al calendario: ${l}">Aggiungi</button></div>`,n=(S.settings.deadlines||[]).length,pn=calPending().length;
  return backNav('Altro','Promemoria')+pushPanel()+`<section class="panel"><h2>Ogni giorno</h2>
   <p class="note" style="margin:0 0 12px">Un evento quotidiano nel <b>calendario dell'iPhone</b>, che ti avvisa anche ad app chiusa.</p>
   ${row('sera','Registrare le spese','21:30')}${pushKeys()?.sub&&pushPref().am?'':row('mattina','Leggere il briefing','08:00')}
   <p class="note" style="margin-bottom:0">Apri il file scaricato e conferma l'aggiunta. Per cambiare orario, elimina prima il vecchio evento dal calendario.</p></section>
  <section class="panel menu"><h2>Con una data</h2><button class="tx" data-go="agenda" data-sec="agics"><span class="ic">${ico('cal')}</span><span><span class="t1">Calendario dell'iPhone</span><span class="t2">${pn?pn+' da aggiungere':'in pari'}</span></span><span class="am" aria-hidden="true">›</span></button>
   <button class="tx" data-go="piano" data-sec="pscad2"><span class="ic">${ico('list')}</span><span><span class="t1">Scadenze</span><span class="t2">${n?plur(n,'1 in Finanze, Piano',n+' in Finanze, Piano'):'Bollo, tasse, rinnovi'}</span></span><span class="am" aria-hidden="true">›</span></button></section>`},

xdati(){const last=ls.get('lastExport'),lb=ls.get('lastBackup');return backNav('Altro','Backup e dati')+`<section class="panel"><h2>Backup cifrato <small>${lb?esc(shortDate(lb)):'mai fatto'}</small></h2><p style="margin:0 0 12px;font-size:15px">Una copia completa e <b>illeggibile senza la tua frase</b>. Salvala su iCloud Drive o su un disco, una volta al mese.</p>
   <div class="btns"><button class="btn pri" data-act="bkexp">Scarica backup</button><label class="btn" style="display:inline-flex;align-items:center">Ripristina<input type="file" id="bkimp" accept=".atlas,application/json" hidden></label></div>
   <p class="note" style="margin-bottom:0">Il ripristino aggiunge i dati mancanti, senza cancellare né sostituire quelli presenti.</p></section>
   <section class="panel"><h2>Movimenti in CSV <small>${last?esc(shortDate(last)):''}</small></h2><div class="btns"><button class="btn" data-act="export">Esporta CSV</button><label class="btn" style="display:inline-flex;align-items:center">Importa CSV<input type="file" id="imp" accept=".csv,text/csv" hidden></label></div>
   <p class="note" style="margin-bottom:0">Per Excel o Numbers. <b>Il CSV non è cifrato</b>: cancellalo quando non serve. L'importazione accetta solo i CSV di Atlas.</p></section>`},

/* ---------- Sicurezza: le stesse funzioni di prima, ordinate per uso; frase e codice di recupero sempre in vista ---------- */
xsic(){const C=secState(),logs=itemsOf('log').sort((a,b)=>b.at.localeCompare(a.at)).slice(0,20),bio=bioGet(),when=x=>new Date(x.at).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  return backNav('Altro','Sicurezza')+`<section class="panel"><h2>Sblocco</h2>
   <div class="biobox"><p style="margin:0 0 8px;font-size:15px"><b>Face ID</b> · ${bio?'attivo, impostato '+esc(shortDate(bio.at)):'non attivo'}</p>
   <div class="btns">${bio?'<button class="btn" data-act="biooff">Disattiva Face ID</button>':'<button class="btn" data-act="form" data-k="bio">Attiva Face ID</button>'}<button class="btn" data-act="locknow">Blocca ora</button></div>
   <p class="note" style="margin:8px 0 0">Sblocca la chiave della frase senza inviarla. Ogni 14 giorni la frase ti viene chiesta comunque.</p></div>
   <p class="note" style="margin:14px 0 6px">Chiedi lo sblocco quando torni dopo:</p><div class="chips">${[[0,'Subito'],[1,'1 min'],[5,'5 min'],[15,'15 min']].map(([m,l])=>`<button class="chip ${lockMin()===m?'on':''}" data-act="lockmin" data-v="${m}">${l}</button>`).join('')}</div></section>
  <section class="panel"><h2>Frase e codice di recupero</h2><p class="note" style="margin:0 0 10px">I dati sono cifrati sul telefono con la tua frase: sul server c'è solo testo illeggibile. Senza frase né codice nessuno può recuperarli.</p>
   <div class="btns"><button class="btn" data-act="form" data-k="vpass">Cambia frase</button><button class="btn" data-act="form" data-k="vcode">Nuovo codice di recupero</button></div></section>
  <section class="panel"><h2>Accesso</h2><p style="margin:0 0 10px;font-size:15px;overflow-wrap:anywhere"><b>${esc(S.email||'')}</b>, con password e codice dal telefono.</p>
   <div class="btns"><button class="btn" data-act="factors">Dispositivi 2FA</button><button class="btn del" data-act="logout">Esci</button><button class="btn del" data-act="logoutall">Esci da tutti i dispositivi</button></div>
   <p class="note" style="margin:14px 0 6px">Esci da solo dopo inattività, su questo dispositivo:</p><div class="chips">${[["1","1 ora"],["8","8 ore"],["24","24 ore"],["168","7 giorni"]].map(([h,l])=>`<button class="chip ${lockH()===Number(h)?'on':''}" data-act="lockset" data-v="${h}">${l}</button>`).join('')}</div></section>
  ${fold('secperso','Se perdi l\'accesso',`<ol class="steps">
   <li><b>Frase dimenticata</b>: nella schermata di sblocco scegli il codice di recupero e imposta una frase nuova.</li>
   <li><b>Password dimenticata</b>: nella schermata di accesso usa "Password dimenticata?". Dopo il link servirà comunque il codice 2FA.</li>
   <li><b>Telefono perso</b>: usa il secondo dispositivo 2FA, poi da Altro → Sicurezza → Dispositivi 2FA rimuovi quello perso.</li>
   <li><b>Nessun dispositivo 2FA</b>: accedi al pannello di Supabase (protetto dalla sua verifica in due passaggi), progetto budget-personale → Authentication → Users → il tuo utente, ed elimina il fattore MFA. Al successivo accesso l'app ti farà configurare un nuovo dispositivo. [La voce esatta del menu può cambiare con gli aggiornamenti di Supabase]</li>
   <li><b>Account Supabase inaccessibile</b>: recupera prima l'account Supabase con il suo processo di recupero; senza quello nessuno, nemmeno tu, può leggere i dati.</li>
   <li>In ogni caso, dopo il ripristino cambia la password e scarica un nuovo backup cifrato.</li></ol>`,false)}
  ${fold('seccheck',`Controlli di sicurezza <small>${C.ok} su ${C.all.length}</small>`,[...C.all].sort((a,b)=>a.on-b.on).map(x=>x.auto?`<label class="check"><input type="checkbox" disabled ${x.on?'checked':''}>${x.t}</label>${x.on?'':'<button class="btn sm" data-act="bkexp" style="margin:0 0 8px 34px">Scarica backup</button>'}`:`<label class="check"><input type="checkbox" data-sec="${x.k}" ${x.on?'checked':''}>${x.t}</label>`).join(''),false)}
  ${fold('seclog',`Registro accessi <small>${logs.length?esc(when(logs[0])):'vuoto'}</small>`,logs.length?logs.map(x=>`<div class="logrow"><b>${esc(LOGL[x.t]||x.t)}</b><span>${esc(x.d||'')}${x.dev?' · '+esc(x.dev):''}</span><time>${esc(when(x))}</time></div>`).join('')+'<p class="note">Se vedi uno sblocco che non riconosci: cambia subito password e frase.</p>':'<p class="empty-s">Nessun evento ancora.</p>',false)}`}
};
const CLIP_TEST='ATLAS|12,50|Bar Centrale|Carta';
/* controlli di sicurezza: quelli segnati a mano più il backup cifrato, che Atlas verifica da solo */
function secState(){const c=S.settings.secChecks||{},lb=ls.get('lastBackup');
  const all=[['gh2fa','Verifica in due passaggi attiva sull\'account GitHub'],['sb2fa','Verifica in due passaggi attiva sull\'account Supabase'],['signup','Supabase → Authentication → Sign In / Providers: "Allow new users to sign up" disattivato'],['pw12','Supabase → lunghezza minima password impostata a 12 caratteri'],['branch','GitHub: protezione del ramo main attiva'],['factor2','Secondo dispositivo 2FA aggiunto nell\'app'],['vpaper','Frase segreta e codice di recupero scritti su carta'],['sqlclean','Supabase: eseguito lo script 02-cleanup.sql (vecchie tabelle eliminate)']].map(([k,t])=>({k,t,on:!!c[k]}));
  all.push({k:'backup',auto:true,t:'Backup cifrato negli ultimi 35 giorni',on:!!lb&&lb>=addDays(todayStr(),-35)});return {all,ok:all.filter(x=>x.on).length}}
/* ---------- Movimenti (V13): una lista unica con filtri ----------
   Ogni segnalazione di Atlas apre questa scheda già filtrata con openMov({...}); il filtro resta visibile con «Togli».
   In cima, solo senza filtri: Da controllare. Tetti, confronti e uscite in arrivo stanno in Piano, Consulente e Riepilogo. */
const MF0=()=>({per:'month',from:null,to:null,cat:null,acc:null,type:'all',q:'',avoid:false,review:false,label:''});
const MPER=[['month','Mese'],['d7','7 giorni'],['d30','30 giorni'],['d90','90 giorni'],['year','Anno']];
const MTYPE=[['all','Tutto'],['exp','Uscite'],['inc','Entrate'],['giro','Giroconti'],['730','730']];
const mf=()=>S.mf||(S.mf=MF0());
/* attributi di collegamento: x.mov apre Movimenti filtrati, x.go una scheda */
const lnkA=x=>x&&x.mov?` data-act="movlink" data-v="${esc(JSON.stringify(x.mov))}" role="link" tabindex="0"`:x&&x.go?` data-go="${x.go}"${x.sec?` data-sec="${x.sec}"`:''} role="link" tabindex="0"`:'';
function openMov(f){const k=['per','from','to','cat','acc','type','q','avoid','review','label'],o=MF0();for(const x of k)if(f&&f[x]!==undefined)o[x]=f[x];
  if(f&&f.ym){S.ym=f.ym;o.per='month'}else if(o.per==='month')S.ym=curYm();S.mf=o;S.mday=null;S.mpick=null;S.mvcat=null;if(S.view==='movimenti'){draw();window.scrollTo(0,0)}else go('movimenti')}
function mRange(){const f=mf(),t=todayStr();
  if(f.per==='d7')return [addDays(t,-6),t];if(f.per==='d30')return [addDays(t,-29),t];if(f.per==='d90')return [addDays(t,-89),t];
  if(f.per==='year')return [t.slice(0,4)+'-01-01',t];if(f.per==='custom')return [f.from||t,f.to||t];
  return [S.ym+'-01',S.ym+'-'+pad(dim(S.ym))]}
const mFiltered=()=>{const f=mf();return !!(f.cat||f.acc||f.type!=='all'||f.q.trim()||f.avoid||f.review||f.per!=='month'||S.mday)};
const mTypeOk=(t,ty,dset)=>ty==='all'||ty==='exp'&&t.type==='exp'&&!isGiro(t)||ty==='inc'&&t.type==='inc'&&!isGiro(t)||ty==='giro'&&isGiro(t)||ty==='730'&&dset.has(t.id);
const mQ=(t,q)=>!q||(t.note||'').toLowerCase().includes(q)||catById(t.cat).name.toLowerCase().includes(q)||accName(t.acc).toLowerCase().includes(q)||(t.amount/100).toFixed(2).replace('.',',').includes(q.replace('.',','));
function mList(){const f=mf(),[a,b]=mRange(),q=f.q.trim().toLowerCase(),dset=new Set(S.settings.detr||[]),R=f.review?reviewMap():null;
  return [...S.tx.values()].filter(t=>t.date>=a&&t.date<=b&&(!S.mday||t.date===S.mday)&&(!f.cat||t.cat===f.cat)&&(!f.acc||t.acc===f.acc)&&(!f.avoid||t.avoid)&&(!R||R.has(t.id))&&mTypeOk(t,f.type,dset)&&mQ(t,q)&&(f.acc||!isGiro(t)||shown(t)))
    .sort((x,y)=>y.date.localeCompare(x.date)||(y.ts||0)-(x.ts||0))}

/* da controllare (ultimi 60 giorni): in «Altro», possibili doppioni, importi insoliti, conto inesistente. Spariscono quando li verifichi. */
function reviewMap(){const t0=addDays(todayStr(),-59),L=[...S.tx.values()].filter(t=>t.date>=t0&&!t.chk&&!isGiro(t)),M=new Map(),why=(t,w)=>{if(!M.has(t.id))M.set(t.id,w)};
  for(const t of L)if(!accById(t.acc))why(t,'conto inesistente');
  for(const t of L)if(t.type==='exp'&&t.cat==='altro')why(t,'«Altro»: categoria?');
  for(const x of L)for(const y of L)if(x.id<y.id&&x.acc===y.acc&&x.type===y.type&&x.amount===y.amount&&Math.abs((Date.parse(x.date)-Date.parse(y.date))/864e5)<=3){why(x,'possibile doppione');why(y,'possibile doppione')}
  const by={},h0=addDays(todayStr(),-179);for(const t of S.tx.values())if(t.type==='exp'&&!isGiro(t)&&t.date>=h0)(by[t.cat]=by[t.cat]||[]).push(t.amount);
  for(const t of L){if(t.type!=='exp')continue;const v=(by[t.cat]||[]).slice().sort((a,b)=>a-b);if(v.length<6)continue;const med=v[Math.floor(v.length/2)];if(t.amount>=Math.max(2000,med*3))why(t,'importo insolito per '+catById(t.cat).name)}
  return M}

function mvRow(t,why,ctx){const c=catById(t.cat),inc=t.type==='inc',G=isGiro(t),key=(ctx||'l')+':'+t.id,op=S.mvcat===key;
  const sub=G?(()=>{const p=giroPair(t),o=p.find(x=>x.type==='exp'),i=p.find(x=>x.type==='inc');return o&&i?esc(accName(o.acc))+' → '+esc(accName(i.acc)):esc(accName(t.acc))})():(why?'':esc(c.name)+' · ')+esc(accName(t.acc));
  return `<div class="mvr${t.chk?' ok':''}${op?' open':''}"><button class="mvc" ${G?'disabled':`data-act="mvcat" data-v="${esc(key)}" aria-expanded="${op}"`} aria-label="${G?'Giroconto':'Categoria '+esc(c.name)+': tocca per cambiarla'}" style="background:${c.color}">${G?'⇄':initials(c.name)}</button>
   <button class="mvm" data-act="edit" data-id="${esc(t.id)}"><span class="t1">${esc(t.note||(G?'Giroconto':c.name))}${t.rec?' <i class="tag">auto</i>':''}</span><span class="t2">${why?`<em class="why">${esc(why)}</em> · `:''}${sub}</span><span class="am num ${inc&&!G?'inc':''}">${G?'⇄ ':inc?'+':'−'}${eur(t.amount)}</span></button>
   <button class="mvk" data-act="mvchk" data-v="${esc(t.id)}" aria-pressed="${!!t.chk}" aria-label="${t.chk?'Verificato con la banca il '+esc(shortDate(t.chk))+': tocca per togliere':'Segna come verificato con la banca'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>
   ${op?`<div class="mvpick chips">${S.settings.cats.filter(x=>x.type===t.type&&x.id!==GIRO).map(x=>`<button class="chip ${x.id===t.cat?'on':''}" data-act="mvsetcat" data-v="${esc(t.id)}|${x.id}"><span class="dot" style="background:${x.color}"></span>${esc(x.name)}</button>`).join('')}</div>`:''}`}

function mFilterBar(){const f=mf(),p=S.mpick,A=S.settings.accounts,c=f.cat&&catById(f.cat),a=f.acc&&accById(f.acc);
  const perL=f.per==='custom'?(f.from===f.to?dLabel(f.from):shortDate(f.from)+' – '+shortDate(f.to)):f.per==='month'?'Periodo':MPER.find(x=>x[0]===f.per)[1];
  const chip=(k,l,on)=>`<button class="chip ${on?'on':''} ${p===k?'open':''}" data-act="mpick" data-v="${k}" aria-expanded="${p===k}">${esc(l)} ▾</button>`;
  let pick='';
  if(p==='per')pick=MPER.map(([k,l])=>`<button class="chip ${f.per===k?'on':''}" data-act="mset" data-v="per|${k}">${l}</button>`).join('')+`<div class="mrange"><label class="field">Dal<input type="date" id="mfrom" value="${esc(f.per==='custom'?f.from:mRange()[0])}" max="${todayStr()}"></label><label class="field">Al<input type="date" id="mto" value="${esc(f.per==='custom'?f.to:[mRange()[1],todayStr()].sort()[0])}" max="${todayStr()}"></label></div>`;
  if(p==='cat')pick=`<button class="chip ${!f.cat?'on':''}" data-act="mset" data-v="cat|">Tutte</button>`+S.settings.cats.filter(x=>x.id!==GIRO).map(x=>`<button class="chip ${f.cat===x.id?'on':''}" data-act="mset" data-v="cat|${x.id}"><span class="dot" style="background:${x.color}"></span>${esc(x.name)}</button>`).join('');
  if(p==='acc')pick=`<button class="chip ${!f.acc?'on':''}" data-act="mset" data-v="acc|">Tutti</button>`+A.map(x=>`<button class="chip ${f.acc===x.id?'on':''}" data-act="mset" data-v="acc|${x.id}">${esc(x.name)}</button>`).join('');
  if(p==='type')pick=MTYPE.map(([k,l])=>`<button class="chip ${f.type===k?'on':''}" data-act="mset" data-v="type|${k}">${l}</button>`).join('')+`<button class="chip ${f.avoid?'on':''}" data-act="mset" data-v="avoid|${f.avoid?'':'1'}">Evitabili</button>`;
  return `<div class="mfbar"><div class="chips scroll">${chip('per',perL,f.per!=='month')}${chip('cat',c?c.name:'Categoria',!!c)}${chip('acc',a?a.name:'Conto',!!a)}${chip('type',f.type!=='all'?MTYPE.find(x=>x[0]===f.type)[1]:f.avoid?'Evitabili':'Tipo',f.type!=='all'||f.avoid)}</div>
    <button class="ib sm" data-act="mpick" data-v="q" aria-label="Cerca" aria-expanded="${p==='q'}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button></div>
   ${p&&p!=='q'?`<div class="chips mpicker">${pick}</div>`:''}
   ${p==='q'||f.q?`<div class="search"><input id="q" type="search" placeholder="Cerca negozio, nota, importo" value="${esc(f.q)}" autocomplete="off" aria-label="Cerca nei movimenti"></div>`:''}`}

function mTopHtml(){if(mFiltered())return '';const R=reviewMap(),rl=[...R.keys()].map(id=>S.tx.get(id)).filter(Boolean).sort((x,y)=>y.date.localeCompare(x.date));
  return rl.length?`<section class="panel mtop warn"><h2>Da controllare <span class="cnt">${rl.length}</span></h2><p class="note" style="margin:0 0 6px">Scegli la categoria, oppure tocca ✓ se combacia con la banca.</p>${rl.slice(0,2).map(t=>mvRow(t,R.get(t.id),'top')).join('')}${rl.length>2?`<button class="lnk" data-act="mset" data-v="review|1">Vedi tutti (${rl.length})</button>`:''}</section>`:''}
/* uscite previste: ricorrenti non ancora registrate, bollette aperte, scadenze con importo */
function mUpcoming(days){const t=todayStr(),end=addDays(t,days),out=[];
  for(const r of S.settings.recurring||[]){if(r.type==='inc')continue;for(const ym of [curYm(),addM(curYm(),1)]){if((r.start||'0000-00')>ym)continue;const d=ym+'-'+pad(Math.min(r.day,dim(ym)));if(d<t||d>end)continue;if((S.byM[ym]||[]).some(x=>x.rec===r.id))continue;out.push({d,t:r.desc,amount:r.amount,go:'xric'})}}
  for(const b of itemsOf('bill'))if(!b.paid&&b.due<=end)out.push({d:b.due,t:'Bolletta '+billName(b),amount:b.amount,go:'cute'});
  for(const x of S.settings.deadlines||[])if(x.amount&&x.date<=end)out.push({d:x.date,t:x.name,amount:x.amount,...(x.area==='casa'?{go:'casa'}:{go:'piano',sec:'pscad2'})});
  return out.sort((a,b)=>a.d.localeCompare(b.d))}

function mListHtml(){const l=mList();if(!l.length)return `<p class="empty">${mFiltered()?'Nessun movimento con questi filtri.':'Nessun movimento in '+mLabel(S.ym).toLowerCase()+'.'}</p>`;
  const R=mf().review?reviewMap():null,g={};for(const t of l)(g[t.date]=g[t.date]||[]).push(t);
  return `<section class="panel daylist">`+Object.keys(g).map(d=>{const net=g[d].reduce((s,t)=>s+(isGiro(t)?0:t.type==='inc'?t.amount:-t.amount),0);
    return `<div class="dh"><span>${dLabel(d)}</span><span class="num">${eurS(net)}</span></div>${g[d].map(t=>mvRow(t,R&&R.get(t.id))).join('')}`}).join('')+`</section>`}

function movView(){const f=mf(),l=mList(),inc=l.filter(t=>t.type==='inc'&&!isGiro(t)).reduce((s,t)=>s+t.amount,0),exp=l.filter(t=>t.type==='exp'&&!isGiro(t)).reduce((s,t)=>s+t.amount,0),fil=mFiltered();
  const head=f.per==='month'?monthNav('Movimenti'):`<header class="top"><span style="width:44px"></span><h1><span class="kick">Movimenti</span>${esc(f.per==='custom'?'Date scelte':MPER.find(x=>x[0]===f.per)[1])}</h1><span style="width:44px"></span></header>`;
  const parts=[f.label,f.review&&'da controllare',f.avoid&&'evitabili',S.mday&&dLabel(S.mday).toLowerCase()].filter(Boolean);
  return head+offlineBanner()+mFilterBar()
   +(fil?`<div class="mfon"><span>${parts.length?'<b>'+esc(parts.join(' · '))+'</b> · ':''}${l.length} ${plur(l.length,'movimento','movimenti')}</span><button class="btn sm" data-act="mclear">Togli filtri</button></div>`:'')
   +`<section class="msum"><div><span>Uscite</span><b class="num">${eur0(exp)}</b></div><div><span>Entrate</span><b class="num">${eur0(inc)}</b></div><div><span>Saldo</span><b class="num ${inc-exp>=0?'pos':''}">${eurS(Math.round((inc-exp)/100)*100).replace(',00','')}</b></div></section>`
   +mTopHtml()
   +(!fil&&f.per==='month'?`<details class="panel fold mcal"${S.mday?' open':''}><summary><h2>Calendario delle spese</h2></summary><div class="fb">${calendarHtml(stats(S.ym))}</div></details>`:'')
   +`<div id="list">${mListHtml()}</div>`}
V.movimenti=movView;

/* azioni della scheda */
const MOV_ACTS=new Set(['movlink','mpick','mset','mclear','mvcat','mvsetcat','mvchk']);
async function movAct(act,el){const v=el.dataset.v||'',f=mf();
  if(act==='movlink'){let o={};try{o=JSON.parse(v)}catch(e){}openMov(o);return}
  if(act==='mpick'){S.mpick=S.mpick===v?null:v;draw();if(S.mpick==='q')setTimeout(()=>document.getElementById('q')?.focus(),30);return}
  if(act==='mclear'){S.mf=MF0();S.mday=null;S.mpick=null;draw();return}
  if(act==='mset'){const [k,x]=v.split('|');if(k==='per'){f.per=x;if(x==='month')S.ym=curYm()}else if(k==='avoid'||k==='review')f[k]=!!x;else f[k]=x||(k==='type'?'all':null);
    if(k!=='per'&&k!=='review')f.label='';S.mpick=null;S.mday=null;draw();window.scrollTo(0,0);return}
  if(act==='mvcat'){S.mvcat=S.mvcat===v?null:v;draw();return}
  if(act==='mvsetcat'){const [id,cat]=v.split('|'),t=S.tx.get(id);if(!t)return;S.mvcat=null;if(t.cat===cat){draw();return}
    const nt={...t,cat};if(await saveRows([nt],[t])){learnCat(t.note,cat);toast(catById(cat).name+(t.note?' · la prossima volta «'+cut(t.note,18)+'» va qui':''))}return}
  if(act==='mvchk'){const t=S.tx.get(v);if(!t)return;await saveRows([{...t,chk:t.chk?null:todayStr()}],[t]);return}}
function movInput(e){if(e.target.id==='q'){mf().q=e.target.value;document.getElementById('list').innerHTML=mListHtml();return true}
  if(e.target.id==='mfrom'||e.target.id==='mto'){const a=document.getElementById('mfrom').value,b=document.getElementById('mto').value;if(a&&b){const f=mf();f.per='custom';f.from=a<=b?a:b;f.to=a<=b?b:a;draw()}return true}return false}

/* categoria imparata dal nome del negozio: la scelta fatta una volta vale per le volte successive */
const catKey=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim().slice(0,28);
function learnCat(note,cat){const k=catKey(note);if(k.length<3||cat==='altro')return;if((S.settings.catLearn||{})[k]===cat)return;mutateSettings(s=>{s.catLearn={...(s.catLearn||{}),[k]:cat};const ks=Object.keys(s.catLearn);if(ks.length>400)delete s.catLearn[ks[0]]})}
function learnedCat(note){const k=catKey(note),m=S.settings.catLearn||{},c=m[k];return c&&catById(c)&&catById(c).id===c?c:null}
/* ---------- verifica di un conto: perché il saldo di Atlas non coincide con la banca ----------
   Tutto calcolato sul telefono. Ogni sezione elenca i movimenti che possono spiegare uno scarto, con il totale. */
const pendOf=a=>new Set(a&&a.pend||[]);
function verifyAcc(a){const P=pendOf(a),t=todayStr(),mine=[...S.tx.values()].filter(x=>x.acc===a.id),cnt=x=>counts(a,x.date,x.ts,x.id),sg=x=>x.type==='inc'?x.amount:-x.amount;
  const late=a.since?mine.filter(x=>x.date<a.since&&(x.ts||0)>(a.sinceTs||0)&&!P.has(x.id)):[];
  const sameDay=a.since?mine.filter(x=>x.date===a.since&&(x.ts||0)<=(a.sinceTs||0)&&!P.has(x.id)):[];
  const pend=mine.filter(x=>P.has(x.id));
  const live=mine.filter(cnt),future=live.filter(x=>x.date>t);
  const dup=[],seen=new Set();
  for(const x of live)for(const y of live){if(x.id>=y.id||seen.has(y.id)||x.type!==y.type||x.amount!==y.amount||isGiro(x)!==isGiro(y))continue;
    if(Math.abs((Date.parse(x.date)-Date.parse(y.date))/864e5)<=3){dup.push([x,y]);seen.add(y.id)}}
  const recDup=[];for(const r of live.filter(x=>x.rec))for(const y of live){if(y.rec||y.id===r.id||y.type!==r.type||y.cat!==r.cat||y.date.slice(0,7)!==r.date.slice(0,7))continue;
    if(Math.abs(y.amount-r.amount)<=Math.max(500,r.amount*0.25))recDup.push([r,y])}
  const rec=live.filter(x=>x.rec),cards=live.filter(x=>String(x.id).startsWith('g-cc_'));
  const giro=mine.filter(x=>gidOf(x)).filter(x=>{const o=x.id.endsWith('-o')?x.id.replace(/-o$/,'-i'):x.id.replace(/-i$/,'-o'),y=S.tx.get(o);return !y||!accById(y.acc)});
  const sum=l=>l.reduce((s,x)=>s+sg(x),0);
  return {late,sameDay,pend,future,dup,recDup,rec,cards,giro,sum,log:(a.log||[]).slice().reverse()}}
function verRows(l){return l.slice(0,30).map(x=>txRow(x,true)).join('')+(l.length>30?`<p class="note">… e altri ${l.length-30}</p>`:'')}
function verSec(title,why,l,tot){if(!l.length)return '';return `<section class="panel"><h2>${title} <span class="num" style="font-size:14px">${tot!==undefined?eurS(tot):l.length}</span></h2><p class="note" style="margin:0 0 8px">${why}</p>${verRows(l)}</section>`}
const verFold=(k,title,why,l,tot)=>l.length?fold(k,`${title} <small class="num">${eurS(tot)}</small>`,`<p class="note" style="margin:0 0 8px">${why}</p>${verRows(l)}`,false):'';
function verHtml(){const A=S.settings.accounts,a=accById(S.verAcc)||A.find(x=>kindOf(x)==='conto')||A[0];if(!a)return backNav('Conti','Verifica conto','xconti')+'<p class="empty-s">Nessun conto.</p>';
  const R=verifyAcc(a),b=balanceOf(a),flat=p=>p.flat();let n=0;const cnt=k=>{n+=k;return k};
  const pick=A.length>1?`<div class="chips" style="margin:0 0 10px">${A.map(x=>`<button class="chip ${x.id===a.id?'on':''}" data-act="accver" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>`:'';
  const logH=R.log.length?fold('vlog',`Scarti agli allineamenti <small>${R.log.length}</small>`,`<p class="note" style="margin:0 0 8px">Ogni volta che hai corretto il saldo, di quanto hai dovuto spostarlo: <b>−</b> vuol dire che Atlas segnava più della banca, <b>+</b> meno. Uno scarto che si ripete uguale indica una voce precisa.</p>${R.log.slice(0,12).map(l=>`<div class="vkv"><span>${esc(shortDate(l.d))}</span><b class="num">${l.from===null?'primo saldo':eurS(l.to-l.from)}</b></div>`).join('')}`,false):'';
  const body=verSec('Registrati in ritardo: non contano','Hanno una data precedente all\'allineamento ma li hai inseriti dopo: Atlas li considera già compresi nel saldo della banca. Se la banca non li aveva ancora contabilizzati, il saldo di Atlas è più alto del vero di questo importo.',R.late,cnt(R.late.length)&&R.sum(R.late))
   +verSec('Inseriti prima dell\'allineamento, nello stesso giorno','Atlas li considera già compresi nel saldo che hai scritto. Se in banca erano ancora «in attesa», mancano dal saldo.',R.sameDay,cnt(R.sameDay.length)&&R.sum(R.sameDay))
   +verSec('Possibili doppioni','Stesso importo e tipo, a meno di 3 giorni di distanza. Se è la stessa spesa registrata due volte, eliminane una.',flat(R.dup),cnt(R.dup.length)&&R.sum(R.dup.map(p=>p[1])))
   +verSec('Ricorrente più movimento simile nello stesso mese','La voce automatica e un movimento a mano della stessa categoria e importo simile: spesso è la stessa uscita contata due volte (per esempio una bolletta pagata da Casa).',flat(R.recDup),cnt(R.recDup.length)&&R.sum(R.recDup.map(p=>p[0])))
   +verSec('Giroconti con un lato mancante','Il movimento opposto sull\'altro conto non c\'è più: il denaro esce da una parte e non entra dall\'altra.',R.giro,cnt(R.giro.length)&&R.sum(R.giro))
   +verSec('Con data futura','Contano già nel saldo di oggi, ma la banca li vedrà più avanti.',R.future,cnt(R.future.length)&&R.sum(R.future))
   +verFold('vrec','Voci ricorrenti automatiche','Atlas le registra da solo con l\'importo e il giorno impostati. Se l\'importo reale cambia (bollette, rate variabili) o la banca addebita in un altro giorno, il saldo si sposta. Controllale con l\'estratto conto.',R.rec,R.sum(R.rec))
   +verFold('vcc','Addebiti della carta di credito','Calcolati da Atlas sommando le spese della carta nel periodo. Confrontali con l\'addebito reale in banca.',R.cards,R.sum(R.cards))
   +verFold('vpend','In attesa alla data dell\'allineamento','Movimenti che la banca non aveva ancora contabilizzato quando hai allineato: Atlas li conta lo stesso.',R.pend,R.sum(R.pend));
  const head=`<section class="panel"><div class="vkv"><span>Saldo in Atlas</span><b class="num">${b===null?'—':eur(b)}</b></div>${a.since?`<div class="vkv"><span>Ultimo allineamento</span><b>${esc(dLabel(a.since))}${a.sinceTs?' · '+new Date(a.sinceTs).toTimeString().slice(0,5):''}</b></div><div class="vkv"><span>Saldo scritto allora</span><b class="num">${eur(a.initial||0)}</b></div>`:''}
    <p class="note" style="margin:8px 0 0">${n?`<b>${n} ${n===1?'punto da controllare':'punti da controllare'}</b> qui sotto. Tocca un movimento per correggerlo.`:'Nessuna anomalia trovata nei movimenti.'+(R.rec.length||R.cards.length?' Se lo scarto si ripete, confronta con l\'estratto conto le voci qui sotto.':'')}</p>
    <button class="btn" style="margin-top:10px" data-act="form" data-k="acc" data-id="${esc(a.id)}">Allinea il saldo</button></section>`;
  return backNav('Conti','Verifica: '+esc(a.name),'xconti')+pick+head+body+logH+fold('vhow','Come allineare il saldo',`<p class="note" style="margin:0">Copia il <b>saldo contabile</b> dall'app della banca. Poi, nella stessa scheda, togli la spunta ai movimenti che la banca mostra ancora «in attesa» o non mostra affatto: Atlas li conterà dopo l'allineamento, quando la banca li registra.</p>`,false)}
V.xver=verHtml;
/* nel modulo del conto: gli ultimi movimenti, per dire quali la banca non ha ancora registrato */
function accPendHtml(a){if(!a||!a.id)return '';const lim=addDays(todayStr(),-7),l=[...S.tx.values()].filter(x=>x.acc===a.id&&x.date>=lim&&x.date<=todayStr()).sort((x,y)=>y.date.localeCompare(x.date)||(y.ts||0)-(x.ts||0)).slice(0,20);
  if(!l.length)return '';
  return `<details class="fold pendbox"><summary>Se cambi il saldo: movimenti degli ultimi 7 giorni</summary><p class="note" style="margin:6px 0 8px">Copia il <b>saldo contabile</b> della banca e togli la spunta ai movimenti che lì sono ancora «in attesa» o non compaiono: Atlas li conterà dopo l'allineamento. <b>Spuntato = già nel saldo della banca.</b></p>
   ${l.map(x=>`<label class="check"><input type="checkbox" data-pend="${esc(x.id)}" checked><span>${esc(shortDate(x.date))} · ${esc(x.note||catById(x.cat).name)} <b class="num">${x.type==='inc'?'+':'−'}${eur(x.amount)}</b></span></label>`).join('')}</details>`}
/* ================= opportunità ================= */
const oppById=id=>(S.settings?.opps||[]).find(o=>o.id===id);
const isOppCatHidden=c=>c.opp&&['archiviata'].includes(oppById(c.opp)?.status);
const parseHours=x=>{x=String(x||'').trim().replace(',','.');const m=x.match(/^(\d+):(\d{1,2})$/);if(m)return Number(m[1])*60+Number(m[2]);const n=Number(x);return isFinite(n)&&n>0?Math.round(n*60):NaN};
const fmtH=min=>{const h=Math.floor(min/60),m=min%60;return h+(m?':'+pad(m):'')+' h'};
function oppStats(o,fromDate){let inc=0,cost=0,min=0;
  for(const t of S.tx.values()){if(fromDate&&t.date<fromDate)continue;if(t.cat===o.incCat)inc+=t.amount;else if(t.cat===o.expCat)cost+=t.amount}
  for(const h of o.hours||[]){if(fromDate&&h.d<fromDate)continue;min+=h.m}
  const tax=Math.round(inc*(o.tax||0)/100),net=inc-tax-cost;return {inc,cost,tax,net,min,rate:min?Math.round(net/(min/60)):null}}
function oppView(){const s=S.settings,ops=s.opps,rate=s.oppRate,mFrom=curYm()+'-01';
  let mNet=0,mMin=0;for(const o of ops){const x=oppStats(o,mFrom);mNet+=x.net;mMin+=x.min}const mRate=mMin?Math.round(mNet/(mMin/60)):null;
  const card=o=>{const a=oppStats(o),m=oppStats(o,mFrom),late=o.status==='attiva'&&o.review&&o.review<todayStr(),done=(o.steps||[]).filter(x=>x.done).length,used=a.inc||a.cost||a.min;
    const ok=a.rate!==null&&a.rate>=rate;
    return `<div class="goal"><div class="gh"><span>${esc(o.name)}</span><button class="btn sm" data-act="form" data-k="opp" data-id="${o.id}">Modifica</button></div>
     ${o.why?`<p>${esc(o.why)}</p>`:''}
     ${used?`<p class="num"><b style="color:${a.rate===null?'var(--muted)':ok?'var(--good)':'var(--bad)'}">${a.rate===null?'ore da segnare':eur(a.rate)+' l\'ora'}</b> · netto ${eur(a.net)} in ${fmtH(a.min)}<br>${o.tax?'dopo tasse al '+o.tax+'%':'tasse non stimate'}</p>`:''}
     ${o.target&&o.status==='attiva'?`<p class="num" style="margin:0 0 4px">Questo mese ${eur0(m.net)} su ${eur0(o.target)}</p><div class="bar" style="margin-bottom:8px"><div style="width:${Math.min(100,Math.max(0,m.net/o.target*100)).toFixed(1)}%;background:var(--good)"></div></div>`:''}
     ${o.review&&o.status==='attiva'?`<p style="${late?'color:var(--bad);font-weight:700':''}">${late?'Da rivalutare: ':'Da rivedere: '}${esc(shortDate(o.review))}</p>`:''}
     ${(o.steps||[]).length?`<div style="margin:6px 0 10px"><p class="note" style="margin:0 0 4px">Passi ${done} su ${o.steps.length}</p>${o.steps.map(st=>`<label class="check" style="min-height:36px"><input type="checkbox" data-step="${esc(o.id)}|${esc(st.id)}" ${st.done?'checked':''}>${esc(st.t)}</label>`).join('')}</div>`:''}
     <div class="btns">${o.status==='proposta'?`<button class="btn sm pri" data-act="oppst" data-id="${o.id}" data-v="attiva">Sì, lo facciamo</button><button class="btn sm" data-act="oppst" data-id="${o.id}" data-v="pausa">Non ora</button><button class="btn sm del" data-act="oppst" data-id="${o.id}" data-v="archiviata">No</button>`
       :o.status==='attiva'?`<button class="btn sm pri" data-act="form" data-k="opph" data-id="${o.id}">+ Ore</button><button class="btn sm" data-act="oppinc" data-id="${o.id}">+ Incasso</button><button class="btn sm" data-act="oppcost" data-id="${o.id}">+ Costo</button>${late?`<button class="btn sm" data-act="oppst" data-id="${o.id}" data-v="pausa">Metti in pausa</button>`:''}`
       :`<button class="btn sm" data-act="oppst" data-id="${o.id}" data-v="attiva">Riattiva</button>`}</div></div>`};
  const by=st=>ops.filter(o=>o.status===st),sec=(t,l)=>l.length?`<section class="panel"><h2>${t} <small>${l.length}</small></h2>${l.map(card).join('')}</section>`:'',old=[...by('pausa'),...by('archiviata')],act=by('attiva');
  const how=ops.length?'':'<section class="panel"><h2>Come funziona</h2><p style="margin:0;font-size:15px">Aggiungi un\'idea con il +: parte «da valutare». Quando decidi <b>Sì, lo facciamo</b> registri ore, incassi e costi, e Atlas calcola quanto ti rende ogni ora.</p></section>';
  const kpis=act.length?`<section class="kpis"><div class="kpi" style="--c:var(--good)"><span>Netto mese</span><b class="num">${eur0(mNet)}</b></div><div class="kpi" style="--c:var(--sage)"><span>Ore mese</span><b class="num">${fmtH(mMin)}</b></div><div class="kpi" style="--c:var(--clay)"><span>€ per ora</span><b class="num" style="color:${mRate===null?'var(--muted)':mRate>=rate?'var(--good)':'var(--bad)'}">${mRate===null?'—':eur0(mRate)}</b></div></section>`:'';
  const sq=squadHtml();
  return backNav('Entrate extra','Opportunità').replace('<span style="width:44px"></span>','<button class="ib" data-act="form" data-k="opp" aria-label="Nuova opportunità">+</button>')+(agentKeys()?sq:'')+kpis+sec('Attive',act)+sec('Da valutare',by('proposta'))+how+(agentKeys()?'':sq)
   +(old.length?fold('oppold',`In pausa e archiviate <small>${old.length}</small>`,old.map(card).join(''),false):'')
   +`<section class="panel"><h2>Il tuo tempo vale ${eur0(rate)} l'ora <button class="btn sm" data-act="form" data-k="opprate">Modifica</button></h2><p class="note" style="margin:0">Sotto questa soglia un'opportunità costa più di quanto rende. Gli incassi entrano nelle entrate normali.</p></section>`}

/* ================= V3: assistente locale ================= */
function userName(){if(S.settings?.name)return S.settings.name;const e=(S.email||'').split('@')[0].split(/[._-]/)[0];return e?cap(e.toLowerCase()):''}
function pastMonthHero(st,tb){const left=tb-st.budExp;return `<section class="hero"><p class="lbl">${left<0?'Sforamento del budget':'Budget non speso'}</p><p class="big num">${eur(Math.abs(left))}</p><p class="sub">Entrate ${eur0(st.inc)} · uscite ${eur0(st.exp)} · risparmio ${eur0(st.inc-st.exp)}</p></section>`}
function foldsBelow(st,cur){const B=balances();
  return fold('saldi',`Saldi dei conti${B.list.some(x=>x.b!==null)?` <small class="num">${eur0(B.total)}</small>`:''}`,balancesBody()+'<button class="btn sm" data-go="xconti" style="margin-top:10px">Gestisci i conti</button>',false)
   +fold('dove',`Spese del mese <small class="num">${eur0(st.exp)}</small>`,(cur?weekPanel():'')+donut(st),false)}
/* uscite previste nei prossimi 10 giorni: ricorrenti, bollette, scadenze */
function upcomingFold(){const up=mUpcoming(10);return up.length?fold('arrivo',`In arrivo, 10 giorni <small class="num">−${eur0(up.reduce((s,x)=>s+x.amount,0))}</small>`,up.map(x=>`<button class="mcmp"${lnkA(x)}><span class="nm"><span class="dd">${esc(shortDate(x.d))}</span>${esc(x.t)}</span><b class="num">−${eur(x.amount)}</b></button>`).join(''),false):''}
function weekPanel(){const t=new Date(todayStr()+'T12:00:00'),dow=(t.getDay()+6)%7,mon=addDays(todayStr(),-dow),days=[];let tot=0;
  for(let i=0;i<7;i++){const d=addDays(mon,i);const v=(S.byM[d.slice(0,7)]||[]).filter(x=>x.date===d&&x.type!=='inc'&&!isGiro(x)).reduce((s,x)=>s+x.amount,0);tot+=d<=todayStr()?v:0;days.push({d,v,fut:d>todayStr(),today:d===todayStr()})}
  const mx=Math.max(1,...days.map(x=>x.v));
  return `<section class="week"><h2>Questa settimana <small class="num">${eur0(tot)} spesi</small></h2><div class="wbars" role="img" aria-label="Spesa giorno per giorno della settimana">${days.map((x,i)=>`<div class="wcol ${x.today?'today':''} ${x.fut?'fut':''}"><div style="height:${x.fut?3:Math.max(3,x.v/mx*100).toFixed(1)}%"></div><span>${'LMMGVSD'[i]}</span></div>`).join('')}</div></section>`}

/* briefing: al massimo 3 cose davvero utili oggi */
function briefing(){const out=[],today=todayStr(),yest=addDays(today,-1),h=new Date().getHours(),zero=new Set(S.settings.zeroDays||[]);
  const has=d=>(S.byM[d.slice(0,7)]||[]).some(t=>t.date===d);
  const rec=S.settings.recurring.filter(r=>r.type!=='inc');
  if(h>=19&&!has(today)&&!zero.has(today))out.push({mov:{per:'custom',from:today,to:today,label:'oggi'},p:1,tone:'ok',ic:'check',t:'Chiudi la giornata',s:'Oggi non hai registrato spese. Tutto a zero?',btn:['zero',today,'Sì, zero'],btn2:['newexp','','Registra']});
  else if(!has(yest)&&!zero.has(yest)&&S.firstYm&&yest.slice(0,7)>=S.firstYm)out.push({mov:{per:'custom',from:yest,to:yest,label:'ieri'},p:2,tone:'ok',ic:'check',t:'Ieri non hai registrato spese',s:'Davvero zero? Un tocco per confermarlo.',btn:['zero',yest,'Sì, zero']});
  for(let i=0;i<=3;i++){const d=addDays(today,i),ym=d.slice(0,7),dd=Number(d.slice(8));
    for(const r of rec){if((r.start||'0000-00')>ym||Math.min(r.day,dim(ym))!==dd)continue;if(i===0&&(S.byM[ym]||[]).some(t=>t.rec===r.id))continue;
      const a=accById(r.acc),b=a?balanceOf(a):null,ok=b===null?null:b>=r.amount;
      out.push({c:'addeb',go:'xric',p:ok===false?0:3,tone:ok===false?'bad':'info',ic:'cal',t:`${i===0?'Oggi':i===1?'Domani':cap(new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long'}))} addebito ${esc(r.desc)} · ${eur0(r.amount)}`,s:b===null?`Dal conto ${esc(accName(r.acc))}.`:ok?`Su ${esc(accName(r.acc))} ci sono ${eur0(b)}: copertura ok.`:`Su ${esc(accName(r.acc))} ci sono solo ${eur0(b)}: fai un giroconto.`})}}
  for(const a of S.settings.accounts){const c=ccInfo(a);if(!c)continue;
    if(c.closed){const n=Math.round((new Date(c.closed.debit+'T12:00:00')-new Date(today+'T12:00:00'))/864e5);if(n<=5){const from=a.payFrom?accById(a.payFrom):null,fb=from?balanceOf(from):null,ok=fb===null?null:fb>=c.closed.amount;
      out.push({c:'addeb',mov:{acc:a.id,per:'d30',label:a.name},p:ok===false?0:3,tone:ok===false?'bad':'info',ic:'cal',t:`${n===0?'Oggi':n===1?'Domani':'Il '+dLabel(c.closed.debit).toLowerCase()} addebito ${esc(a.name)} · ${eur0(c.closed.amount)}`,s:!from?'Collega il conto di addebito nella scheda della carta.':ok===false?`Su ${esc(from.name)} ci sono solo ${eur0(fb)}: fai un giroconto.`:`Da ${esc(from.name)}${fb!==null?': copertura ok':''}.`})}}
    if(c.limit&&c.used>=c.limit*.8)out.push({mov:{acc:a.id,per:'d30',label:a.name},p:c.used>=c.limit?1:3,tone:c.used>=c.limit?'bad':'warn',ic:'alert',t:`${esc(a.name)}: plafond al ${pct(c.used,c.limit)}%`,s:`Usati ${eur0(c.used)} di ${eur0(c.limit)}.`})}
  for(const x of S.settings.deadlines||[]){const n=Math.round((new Date(x.date+'T12:00:00')-new Date(today+'T12:00:00'))/864e5);if(n>7)continue;
    out.push({c:'scad',...(x.area==='casa'?{go:'casa'}:{go:'piano',sec:'pscad2'}),p:n<0?0:n<=2?1:3,tone:n<0?'bad':'warn',ic:'cal',t:`${n<0?'Scaduta':'Scadenza'}: ${esc(x.name)}${x.amount?' · '+eur0(x.amount):''}`,s:n<0?`Era il ${dLabel(x.date).toLowerCase()}.`:n===0?'È oggi.':n===1?'È domani.':`Tra ${n} giorni (${dLabel(x.date).toLowerCase()}).`,btn:x.amount?['dlpay',x.id,'Pagata']:['dldone',x.id,'Fatto']})}
  const st=stats(curYm());for(const c of budCats()){if(!c.budget)continue;const sp=st.byCat[c.id]||0;if(sp<c.budget*.8)continue;const D=dim(curYm()),dl=D-Number(today.slice(8))+1;
    out.push({c:'tetti',mov:{cat:c.id,type:'exp',label:c.name+' · questo mese'},p:sp>c.budget?1:4,tone:sp>c.budget?'bad':'warn',ic:'alert',t:`${esc(c.name)} ${sp>c.budget?'oltre il tetto':'al '+pct(sp,c.budget)+'% del tetto'}`,s:sp>c.budget?`Superato di ${eur0(sp-c.budget)}.`:`Restano ${eur0(c.budget-sp)} per ${dl} ${dl===1?'giorno':'giorni'}.`})}
  for(const f of S.settings.funds){const x=fundStatus(f);if(x.n<=1&&x.short>0)out.push({go:'piano',sec:'pfondi',p:2,tone:'warn',ic:'alert',t:`Accantonamento "${esc(f.name)}" scoperto`,s:`Alla scadenza mancano ${eur0(x.short)}.`})}
  const A=analyze().I.filter(x=>x.sev==='alta')[0];if(A)out.push({p:5,tone:'bad',ic:'alert',t:A.title,s:'Apri il Consulente per il dettaglio.',go:'consulente'});
  return out.sort((a,b)=>a.p-b.p)}
const ICONS={check:'<path d="M20 6L9 17l-5-5"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',alert:'<circle cx="12" cy="12" r="10"/><path d="M12 7v6M12 17h.01"/>'};
/* inserimento scritto: «pizza 18 carta», «ieri benzina 40», «entrata rimborso 25 conto» */
const KW={spesa:['spesa','supermercato','esselunga','conad','coop','lidl','carrefour','eurospin','pam','despar','md','alimentari','frutta','macelleria','panificio'],ristoranti:['pizza','pizzeria','bar','caffè','caffe','ristorante','cena','pranzo','aperitivo','sushi','colazione','kebab','gelato','birra'],trasporti:['benzina','gasolio','diesel','treno','bus','autobus','metro','taxi','uber','parcheggio','autostrada','pedaggio','carburante'],salute:['farmacia','medico','dentista','visita','analisi','ticket','ottico'],svago:['cinema','concerto','teatro','libro','libri','giochi','museo','partita'],shopping:['vestiti','scarpe','amazon','zara','abbigliamento','elettronica'],casa:['luce','gas','acqua','bolletta','affitto','internet','condominio','mutuo','ferramenta','ikea'],abbonamenti:['netflix','spotify','abbonamento','palestra','disney','prime','dazn'],regali:['regalo','regali','compleanno']};
function parseSay(text){let t=' '+String(text||'').trim()+' ';if(!t.trim())return null;const low=t.toLowerCase();
  const m=low.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|euro)?/);if(!m)return null;const amount=parseEur(m[1].replace('.',','));if(!amount||isNaN(amount))return null;
  let date=todayStr();if(/\bl'altro ieri\b|\baltroieri\b/.test(low))date=addDays(date,-2);else if(/\bieri\b/.test(low))date=addDays(date,-1);
  const type=/\b(entrata|incasso|incassato|ricevuto|stipendio|rimborso)\b|^\s*\+/.test(low)?'inc':'exp';
  const words=low.replace(m[0],' ').split(/[\s,;]+/).filter(Boolean);let acc=null,cat=null;const used=new Set(['ieri','oggi',"l'altro",'altroieri','euro','€','entrata','con','in','al','alla','da','di','per','il','la','lo','un','una','+']);
  for(const w of words){if(!acc){const a=S.settings.accounts.find(a=>a.name.toLowerCase()===w||a.name.toLowerCase().startsWith(w)&&w.length>=4);if(a){acc=a.id;used.add(w);continue}if(['cash','contanti'].includes(w)){const a=S.settings.accounts.find(a=>kindOf(a)==='contanti');if(a){acc=a.id;used.add(w);continue}}if(['bancomat','carta'].includes(w)){const a=S.settings.accounts.find(a=>kindOf(a)==='carta');if(a){acc=a.id;used.add(w);continue}}}}
  const list=cats(type).filter(c=>!c.fund&&!c.debt&&!isOppCatHidden(c));
  for(const w of words){if(used.has(w)||cat)continue;const c=list.find(c=>c.name.toLowerCase().split(/[\s/]+/).some(p=>p===w||(w.length>=5&&p.length>=5&&p.slice(0,Math.min(6,w.length-1))===w.slice(0,Math.min(6,w.length-1)))));if(c){cat=c.id;break}}
  if(!cat){/* impara dalle note che hai già usato */const nm={};for(const x of S.tx.values()){if(x.type!==type||isGiro(x)||!x.note)continue;const k=x.note.toLowerCase().split(/\s+/)[0];if(words.includes(k)){nm[x.cat]=(nm[x.cat]||0)+1}}const best=Object.entries(nm).sort((a,b)=>b[1]-a[1])[0];if(best)cat=best[0]}
  if(!cat&&type==='exp'){for(const w of words){for(const [cid,ks] of Object.entries(KW))if(ks.includes(w)&&list.some(c=>c.id===cid)){cat=cid;break}if(cat)break}}
  const orig=String(text).replace(new RegExp(m[0].trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),' ');
  const note=orig.split(/\s+/).filter(w=>w&&!used.has(w.toLowerCase())&&!(acc&&accName(acc).toLowerCase()===w.toLowerCase())).join(' ').replace(/^\+/,'').trim();
  return {type,amount,date,acc,cat,note:note?cap(note).slice(0,60):''}}
function sayGo(){const el=document.getElementById('say');if(!el)return;if(/^ATLAS\|/i.test(el.value.trim())){const t=el.value.trim();el.value='';el.blur();handleAtlasText(t);return}const r=parseSay(el.value);if(!r){toast('Scrivi almeno un importo, es. «pizza 18 carta»');return}
  el.value='';el.blur();openEntry(null,{type:r.type,buf:toIn(r.amount).replace(/,00$/,''),cat:r.cat,acc:r.acc||E_defaultAcc(),date:r.date,note:r.note,more:!r.cat||r.date!==todayStr()});
  if(!r.cat)setTimeout(()=>toast('Scegli la categoria e premi Registra'),60)}
const E_defaultAcc=()=>{const l=ls.get('lastAcc');return S.settings.accounts.some(a=>a.id===l)?l:S.settings.accounts[0]?.id};

/* calendario del mese nei Movimenti */
function calendarHtml(st){const ym=S.ym,D=dim(ym),first=(new Date(ym+'-01T12:00:00').getDay()+6)%7,per={};
  for(const t of st.tx){if(t.type==='inc'||isGiro(t))continue;per[t.date]=(per[t.date]||0)+t.amount}
  const vals=Object.values(per).filter(v=>v>0).sort((a,b)=>a-b),q=p=>vals.length?vals[Math.min(vals.length-1,Math.floor(p*vals.length))]:1;
  const lvl=v=>!v?0:v<=q(.25)?1:v<=q(.5)?2:v<=q(.8)?3:4;let cells='';
  for(let i=0;i<first;i++)cells+='<span aria-hidden="true"></span>';
  for(let d=1;d<=D;d++){const ds=ym+'-'+pad(d),v=per[ds]||0,fut=ds>todayStr();cells+=`<button class="cd l${fut?'f':lvl(v)} ${S.mday===ds?'sel':''} ${ds===todayStr()?'td':''}" data-act="mday" data-v="${ds}" ${fut?'disabled':''} aria-label="${d} ${MONTHS[Number(ym.slice(5))-1]}: ${v?eur(v):'nessuna spesa'}">${d}</button>`}
  return `<p class="note" style="margin:0 0 8px">Più scuro = più speso. Tocca un giorno per vederne i movimenti.</p><div class="cal"><div class="cw">${['L','M','M','G','V','S','D'].map(x=>`<span>${x}</span>`).join('')}</div><div class="cg">${cells}</div></div>`}

/* scadenze + calendario del telefono (.ics) */
function icsDate(d){return d.replace(/-/g,'')}
function icsEsc(s){return String(s||'').replace(/[\\;,]/g,m=>'\\'+m).replace(/\r\n?|\n/g,'\\n')}
function icsDownload(name,events,quiet){const now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Atlas//IT','CALSCALE:GREGORIAN'].concat(...events.map(e=>['BEGIN:VEVENT','UID:'+e.uid+'@budget','DTSTAMP:'+now,...e.lines,'SUMMARY:'+icsEsc(e.title),e.desc?'DESCRIPTION:'+icsEsc(e.desc):null,...(e.triggers||[e.trigger||'PT0M']).flatMap(tr=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(e.title),'TRIGGER:'+tr,'END:VALARM']),'END:VEVENT'].filter(Boolean))).concat(['END:VCALENDAR']).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/calendar'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);if(!quiet)toast('Apri il file e scegli "Aggiungi al calendario"')}
function icsDaily(kind,time){const [hh,mm]=time.split(':');const start=addDays(todayStr(),new Date().getHours()*60+new Date().getMinutes()>=Number(hh)*60+Number(mm)?1:0);
  const t=kind==='sera'?{title:'Atlas: registra le spese di oggi',desc:'Apri l\'app e chiudi la giornata.'}:{title:'Atlas: il tuo briefing',desc:'Apri l\'app per vedere cosa ti aspetta oggi.'};
  icsDownload('budget-'+kind+'.ics',[{uid:'daily-'+kind,title:t.title,desc:t.desc,lines:['DTSTART:'+icsDate(start)+'T'+hh+mm+'00','DURATION:PT5M','RRULE:FREQ=DAILY']}])}
function nextDate(d,rep){if(rep==='monthly'){const [y,m,dd]=d.split('-').map(Number);const nm=addM(y+'-'+pad(m),1);return nm+'-'+pad(Math.min(dd,dim(nm)))}if(rep==='yearly'){const [y,m,dd]=d.split('-').map(Number);const ym=(y+1)+'-'+pad(m);return ym+'-'+pad(Math.min(dd,dim(ym)))}return null}
/* chiude una scadenza (o la sposta alla prossima ricorrenza): restituisce la nuova data, null se era l'ultima */
function dlClose(id){const x=(S.settings.deadlines||[]).find(y=>y.id===id);if(!x)return undefined;const nx=nextDate(x.date,x.repeat);
  mutateSettings(st=>{const y=st.deadlines.find(z=>z.id===id);if(!y)return;if(nx)y.date=nx;else st.deadlines=st.deadlines.filter(z=>z.id!==id)});return nx||null}
function deadlinesBody(){const l=[...(S.settings.deadlines||[])].sort((a,b)=>a.date.localeCompare(b.date));
  return (l.length?l.map(x=>{const n=Math.round((new Date(x.date+'T12:00:00')-new Date(todayStr()+'T12:00:00'))/864e5);
    return `<div class="goal"><div class="gh"><span>${esc(x.name)}</span><span class="num">${x.amount?eur0(x.amount):''}</span></div><p style="${n<0?'color:var(--bad);font-weight:700':''}">${n<0?'Scaduta il ':n===0?'Oggi, ':''}${esc(dLabel(x.date).toLowerCase())}${n>1?` · tra ${n} giorni`:''}${x.repeat==='monthly'?' · ogni mese':x.repeat==='yearly'?' · ogni anno':''}</p>
     <div class="btns">${x.amount?`<button class="btn sm pri" data-act="dlpay" data-v="${x.id}">Pagata</button><button class="btn sm" data-act="dldone" data-v="${x.id}">Già registrata</button>`:`<button class="btn sm pri" data-act="dldone" data-v="${x.id}">Fatto</button>`}<button class="btn sm" data-act="form" data-k="dl" data-id="${x.id}">Modifica</button></div></div>`}).join(''):'<p class="empty">Bollo, tasse, rinnovi, revisione auto, assicurazioni: il briefing te le ricorda 7 giorni prima.</p>')
   +`<div class="btns" style="margin-top:8px"><button class="btn sm" data-act="form" data-k="dl">+ Nuova scadenza</button>${l.length?'<button class="btn sm" data-act="dlics">Aggiungi al calendario</button>':''}</div>`}

/* ================= consulente finanziario ================= */
function analyze(){
  const cur=stats(curYm()),cm=completeMonths(3),cm6=completeMonths(6),D=dim(curYm()),day=Number(todayStr().slice(8));
  const partial=!cm.length;let base=cm;
  if(partial){const f=day>=3?D/day:1;const e2=cur.recExp+(cur.exp-cur.recExp)*f,r=cur.exp?e2/cur.exp:1;base=[{...cur,exp:Math.round(e2),need:Math.round(cur.need*r),want:Math.round(cur.want*r),avoid:Math.round(cur.avoid*f)}]}
  let extrasYear=0;for(let i=0;i<12;i++)extrasYear+=stats(addM(curYm(),-i)).extraInc;
  const inc=(avg(base,x=>x.inc-x.extraInc)||0)+(extrasYear?Math.round(extrasYear/12):0),exp=avg(base,x=>x.exp)||0,need=avg(base,x=>x.need)||0,want=avg(base,x=>x.want)||0,avoidM=avg(base,x=>x.avoid)||0;
  const recExp=S.settings.recurring.filter(r=>r.type!=='inc').reduce((s,r)=>s+r.amount,0);
  const recInc=S.settings.recurring.filter(r=>r.type==='inc').reduce((s,r)=>s+r.amount,0);
  const income=(partial?Math.max(inc,recInc):inc)||recInc+(extrasYear?Math.round(extrasYear/12):0),saving=income-exp,rate=income?saving/income:null;
  const essential=Math.max(need,S.settings.recurring.filter(r=>r.type!=='inc'&&catById(r.cat).need).reduce((s,r)=>s+r.amount,0));
  const emer=emerValue(),emMonths=essential?emer/essential:null;
  const tb=totBudget(),goals=S.settings.goals,gq=goals.reduce((s,g)=>s+goalQuota(g),0),fq=S.settings.funds.reduce((s,f)=>s+fundQuota(f),0);
  const comp=[];let score=0;
  // 1. tasso di risparmio (25)
  let p1=rate===null?0:rate>=.2?25:rate>=.1?16:rate>=0?7:0;comp.push({n:'Tasso di risparmio',v:rate===null?'—':Math.round(rate*100)+'%',p:p1,m:25});score+=p1;
  // 2. fondo emergenza (25)
  let p2=emMonths===null?0:emMonths>=6?25:emMonths>=3?19:emMonths>=1?9:emMonths>0?3:0;comp.push({n:'Fondo emergenza',v:emMonths===null?'—':emMonths.toFixed(1).replace('.',',')+' mesi',p:p2,m:25});score+=p2;
  // 3. rispetto dei tetti (20)
  const ref=cm[0]||cur;const bc=cats('exp').filter(c=>c.budget);const ok=bc.filter(c=>(ref.byCat[c.id]||0)<=c.budget).length;
  let p3=bc.length?Math.round(20*ok/bc.length):0;comp.push({n:'Tetti rispettati',v:bc.length?ok+'/'+bc.length:'—',p:p3,m:20});score+=p3;
  // 4. costi fissi (15)
  const fixed=income?recExp/income:null;let p4=fixed===null?0:fixed<=.5?15:fixed<=.65?8:2;comp.push({n:'Costi fissi su entrate',v:fixed===null?'—':Math.round(fixed*100)+'%',p:p4,m:15});score+=p4;
  // 5. spese evitabili (15)
  const av=exp?avoidM/exp:0;let p5=exp?(av<=.05?15:av<=.1?9:3):0;comp.push({n:'Spese evitabili',v:exp?Math.round(av*100)+'%':'—',p:p5,m:15});score+=p5;

  const I=[];let L=null;const add=(sev,title,why,action,impact,key)=>I.push({sev,title,why,action,link:(()=>{const l=L;L=null;return l})(),impact:impact||0,key:key||String(title).replace(/<[^>]+>/g,'').replace(/[0-9.,€%]+/g,'').replace(/\s+/g,' ').trim().slice(0,60)});
  if(!income)add('alta','Mancano le entrate','Senza entrate registrate non posso calcolare risparmio, sostenibilità dei costi né obiettivi.','Registra lo stipendio come <b>voce ricorrente</b> (Altro → Voci ricorrenti).');
  if(!tb)add('alta','Nessun tetto di spesa','Un budget senza limiti è solo un registro: non ti avvisa prima di sforare.',`Imposta i tetti nella scheda Piano${cm.length?' partendo dalla media degli ultimi mesi, poi riducili del 5–10% sulle categorie discrezionali':''}.`);
  // proiezione del mese
  if(day>=5&&cur.budExp){const recB=Math.min(cur.budRec,cur.budExp),varSp=cur.budExp-recB,proj=Math.round(recB+varSp/day*D);
    if(tb&&proj>tb)(L={mov:{type:'exp',label:'uscite del mese'}}),add('alta','A questo ritmo sfori il budget del mese',`Proiezione a fine mese: <b>${eur0(proj)}</b> contro un tetto di ${eur0(tb)}.`,`Per rientrare puoi spendere al massimo <b>${eur(Math.max(0,tb-cur.exp)/(D-day+1))}</b> al giorno da qui a fine mese.`,(proj-tb)*12);
    for(const c of budCats()){const sp=cur.byCat[c.id]||0;if(!c.budget||!sp)continue;const rec=cur.tx.filter(t=>t.cat===c.id&&t.rec&&t.type!=='inc').reduce((s,t)=>s+t.amount,0);const pr=Math.round(rec+(sp-rec)/day*D);
      if(pr>c.budget*1.1&&pr-c.budget>2000&&sp<c.budget)(L={mov:{cat:c.id,type:'exp',label:c.name+' · questo mese'}}),add('media',`${esc(c.name)}: sforamento in arrivo`,`Hai speso ${eur0(sp)} su ${eur0(c.budget)}; al ritmo attuale chiudi a circa ${eur0(pr)}.`,`Rallenta ora: restano <b>${eur(c.budget-sp)}</b> per ${D-day+1} giorni.`,(pr-c.budget)*12)}}
  // tasso di risparmio
  if(income&&rate!==null){if(rate<0)add('alta','Spendi più di quanto guadagni',`In media escono ${eur0(exp)} al mese contro ${eur0(income)} di entrate: stai erodendo i risparmi di ${eur0(-saving)} al mese.`,`Taglia prima le categorie discrezionali (${eur0(want)}/mese). Obiettivo minimo: tornare in pari, poi al 10%.`,-saving*12);
    else if(rate<.2){const gap=Math.round(.2*income-saving);add(rate<.1?'alta':'media',`Risparmi il ${Math.round(rate*100)}% delle entrate`,'La regola di riferimento è mettere da parte almeno il 20% di ciò che entra.',`Ti mancano <b>${eur0(gap)}</b> al mese per arrivare al 20%. Imposta un bonifico automatico il giorno dello stipendio: risparmia prima, spendi quello che resta.`,gap*12)}
    else add('ok',`Ottimo tasso di risparmio: ${Math.round(rate*100)}%`,`Metti da parte in media ${eur0(saving)} al mese.`,'Assicurati che il risparmio abbia una destinazione: fondo emergenza fino a 6 mesi, poi obiettivi.')}
  // fondo emergenza
  if(essential){if(emMonths<3){const target=essential*3,gap=target-emer,m=Math.ceil(gap/Math.max(1,Math.min(saving>0?saving:gap/12,gap)));
      add(emMonths<1?'alta':'media','Fondo emergenza insufficiente',`Copre ${emMonths.toFixed(1).replace('.',',')} mesi di spese essenziali (${eur0(essential)}/mese). Il minimo prudente è 3 mesi: ${eur0(target)}.`,`Mancano <b>${eur0(gap)}</b>. ${saving>0?`Con il risparmio attuale servono circa ${Math.min(m,99)} ${plur(Math.min(m,99),'mese','mesi')}; destina qui la priorità prima di altri obiettivi.`:'Prima riporta il risparmio in positivo.'}`)}
    else if(emMonths<6)add('info','Fondo emergenza ok, non ancora pieno',`Copre ${emMonths.toFixed(1).replace('.',',')} mesi. L'ideale per un lavoratore dipendente è 3–6 mesi.`,`Puoi portarlo a 6 mesi (${eur0(essential*6)}) o dirottare parte del risparmio sugli obiettivi.`);
    else add('ok','Fondo emergenza solido',`Copre ${emMonths.toFixed(1).replace('.',',')} mesi di spese essenziali.`,'Oltre i 6 mesi la liquidità rende poco: valuta con un consulente abilitato come impiegare l\'eccedenza.')}
  else if(!emer)add('media','Imposta il fondo emergenza','Serve a non indebitarti per un imprevisto (auto, salute, lavoro).','Indica quanto hai da parte, o collega un conto risparmio, in Piano → Fondo emergenza.');
  // 50/30/20
  if(income&&exp){const n=need/income,w=want/income;
    if(w>.3)add('media','Spesa discrezionale sopra il 30%',`Le spese non essenziali valgono il ${Math.round(w*100)}% delle entrate (riferimento 50/30/20: max 30%).`,`Riducile di <b>${eur0(want-.3*income)}</b> al mese.`,(want-.3*income)*12);
    if(n>.5)add('media','Spese essenziali oltre il 50%',`Casa, spesa, trasporti e simili assorbono il ${Math.round(n*100)}% delle entrate.`,'Qui si agisce su contratti: rinegozia luce/gas/telefono, assicurazioni, abbonamenti. Un risparmio sui fissi vale ogni mese.')}
  // anomalie per categoria
  if(cm.length>=2&&day>=10){for(const c of budCats()){const a=avg(cm,x=>x.byCat[c.id]||0);const sp=cur.byCat[c.id]||0;const pr=Math.round(sp/day*D);
      if(a&&pr>a*1.3&&pr-a>3000)(L={mov:{cat:c.id,type:'exp',label:c.name+' · questo mese'}}),add('media',`${esc(c.name)} in crescita`,`Proiezione del mese ${eur0(pr)} contro una media di ${eur0(a)} (+${pct(pr-a,a)}%).`,'Controlla i movimenti di questa categoria: è un evento una tantum o una nuova abitudine?',(pr-a)*12)}}
  // abbonamenti
  const subs=S.settings.recurring.filter(r=>r.type!=='inc'&&r.cat==='abbonamenti');const subTot=subs.reduce((s,r)=>s+r.amount,0);
  if(subTot)add(income&&subTot/income>.05?'media':'info','Revisione abbonamenti',`${subs.length} ${plur(subs.length,'abbonamento','abbonamenti')} per ${eur(subTot)} al mese, cioè <b>${eur0(subTot*12)}</b> l'anno.`,'Disdici quelli che non hai usato nell\'ultimo mese; alterna i servizi streaming invece di tenerli tutti.',0);
  // evitabili
  if(avoidM)add(av>.1?'media':'info','Spese evitabili',`In media ${eur0(avoidM)} al mese che tu stesso consideri evitabili: in un anno sono <b>${eur0(avoidM*12)}</b>.`,'Applica la regola delle 48 ore: per acquisti non essenziali sopra 30 € aspetta due giorni prima di comprare.',avoidM*12);
  // obiettivi
  if(goals.length&&income){if(gq+fq>Math.max(0,saving)&&gq)add('alta','Obiettivi non sostenibili',`Le quote mensili di obiettivi${fq?' e accantonamenti':''} (${eur0(gq+fq)}) superano il risparmio medio (${eur0(Math.max(0,saving))}).`,'Allunga una scadenza o riduci una cifra: un piano che non si può rispettare viene abbandonato.');
    else if(saving>0)add('ok','Obiettivi coperti',`Le quote (${eur0(gq)}/mese) stanno nel risparmio medio (${eur0(saving)}/mese).`,`Resta un margine di ${eur0(saving-gq)}/mese da assegnare.`)}
  else if(income&&saving>0&&!goals.length)add('info','Dai un nome al risparmio','Il risparmio senza scopo tende a essere speso.','Crea un obiettivo (vacanza, auto, anticipo casa) con scadenza: l\'app calcola la quota mensile.');
  const B=balances();
  for(const {a,b} of B.list){if(b===null||a.incl===false)continue;
    if(b<0&&kindOf(a)!=='credito')(L={mov:{acc:a.id,per:'d30',label:a.name}}),add('alta',`${esc(a.name)} in rosso`,`Il saldo è ${eur(b)}: sugli scoperti la banca applica interessi e commissioni.`,'Copri subito lo scoperto con un giroconto da un altro conto e rimanda le spese non essenziali.');
    if(b<0&&kindOf(a)==='credito'&&income&&-b>income*.3)(L={mov:{acc:a.id,per:'d30',label:a.name}}),add('media',`Debito su ${esc(a.name)}`,`Hai ${eur(-b)} da saldare, oltre il 30% delle entrate mensili.`,'Verifica che l\'addebito sia a saldo e non rateale: le carte revolving costano spesso oltre il 15% annuo.')}
  if(B.any){const fc=monthForecast(B.total);
    if(fc.value<0)add('alta','Rischio di chiudere il mese in negativo',`Saldo attuale ${eur0(B.total)}; considerando ricorrenti e budget rimasto, a fine mese arrivi a circa ${eur0(fc.value)}.`,'Riduci le spese discrezionali o sposta una spesa al mese prossimo.');
    if(essential&&B.liquid<essential)add('alta','Liquidità sotto un mese di spese essenziali',`Sui conti hai ${eur0(B.liquid)} contro ${eur0(essential)} di spese essenziali al mese.`,'Prima di ogni altro obiettivo, ricostruisci almeno un mese di cuscinetto.');
    else if(essential&&!emer&&B.liquid>essential*4)add('info','Hai liquidità ferma',`Sui conti ci sono ${eur0(B.liquid)}, circa ${(B.liquid/essential).toFixed(1).replace('.',',')} mesi di spese essenziali.`,`Separa ${eur0(essential*3)} su un conto risparmio come fondo emergenza (Piano → Fondo emergenza) e dai una destinazione al resto.`)}
  for(const o of (S.settings.opps||[]).filter(o=>o.status==='attiva')){const x=oppStats(o),r=S.settings.oppRate;
    if(o.review&&o.review<todayStr()&&x.min&&(x.rate===null||x.rate<r))add('alta',`Rivaluta "${esc(o.name)}"`,`Rende ${x.rate===null?'0 €':eur(x.rate)} l'ora contro i ${eur0(r)} che vale il tuo tempo, dopo ${fmtH(x.min)} di lavoro.`,'Decidi ora: cambia approccio con una scadenza nuova, mettila in pausa o archiviala. Continuare per inerzia è il costo più alto.');
    else if(x.min>=600&&!x.inc)add('media',`"${esc(o.name)}": ${fmtH(x.min)} senza incassi`,'Hai investito più di 10 ore senza ancora un euro di ritorno.','Verifica che ci sia una domanda reale (qualcuno disposto a pagare) prima di aggiungere altre ore.');
    else if(x.rate!==null&&x.rate>=r&&x.inc)add('ok',`"${esc(o.name)}" vale il tuo tempo`,`Rende ${eur(x.rate)} l'ora, sopra la tua soglia di ${eur0(r)}.`,'Valuta se dedicarci qualche ora in più: è il miglior uso del tuo tempo extra.')}
  for(const f of S.settings.funds){const x=fundStatus(f);
    if(x.short>0)add(x.n<=2?'alta':'media',`Accantonamento "${esc(f.name)}" in ritardo`,`Alla scadenza di ${MONTHS[f.due-1]} avrai circa ${eur0(x.proj)} su ${eur0(f.annual)}: mancheranno ${eur0(x.short)}.`,`Porta la quota a <b>${eur(x.need)}</b> al mese, oppure aggiungi un versamento una tantum.`,0,'fund-'+f.id)}
  if(!S.settings.funds.length&&income)add('info','Prevedi le spese annuali','Assicurazione, bollo, regali, manutenzioni: arrivano una volta l\'anno e fanno saltare il mese in cui arrivano.','In Piano → Accantonamenti dividile in quote mensili: il disponibile di ogni giorno diventa realistico.',0,'funds-none');
  const ds=S.settings.debts.map(d=>({d,x:debtState(d)})).filter(o=>o.x.bal>0).sort((a,b)=>(b.d.rate||0)-(a.d.rate||0));
  const dPay=ds.reduce((s,o)=>s+(o.d.payment||0),0);
  if(income&&dPay/income>.35)add('alta','Rate troppo alte rispetto alle entrate',`Le rate assorbono il ${pct(dPay,income)}% delle entrate: oltre un terzo il bilancio diventa fragile.`,'Non aggiungere nuovi finanziamenti; valuta con la banca un allungamento o un consolidamento solo se riduce il tasso.',0,'debt-ratio');
  for(const {d,x} of ds){if(x.n===null)add('alta',`"${esc(d.name)}": la rata non copre gli interessi`,'Il debito non scende: gli interessi mensili superano la rata.','Aumenta la rata o contatta subito il finanziatore.',0,'debt-neg-'+d.id);
    else if((d.rate||0)>=1000)add('alta',`"${esc(d.name)}" costa il ${((d.rate||0)/100).toLocaleString('it-IT')}% l'anno`,`Restano ${eur0(x.bal)}; con la rata attuale paghi ancora circa ${eur0(x.int)} di interessi.`,'È il debito da rimborsare per primo: ogni euro in più qui rende come un investimento a quel tasso, senza rischio.',x.int,'debt-hi-'+d.id)}
  if(ds.length&&saving>5000){const t=ds[0],plus=5000,a=payoff(t.x.bal,t.x.r,(t.d.payment||0)+plus);if(a.n!==null&&t.x.n!==null&&t.x.n-a.n>=2)add('info',`Accelera "${esc(t.d.name)}"`,`Con ${eur0(plus)} in più al mese finisci ${t.x.n-a.n} ${plur(t.x.n-a.n,'mese','mesi')} prima e risparmi ${eur0(Math.max(0,t.x.int-a.int))} di interessi.`,'Metodo "valanga": soldi extra sempre al debito con il tasso più alto, minimo sugli altri.',Math.max(0,t.x.int-a.int),'debt-acc-'+t.d.id)}
  {const ex=cur.extraInc;if(ex>0){const sh=S.settings.funds.reduce((s,f)=>s+fundStatus(f).short,0),emGap=essential?Math.max(0,essential*3-emer):0,hi=ds.filter(o=>(o.d.rate||0)>=600).reduce((s,o)=>s+o.x.bal,0);
    const parts=[];let r=ex;const take=(v,l)=>{const t=Math.min(r,v);if(t>0){parts.push(`${eur0(t)} ${l}`);r-=t}};take(sh,'agli accantonamenti in ritardo');take(emGap,'al fondo emergenza');take(hi,'ai debiti più cari');if(r>0)parts.push(`${eur0(r)} agli obiettivi o liberi`);
    add('info',`Mensilità aggiuntiva: ${eur0(ex)}`,'Le entrate straordinarie sono il modo più semplice per sistemare i punti deboli senza toccare il mese.','Proposta: '+parts.join(', ')+'.',0,'extra-'+curYm())}}
  for(const o of (S.settings.opps||[]).filter(o=>o.status==='attiva'&&!o.tax)){const x=oppStats(o);if(x.inc)add('info',`"${esc(o.name)}": manca la stima delle tasse`,'Il guadagno orario che vedi è lordo.','Imposta la percentuale di tasse e contributi nell\'opportunità: con il regime forfettario spesso si va dal 20% al 35% degli incassi. [Stima da verificare con il commercialista]',0,'opptax-'+o.id)}
  const dis=S.settings.dismiss||{},today=todayStr();const hidden=I.filter(x=>dis[x.key]&&dis[x.key]>=today).length;
  for(let i=I.length-1;i>=0;i--)if(dis[I[i].key]&&dis[I[i].key]>=today)I.splice(i,1);
  const order={alta:0,media:1,info:2,ok:3};I.sort((a,b)=>order[a.sev]-order[b.sev]||b.impact-a.impact);
  const proj12=saving*12;
  return {score:Math.round(score),comp,I,income,exp,need,want,saving,rate,partial,cm6,emMonths,proj12,avoidM,hidden}}


/* Consulente: punteggio e tre cose da fare, complete di perché e pulsanti; il resto a scomparsa, senza ripetere le prime tre */
const ADV_SEV={alta:'Priorità',media:'Attenzione',info:'Spunto',ok:'Bene'};
function advItem(x,n){return `<div class="ins"><div class="h"><span class="pill ${x.sev}">${n||ADV_SEV[x.sev]}</span><span>${x.title}</span></div><p>${x.why}</p><div class="act">${x.action}${x.impact>0?`<br><span class="mut" style="font-size:13px">Impatto stimato: ${eur0(x.impact)} l'anno</span>`:''}</div>
  ${x.sev!=='ok'?`<div class="btns advb">${advLink(x)}<button class="btn sm" data-act="dismiss" data-k="${esc(x.key)}" data-v="30">Fatto</button><button class="btn sm" data-act="dismiss" data-k="${esc(x.key)}" data-v="90" aria-label="Ignora per 90 giorni">Ignora</button></div>`:''}</div>`}
/* categorie a confronto col mese prima: sul mese in corso conta solo lo stesso numero di giorni, altrimenti il confronto inganna */
function catCompare(){const cur=S.ym===curYm(),pv=addM(S.ym,-1),day=cur?Number(todayStr().slice(8)):31,lim=pv+'-'+pad(Math.min(day,dim(pv))),x=stats(S.ym).byCat,y={};
  for(const t of S.byM[pv]||[])if(t.type==='exp'&&!isGiro(t)&&t.date<=lim)y[t.cat]=(y[t.cat]||0)+t.amount;
  const l=[...new Set([...Object.keys(x),...Object.keys(y)])].map(k=>({c:catById(k),a:x[k]||0,b:y[k]||0})).filter(o=>o.a||o.b).sort((p,q)=>Math.abs(q.a-q.b)-Math.abs(p.a-p.b)),d=l.reduce((s,o)=>s+o.a-o.b,0);
  return {l,d,pv,note:cur?`Fino al giorno ${day} di ciascun mese.`:'Mesi interi.'}}
function advisorCompact(){const A=analyze(),sc=A.score,col=sc>=75?'var(--good)':sc>=50?'var(--warn)':'var(--bad)';
  const verdict=sc>=75?'Situazione solida':sc>=50?'Buona base, margini di miglioramento':sc>=30?'Da sistemare':'Situazione fragile';
  const todo=A.I.filter(x=>x.sev!=='ok'),top=todo.slice(0,3),rest=[...todo.slice(3),...A.I.filter(x=>x.sev==='ok')];
  const ms=[];for(let i=5;i>=0;i--)ms.push(stats(addM(S.ym,-i)));const mx=Math.max(1,...ms.map(d=>Math.max(d.inc,d.exp)));
  const split=A.income?[{v:A.need,c:'var(--sage)',n:'Essenziali'},{v:A.want,c:'var(--clay)',n:'Discrezionali'},{v:Math.max(0,A.saving),c:'var(--blush)',n:'Risparmio'}]:null,K=catCompare();
  const nd=v=>/^-?\d+%$/.test(v)&&Math.abs(parseInt(v))>100?'n.d.':v;
  return `<section class="panel adv-top"><div class="adv-h"><span class="adv-sc num" style="border-color:${col};color:${col}">${sc}</span><div><em>${A.partial?'Punteggio provvisorio':'Salute finanziaria'}</em><b>${verdict}</b></div></div>
    ${top.length?`<p class="adv-k">${top.length===1?'La cosa da fare':'Le '+top.length+' cose da fare'}</p>`+top.map((x,j)=>advItem(x,j+1)).join(''):'<p class="adv-k">Niente di urgente: continua così.</p>'}</section>`
   +(rest.length||A.hidden?fold('cons-altri',`Altri consigli <small>${rest.length}</small>`,rest.map(x=>advItem(x)).join('')+(A.hidden?`<p class="note">${A.hidden} ${A.hidden===1?'avviso nascosto':'avvisi nascosti'} · <button class="lnk" data-act="undismiss">mostra tutti</button></p>`:''),false):'')
   +fold('cons-punti',`Come nasce il punteggio <small>${sc} su 100</small>`,`${A.partial?'<p class="note" style="margin:0 0 10px">Primo periodo: calcolo sul mese in corso proiettato a fine mese. Diventa affidabile dopo il primo mese completo.</p>':`<p class="note" style="margin:0 0 10px">Media degli ultimi ${Math.min(3,completeMonths(3).length)} mesi completi.</p>`}<div class="comp">${A.comp.map(c=>`<div><span>${c.n}</span><span class="num">${nd(c.v)}</span><div class="bar"><div style="width:${(c.p/c.m*100).toFixed(0)}%;background:${c.p/c.m>=.75?'var(--good)':c.p/c.m>=.4?'var(--warn)':'var(--bad)'}"></div></div></div>`).join('')}</div>
     ${split?`<h3 class="fh3">Regola 50/30/20</h3><div class="split">${split.map(s=>`<div style="width:${Math.min(100,pct(s.v,A.income))}%;background:${s.c}"></div>`).join('')}</div><table class="sumtable">${split.map((s,i)=>`<tr><td><span class="dot" style="display:inline-block;background:${s.c};margin-right:8px"></span>${s.n} <small style="color:var(--muted)">${['≤50%','≤30%','≥20%'][i]}</small></td><td class="num">${eur0(s.v)} · ${pct(s.v,A.income)}%</td></tr>`).join('')}</table>`:''}`,false)
   +fold('cons-cat',`Rispetto a ${MONTHS[Number(K.pv.slice(5))-1].toLowerCase()} <small class="num">${K.l.length?(K.d>0?'+':'−')+eur0(Math.abs(K.d)):''}</small>`,K.l.length?`<p class="note" style="margin:0 0 6px">${K.note} Tocca una categoria per i movimenti.</p>`+K.l.map(({c,a,b})=>`<button class="mcmp"${lnkA({mov:{cat:c.id,ym:S.ym,type:'exp',label:c.name}})}><span class="nm"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</span><b class="num ${a>b?'neg':'pos'}">${a===b?'=':(a>b?'+':'−')+eur0(Math.abs(a-b))}</b></button>`).join(''):'<p class="empty">Nessun dato da confrontare.</p>',false)
   +fold('cons-mesi','Entrate e uscite <small>6 mesi</small>',`<p style="margin:0 0 10px;font-size:15px">${A.saving>0?`Al ritmo attuale, tra 12 mesi avrai messo da parte circa <b class="num">${eur0(A.proj12)}</b>.`:A.income?`Al ritmo attuale in 12 mesi perderesti circa <b class="num">${eur0(-A.proj12)}</b> di risparmi.`:'Servono le entrate per una proiezione.'}</p><div class="chart">${ms.map(d=>`<div class="col ${d.ym===S.ym?'cur':''}"><div class="bars"><div class="bi" style="height:${(d.inc/mx*100).toFixed(1)}%"></div><div class="be" style="height:${(d.exp/mx*100).toFixed(1)}%"></div></div><div class="ml">${mLabel(d.ym,true)}</div></div>`).join('')}</div>
     <div class="legend"><span><i style="background:var(--blush)"></i>Entrate</span><span><i style="background:var(--sage)"></i>Uscite</span></div>
     <table class="sumtable" style="margin-top:12px">${ms.slice().reverse().map(d=>{const s=d.inc-d.exp;return `<tr><td>${mLabel(d.ym,true)} ${d.ym.slice(0,4)}</td><td class="num">${d.tx.length?`<span style="${s<0?'color:var(--bad)':''}">${eur(s)}</span> <small style="color:var(--muted)">${d.inc?pct(s,d.inc)+'%':''}</small>`:'<span style="color:var(--muted)">nessun dato</span>'}</td></tr>`}).join('')}</table>`,false)
   +yearPanel()+netWorthPanel()+detrPanel()
   +'<p class="note" style="padding:0 6px">Indicazioni automatiche da regole di pianificazione diffuse. Non sono consulenza finanziaria regolamentata né consigli di investimento.</p>'}

function yearPanel(){const y=S.ym.slice(0,4),ms=[];for(let m=1;m<=12;m++){const ym=y+'-'+pad(m);if(ym>curYm())break;ms.push(stats(ym))}
  const inc=ms.reduce((s,x)=>s+x.inc,0),exp=ms.reduce((s,x)=>s+x.exp,0),sav=inc-exp,byCat={};for(const x of ms)for(const [k,v] of Object.entries(x.byCat))byCat[k]=(byCat[k]||0)+v;
  const top=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,6);const mx=Math.max(1,...ms.map(x=>Math.max(x.inc,x.exp)));
  return fold('cons-anno',`Anno ${y} <small class="num">${eurS(Math.round(sav/100)*100).replace(',00','')}</small>`,`
   <table class="sumtable"><tr><td>Entrate</td><td class="num">${eur(inc)}</td></tr><tr><td>Uscite</td><td class="num">−${eur(exp)}</td></tr><tr class="tot"><td>Risparmiato</td><td class="num" style="${sav<0?'color:var(--bad)':''}">${eur(sav)} <small class="mut">${inc?pct(sav,inc)+'%':''}</small></td></tr></table>
   <div class="chart y12" role="img" aria-label="Entrate e uscite per mese del ${y}" style="grid-template-columns:repeat(${ms.length},minmax(0,1fr))">${ms.map(d=>`<div class="col"><div class="bars"><div class="bi" style="height:${(d.inc/mx*100).toFixed(1)}%"></div><div class="be" style="height:${(d.exp/mx*100).toFixed(1)}%"></div></div><div class="ml">${mLabel(d.ym,true).slice(0,3)}</div></div>`).join('')}</div>
   ${top.length?`<p class="note" style="margin:12px 0 4px">Dove sono andati i soldi</p>`+top.map(([k,v])=>{const c=catById(k);return `<div class="row"><div class="nm"><span class="dot" style="background:${c.color}"></span><span>${esc(c.name)}</span></div><div class="vl num">${eur0(v)} <small>${pct(v,exp)}%</small></div></div>`}).join(''):''}`,false)}
function netWorthPanel(){const nw=S.settings.nw||{},ks=Object.keys(nw).sort().slice(-12);const now=netWorthNow();if(now===null&&!ks.length)return '';
  const vals=ks.map(k=>nw[k]),mn=Math.min(0,...vals),mx=Math.max(1,...vals),first=vals[0];
  return fold('cons-patr',`Patrimonio <small class="num">${now===null?'conti − debiti':eur0(now)}</small>`,`<p style="margin:0;font:600 28px Fraunces,Georgia,serif;${(now??0)<0?'color:var(--bad)':''}" class="num">${now===null?'—':eur(now)}</p>
   ${ks.length>1?`<p class="note" style="margin:2px 0 8px">Da ${mLabel(ks[0]).toLowerCase()}: <b class="num" style="color:${vals[vals.length-1]>=first?'var(--good)':'var(--bad)'}">${eurS(vals[vals.length-1]-first)}</b></p><div class="chart" role="img" aria-label="Patrimonio mese per mese" style="height:110px;grid-template-columns:repeat(${ks.length},minmax(0,1fr))">${ks.map(k=>`<div class="col"><div class="bars"><div class="be" style="height:${Math.max(2,(nw[k]-mn)/(mx-mn)*100).toFixed(1)}%"></div></div><div class="ml">${mLabel(k,true).slice(0,3)}</div></div>`).join('')}</div>`:'<p class="note">Il grafico si riempie mese dopo mese: ogni mese salvo una fotografia del patrimonio.</p>'}`,false)}
function detrPanel(){const y=S.ym.slice(0,4),set=new Set(S.settings.detr||[]);const list=[...S.tx.values()].filter(t=>set.has(t.id)&&t.date.slice(0,4)===y).sort((a,b)=>a.date.localeCompare(b.date));
  const tot=list.reduce((s,t)=>s+t.amount,0);
  return fold('cons-730',`Detraibili ${y} <small class="num">${eur0(tot)}</small>`,`<p style="margin:0;font:600 24px Fraunces,Georgia,serif" class="num">${eur(tot)}</p>
   <p class="note">${list.length?list.length+' '+plur(list.length,'spesa segnata','spese segnate')+'. Conserva scontrini e fatture: servono al CAF o al commercialista.':'Quando registri una spesa medica, sportiva dei figli, veterinaria o simile, spunta "Detraibile (730)" nei dettagli.'}</p>
   ${list.length?`<button class="btn sm" data-act="showdetr">Vedi l'elenco</button>`:''}`,false)}

/* collegamento di ogni consiglio: specifico quando c'è (categoria, conto), altrimenti la scheda dove si agisce */
const ADV_LINKS=[[/Mancano le entrate|abbonamenti/i,{go:'xric'}],[/Spese evitabili/,{mov:{avoid:true,per:'d90',label:'spese evitabili · 90 giorni'}}],
  [/^Accantonamento|spese annuali/,{go:'piano',sec:'pfondi'}],[/rata non copre|^Rate |costa il .*l'anno$|^Accelera/,{go:'piano',sec:'pdebiti2'}],
  [/negativo/,{go:'oggi'}],[/Liquidità|liquidità/,{go:'xconti'}],[/Rivaluta|senza incassi|vale il tuo tempo|stima delle tasse/,{go:'opportunita'}],
  [/[Ff]ondo emergenza/,{go:'piano',sec:'pemer'}],[/Obiettiv|Dai un nome|^Risparmi /,{go:'piano',sec:'pobi'}],[/tetto|Spendi più|discrezionale|essenziali/,{go:'piano',sec:'ptetti'}],[/Mensilità/,{go:'piano'}]];
const ADV_LBL={piano:'Apri il Piano',pfondi:'Apri la quota',pdebiti2:'Apri i debiti',pemer:'Apri il fondo',pobi:'Apri gli obiettivi',ptetti:'Apri i tetti',xric:'Voci ricorrenti',xconti:'Apri i conti',oggi:'Apri il Riepilogo',opportunita:'Apri l\'opportunità'};
function advLink(x){const l=x.link||(ADV_LINKS.find(([re])=>re.test(String(x.title).replace(/<[^>]+>/g,'')))||[])[1];if(!l)return '';
  return `<button class="btn sm advgo"${lnkA(l)}>${l.mov?'Vedi i movimenti':ADV_LBL[l.sec]||ADV_LBL[l.go]||'Apri'}</button>`}
/* ================= inserimento rapido ================= */
let E=null,F=null;
function usage(){const n={};for(const t of S.tx.values())n[t.cat]=(n[t.cat]||0)+1;return n}
function openEntry(t,preset){
  if(t&&isGiro(t)){const p=giroPair(t),o=p.find(x=>x.type==='exp'),i=p.find(x=>x.type==='inc');
    E={mode:'edit',id:gidOf(t)||t.id,type:'giro',buf:toIn(t.amount).replace(/,00$/,''),cat:null,acc:o?.acc||S.settings.accounts[0]?.id,to:i?.acc||S.settings.accounts[1]?.id,date:t.date,note:t.note||'',avoid:false,ts:t.ts,prevRows:p,more:false,pad:false}}
  else if(t)E={mode:'edit',id:t.id,type:t.type,buf:toIn(t.amount).replace(/,00$/,''),cat:t.cat,acc:t.acc,date:t.date,note:t.note||'',avoid:!!t.avoid,detr:(S.settings.detr||[]).includes(t.id),rec:t.rec,ts:t.ts,prev:t,prevRows:[t],more:false,pad:false};
  else{const lastAcc=ls.get('lastAcc');E={mode:'new',type:'exp',buf:'',cat:null,acc:S.settings.accounts.some(a=>a.id===lastAcc)?lastAcc:S.settings.accounts[0]?.id,date:S.ym===curYm()?todayStr():S.ym+'-01',note:'',avoid:false,more:false,pad:true,prevRows:[]};E.to=S.settings.accounts.find(a=>a.id!==E.acc)?.id;if(preset){Object.assign(E,preset);if(E.buf&&preset.pad===undefined)E.pad=false}}
  F=null;drawEntry();ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open')}
function fmtBuf(b){if(!b)return '0';let [i,d]=b.split(',');i=grp(Number(i||0));return d!==undefined?i+','+d:i}
function drawEntry(){const u=usage();const list=cats(E.type).filter(c=>!isOppCatHidden(c)||c.id===E.cat).slice().sort((a,b)=>(u[b.id]||0)-(u[a.id]||0));const G=E.type==='giro';
  const accChips=(sel,ev)=>`<div class="chips">${S.settings.accounts.map(a=>`<button class="chip ${sel===a.id?'on':''}" data-e="${ev}" data-v="${a.id}">${esc(a.name)}</button>`).join('')}</div>`;
  const sumLine=G?`Giroconto · <b>${esc(accName(E.acc))}</b> → <b>${esc(accName(E.to))}</b> · ${esc(dLabel(E.date).toLowerCase())}`:`${E.type==='inc'?'Entrata':'Uscita'} · ${E.cat?`<b>${esc(catById(E.cat).name)}</b>`:'<i>scegli la categoria</i>'} · ${esc(accName(E.acc))} · ${esc(dLabel(E.date).toLowerCase())}${E.note?' · '+esc(E.note):''}`;
  {const om=sheet.querySelector('.e-mid');if(om&&sheet.classList.contains('entry'))E.midY=om.scrollTop;else E.midY=0;E.qx=document.getElementById('qaccs')?.scrollLeft||0}
  sheet.classList.add('entry');
  sheet.innerHTML=`<div class="e-top"><div class="shead"><div class="seg"><button class="${E.type==='exp'?'on':''}" data-e="type" data-v="exp">Uscita</button><button class="${E.type==='inc'?'on':''}" data-e="type" data-v="inc">Entrata</button><button class="${G?'on':''}" data-e="type" data-v="giro">Giroconto</button></div>
    <button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
  <button class="amount num ${E.buf?'':'ph'}${E.pad?'':' tap'}" id="amt" data-e="pad" aria-live="polite" aria-label="Importo${E.pad?'':': tocca per modificarlo'}">€ ${fmtBuf(E.buf)}</button><p class="e-sum">${sumLine}${E.pad?'':' · <span class="mut">tocca l\'importo per cambiarlo</span>'}</p></div>
  <div class="e-mid">${E.mode==='new'&&E.type==='exp'&&!E.cat?quickHtml():''}
  ${G?`<p class="note" style="margin:0">Da</p>${accChips(E.acc,'acc')}<p class="note" style="margin:0">A</p>${accChips(E.to,'to')}<p class="note" style="margin:0">Es. prelievo al bancomat (Conto → Contanti), ricarica della prepagata, versamento sul conto risparmio. Non conta come spesa.</p>`:`<div class="chips">${list.map(c=>`<button class="chip ${E.cat===c.id?'on':''}" data-e="cat" data-v="${c.id}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</button>`).join('')}</div>`}
  <button class="more" data-e="more"><span>${G?'':esc(accName(E.acc))+' · '}${dLabel(E.date)}${E.note?' · '+esc(E.note):''}${E.avoid?' · evitabile':''}</span><span>${E.more?'▴':'▾'}</span></button>
  <div class="extra ${E.more?'open':''}">${G?'':accChips(E.acc,'acc')}
   <div class="grid2"><label class="field">Data<input type="date" id="edate" value="${E.date}" max="${todayStr()}"></label><label class="field">Nota<input id="enote" maxlength="60" value="${esc(E.note)}" placeholder="es. Esselunga"></label></div>
   ${E.type==='exp'?`<label class="check"><input type="checkbox" id="eavoid" ${E.avoid?'checked':''}>Spesa evitabile (potevo farne a meno)</label><label class="check"><input type="checkbox" id="edetr" ${E.detr?'checked':''}>Detraibile (730): mediche, sportive dei figli, veterinarie…</label>`:''}</div>
  ${balHint()}</div>
  <div class="e-bot">${E.pad?`<div class="pad">${['1','2','3','4','5','6','7','8','9',',','0','⌫'].map(k=>`<button data-k="${k}" aria-label="${k==='⌫'?'Cancella':k}">${k}</button>`).join('')}</div>`:''}
  <div class="e-act">${E.mode==='edit'?'<button class="btn del" data-e="del">Elimina</button>':''}<button class="save" data-e="save">${E.mode==='edit'?'Salva modifiche':'Registra'}</button></div></div>`;
  const mid=sheet.querySelector('.e-mid');if(mid&&E.midY)mid.scrollTop=E.midY;const qa=document.getElementById('qaccs');if(qa&&E.qx)qa.scrollLeft=E.qx}
function balHint(){if(!E)return '';const G=E.type==='giro',amt=parseEur(E.buf)||0,ts=E.mode==='edit'?(E.ts||0):Date.now()+1;
  const legs=G?[[E.acc,-1],[E.to,1]]:[[E.acc,E.type==='inc'?1:-1]];const out=[];
  for(const [id,sg] of legs){const a=accById(id);if(!a||!a.since)continue;
    const prev=(E.prevRows||[]).filter(p=>p.acc===id&&counts(a,p.date,p.ts,p.id)).reduce((x,p)=>x+(p.type==='inc'?p.amount:-p.amount),0);
    if(!counts(a,E.date,ts,G?null:E.prev&&E.prev.id)){out.push(`<b>${esc(a.name)}</b>: il saldo non cambia${prev?' (e perde il movimento precedente)':''}. La data è precedente all'allineamento ${esc(alDay(a))}, che lo include già.`);continue}
    const b=balanceOf(a);if(b===null)continue;out.push(`<b>${esc(a.name)}</b>: ${eur(b)} → <b>${eur(b-prev+sg*amt)}</b>`)}
  return out.length?`<p class="note balhint" id="balhint" style="margin:0">${out.join('<br>')}</p>`:''}
function key(k){let b=E.buf;if(k==='⌫')b=b.slice(0,-1);else if(k===','){if(!b.includes(','))b=(b||'0')+','}
  else{const [i,d]=b.split(',');if(d!==undefined){if(d.length>=2)return}else if((i||'').length>=7)return;b=b==='0'?k:b+k}
  E.buf=b;const el=document.getElementById('amt');el.textContent='€ '+fmtBuf(b);el.classList.toggle('ph',!b);refreshHint()}
function refreshHint(){const h=document.getElementById('balhint'),n=balHint();if(h)h.outerHTML=n||'';else if(n)document.querySelector('#sheet .e-mid')?.insertAdjacentHTML('beforeend',n)}
function keepExtra(){const ne=document.getElementById('enote'),de=document.getElementById('edate'),ae=document.getElementById('eavoid'),dt=document.getElementById('edetr');if(ne)E.note=ne.value;if(de&&de.value)E.date=de.value;if(ae)E.avoid=ae.checked;if(dt)E.detr=dt.checked}
/* scorciatoie: spese ripetute negli ultimi 90 giorni. Ognuna porta il conto su cui verrà registrata:
   quello scelto (acc) oppure quello abituale. Un conto cancellato non si propone: si usa l'ultimo conto usato. */
function quickList(acc){const since=addDays(todayStr(),-90),m={};
  for(const t of S.tx.values()){if(t.type!=='exp'||isGiro(t)||t.rec||t.date<since||catById(t.cat).fund||catById(t.cat).debt)continue;
    const a=acc||(accById(t.acc)?t.acc:E_defaultAcc()),k=[t.cat,a,t.amount,quickName(t).toLowerCase()].join('|');(m[k]=m[k]||{t,acc:a,n:0}).n++}
  return Object.values(m).filter(x=>x.n>=2).sort((a,b)=>b.n-a.n||b.t.ts-a.t.ts).slice(0,3)}
const quickName=t=>(t.note||'').trim()||catById(t.cat).name;
function quickHtml(){const q=E.ql=quickList(E.accSel?E.acc:null),A=S.settings.accounts;if(!q.length)return '';
  const acc=(id,l)=>`<button class="chip ${(E.accSel?E.acc:'')===id?'on':''}" data-e="qacc" data-v="${id}" aria-pressed="${(E.accSel?E.acc:'')===id}">${esc(l)}</button>`;
  return `<div class="quick"><span class="note" style="margin:0">Un tocco e registri${A.length>1?', pagando con:':':'}</span>${A.length>1?`<div class="chips scroll" id="qaccs">${acc('','Abituale')}${A.map(a=>acc(a.id,a.name)).join('')}</div>`:''}
   ${q.map((x,i)=>`<button class="qk" data-e="quick" data-v="${i}"><span class="dot" style="background:${catById(x.t.cat).color}"></span><span class="qt"><span>${esc(quickName(x.t))}</span><small>${esc(accName(x.acc))}</small></span><b class="num">${eur(x.t.amount)}</b></button>`).join('')}</div>`}
function quickSave(x){if(!x)return;const q=x.t,t={id:nid(),date:todayStr(),amount:q.amount,type:'exp',cat:q.cat,acc:x.acc,note:q.note||'',avoid:!!q.avoid,rec:null,ts:Date.now()};closeSheet();saveRows([t],[]).then(ok=>{if(ok)toast('Registrata: '+eur(t.amount)+' · '+quickName(t)+' · '+accName(t.acc),()=>saveRows([],[t]))})}
/* un foglio chiuso non resta nella pagina: può contenere importi, frasi o codici */
function closeSheet(){sheet.innerHTML='';S.bioPending=null;S.newToken=null;sheet.classList.remove('entry');ov.classList.remove('open');document.body.style.overflow='';document.body.classList.remove('sheet-open');E=null;F=null}
async function saveRows(rows,prevRows){const keep=new Set(rows.map(r=>r.id));const stale=(prevRows||[]).filter(p=>!keep.has(p.id));
  for(const p of prevRows||[])S.tx.delete(p.id);for(const r of rows)S.tx.set(r.id,r);reindex();draw();
  const undo=()=>{for(const r of rows)S.tx.delete(r.id);for(const p of prevRows||[])S.tx.set(p.id,p);reindex();draw()};
  try{const r=await writeRecs(rows.map(recOf),stale.map(p=>p.id));if(r==='queued')offlineNote()}
  catch(error){undo();dbFail(error,'movimento');return false}
  return true}
function offlineNote(){S.offline=true;draw();clearTimeout(noteT);noteT=setTimeout(()=>toast('Salvato sul telefono: lo invio appena torna la connessione'),50)}
function saveEntry(){keepExtra();const amount=parseEur(E.buf);
  if(!amount){toast('Inserisci un importo');return}
  if(E.date>todayStr()){toast('La data non può essere nel futuro');return}
  const prevRows=E.prevRows||[],mode=E.mode;
  if(E.type==='giro'){if(!E.acc||!E.to||E.acc===E.to){toast('Scegli due conti diversi');return}
    const gid=mode==='edit'&&prevRows.length&&gidOf(prevRows[0])?gidOf(prevRows[0]):nid(),ts=mode==='edit'?(E.ts||Date.now()):Date.now(),note=E.note.trim();
    const rows=[{id:'g-'+gid+'-o',date:E.date,amount,type:'exp',cat:GIRO,acc:E.acc,note,avoid:false,rec:null,ts},{id:'g-'+gid+'-i',date:E.date,amount,type:'inc',cat:GIRO,acc:E.to,note,avoid:false,rec:null,ts}];
    const msg='Giroconto '+eur(amount)+': '+accName(E.acc)+' → '+accName(E.to);closeSheet();saveRows(rows,prevRows).then(ok=>{if(ok)toast(msg)});return}
  if(!E.cat){toast('Scegli una categoria');return}
  const prev=E.prev&&!isGiro(E.prev)?E.prev:null;
  const t={id:prev?prev.id:nid(),date:E.date,amount,type:E.type,cat:E.cat,acc:E.acc,note:E.note.trim(),avoid:E.type==='exp'&&E.avoid,rec:E.rec||null,ts:mode==='edit'?(E.ts||Date.now()):Date.now()};
  if(prev&&prev.chk&&prev.amount===t.amount&&prev.date===t.date&&prev.acc===t.acc)t.chk=prev.chk; // la verifica resta solo se il movimento non cambia
  if(t.type==='exp'&&t.note&&!t.rec)learnCat(t.note,t.cat);
  const E_detr=E.detr,E_dl=E.type==='exp'&&mode!=='edit'?E.dl:null;ls.set('lastAcc',E.acc);closeSheet();
  const c=catById(t.cat),ym=t.date.slice(0,7);let msg=(mode==='edit'?'Modificata: ':'Registrata: ')+eur(amount)+' · '+c.name;
  if(t.type==='exp'&&c.budget&&!c.fund&&!c.debt&&ym===curYm()){const sp=(stats(ym).byCat[c.id]||0)-(prev&&prev.cat===c.id&&prev.date.slice(0,7)===ym?prev.amount:0)+amount;if(sp>=c.budget)msg+=' — tetto superato';else if(sp>=c.budget*.8)msg+=' — '+pct(sp,c.budget)+'% del tetto'}
  {const ac=accById(t.acc);if(ac&&ac.since&&!counts(ac,t.date,t.ts,t.id))msg+=' · saldo di '+ac.name+' invariato: data precedente all\'allineamento'}
  const wasDetr=(S.settings.detr||[]).includes(t.id),wantDetr=t.type==='exp'&&!!E_detr;
  saveRows([t],prevRows).then(ok=>{if(!ok)return;if(E_dl){const nx=dlClose(E_dl);msg+=nx?' · prossima scadenza '+shortDate(nx):' · scadenza chiusa'}toast(msg);if(S.payQ&&S.payQ.length&&mode!=='edit')setTimeout(()=>openPay(S.payQ.shift()),700);if(wasDetr!==wantDetr)mutateSettings(st=>{st.detr=(st.detr||[]).filter(x=>x!==t.id);if(wantDetr)st.detr.push(t.id)})})}
function delEntry(){const rows=E.prevRows||[];closeSheet();if(!rows.length)return;
  const same=rows.filter(t=>{const a=accById(t.acc);return a&&a.since&&!counts(a,t.date,t.ts,t.id)}).map(t=>accName(t.acc));
  saveRows([],rows).then(ok=>{if(ok)toast((rows.length>1?'Giroconto eliminato':'Movimento eliminato')+(same.length?' · il saldo di '+same.join(' e ')+' non cambia: era già incluso nell\'allineamento':''),()=>saveRows(rows,[]))})}

/* ================= moduli ================= */
const fld=(id,label,attrs)=>`<label class="field">${label}<input id="${id}" ${attrs}></label>`;
const v=id=>document.getElementById(id)?.value??'';
function openForm(k,id,pre){if(AF[k])return openAF(k,id,pre||{});const s=S.settings;F={k,id,pre:pre||{}};E=null;let h='',title='',canDel=!!id;
  if(k==='opp'){const o=oppById(id)||{name:'',why:'',target:0,review:'',steps:[]};title=id?'Modifica opportunità':'Nuova opportunità';
    h=fld('f1','Nome',`value="${esc(o.name)}" maxlength="50" placeholder="es. Gestionale per piccole associazioni"`)+fld('f2','In breve: cosa e perché',`value="${esc(o.why||'')}" maxlength="140"`)
     +`<div class="grid2">${fld('f3','Obiettivo netto al mese (€)',`inputmode="decimal" value="${toIn(o.target)}" placeholder="es. 400,00"`)}${fld('f4','Rivaluta entro il',`type="date" value="${o.review||''}"`)}</div>`
     +fld('f6','Tasse e contributi stimati (% sugli incassi)',`inputmode="decimal" value="${o.tax||''}" placeholder="es. 25"`)+'<p class="note" style="margin:-4px 0 0">Con il regime forfettario i costi non si deducono: imposta e contributi si calcolano sugli incassi. Spesso il totale va dal 20% al 35%. [Stima: verifica con il commercialista]</p>'
     +`<label class="field">Passi (uno per riga)<textarea id="f5" rows="5" style="border-radius:14px;border:1px solid var(--line);background:var(--soft);padding:10px 14px;font:inherit;color:var(--ink);width:100%">${esc((o.steps||[]).map(x=>x.t).join('\n'))}</textarea></label>`
     +'<p class="note" style="margin:-4px 0 0">Consiglio: la prima scadenza a 30–60 giorni, per decidere presto se continuare.</p>'}
  else if(k==='opph'){const o=oppById(id);title='Ore su "'+esc(o.name)+'"';canDel=false;
    h=`<div class="grid2">${fld('f1','Ore (es. 1,5 o 1:30)','inputmode="decimal" placeholder="1,5"')}${fld('f2','Data',`type="date" value="${todayStr()}" max="${todayStr()}"`)}</div>`+fld('f3','Cosa hai fatto (facoltativo)','maxlength="80"')
     +`${(o.hours||[]).length?`<p class="note" style="margin:4px 0 0">Ultime registrazioni</p>${o.hours.slice(-5).reverse().map((x,i)=>`<div class="row"><div class="nm"><span>${esc(dLabel(x.d))}${x.n?' · '+esc(x.n):''}</span></div><div class="vl"><span class="num">${fmtH(x.m)}</span> <button class="btn sm del" style="min-height:30px;padding:2px 8px" data-e="delh" data-v="${o.hours.length-1-i}">×</button></div></div>`).join('')}`:''}`}
  else if(k==='vpass'){title='Cambia frase segreta';canDel=false;h=fld('f1','Frase attuale','type="password" autocomplete="off"')+fld('f2','Nuova frase (almeno 14 caratteri)','type="password" autocomplete="off"')+fld('f3','Ripeti la nuova frase','type="password" autocomplete="off"')+'<p class="note">I dati non vengono ricifrati: cambia solo la chiave che li protegge. Scrivi la nuova frase su carta.</p>'}
  else if(k==='bio'){title='Attiva Face ID';canDel=false;h=fld('f1','Frase segreta','type="password" autocomplete="off"')+'<p class="note">Dopo aver confermato, iPhone ti chiederà Face ID per creare una chiave d\'accesso "Atlas". Serve iOS 18 o successivo.</p><div id="bioconf"></div>'}
  else if(k==='vcode'){title='Nuovo codice di recupero';canDel=false;h=fld('f1','Frase segreta','type="password" autocomplete="off"')+'<div id="vcodeout"></div><p class="note">Il vecchio codice smetterà di funzionare.</p>'}
  else if(k==='opprate'){title='Il valore del tuo tempo';canDel=false;h=fld('f1','Euro per ora',`inputmode="decimal" value="${toIn(s.oppRate)}"`)}
  const accOpts=(sel,emptyLabel)=>`<option value="">${emptyLabel}</option>`+s.accounts.map(a=>`<option value="${a.id}" ${sel===a.id?'selected':''}>${esc(a.name)} · ${esc(KINDS[kindOf(a)])}</option>`).join('');
  if(k==='dl'){const x=(s.deadlines||[]).find(y=>y.id===id)||{name:F.pre.name||'',date:F.pre.date||addDays(todayStr(),30),amount:F.pre.amount||0,repeat:F.pre.repeat||'none',cat:F.pre.cat||''};title=id?'Modifica scadenza':'Nuova scadenza';
    h=fld('f1','Cosa scade',`value="${esc(x.name)}" maxlength="40" placeholder="es. Bollo auto"`)+`<div class="grid2">${fld('f2','Data',`type="date" value="${x.date}"`)}${fld('f3','Importo (€, facoltativo)',`inputmode="decimal" value="${toIn(x.amount)}"`)}</div>`
     +`<div class="grid2"><label class="field">Si ripete<select id="f4">${[['none','No'],['monthly','Ogni mese'],['yearly','Ogni anno']].map(([k2,l])=>`<option value="${k2}" ${x.repeat===k2?'selected':''}>${l}</option>`).join('')}</select></label><label class="field">Categoria del pagamento<select id="f5"><option value="">Scegli dopo</option>${cats('exp').filter(c=>!c.debt).map(c=>`<option value="${c.id}" ${x.cat===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label></div>`
     +'<p class="note" style="margin:-4px 0 0">Il briefing te la ricorda 7 giorni prima. Con "Aggiungi al calendario" arriva anche la notifica il giorno prima.</p>'}
  if(k==='fund'){const f=s.funds.find(x=>x.id===id)||{name:'',annual:0,due:Number(curYm().slice(5)),initial:0};title=id?'Modifica accantonamento':'Nuovo accantonamento';
    h=fld('f1','Per cosa',`value="${esc(f.name)}" maxlength="30" placeholder="es. Assicurazione auto"`)+`<div class="grid2">${fld('f2','Costo annuale (€)',`inputmode="decimal" value="${toIn(f.annual)}"`)}<label class="field">Mese di pagamento<select id="f3">${MONTHS.map((m,i)=>`<option value="${i+1}" ${f.due===i+1?'selected':''}>${cap(m)}</option>`).join('')}</select></label></div>`
     +fld('f4','Già messo da parte oggi (€)',`inputmode="decimal" value="${id?'':toIn(f.initial)}" placeholder="${id?'lascia vuoto per non cambiare':'0,00'}"`)
     +'<p class="note" style="margin:-4px 0 0">Ogni mese l\'app riserva 1/12 del costo. Quando paghi, usa "Registra il pagamento": la spesa esce dall\'accantonamento e non dal budget del mese.</p>'}
  else if(k==='debt'){const d=s.debts.find(x=>x.id===id)||{name:'',balance:0,rate:0,payment:0};const cur=id?debtState(d).bal:null;title=id?'Modifica debito':'Nuovo debito';
    h=fld('f1','Nome',`value="${esc(d.name)}" maxlength="30" placeholder="es. Finanziamento auto"`)+`<div class="grid2">${fld('f2','Debito residuo oggi (€)',`inputmode="decimal" value="${cur!==null?toIn(cur):''}"`)}${fld('f3','Tasso annuo (TAEG %)',`inputmode="decimal" value="${d.rate?(d.rate/100).toString().replace('.',','):''}" placeholder="es. 7,5"`)}</div>`
     +fld('f4','Rata mensile (€)',`inputmode="decimal" value="${toIn(d.payment)}"`)+'<p class="note" style="margin:-4px 0 0">Trovi residuo e TAEG nell\'app della banca o nel piano di ammortamento. Registra le rate con "+ Rata" (o come voce ricorrente nella categoria del debito).</p>'}
  else if(k==='emer'){title='Fondo emergenza';canDel=false;
    h=`<label class="field">Collega a un conto<select id="f2">${accOpts(s.emergencyAcc||'','Nessuno: inserisco l\'importo a mano')}</select></label>`+fld('f1','Importo a mano (€)',`inputmode="decimal" value="${toIn(s.emergency)}"`)+'<p class="note" style="margin:-4px 0 0">Con un conto collegato (meglio di tipo "Conto risparmio") il fondo segue il saldo da solo.</p>'}
  if(k==='goal'){const g=s.goals.find(x=>x.id===id)||{name:'',target:0,saved:0,deadline:'',acc:''};title=id?'Modifica obiettivo':'Nuovo obiettivo';
    h=fld('f1','Nome',`value="${esc(g.name)}" maxlength="40" placeholder="es. Vacanza estate"`)+`<div class="grid2">${fld('f2','Cifra da raggiungere (€)',`inputmode="decimal" value="${toIn(g.target)}"`)}${fld('f3','Già da parte (€, se non collegato)',`inputmode="decimal" value="${toIn(g.saved)}"`)}</div>`+fld('f4','Entro (mese)',`type="month" value="${g.deadline}" min="${curYm()}"`)
     +`<label class="field">Collega a un conto<select id="f5">${accOpts(g.acc||'','Nessuno: aggiorno a mano')}</select></label><p class="note" style="margin:-4px 0 0">Collegato, l'obiettivo segue il saldo del conto e "+ Versa" diventa un giroconto.</p>`}
  else if(k==='contrib'){const g=s.goals.find(x=>x.id===id);title='Versa su "'+esc(g.name)+'"';canDel=false;h=fld('f1','Importo (€)','inputmode="decimal" placeholder="0,00"')+'<p class="note">Registra i soldi che sposti davvero sul conto risparmio.</p>'}
  else if(k==='rec'){const r=s.recurring.find(x=>x.id===id)||{desc:'',amount:0,cat:'',acc:s.accounts[0]?.id,day:1};title=id?'Modifica voce ricorrente':'Nuova voce ricorrente';
    const opt=t=>cats(t).map(c=>`<option value="${c.id}" ${r.cat===c.id?'selected':''}>${esc(c.name)}</option>`).join('');
    h=fld('f1','Descrizione',`value="${esc(r.desc)}" maxlength="40" placeholder="es. Affitto, Netflix, Stipendio"`)+`<div class="grid2">${fld('f2','Importo mensile (€)',`inputmode="decimal" value="${toIn(r.amount)}"`)}${fld('f3','Giorno del mese',`type="number" min="1" max="31" inputmode="numeric" value="${r.day}"`)}</div>
     <div class="grid2"><label class="field">Categoria<select id="f4"><optgroup label="Uscite">${opt('exp')}</optgroup><optgroup label="Entrate">${opt('inc')}</optgroup></select></label><label class="field">Conto<select id="f5">${s.accounts.map(a=>`<option value="${a.id}" ${r.acc===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label></div>`
     +(id?'':'<label class="check"><input type="checkbox" id="f6" checked>Registra già questo mese, se il giorno è passato</label>')}
  else if(k==='acc'){const a=s.accounts.find(x=>x.id===id)||{name:'',kind:'conto',incl:true};const b=balanceOf(a);title=id?'Conto: '+esc(a.name):'Nuovo conto';
    h=fld('f1','Nome',`value="${esc(a.name)}" maxlength="24" placeholder="es. Conto principale"`)
     +`<label class="field">Tipo<select id="f2">${Object.entries(KINDS).map(([k2,l])=>`<option value="${k2}" ${kindOf(a)===k2?'selected':''}>${l}</option>`).join('')}</select></label>`
     +fld('f3','Saldo reale adesso (€)',`inputmode="text" autocomplete="off" placeholder="${b===null?'es. 1.250,40':toIn(Math.abs(b))}" value="${b===null?'':(b<0?'-':'')+toIn(Math.abs(b))}"`)
     +`<p class="note" style="margin:-4px 0 0">${b===null?'Copialo dall\'app della banca. Per la carta di credito usa un valore negativo (es. -320,00) se hai speso.':'Modificalo solo se non coincide con la banca: l\'app riparte da questo valore e conta solo i movimenti successivi.'}</p>`
     +accPendHtml(a)
     +`<label class="check"><input type="checkbox" id="f4" ${a.incl!==false?'checked':''}>Includi nel totale dei saldi</label>`
     +`<div id="ccbox" ${kindOf(a)==='credito'?'':'hidden'}><p class="grp-l">Carta di credito</p>
        <label class="field">Addebitata sul conto<select id="f5"><option value="">Scegli…</option>${s.accounts.filter(x=>x.id!==a.id&&kindOf(x)!=='credito').map(x=>`<option value="${x.id}" ${a.payFrom===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
        <div class="grid2">${fld('f6','Giorno di addebito',`inputmode="numeric" value="${a.payDay||15}"`)}${fld('f7','Chiusura (0 = fine mese)',`inputmode="numeric" value="${a.closeDay||0}"`)}</div>
        ${fld('f8','Plafond mensile (€, facoltativo)',`inputmode="decimal" value="${a.limit?toIn(a.limit):''}"`)}
        <p class="note" style="margin:0">Le spese con la carta contano nel budget del mese in cui le fai. Il giorno dell'addebito Atlas registra da solo un giroconto dal conto collegato per tutto il dovuto alla chiusura, quindi il conto scende solo quel giorno.</p></div>`}
  else if(k==='cat'){const c=s.cats.find(x=>x.id===id)||{name:'',type:'exp',need:false};title=id?'Modifica categoria':'Nuova categoria';
    h=fld('f1','Nome',`value="${esc(c.name)}" maxlength="24"`)+(id?'':'<label class="field">Tipo<select id="f2"><option value="exp">Uscita</option><option value="inc">Entrata</option></select></label>')
     +(c.type==='exp'?`<label class="check"><input type="checkbox" id="f3" ${c.need?'checked':''}>Spesa essenziale (non rinunciabile: casa, cibo, salute…)</label>`:'')}
  sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">${title}</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>${h}
   <div class="btns" style="justify-content:space-between">${canDel?'<button class="btn del" data-e="fdel">Elimina</button>':'<span></span>'}<button class="btn pri" data-e="fsave">Salva</button></div>`;
  ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open')}
async function saveForm(){if(AF[F.k])return AF[F.k].save(F);const {k,id}=F;
  if(k==='opp'){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const why=v('f2').trim(),target=parseEur(v('f3'))||0,review=v('f4');
    const lines=v('f5').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,20);const txIn=Number(String(v('f6')).replace(',','.')),taxVal=isFinite(txIn)&&txIn>0&&txIn<90?Math.round(txIn*10)/10:0;
    mutateSettings(st=>{let o=st.opps.find(x=>x.id===id);
      if(!o){const nidv=nid();o={id:nidv,status:'proposta',hours:[],steps:[],created:todayStr(),incCat:'opp-'+nidv,expCat:'oppc-'+nidv};st.opps.push(o);
        st.cats.push({id:o.incCat,name:name.slice(0,24),type:'inc',budget:0,color:COLORS[st.cats.length%12],opp:o.id},{id:o.expCat,name:(name.slice(0,16)+' · costi'),type:'exp',budget:0,need:false,color:COLORS[(st.cats.length+1)%12],opp:o.id})}
      o.name=name;o.why=why;o.target=isNaN(target)?0:target;o.review=review;o.tax=taxVal;
      o.steps=lines.map(t=>{const old=(o.steps||[]).find(x=>x.t===t);return old||{id:nid(),t,done:false}});
      const ci=st.cats.find(c=>c.id===o.incCat);if(ci)ci.name=name.slice(0,24);const ce=st.cats.find(c=>c.id===o.expCat);if(ce)ce.name=name.slice(0,16)+' · costi'});
    closeSheet();return}
  if(k==='opph'){const m=parseHours(v('f1'));if(isNaN(m)||m>24*60){toast('Ore non valide: usa es. 1,5 o 1:30');return}const d=v('f2')||todayStr(),n=v('f3').trim();
    mutateSettings(st=>{const o=st.opps.find(x=>x.id===id);(o.hours=o.hours||[]).push({d,m,n})});closeSheet();toast('Registrate '+fmtH(m));return}
  if(k==='vpass'){const o=v('f1'),n1=v('f2'),n2=v('f3');if(!Vault.passOk(n1)){toast('Troppo debole: meglio 4-5 parole a caso');return}if(n1.trim()!==n2.trim()){toast('Le due frasi non coincidono');return}
    let nk;try{nk=await Vault.rewrap(S.keys,'pass',o,n1)}catch(e){toast('Frase attuale non corretta');return}
    const {error}=await sb.from('vault_keys').update({salt:nk.salt,iter:nk.iter,wrapped:nk.wrapped,updated_at:new Date().toISOString()}).eq('user_id',S.uid);if(error){dbFail(error,'frase');return}
    S.keys=nk;storeKeys(nk);closeSheet();ls.set('atlas.lastPass',todayStr());logEvent('frase');toast('Frase segreta cambiata');return}
  if(k==='bio'){const sv=document.querySelector('#sheet [data-e=fsave]');
    if(S.bioPending){try{const prf=await bioAssert(S.bioPending.id,S.bioPending.salt);if(!prf)throw new Error('Questo dispositivo non restituisce il segreto biometrico: Face ID non è disponibile per le web app.');await bioFinish(S.bioPending.id,S.bioPending.salt,S.bioPending.pass,prf);closeSheet();draw();toast('Face ID attivo')}catch(e){S.bioPending=null;toast(e.message&&e.name!=='NotAllowedError'?e.message:'Face ID annullato')}return}
    if(sv)sv.disabled=true;try{const r=await bioEnable(v('f1'));if(r==='confirm'){document.getElementById('bioconf').innerHTML='<p class="note"><b>Ultimo passo:</b> tocca "Conferma" per verificare Face ID una seconda volta.</p>';if(sv){sv.disabled=false;sv.textContent='Conferma'}return}
      closeSheet();draw();toast('Face ID attivo')}catch(e){if(sv)sv.disabled=false;toast(e.name==='NotAllowedError'?'Face ID annullato':e.name==='InvalidStateError'?'Esiste già una chiave Atlas: riprova':(e.message||'Face ID non disponibile'))}return}
  if(k==='vcode'){const out=document.getElementById('vcodeout');if(out&&out.dataset.done){closeSheet();return}let r;try{r=await Vault.newCode(S.keys,v('f1'))}catch(e){toast('Frase non corretta');return}
    if(!out.isConnected)return; /* foglio chiuso nel frattempo: il codice nuovo non si potrebbe leggere, resta valido il vecchio */
    const {error}=await sb.from('vault_keys').update({rsalt:r.keys.rsalt,riter:r.keys.riter,rwrapped:r.keys.rwrapped,updated_at:new Date().toISOString()}).eq('user_id',S.uid);if(error){dbFail(error,'codice');return}
    S.keys=r.keys;storeKeys(r.keys);out.dataset.done='1';logEvent('codice');if(!out.isConnected){toast('Foglio chiuso prima di mostrare il codice: generane un altro');return}out.innerHTML='<p class="note">Nuovo codice, scrivilo su carta:</p><div class="secret big">'+esc(r.code)+'</div>';const sv=document.querySelector('#sheet [data-e=fsave]');if(sv)sv.textContent='Fatto, l\'ho scritto';return}
  if(k==='opprate'){const r=parseEur(v('f1'));if(!r||isNaN(r)){toast('Valore non valido');return}mutateSettings(st=>{st.oppRate=r});closeSheet();return}
  if(k==='dl'){const name=v('f1').trim(),date=v('f2'),amount=parseEur(v('f3'))||0,repeat=v('f4')||'none',cat=v('f5')||null;
    if(!name||!/^\d{4}-\d{2}-\d{2}$/.test(date)){toast('Servono nome e data');return}const did=id||nid();
    mutateSettings(st=>{st.deadlines=st.deadlines||[];let x=st.deadlines.find(y=>y.id===did);if(!x){x={id:did};st.deadlines.push(x)}Object.assign(x,{name,date,amount:isNaN(amount)?0:amount,repeat,cat,area:F.pre.area||x.area||null})});closeSheet();return}
  if(k==='fund'){const name=v('f1').trim(),annual=parseEur(v('f2')),due=Number(v('f3'))||1,rawI=v('f4').trim(),init=parseEur(rawI);
    if(!name||!annual||isNaN(annual)){toast('Servono nome e costo annuale');return}if(rawI&&isNaN(init)){toast('Importo non valido');return}
    const gid=id||nid();
    mutateSettings(st=>{let f=st.funds.find(x=>x.id===gid);
      if(!f){f={id:gid,start:curYm(),initial:init||0,cat:'fund-'+gid};st.funds.push(f);st.cats.push({id:f.cat,name:('Accant. '+name).slice(0,24),type:'exp',budget:0,need:true,color:COLORS[st.cats.length%12],fund:gid})}
      f.name=name;f.annual=annual;f.due=due;if(id&&rawI)f.initial=init-(fundBal(f)-f.initial);const c=st.cats.find(x=>x.id===f.cat);if(c)c.name=('Accant. '+name).slice(0,24)});
    closeSheet();return}
  if(k==='debt'){const name=v('f1').trim(),bal=parseEur(v('f2')),rIn=Number(String(v('f3')).replace(',','.')),pay=parseEur(v('f4'));
    if(!name||isNaN(bal)||isNaN(pay)){toast('Servono nome, residuo e rata');return}if(!isFinite(rIn)||rIn<0||rIn>100){toast('Tasso non valido');return}
    const did=id||nid(),rate=Math.round(rIn*100);
    mutateSettings(st=>{let d=st.debts.find(x=>x.id===did);
      if(!d){d={id:did,cat:'debt-'+did};st.debts.push(d);st.cats.push({id:d.cat,name:('Rata '+name).slice(0,24),type:'exp',budget:0,need:true,color:COLORS[st.cats.length%12],debt:did})}
      d.name=name;d.balance=bal;d.asOf=todayStr();d.rate=rate;d.payment=pay;const c=st.cats.find(x=>x.id===d.cat);if(c)c.name=('Rata '+name).slice(0,24)});
    closeSheet();return}
  if(k==='goal'){const name=v('f1').trim(),target=parseEur(v('f2')),saved=parseEur(v('f3'))||0,deadline=v('f4'),gacc=v('f5')||null;
    if(!name||!target||isNaN(target)){toast('Servono nome e cifra');return}
    mutateSettings(s=>{const g={id:id||nid(),name,target,saved:isNaN(saved)?0:saved,deadline,acc:gacc};const i=s.goals.findIndex(x=>x.id===g.id);if(i>=0)s.goals[i]=g;else s.goals.push(g)})}
  else if(k==='contrib'){const a=parseEur(v('f1'));if(!a||isNaN(a)){toast('Inserisci un importo');return}mutateSettings(s=>{const g=s.goals.find(x=>x.id===id);if(g)g.saved+=a});toast('Versati '+eur(a))}
  else if(k==='emer'){const a=parseEur(v('f1')),acc=v('f2')||null;if(isNaN(a)){toast('Importo non valido');return}mutateSettings(s=>{s.emergency=a;s.emergencyAcc=acc})}
  else if(k==='rec'){const desc=v('f1').trim(),amount=parseEur(v('f2')),day=Math.min(31,Math.max(1,parseInt(v('f3'))||1)),cat=v('f4'),acc=v('f5');
    if(!desc||!amount||isNaN(amount)){toast('Servono descrizione e importo');return}
    const type=catById(cat).type,now=!id&&document.getElementById('f6')?.checked;
    closeSheet();await mutateSettings(s=>{const old=s.recurring.find(x=>x.id===id);const r={id:id||nid(),desc,amount,day,cat,acc,type,start:old?old.start:(now?curYm():addM(curYm(),1))};
      const i=s.recurring.findIndex(x=>x.id===r.id);if(i>=0)s.recurring[i]=r;else s.recurring.push(r)});
    runRecurring();return}
  else if(k==='acc'){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const kind=v('f2')||'conto',incl=!!document.getElementById('f4')?.checked,raw=v('f3').trim();
    let val=null;if(raw!==''){val=parseSigned(raw);if(isNaN(val)){toast('Saldo non valido: usa es. 1.250,40 o -320,00');return}}
    const cur=id?balanceOf(accById(id)):null,pendIds=[...document.querySelectorAll('[data-pend]')].filter(x=>!x.checked).map(x=>x.dataset.pend);
    let cc=null;if(kind==='credito'){const pd=Math.round(Number(v('f6'))),cd=Math.round(Number(v('f7'))||0),lim=v('f8').trim()?parseEur(v('f8')):0;
      if(!(pd>=1&&pd<=28)){toast('Giorno di addebito tra 1 e 28');return}if(!(cd>=0&&cd<=28)){toast('Chiusura tra 0 (fine mese) e 28');return}if(cd>0&&pd>cd){toast('Con una chiusura il '+cd+', l\'addebito deve cadere entro il '+cd+' del mese dopo');return}if(isNaN(lim)){toast('Plafond non valido');return}
      cc={payFrom:v('f5')||null,payDay:pd,closeDay:cd,limit:lim||0}}
    mutateSettings(s=>{let a=id?s.accounts.find(x=>x.id===id):null;if(!a){a={id:nid()};s.accounts.push(a)}a.name=name;a.kind=kind;a.incl=incl;if(cc)Object.assign(a,cc);
      if(val!==null&&val!==cur){a.log=(a.log||[]).concat({d:todayStr(),ts:Date.now(),from:cur,to:val}).slice(-24);a.initial=val;a.since=todayStr();a.sinceTs=Date.now();a.pend=pendIds}});
    if(val!==null&&val!==cur){const after=balanceOf(accById(id)||{});toast('Saldo di '+name+' impostato a '+eur(val)+(pendIds.length&&after!==null?' · con '+pendIds.length+' in attesa: '+eur(after):''))}}
  else if(k==='cat'){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const need=!!document.getElementById('f3')?.checked;
    mutateSettings(s=>{if(id){const c=s.cats.find(x=>x.id===id);c.name=name;if(c.type==='exp')c.need=need}else{const type=v('f2')||'exp';s.cats.push({id:nid(),name,type,budget:0,need:type==='exp'&&need,color:COLORS[s.cats.length%COLORS.length]})}})}
  closeSheet()}
function delForm(){if(AF[F.k])return delAF(F);const {k,id}=F;const s=S.settings;
  if(k==='opp'){const o=oppById(id);const used=[...S.tx.values()].some(t=>t.cat===o.incCat||t.cat===o.expCat);
    if(used){mutateSettings(st=>{st.opps.find(x=>x.id===id).status='archiviata'});closeSheet();toast('Ha già movimenti registrati: l\'ho archiviata invece di eliminarla');return}
    const before=clone(s);mutateSettings(st=>{st.opps=st.opps.filter(x=>x.id!==id);st.cats=st.cats.filter(c=>c.opp!==id)});closeSheet();
    toast('Opportunità eliminata',()=>mutateSettings(st=>{st.opps=before.opps;st.cats=before.cats}));return}
  if(k==='acc'&&s.accounts.length<2){toast('Serve almeno un conto');return}
  if(k==='cat'){const c=s.cats.find(x=>x.id===id);if(cats(c.type).length<2){toast('Serve almeno una categoria di questo tipo');return}}
  if(k==='dl'){const before=clone(s.deadlines||[]);mutateSettings(st=>{st.deadlines=(st.deadlines||[]).filter(x=>x.id!==id)});closeSheet();toast('Scadenza eliminata',()=>mutateSettings(st=>{st.deadlines=before}));return}
  if(k==='fund'||k==='debt'){const coll=k==='fund'?'funds':'debts',it=s[coll].find(x=>x.id===id);const used=[...S.tx.values()].some(t=>t.cat===it.cat);const before=clone(s);
    mutateSettings(st=>{st[coll]=st[coll].filter(x=>x.id!==id);if(!used)st.cats=st.cats.filter(c=>c.id!==it.cat)});closeSheet();
    toast(k==='fund'?'Accantonamento eliminato':'Debito eliminato',()=>mutateSettings(st=>{st[coll]=before[coll];st.cats=before.cats}));return}
  const key={goal:'goals',rec:'recurring',acc:'accounts',cat:'cats'}[k];const item=clone(s[key].find(x=>x.id===id));const idx=s[key].findIndex(x=>x.id===id);
  mutateSettings(st=>{st[key]=st[key].filter(x=>x.id!==id)});closeSheet();
  toast('Eliminato',()=>mutateSettings(st=>{if(!st[key].some(x=>x.id===id))st[key].splice(idx,0,item)}))}
async function openFactors(){E=null;F={k:'factors'};sheet.classList.remove('entry');sheet.innerHTML='<p>Carico…</p>';ov.classList.add('open');
  const {data}=await sb.auth.mfa.listFactors();const fs=(data?.totp||[]).filter(f=>f.status==='verified');if(!F||F.k!=='factors')return;
  sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Dispositivi 2FA</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
   ${fs.map(f=>`<div class="row"><div class="nm"><span>${esc(f.friendly_name||'Dispositivo')}</span></div><div class="vl">${fs.length>1?`<button class="btn sm del" data-e="unenroll" data-v="${f.id}">Rimuovi</button>`:'<small>unico</small>'}</div></div>`).join('')}
   <div id="enr"></div><button class="btn pri" data-e="addfactor">+ Aggiungi dispositivo</button>`}
async function addFactor(){const box=document.getElementById('enr');const {data,error}=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Dispositivo '+todayStr()+' '+nid().slice(-4)});
  if(error){toast(authErr(error));return}if(!F||!box.isConnected)return;F.enroll=data.id;
  box.innerHTML=`<img class="qr" src="${esc(data.totp.qr_code)}" alt="Codice QR"><div class="secret" style="margin:10px 0">${esc(data.totp.secret)}</div>${fld('fcode','Codice a 6 cifre dal nuovo dispositivo','inputmode="numeric" maxlength="6"')}<button class="btn pri" style="margin-top:10px" data-e="verifyfactor">Conferma</button>`}

/* ================= CSV ================= */
async function exportCsv(){toast('Preparo il file…');const all=[...S.tx.values()];
  all.sort((a,b)=>a.date.localeCompare(b.date));
  const safe=x=>/^[=+\-@\t\r]/.test(x)?"'"+x:x;
  const dset=new Set(S.settings.detr||[]);const rows=[['Data','Tipo','Categoria','Conto','Importo','Nota','Evitabile','Ricorrente','Detraibile']];
  for(const t of all)rows.push([t.date,isGiro(t)?(t.type==='inc'?'Giroconto entrata':'Giroconto uscita'):t.type==='inc'?'Entrata':'Uscita',safe(catById(t.cat).name),safe(accName(t.acc)),(t.type==='inc'?'':'-')+(t.amount/100).toFixed(2).replace('.',','),safe(t.note||''),t.avoid?'sì':'',t.rec?'sì':'',dset.has(t.id)?'sì':'']);
  const csv='\ufeff'+rows.map(r=>r.map(x=>/[";\n\r]/.test(x)?'"'+String(x).replace(/"/g,'""')+'"':x).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='budget-'+todayStr()+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
  ls.set('lastExport',todayStr());toast(plur(all.length,'Esportato 1 movimento','Esportati '+all.length+' movimenti'))}
function parseCsv(text){text=text.replace(/^﻿/,'');const out=[];let row=[],f='',q=false;
  for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
    else if(ch==='"')q=true;else if(ch===';'){row.push(f);f=''}else if(ch==='\n'){row.push(f.replace(/\r$/,''));out.push(row);row=[];f=''}else f+=ch}
  if(f||row.length){row.push(f);out.push(row)}return out}
async function importCsv(file){const rows=parseCsv(await file.text());if(rows.length<2){toast('File vuoto o non riconosciuto');return}
  const h=rows[0].map(x=>x.trim().toLowerCase());const ix=n=>h.indexOf(n);if(ix('data')<0||ix('importo')<0){toast('Intestazioni non riconosciute');return}
  const byName={};for(const c of S.settings.cats)byName[c.name.toLowerCase()+'|'+c.type]=c.id;const accBy={};for(const a of S.settings.accounts)accBy[a.name.toLowerCase()]=a.id;
  const newCats=[],newAcc=[],list=[],seen={};
  for(const r of rows.slice(1)){if(!r[ix('data')])continue;const date=r[ix('data')].trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
    const type=/entrata/i.test(r[ix('tipo')]||'')?'inc':'exp';const amount=Math.abs(parseEur((r[ix('importo')]||'').replace('-','')));if(!amount)continue;
    const cn=(r[ix('categoria')]||'Altro').trim();let cat=/^giroconto/i.test(r[ix('tipo')]||'')||cn.toLowerCase()==='giroconto'?GIRO:byName[cn.toLowerCase()+'|'+type];
    if(!cat){cat=nid();byName[cn.toLowerCase()+'|'+type]=cat;newCats.push({id:cat,name:cn.slice(0,24),type,budget:0,need:false,color:COLORS[(S.settings.cats.length+newCats.length)%12]})}
    const an=(r[ix('conto')]||'Conto').trim();let acc=accBy[an.toLowerCase()];if(!acc){acc=nid();accBy[an.toLowerCase()]=acc;newAcc.push({id:acc,name:an.slice(0,24)})}
    const note=(r[ix('nota')]||'').replace(/^'(?=[=+\-@])/,'').slice(0,200);const id='imp-'+date+'-'+amount+'-'+type+'-'+cat.slice(0,8)+'-'+note.slice(0,10).replace(/[^a-z0-9]/gi,'');
    const k=seen[id]=(seen[id]||0)+1;list.push({id:(id.slice(0,74)+'-'+k),date,amount,type,cat,acc,note,avoid:/s[iì]/i.test(r[ix('evitabile')]||''),rec:null,ts:Date.now()})}
  if(!list.length){toast('Nessun movimento valido');return}
  if(newCats.length||newAcc.length)await mutateSettings(s=>{s.cats.push(...newCats);s.accounts.push(...newAcc)});
  try{await writeRecs(list.map(recOf),[])}catch(error){dbFail(error,'import');return}
  for(const t of list)S.tx.set(t.id,t);const mn=list.reduce((m,t)=>t.date<m?t.date:m,'9999');if(mn.slice(0,7)<(S.firstYm||'9999'))S.firstYm=mn.slice(0,7);if(S.loadedFrom&&mn.slice(0,7)<S.loadedFrom)S.loadedFrom=mn.slice(0,7);reindex();draw();toast(plur(list.length,'Importato 1 movimento','Importati '+list.length+' movimenti'))}

/* ================= toast ================= */
let tt=0;function toast(msg,undo,label){const el=document.getElementById('toast'),b=document.getElementById('tact');document.getElementById('tmsg').textContent=msg;
  b.textContent=label||'Annulla';b.hidden=!undo;b.onclick=undo?()=>{undo();el.classList.remove('open')}:null;el.classList.add('open');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('open'),undo?6000:3200)}

/* ================= eventi ================= */
/* conti, ricorrenti e categorie stanno in Altro ma servono a Finanze: aperti da lì, «indietro» riporta lì */
Object.setPrototypeOf(V,null); /* #toString o #constructor nell'indirizzo non sono schede */
const FIN_SET=['xconti','xric','xcat'];
const secShow=k=>{const el=main.querySelector(`[data-fold="${k}"]`);if(el)window.scrollTo(0,Math.max(0,el.getBoundingClientRect().top+scrollY-80))};
/* entrando in Agenda (o uscendone) si riparte da oggi, salvo che si chieda un giorno preciso */
const agReset=(from,to,day)=>{if((from==='ag')!==(to==='ag')){S.agDay=day||null;S.agYm=null}};
function go(view,opt){if(view==='budget')view='piano';if(!V[view])return;if(portalBusy)return;const sec=opt&&opt.sec;if(sec)ls.set('fold.'+sec,'1');
  if(view===S.view){if(sec){draw();secShow(sec)}else{window.scrollTo({top:0,behavior:'smooth'});document.getElementById('jar')?.scrollTo({top:0,behavior:'smooth'})}return}
  const prev=S.view,from=areaOf(prev),to=areaOf(view);
  const run=()=>{S.view=view;agReset(from,to,opt&&opt.day);if(location.hash.slice(1)!==view)history.replaceState(null,'','#'+view);if(FIN_SET.includes(view)&&prev!=='xver')S.finBack=from==='fin'||from==='casa'?prev:null;draw();window.scrollTo(0,0);if(sec)secShow(sec)};
  if(S.phase!=='app'||matchMedia('(prefers-reduced-motion: reduce)').matches){run();return}
  if(opt&&opt.from&&from==='home'&&to!=='home'){portal(opt.from,to,run);return}
  run();if(from===to&&to!=='home'){const d=Math.sign(tabIdx(view)-tabIdx(prev))||1;animateMain('tab',d)}else animateMain(to==='home'?'out':'in')}
document.addEventListener('submit',e=>{e.preventDefault();if(!main.contains(e.target))return;if(e.target.id==='fTask'){quickTask();return}if(['fUnlock','fSetup','fRec','fCode'].includes(e.target.id))onVaultSubmit(e.target.id);else onAuthSubmit(e.target.id)});
document.addEventListener('click',e=>{
  const au=e.target.closest('[data-auth]');
  if(au){const k=au.dataset.auth;if(k==='logout'){pushQuit().then(()=>logout('local'));return}
    if(k==='bio'){bioUnlock();return}
    if(k==='vrec'){S.phase='vaultrec';S.auth.err='';draw();return}if(k==='vunlock'){S.phase='unlock';S.auth.err='';draw();return}
    if(k==='retry'){S.auth.retry=false;S.auth.err='';if(Vault.ready())afterUnlock();else{S.phase='boot';route()}return}
    if(k==='copysecret'){navigator.clipboard?.writeText(S.enroll.secret).then(()=>toast('Chiave copiata'),()=>{});return}
    S.auth.mode=k;S.auth.err='';S.auth.msg='';draw();return}
  const g=e.target.closest('[data-go]'),inner=e.target.closest('[data-act],[data-g]'); /* un pulsante dentro una scheda cliccabile vince sulla scheda */
  if(g&&!sheet.contains(g)&&!(inner&&inner!==g&&g.contains(inner))){go(g.dataset.go,{from:g.dataset.portal?g:null,sec:g.dataset.sec});return}
  const a=e.target.closest('[data-act]');
  if(a&&AREA_ACTS.has(a.dataset.act)&&(main.contains(a)||sheet.contains(a))){areaAct(a.dataset.act,a.dataset.v,a);return}
  if(a&&main.contains(a)){const act=a.dataset.act;
    if(act==='prev'){S.ym=addM(S.ym,-1);ensureMonth(addM(S.ym,-5));draw()}
    else if(act==='next'&&S.ym<curYm()){S.ym=addM(S.ym,1);draw()}
    else if(act==='edit'){const t=S.tx.get(a.dataset.id);if(t)openEntry(t)}
    else if(act==='useavg'){const id=a.dataset.cat,val=Number(a.dataset.v);mutateSettings(s=>{s.cats.find(c=>c.id===id).budget=Math.round(val/500)*500||val})}
    else if(act==='form'){const k=a.dataset.k,vv=a.dataset.v;openForm(k,a.dataset.id,vv?(k==='ev'?{date:vv}:k==='task'?{due:vv}:k==='dl'?{area:vv}:k==='bill'?{uid:vv}:{}):undefined)}
    else if(act==='acct'){const ac=accById(a.dataset.id);if(ac&&ac.since){openMov({acc:ac.id,label:ac.name})}else openForm('acc',a.dataset.id)}
    else if(act==='export')exportCsv();
    else if(act==='factors')openFactors();
    else if(act==='logout')pushQuit().then(()=>logout('local'));
    else if(act==='logoutall')pushQuit().then(()=>logout('global'));
    else if(act==='oppst'){const st=a.dataset.v,oid=a.dataset.id;mutateSettings(x=>{const o=x.opps.find(y=>y.id===oid);o.status=st;if(st==='attiva'&&!o.review){const d=new Date();d.setDate(d.getDate()+60);o.review=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}});
      toast(st==='attiva'?'Attiva: revisione tra 60 giorni (modificabile)':st==='pausa'?'In pausa':'Archiviata')}
    else if(act==='oppinc'||act==='oppcost'){const o=oppById(a.dataset.id);if(o)openEntry(null,act==='oppinc'?{type:'inc',cat:o.incCat,note:''}:{type:'exp',cat:o.expCat,note:''})}
    else if(act==='say')sayGo();
    else if(act==='newexp')openEntry();
    else if(act==='newinc')openEntry(null,{type:'inc'});
    else if(act==='newgiro')openEntry(null,{type:'giro'});
    else if(act==='quick0')quickSave(quickList()[0]);
    else if(act==='zero'){const d=a.dataset.v;mutateSettings(st=>{st.zeroDays=[...(st.zeroDays||[]).filter(x=>x>=addDays(todayStr(),-60)),d]});toast('Segnato: nessuna spesa il '+dLabel(d).toLowerCase())}
    else if(act==='mday'){const v=a.dataset.v;S.mday=S.mday===v||!v?null:v;draw()}
    else if(MOV_ACTS.has(act))movAct(act,a)
    else if(TEO_ACTS.has(act))teoAct(act,a)
    else if(act==='dldone'){const nx=dlClose(a.dataset.v);if(nx!==undefined)toast(nx?'Fatto: prossima il '+dLabel(nx).toLowerCase():'Scadenza completata')}
    else if(act==='dlpay'){const x=(S.settings.deadlines||[]).find(y=>y.id===a.dataset.v);if(x)openEntry(null,{type:'exp',cat:x.cat||null,note:x.name,buf:x.amount?toIn(x.amount).replace(/,00$/,''):'',more:false,dl:x.id})}
    else if(act==='dlics')calAdd(calEntries().filter(e=>e.kind==='dl').map(e=>e.uid),true);
    else if(act==='icsday'){const k=a.dataset.v,t=document.getElementById('t-'+k)?.value||(k==='sera'?'21:30':'08:00');ls.set('ics.'+k,t);icsDaily(k,t)}
    else if(act==='fundpay'){const f=S.settings.funds.find(x=>x.id===a.dataset.id);if(f)openEntry(null,{type:'exp',cat:f.cat,note:f.name,more:true})}
    else if(act==='debtpay'){const d=S.settings.debts.find(x=>x.id===a.dataset.id);if(d)openEntry(null,{type:'exp',cat:d.cat,note:'Rata '+d.name,buf:d.payment?toIn(d.payment).replace(/,00$/,''):''})}
    else if(act==='goalgiro'){const g=S.settings.goals.find(x=>x.id===a.dataset.id);if(g){const from=S.settings.accounts.find(x=>x.id!==g.acc&&kindOf(x)==='conto')||S.settings.accounts.find(x=>x.id!==g.acc);openEntry(null,{type:'giro',to:g.acc,acc:from?.id,note:g.name,buf:goalQuota(g)?toIn(goalQuota(g)).replace(/,00$/,''):''})}}
    else if(act==='dismiss'){const k=a.dataset.k,days=Number(a.dataset.v)||30;mutateSettings(st=>{st.dismiss=st.dismiss||{};st.dismiss[k]=addDays(todayStr(),days);for(const [kk,vv] of Object.entries(st.dismiss))if(vv<todayStr())delete st.dismiss[kk]});toast(days>30?'Nascosto per 90 giorni':'Segnato come fatto: se il problema resta, torna tra 30 giorni')}
    else if(act==='undismiss'){mutateSettings(st=>{st.dismiss={}})}
    else if(act==='dcat'){const c=catById(a.dataset.v);openMov({cat:a.dataset.v,type:'exp',label:c.name+' · '+mLabel(S.ym).toLowerCase(),ym:S.ym})}
    else if(act==='showdetr'){openMov({type:'730',per:'year',label:'spese detraibili'})}
    else if(act==='lockmin'){ls.set('lockMin',a.dataset.v);draw();toast('Impostazione salvata')}
    else if(act==='locknow'){lockNow()}
    else if(act==='biooff'){localStorage.removeItem(BIO);logEvent('faceid_off');draw();toast('Face ID disattivato su questo dispositivo. Puoi eliminare la chiave "Atlas" da Impostazioni → Password.')}
    else if(act==='lockset'){ls.set('lockH',a.dataset.v);draw();toast('Blocco automatico aggiornato')}
    return}
  if(sheet.contains(e.target)){const k=e.target.closest('.pad [data-k]');if(k&&E){key(k.dataset.k);return}
    const b=e.target.closest('[data-e]');if(!b)return;const ev=b.dataset.e;
    if(ev==='close'){if(F&&F.k==='sqtoken')S.newToken=null;closeSheet();return}
    if(ev==='fsave'){saveForm();return}if(ev==='fdel'){delForm();return}
    if(ev==='copytok'){navigator.clipboard.writeText(S.newToken||'').then(()=>toast('Gettone copiato'),()=>toast('Tieni premuto sul gettone e scegli Copia'));return}
    if(ev==='propwhy'){const f=document.getElementById('f1');if(f)f.value=b.dataset.v;return}
    if(ev==='propnosave'){const id=F&&F.id,r=(document.getElementById('f1')?.value||'').trim().slice(0,200);closeSheet();propFinish(id,'no',r).then(ok=>ok&&toast(squadLearns()?'Scartata: gli agenti ne terranno conto':'Scartata'));return}
    if(ev==='qexp'){closeSheet();openEntry();return}if(ev==='qinc'){closeSheet();openEntry(null,{type:'inc'});return}
    if(ev==='qev'){closeSheet();openForm('ev',null,{});return}if(ev==='qtask'){closeSheet();openForm('task',null,{});return}
    if(ev==='qread'){const us=itemsOf('util').filter(u=>(UTIL_KINDS[u.kind]||[])[2]||u.unit);closeSheet();if(!us.length){toast('Aggiungi prima un\'utenza in Casa');go('cute');return}if(us.length===1){openForm('reading',null,{uid:us[0].id});return}
      sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Quale contatore?</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div><div class="qgrid">${us.map(u=>`<button class="qbtn a-casa" data-e="qreadu" data-v="${u.id}">${ico((UTIL_KINDS[u.kind]||UTIL_KINDS.altro)[1])}<span>${esc(u.name)}</span></button>`).join('')}</div>`;ov.classList.add('open');document.body.classList.add('sheet-open');return}
    if(ev==='qreadu'){closeSheet();openForm('reading',null,{uid:b.dataset.v});return}
    if(ev==='qmaint'){closeSheet();go('cman');return}
    if(ev==='addfactor'){addFactor();return}
    if(ev==='quick'){quickSave(E&&E.ql&&E.ql[Number(b.dataset.v)]);return}
    if(ev==='delh'&&F&&F.k==='opph'){const idx=Number(b.dataset.v),oid=F.id;mutateSettings(st=>{const o=st.opps.find(x=>x.id===oid);o.hours.splice(idx,1)});openForm('opph',oid);return}
    if(ev==='verifyfactor'){sb.auth.mfa.challengeAndVerify({factorId:F.enroll,code:v('fcode').replace(/\D/g,'')}).then(({error})=>{if(error)toast(authErr(error));else{toast('Dispositivo aggiunto');openFactors()}});return}
    if(ev==='unenroll'){sb.auth.mfa.unenroll({factorId:b.dataset.v}).then(({error})=>{if(error)toast(authErr(error));else{toast('Dispositivo rimosso');openFactors()}});return}
    if(!E)return;
    if(ev==='type'){keepExtra();E.type=b.dataset.v;if(E.cat&&catById(E.cat).type!==E.type)E.cat=null;if(E.type==='giro'&&(!E.to||E.to===E.acc))E.to=S.settings.accounts.find(a=>a.id!==E.acc)?.id;drawEntry()}
    else if(ev==='cat'){keepExtra();E.cat=b.dataset.v;drawEntry()}
    else if(ev==='acc'){keepExtra();E.acc=b.dataset.v;E.accSel=true;drawEntry()}
    else if(ev==='qacc'){keepExtra();E.accSel=!!b.dataset.v;if(E.accSel)E.acc=b.dataset.v;drawEntry()}
    else if(ev==='to'){keepExtra();E.to=b.dataset.v;drawEntry()}
    else if(ev==='more'){keepExtra();E.more=!E.more;drawEntry()}
    else if(ev==='pad'){if(!E.pad){keepExtra();E.pad=true;drawEntry()}}
    else if(ev==='save')saveEntry();else if(ev==='del')delEntry()}
});
ov.addEventListener('click',e=>{if(e.target===ov)closeSheet()});
sheet.addEventListener('change',e=>{if(E&&e.target.id==='edate'){keepExtra();refreshHint()}if(F&&F.k==='acc'&&e.target.id==='f2'){const b=document.getElementById('ccbox');if(b)b.hidden=e.target.value!=='credito'}});
document.getElementById('nav').addEventListener('click',e=>{if(!e.target.closest('[data-plus]'))return;e.stopPropagation();const ar=areaOf(S.view);
  if(ar==='ag'){if(S.view==='agtodo')openForm('task',null,{});else openForm('ev',null,{date:S.agDay||todayStr()})}
  else if(ar==='casa'){openForm(S.view==='cdom'?'dev':S.view==='cinv'?'inv':S.view==='cute'?(itemsOf('util').length?'bill':'util'):'maint',null,{})}
  else if(ar==='cre'){if(S.view==='coach'||S.view==='crescita'){if(fitP()&&anaOf(fitP())){growthAct('wkstart',fitNextLetter()).then(()=>{if(S.view!=='coach')go('coach')})}else{toast('Completa prima l\'anamnesi');go('coach')}}else if(S.view==='salute'){growthAct('hkrun')}else{const ek=EDU_VIEW[S.view],s=eduState(ek);if(s.next)growthAct('lesopen',ek+'|'+s.next.id);else if(s.testReady)growthAct('lesopen',ek+'|test');else toast('Niente da aprire')}}
  else if(ar==='home')quickSheet();else openEntry()});
function quickSheet(){F=null;E=null;sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Aggiungi</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
  <div class="qgrid">${[['qexp','coin','Spesa','fin'],['qinc','coin','Entrata','fin'],['qev','cal','Impegno','ag'],['qtask','check','Attività','ag'],['qread','bolt','Lettura','casa'],['qmaint','wrench','Manutenzione','casa']].map(([k,ic,l,ar])=>`<button class="qbtn a-${ar}" data-e="${k}">${ico(ic)}<span>${l}</span></button>`).join('')}</div>`;
  ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open')}
document.addEventListener('keydown',e=>{if(!ov.classList.contains('open'))return;if(e.key==='Escape'){closeSheet();return}
  if(E&&!/INPUT|SELECT/.test(document.activeElement?.tagName||'')){if(/^[0-9]$/.test(e.key))key(e.key);else if(e.key===','||e.key==='.')key(',');else if(e.key==='Backspace')key('⌫');else if(e.key==='Enter')saveEntry()}});
main.addEventListener('keydown',e=>{if(e.target.id==='say'&&e.key==='Enter'){e.preventDefault();e.stopPropagation();sayGo()}if(e.target.id==='say2'&&e.key==='Enter'){e.preventDefault();e.stopPropagation();say2Go()}});
main.addEventListener('input',e=>{if(S.view==='movimenti'&&movInput(e))return;
  if(e.target.id==='code'&&e.target.value.replace(/\D/g,'').length===6)e.target.form?.requestSubmit()});
main.addEventListener('change',e=>{const t=e.target;if(t.id==='vrate'){ls.set('vrate',t.value);speak('Velocità aggiornata.');return}
  if(t.dataset.step){const [oid,sid]=t.dataset.step.split('|');const on=t.checked;t.blur();mutateSettings(st=>{const o=st.opps.find(x=>x.id===oid);const s2=o&&o.steps.find(x=>x.id===sid);if(s2)s2.done=on});return}
  if(t.dataset.push&&t.type==='checkbox'){const k=t.dataset.push;t.blur();pushSet(k,k==='am'||k==='pm'?(t.checked?{am:'08:00',pm:'20:30'}[k]:''):t.checked);return}
  if(t.dataset.sec){const k=t.dataset.sec,on=t.checked;t.blur();mutateSettings(st=>{st.secChecks=st.secChecks||{};st.secChecks[k]=on});return}
  else if(t.id==='imp'&&t.files[0]){importCsv(t.files[0]);t.value=''}
  else if(t.id==='icsimp'&&t.files[0]){importIcs(t.files[0]);t.value=''}
  else if(t.id==='bkimp'&&t.files[0]){backupImport(t.files[0]);t.value=''}
  else if(t.dataset.bud){const val=parseEur(t.value);if(isNaN(val)){toast('Importo non valido');t.value='';return}const id=t.dataset.bud;
    if((catById(id).budget||0)!==val)mutateSettings(s=>{s.cats.find(c=>c.id===id).budget=val})}});
/* l'orario si salva quando lasci il campo: a ogni scatto della rotella si chiuderebbe */
main.addEventListener('focusout',e=>{const t=e.target;if(t.dataset.push&&t.type==='time'&&t.value)pushSet(t.dataset.push,t.value)});
main.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.fold)ls.set('fold.'+d.dataset.fold,d.open?'1':'0')},true);
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(V[h]&&h!==S.view){agReset(areaOf(S.view),areaOf(h));S.view=h;draw()}});
{let h=location.hash.slice(1);if(h==='budget')h='piano';if(V[h]||['home','agenda','agcal','agtodo','casa','cman','cute','cdom','cinv'].includes(h)||h==='punto')S.view=h}
// ricarica i dati quando torni sull'app (altri dispositivi)
let lastSync=Date.now();
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState!=='visible'||S.phase!=='app')return;if(await idleCheck())return;if(Date.now()-lastSync<60000)return;lastSync=Date.now();
  try{await route();if(S.phase==='app'&&Vault.ready()&&!S.offline){if(await syncDelta()){saveSnap();draw()}pushWake();squadPull().catch(()=>{})}}catch(e){console.warn(e)}});

Object.assign(V,AGV,CASAV,{home:homeView,punto:puntoView});
/* ================= blocco automatico ================= */
function lockH(){const v=Number(ls.get('lockH'));return [1,8,24,168].includes(v)?v:24}
function touch(){ls.set('lastActive',String(Date.now()))}
async function logout(scope,msg){try{await sb.auth.signOut({scope})}catch(e){}wipePlain(true);S.keys=undefined;clearSnap();S.phase='login';S.auth.err=msg||'';S.auth.msg='';draw()}
async function idleCheck(){const last=Number(ls.get('lastActive'))||0;
  if(last&&Date.now()-last>lockH()*3600e3){const {data:{session}}=await sb.auth.getSession();if(session){await logout('local','Sessione chiusa per inattività: accedi di nuovo.');return true}}
  touch();return false}
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(S.phase==='app')touch()},{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&S.phase==='app')touch()});

/* ================= aggiornamenti ================= */
const APP_V='2027.01.02-3';
async function fetchV(){const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('http '+r.status);return (await r.json()).v}
function showUpd(){let el=document.getElementById('upd');if(!S.newV){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='upd';el.className='upd';el.setAttribute('role','status');document.body.appendChild(el)}
  el.innerHTML='<span>Nuova versione di Atlas</span><button type="button" id="updgo">Aggiorna</button>';document.getElementById('updgo').onclick=doUpdate}
async function checkUpdate(){try{const v=await fetchV();if(v&&v!==APP_V){S.newV=v;showUpd()}return v}catch(e){return null}}
async function doUpdate(){const b=document.getElementById('updgo');if(b){b.disabled=true;b.textContent='Aggiorno…'}
  try{const r=await navigator.serviceWorker?.getRegistration();if(r){await r.update();if(r.waiting)r.waiting.postMessage('skip')}}catch(e){}
  setTimeout(()=>location.replace(location.pathname+'?u='+Date.now()+location.hash),500)}
async function manualUpdate(){toast('Controllo…');const v=await checkUpdate();if(v===null){toast('Nessuna connessione: riprova');return}if(v===APP_V){toast('Hai già l\'ultima versione ('+APP_V+')');return}doUpdate()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdate()});
setTimeout(checkUpdate,2500);setInterval(checkUpdate,30*60e3);

/* ================= avvio ================= */
if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{}); /* a ogni apertura si cerca subito la versione nuova */
  navigator.serviceWorker.getRegistrations?.().then(rs=>{const here=new URL('./',location.href).href;for(const r of rs)if(r.scope!==here)r.unregister()}).catch(()=>{})}
if(sb){sb.auth.onAuthStateChange((ev)=>{
  if(ev==='PASSWORD_RECOVERY'){S.recovery=true;touch();S.phase='boot';route()}
  else if(ev==='SIGNED_OUT'){wipePlain(true);S.keys=undefined;clearSnap();S.phase='login';draw()}});}
/* ===================== CRESCITA: coach fitness e studio =====================
   Tutto sul telefono, nessuna IA esterna: programmi scritti in growth.js, progressione con regole.
   Record cifrati: fitp (profilo coach), wlog (allenamenti), body (peso e misure), daylog (passi, sonno),
   edu (stato di ogni materia). */
const GR=window.GROWTH||{fit:null};GR.edu=window.COURSES||{};const CHORDS=GR.edu.CHORDS||{};
const EDU_KEYS=['piano','chitarra','inglese'].filter(k=>GR.edu[k]);
const WDN=['dom','lun','mar','mer','gio','ven','sab'];
const fitP=()=>itemsOf('fitp')[0]||null;
const wlogs=()=>itemsOf('wlog').sort((a,b)=>a.date.localeCompare(b.date)||(a.ts||0)-(b.ts||0));
const bodyLogs=()=>itemsOf('body').sort((a,b)=>a.date.localeCompare(b.date));
const dayLog=d=>itemsOf('daylog').find(x=>x.date===d)||null;
const weekStartOf=d=>{const wd=(new Date(d+'T12:00:00').getDay()+6)%7;return addDays(d,-wd)};
const isoOf=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const minToHM=m=>pad(Math.floor(m/60))+':'+pad(m%60);
/* ---------- coach: anamnesi e programma su misura ----------
   Come un personal trainer: anamnesi → test iniziali → cicli di 4 settimane (la quarta di scarico) →
   fatica percepita dopo ogni seduta → si sale, si tiene o si scende → ritest a fine ciclo.
   Gli esercizi sono filtrati in base a dolori e attrezzi; la prontezza dell'Apple Watch alleggerisce le giornate no. */
const FX=()=>GR.fit||{};
const exById=id=>(FX().EX||[]).find(e=>e.id===id)||null;
const anaOf=p=>(p&&p.ana)||null;
const fitPlace=p=>(anaOf(p)&&anaOf(p).place)||(p&&p.place)||'casa';
const fitFreq=p=>Math.min(4,Math.max(2,Number((anaOf(p)||{}).freq)||(p&&p.target)||3));
const fitDur=p=>Number((anaOf(p)||{}).dur)||(p&&p.dur)||60;
const fitGoal=p=>(FX().GOALS||{})[(anaOf(p)||{}).goal]?(anaOf(p).goal):'salute';
const parqYes=p=>!!(anaOf(p)&&(anaOf(p).parq||[]).some(Boolean));
const ageOf=a=>a&&a.by?new Date().getFullYear()-Number(a.by):null;
function ladder(p,pat,place){const a=anaOf(p)||{},pains=a.pains||[],eq=a.equip||[],pl=place||fitPlace(p);
  const l=(FX().EX||[]).filter(e=>e.pat===pat&&e.pl===pl&&!e.avoid.some(x=>pains.includes(x))&&(!e.eq||pl!=='casa'||eq.includes(e.eq)));
  return l.map((e,i)=>({e,i})).sort((x,y)=>x.e.lv-y.e.lv||x.i-y.i).map(x=>x.e)}
/* livello di partenza per ogni schema, dai test e dall'esperienza */
function testLevels(t,a){const push=t&&t.push!=null?t.push:null,sq=t&&t.squat!=null?t.squat:null,pl=t&&t.plank!=null?t.plank:null,exp=(a&&a.exp)||'mai';
  const L={};L.spinta=push==null?1:push<1?0:push<4?1:push<10?2:push<20?3:4;
  L.squat=sq==null?1:sq<15?0:sq<30?1:sq<40?2:3;
  L.core=pl==null?1:pl<20?0:pl<45?1:pl<90?2:3;L.core2=pl==null?1:pl<20?0:pl<60?1:2;
  L.tirata=Math.min(3,(exp==='regolare'?2:exp==='mai'?0:1)+(push!=null&&push>=10?1:0));
  L.cerniera=sq==null?1:sq<15?0:sq<30?1:2;L.spalle=push!=null&&push>=10?1:0;return L}
function pickAt(lad,lv){let best=lad[0]||null;for(const e of lad)if(e.lv<=lv)best=e;return best}
/* esercizio attuale di uno schema: quello salvato se ancora adatto, altrimenti il più vicino al livello */
function curEx(p,pat,place){const pl=place||fitPlace(p),lad=ladder(p,pat,pl),st=(((p.prog||{})[pl])||{})[pat]||{},cur=lad.find(e=>e.id===st.id);
  if(cur)return {e:cur,load:st.load??null,idx:lad.indexOf(cur),lad};
  const tl=testLevels((p.tests||[]).slice(-1)[0],anaOf(p)),e=pickAt(lad,pl==='casa'?tl[pat]??0:0);return {e,load:null,idx:Math.max(0,lad.indexOf(e)),lad}}
function fitCycle(p){const c=p.cyc||{n:1,start:p.start||todayStr()},days=Math.max(0,-daysTo(c.start)),week=Math.floor(days/7)+1;
  return {n:c.n,start:c.start,week,w:Math.min(week,4),over:week>4,deload:week===4}}
function fitSplit(p){return (FX().SPLITS||{})[fitFreq(p)]||(FX().SPLITS||{})[3]}
function fitNextLetter(){const p=fitP();if(!p)return 'A';const sp=fitSplit(p),c=fitCycle(p),l=wlogs().filter(x=>(x.cyc||1)===c.n&&sp.order.includes(x.s));
  if(!l.length)return sp.order[0];const done=l.length%sp.order.length;return sp.order[done]}
const nEx=d=>d<=30?3:d<=45?4:5;
/* la seduta di oggi: esercizi, serie, recupero, condizionamento */
function fitSession(p,letter,opt){opt=opt||{};const a=anaOf(p)||{},sp=fitSplit(p),c=fitCycle(p),G=FX().GOALS[fitGoal(p)],pl=fitPlace(p),dur=fitDur(p),light=!!opt.light,parq=parqYes(p);
  const pats=[...new Set(sp.s[letter]||sp.s[sp.order[0]])].slice(0,nEx(dur));
  const base=(a.exp==='mai'||a.exp==='passato')&&c.n===1,setsW=base?[2,3,3,2]:[3,3,4,2];
  let sets=setsW[c.w-1];if(parq)sets=Math.min(sets,2);if(light)sets=Math.max(1,sets-1);
  const ex=pats.map((pat,i)=>{const ce=curEx(p,pat,pl),e=ce.e;let s=sets;if(s===4&&i>1)s=3;
    return {pat,id:e.id,n:e.n,cue:e.cue,r:e.r,time:!!e.time,uni:!!e.uni,isLoad:!!e.load,load:ce.load,sets:s,pos:ce.idx+1,of:ce.lad.length}});
  const kneeOk=!(a.pains||[]).some(x=>x==='ginocchia'||x==='anche');
  const ck=light?'leggero':pl==='palestra'?'palestra':(!kneeOk||a.exp==='mai'||parq)?'basso':'medio';
  const cmin=light?20:Math.min(15,Math.round(({30:5,45:8,60:10}[dur]||10)*G.cond));
  const rpe=parq?6:light?6:c.deload?6:[7,7,8][c.w-1]||7;
  return {letter,name:FX().SES_N[letter]||'Seduta',ex,sets,rest:G.rest+(pl==='palestra'?30:0),cond:{...FX().COND[ck],min:cmin},rpe,deload:c.deload,light,cyc:c}}
function fitWeekDone(d){const ws=weekStartOf(d||todayStr());return wlogs().filter(x=>x.date>=ws&&x.date<=addDays(ws,6)).length}
function fitPlannedThisWeek(){const t=todayStr(),ws=weekStartOf(t),out=[];for(let i=0;i<7;i++){const d=addDays(ws,i);if(d<t)continue;for(const e of dayEvents(d))if(/^Allenamento/i.test(e.title))out.push({d,e})}return out}
/* momenti liberi nei giorni che hai indicato, mai due giorni di fila */
function fitSuggestSlots(n){const t=todayStr(),p=fitP(),dur=p?fitDur(p):60,a=anaOf(p)||{},okDays=(a.days&&a.days.length)?a.days.map(Number):null,pref=a.time?[a.time,'19:00','18:30','20:00','07:00']:['19:00','18:30','20:00','07:00','13:00'],now=nowHM(),out=[];
  const taken=new Set([...wlogs().map(x=>x.date),...fitPlannedThisWeek().map(x=>x.d)]);
  for(let i=0;i<8&&out.length<n;i++){const d=addDays(t,i),wd=new Date(d+'T12:00:00').getDay();if(okDays&&!okDays.includes(wd))continue;
    if(taken.has(d)||taken.has(addDays(d,-1))||taken.has(addDays(d,1))||out.some(o=>Math.abs(daysTo(o.d)-daysTo(d))<2))continue;
    const ev=dayEvents(d).filter(e=>e.time);for(const s of [...new Set(pref)]){if(i===0&&s<=now)continue;const a0=mm(s),b=a0+dur;if(ev.some(e=>mm(e.time)<b&&mm(evEnd(e))>a0))continue;out.push({d,time:s});break}}
  return out}
/* ---------- prontezza: battito a riposo, HRV e sonno rispetto ai tuoi valori di base ---------- */
function hkSeries(field,days,upto){const t=upto||todayStr(),from=addDays(t,-(days||30));return itemsOf('daylog').filter(x=>x[field]!=null&&x.date>from&&x.date<=t).sort((a,b)=>a.date.localeCompare(b.date))}
function median(a){if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2}
function hkBase(field){const t=todayStr(),l=hkSeries(field,31,addDays(t,-1)).map(x=>x[field]);return l.length>=5?median(l):null}
function readiness(){const t=todayStr(),d=dayLog(t);if(!d)return null;let sc=0,n=0;const why=[];
  const hb=hkBase('hrv'),rb=hkBase('rhr');
  if(d.hrv!=null&&hb){n++;const r=(d.hrv-hb)/hb;if(r<=-0.2){sc-=2;why.push(`HRV ${Math.round(d.hrv)} ms, sotto la tua media (${Math.round(hb)})`)}else if(r<=-0.1){sc-=1;why.push(`HRV un po' sotto la media`)}else if(r>=0.05){sc+=1;why.push('HRV buona')}}
  if(d.rhr!=null&&rb){n++;const r=d.rhr-rb;if(r>=7){sc-=2;why.push(`battito a riposo ${Math.round(d.rhr)}, ${Math.round(r)} sopra il solito`)}else if(r>=4){sc-=1;why.push('battito a riposo un po\' alto')}else if(r<=-2){sc+=1;why.push('battito a riposo basso')}}
  if(d.sleep!=null){n++;if(d.sleep<5.5){sc-=2;why.push(`hai dormito ${fmt1(d.sleep)} ore`)}else if(d.sleep<6.5){sc-=1;why.push(`sonno corto (${fmt1(d.sleep)} ore)`)}else if(d.sleep>=7.5){sc+=1;why.push('hai dormito bene')}}
  if(!n)return null;const lvl=sc<=-3?'low':sc<=-1?'mid':'ok';
  return {lvl,sc,why,label:lvl==='low'?'Recupero basso':lvl==='mid'?'Recupero medio':'Pronto',tip:lvl==='low'?'Oggi seduta leggera o una camminata: il corpo sta ancora recuperando.':lvl==='mid'?'Allenati, ma senza cercare il massimo: fermati a fatica 7.':'Giornata buona per spingere sugli esercizi.'}}
const fmt1=x=>(Math.round(x*10)/10).toLocaleString('it-IT');
/* ---------- alimentazione: stime indicative e abitudini ---------- */
function nutTargets(p){const a=anaOf(p);if(!a||!a.h)return null;const lb=bodyLogs().filter(x=>x.weight).pop(),w=(lb&&lb.weight)||a.w,h=a.h/100,age=ageOf(a);if(!w||!h||!age)return null;
  const bmr=10*w+6.25*a.h-5*age+(a.sex==='f'?-161:5),bmi=w/(h*h);
  let f={seduto:1.2,piedi:1.35,fisico:1.5}[a.job]||1.25;f+=Math.min(0.12,fitFreq(p)*fitDur(p)/60*0.025);
  const st=avgLast('steps',14);if(st!=null)f+=Math.max(0,Math.min(0.15,(st-5000)/2500*0.04));
  const tdee=bmr*f,g=fitGoal(p);let k=g==='grasso'?0.8:g==='forza'?(bmi>=28?0.9:1.05):(bmi>=27?0.9:1);
  const adj=(p.nut&&p.nut.adj)||0,mid=Math.max(bmr,tdee*k+adj),r50=x=>Math.round(x/50)*50;
  const ref=bmi>27?27*h*h:w,pr=[Math.round(ref*1.6/5)*5,Math.round(ref*2.0/5)*5],meals=Number(a.meals)||3;
  return {bmr:Math.round(bmr),tdee:Math.round(tdee),kcal:[Math.max(Math.ceil(bmr/50)*50,r50(mid*0.95)),Math.max(Math.ceil(bmr/50)*50+100,r50(mid*1.05))],prot:pr,palms:Math.max(1,Math.round(pr[0]/meals/25)),water:Math.min(3.5,Math.max(2,Math.round(w*0.033*10)/10)),bmi,w,goal:g,adj}}
function nutState(p){const H=(GR.food||{}).HABITS||[],n=p.nut||{h:0,from:p.start||todayStr()},i=Math.min(n.h||0,H.length-1),t=todayStr(),last14=[...Array(14)].map((_,k)=>addDays(t,-13+k));
  const marks=last14.map(d=>{const x=dayLog(d);return x&&x.habi===i?x.hab:null}),yes=marks.filter(x=>x===true).length,since=-daysTo(n.from||t);
  return {H,i,cur:H[i],from:n.from,marks,yes,today:marks[13],ready:since>=13&&yes>=10&&i<H.length-1,done:i>=H.length-1&&yes>=10}}
/* ---------- note del coach (regole) ---------- */
function stepsGoal(){const l=itemsOf('daylog').filter(x=>x.steps).sort((a,b)=>a.date.localeCompare(b.date));if(!l.length)return 6000;
  const first=l.slice(0,7),base=Math.round(first.reduce((s,x)=>s+x.steps,0)/first.length/500)*500,weeks=Math.floor(-daysTo(l[0].date)/14);return Math.min(10000,Math.max(5000,base+1000*weeks))}
function avgLast(field,days){const t=todayStr(),l=itemsOf('daylog').filter(x=>x[field]!=null&&x.date>addDays(t,-days)&&x.date<=t);return l.length?l.reduce((s,x)=>s+x[field],0)/l.length:null}
function weightTrend(){const b=bodyLogs().filter(x=>x.weight);if(b.length<2)return null;const last=b[b.length-1],ref=b.filter(x=>x.date<=addDays(last.date,-6)).pop();if(!ref)return null;
  const wk=Math.max(1,-daysTo(ref.date)+daysTo(last.date))/7;return {per:(last.weight-ref.weight)/wk,last:last.weight,from:ref.weight,since:ref.date}}
function cycleStats(p,n){const l=wlogs().filter(x=>(x.cyc||1)===n),rp=l.filter(x=>x.rpe).map(x=>x.rpe);return {done:l.length,target:fitFreq(p)*4,rpe:rp.length?rp.reduce((a,b)=>a+b,0)/rp.length:null}}
function coachNotes(){const p=fitP();if(!p||!anaOf(p))return [];const out=[],t=todayStr(),wd=(new Date(t+'T12:00:00').getDay()+6)%7,done=fitWeekDone(),plan=fitPlannedThisWeek().length,tg=fitFreq(p),c=fitCycle(p),g=fitGoal(p);
  if(parqYes(p))out.push(['warn','Prima il parere del medico',FX().PARQ_YES]);
  if(c.over)out.push(['warn','Ciclo finito: ripeti i test',`Sono passate ${c.week-1} settimane. In Progressi rifai i 4 test: il coach confronta i risultati e prepara il ciclo ${c.n+1}.`]);
  else if(c.deload)out.push(['info','Settimana di scarico','Meno serie e fatica 6 su 10: non è una settimana persa, è quella in cui il corpo assorbe il lavoro fatto. A fine settimana i test.']);
  const lastL=wlogs().slice(-2);if(lastL.length===2&&lastL.every(x=>x.rpe>=9))out.push(['warn','Le ultime sedute erano al limite','Fatica 9-10 per due volte: la prossima tieni lo stesso livello e recupera bene tra le serie.']);
  const pn=wlogs().filter(x=>x.pain&&x.pain.length&&-daysTo(x.date)<=14).pop();if(pn)out.push(['warn','Hai segnalato dolore',`Su ${pn.pain.map(k=>FX().PAT_N[k]||k).join(', ')} ho abbassato di un livello. Se il dolore torna, aggiungilo nelle limitazioni (Progressi, Modifica anamnesi) e parlane con un fisioterapista.`]);
  if(done>=tg)out.push(['ok','Settimana completata',`${done} ${plur(done,'allenamento','allenamenti')} su ${tg}: ottimo lavoro. Recupera bene.`]);
  else if(wd>=3&&done+plan<tg)out.push(['warn','Sei indietro con gli allenamenti',`${done} su ${tg} e mancano ${7-wd} ${plur(7-wd,'giorno','giorni')}: pianificane ${tg-done-plan} qui sotto.`]);
  const rd=readiness();if(rd&&rd.lvl!=='ok')out.push([rd.lvl==='low'?'warn':'info',rd.label,`${cap(rd.why.join(', '))}. ${rd.tip}`]);
  const w=weightTrend();if(w){const lim=-0.01*w.last;
    if(g==='grasso'&&w.per>-0.15&&-daysTo(w.since)>=13)out.push(['warn','Il peso è fermo',`Da ${shortDate(w.since)} ${w.per>=0?'+':''}${fmt1(w.per)} kg a settimana. In Nutrizione puoi aggiornare la stima delle calorie.`]);
    else if(w.per<lim)out.push(['info','Stai scendendo molto in fretta',`${fmt1(w.per)} kg a settimana, oltre l'1% del peso: rischi di perdere muscolo. Mangia le proteine indicate e non saltare i pasti.`]);
    else if(g==='grasso'&&w.per<=-0.15)out.push(['ok','Peso in discesa al ritmo giusto',`${fmt1(w.per)} kg a settimana: è il ritmo sostenibile.`])}
  const st=avgLast('steps',7),sg=stepsGoal();if(st!==null&&st<sg*0.85)out.push(['info','Passi sotto l\'obiettivo',`Media ${Math.round(st).toLocaleString('it-IT')} al giorno, obiettivo ${sg.toLocaleString('it-IT')}. Una camminata di 15 minuti dopo pranzo vale circa 1.500 passi.`,'salute']);
  const sl=avgLast('sleep',7);if(sl!==null&&sl<7)out.push(['info','Dormi poco',`Media ${fmt1(sl)} ore: sotto le 7 il recupero e la fame peggiorano. Prova ad andare a letto 30 minuti prima.`,'salute']);
  const lb=bodyLogs().filter(x=>x.weight).pop();if(!lb||-daysTo(lb.date)>=7)out.push(['info','Check-in settimanale','In Progressi: peso al mattino a digiuno e vita all\'ombelico. Bastano 30 secondi.','check']);
  return out}
/* ---------- briefing e risposte ---------- */
Object.assign(AREA_SAY,{
 coach(){const p=fitP();if(!p||!anaOf(p))return 'Facciamo l\'anamnesi: qualche domanda e il coach costruisce il programma su di te.';if(S.wk||S.ana||S.retest)return '';const d=fitWeekDone(),tg=fitFreq(p),c=fitCycle(p),n=coachNotes().filter(x=>x[0]!=='ok')[0];
  return `Ciclo ${c.n}, settimana ${Math.min(c.week,4)}: ${d} ${plur(d,'allenamento','allenamenti')} su ${tg}. Prossima: ${FX().SES_N[fitNextLetter()]}.${n?' '+n[1]+'.':''}`},
 salute(){const rd=readiness(),st=avgLast('steps',7);if(!rd&&st==null)return 'Collega l\'Apple Watch con il comando «Atlas Salute», oppure inserisci i valori a mano.';return [rd?rd.label+'. '+rd.tip:'',st!=null?`Media passi ${Math.round(st).toLocaleString('it-IT')}.`:''].filter(Boolean).join(' ')},
 pianoforte(){return S.les?'':GR.edu.piano?eduSay('piano'):''},chitarra(){return S.les?'':GR.edu.chitarra?eduSay('chitarra'):''},inglese(){if(S.les||S.duo)return '';if(GR.edu.inglese&&(S.engTab||'duo')==='duo'){const r=duoRec(),st=duoStreak(r),xt=r.days[todayStr()]||0,due=duoDue(r).length;return `${st?st+' '+plur(st,'giorno','giorni')+' di fila. ':''}Oggi ${xt} XP su ${r.goal}.${due?' '+due+' da ripassare.':''}`}return GR.edu.inglese?eduSay('inglese'):''}});
function growthLine(){const p=fitP(),t=todayStr(),bits=[];
  if(p){const tw=dayEvents(t).find(e=>/^Allenamento/i.test(e.title));if(tw)bits.push('allenamento'+(tw.time?' alle '+tw.time:''))}
  for(const k of EDU_KEYS){const e=dayEvents(t).find(e=>e.title.startsWith(GR.edu[k].n));if(e)bits.push(GR.edu[k].n.toLowerCase()+(e.time?' alle '+e.time:''))}
  return bits.length?`Per la crescita oggi: ${bits.join(', ')}.`:''}
/* ---------- viste del coach ---------- */
function creHead(kick,title,right){return `<header class="top"><span style="width:44px"></span><h1><span class="kick">${kick}</span>${title}</h1>${right||'<span style="width:44px"></span>'}</header>`}
const ach=(g,v,label,on)=>`<button type="button" class="chip ach${on?' on':''}" data-g="${g}" data-v="${esc(String(v))}">${label}</button>`;
const numIn=(id,label,val,ph,small)=>`<label class="field">${label}${small?` <small>${small}</small>`:''}<input type="text" inputmode="decimal" id="${id}" value="${val??''}" placeholder="${ph||''}"></label>`;
V.coach=function(){const p=fitP();if(S.ana&&S.ana.auto&&anaOf(p))S.ana=null;
  if(S.ana||!p||!anaOf(p))return creHead('Crescita','Il tuo coach')+anaHtml(p);
  if(S.retest)return creHead('Fine ciclo','Ripeti i test','<button class="ib" data-g="rtquit" aria-label="Chiudi">×</button>')+testsHtml(p,true);
  if(S.wk)return creHead(S.wk.light?'Seduta leggera':'Allenamento',esc(S.wk.name),'<button class="ib" data-g="wkquit" aria-label="Interrompi">×</button>')+workoutHtml();
  const tab=S.coachTab||'train';
  return creHead('Crescita','Il tuo coach')+`<div class="seg3 rise ctabs">${[['train','Allenamento'],['food','Nutrizione'],['prog','Progressi']].map(([k,l])=>`<button class="${tab===k?'on':''}" data-g="ctab" data-v="${k}">${l}</button>`).join('')}</div>`
    +(tab==='food'?foodHtml(p):tab==='prog'?progHtml(p):trainHtml(p))};
function trainHtml(p){const tg=fitFreq(p),d=fitWeekDone(),letter=fitNextLetter(),rd=readiness(),ses=fitSession(p,letter,{light:rd&&rd.lvl==='low'}),c=ses.cyc,planned=fitPlannedThisWeek(),sug=d+planned.length<tg?fitSuggestSlots(tg-d-planned.length):[],notes=coachNotes().filter(n=>n[3]!=='salute'&&n[3]!=='check').sort((a,b)=>(a[0]==='ok')-(b[0]==='ok')),G=FX().GOALS[fitGoal(p)];
  return `<section class="panel rise" style="--i:0"><div class="cw"><div class="cw-ring">${[...Array(tg)].map((_,i)=>`<i class="${i<d?'on':''}"></i>`).join('')}</div><div><b>${d} su ${tg} ${plur(tg,'allenamento','allenamenti')}</b><span>Ciclo ${c.n}, settimana ${Math.min(c.week,4)} di 4${c.deload?', scarico':''}</span></div>${rd&&rd.lvl==='ok'?`<span class="rdy ok">${rd.label}</span>`:''}</div>
   <div class="nextw"><div><em>Prossima</em><b>${esc(ses.name)}</b><span>${fitDur(p)} minuti · fatica ${ses.rpe} su 10</span></div><button class="btn pri" data-g="wkstart" data-v="${letter}">Inizia</button></div>
   ${subFold('cosed','Gli esercizi',`<ul class="sesl">${ses.ex.map(x=>`<li><b>${esc(x.n)}</b><span>${x.sets} × ${x.r[0]}-${x.r[1]}${x.time?' s':''}${x.uni?' per lato':''}</span></li>`).join('')}<li><b>${esc(ses.cond.n)}</b><span>${ses.cond.min} min</span></li></ul>
   <p class="note" style="margin:8px 0 0">${esc(FX().SPLITS[tg].n)} · ${esc(G.n.toLowerCase())}: ${esc(G.focus)}</p>`,ses.ex.length+' esercizi, '+ses.sets+' serie')}</section>
  ${notes.length?`<section class="panel rise" style="--i:1"><h2>Il coach dice</h2>${notes.map(([tone,t,s])=>`<div class="cnote ${tone}"><b>${esc(t)}</b><span>${esc(s)}</span></div>`).join('')}</section>`:''}
  <section class="panel rise" style="--i:2"><h2>Questa settimana</h2>
   ${planned.map(x=>`<div class="crow"><span>${ico('cal')}</span><b>${cap(dayName(x.d))}${x.e.time?' alle '+x.e.time:''}</b><em>in agenda</em></div>`).join('')}
   ${sug.length?`<p class="note" style="margin:8px 0 6px">Momenti liberi nei giorni che hai indicato, mai due di fila:</p>`+sug.map(x=>`<div class="crow"><span>${ico('spark')}</span><b>${cap(dayName(x.d))} alle ${x.time}</b><button class="btn sm pri" data-g="wkplan" data-v="${x.d}|${x.time}">Aggiungi</button></div>`).join(''):d+planned.length>=tg?'<p class="note" style="margin:6px 0 0">Settimana pianificata.</p>':'<p class="note" style="margin:6px 0 0">Nessun momento libero trovato: aggiungi l\'allenamento a mano in Agenda.</p>'}</section>`}
/* ---------- anamnesi guidata ---------- */
const ANA_STEPS=['Tu','Obiettivo','Punto di partenza','Disponibilità','Limitazioni','Alimentazione','Idoneità','Test iniziali'];
function anaHtml(p){if(!S.ana){const old=anaOf(p);S.ana={step:0,auto:true,a:old?JSON.parse(JSON.stringify(old)):{place:(p&&p.place)||'casa',dur:(p&&p.dur)||60,freq:(p&&p.target)||3,pains:[],equip:[],days:[],parq:[null,null,null,null,null,null,null],diet:'onnivoro',meals:3}}}
  const {step,a}=S.ana,F=FX(),lb=bodyLogs().filter(x=>x.weight).pop();let body='';
  if(step===0)body=`<p class="note" style="margin:0 0 12px">Come un personal trainer al primo incontro: qualche domanda per costruire il programma su di te. Resta tutto cifrato su Atlas.</p>
    <div class="flab">Sesso <small>serve per le stime</small></div><div class="chips">${ach('aset','sex|m','Uomo',a.sex==='m')}${ach('aset','sex|f','Donna',a.sex==='f')}</div>
    <div class="grid2">${numIn('a_by','Anno di nascita',a.by,'es. 1990')}${numIn('a_h','Altezza',a.h,'es. 178','cm')}</div>
    <div class="grid2">${numIn('a_w','Peso',a.w??(lb&&lb.weight),'es. 98,4','kg')}${numIn('a_wa','Vita',a.wa??(lb&&lb.waist),'facoltativo','cm')}</div>`;
  if(step===1)body=`<div class="flab">Obiettivo principale</div><div class="chips col">${Object.entries(F.GOALS).map(([k,g])=>ach('aset','goal|'+k,`<b>${g.n}</b>`,a.goal===k)).join('')}</div>
    <label class="field">Cosa vorresti vedere tra 3 mesi? <small>facoltativo</small><input type="text" id="a_why" value="${esc(a.why||'')}" placeholder="es. salire le scale senza fiatone"></label>`;
  if(step===2)body=`<div class="flab">Esperienza con l'allenamento</div><div class="chips">${[['mai','Mai fatto'],['passato','In passato'],['saltuaria','Ogni tanto'],['regolare','Regolarmente']].map(([k,l])=>ach('aset','exp|'+k,l,a.exp===k)).join('')}</div>
    <div class="flab">Il tuo lavoro</div><div class="chips">${[['seduto','Seduto'],['piedi','In piedi'],['fisico','Fisico']].map(([k,l])=>ach('aset','job|'+k,l,a.job===k)).join('')}</div>
    <div class="grid2">${numIn('a_sl','Sonno medio',a.sl,'es. 7','ore')}<span></span></div>
    <div class="flab">Stress in questo periodo</div><div class="chips">${[1,2,3,4,5].map(n=>ach('aset','stress|'+n,String(n),Number(a.stress)===n)).join('')}</div>`;
  if(step===3)body=`<div class="flab">Allenamenti a settimana</div><div class="chips">${[2,3,4].map(n=>ach('aset','freq|'+n,String(n),Number(a.freq)===n)).join('')}</div>
    <div class="flab">Giorni in cui di solito puoi <small>il coach propone solo questi</small></div><div class="chips">${[1,2,3,4,5,6,0].map(n=>ach('atog','days|'+n,WDN[n],(a.days||[]).map(Number).includes(n))).join('')}</div>
    <div class="flab">Durata</div><div class="chips">${[30,45,60].map(n=>ach('aset','dur|'+n,n+' min',Number(a.dur)===n)).join('')}</div>
    <div class="flab">Dove</div><div class="chips">${ach('aset','place|casa','A casa',a.place==='casa')}${ach('aset','place|palestra','In palestra',a.place==='palestra')}</div>
    ${a.place==='casa'?`<div class="flab">Attrezzi che hai in casa</div><div class="chips">${F.EQUIP.map(([k,l])=>ach('atog','equip|'+k,l,(a.equip||[]).includes(k))).join('')}</div>`:''}`;
  if(step===4)body=`<div class="flab">Hai dolori o vecchi infortuni? <small>gli esercizi a rischio vengono esclusi</small></div><div class="chips">${F.PAINS.map(([k,l])=>ach('atog','pains|'+k,l,(a.pains||[]).includes(k))).join('')}${ach('aset','pains|','Nessuno',!(a.pains||[]).length)}</div>
    <label class="field">Altro da sapere <small>facoltativo</small><input type="text" id="a_pn" value="${esc(a.pn||'')}" placeholder="es. tendinite al gomito l'anno scorso"></label>
    <p class="note">Il coach non sostituisce un fisioterapista: con dolore acuto o che peggiora, fermati e fatti vedere.</p>`;
  if(step===5)body=`<div class="flab">Come mangi</div><div class="chips">${[['onnivoro','Di tutto'],['vegetariano','Vegetariano'],['vegano','Vegano']].map(([k,l])=>ach('aset','diet|'+k,l,a.diet===k)).join('')}</div>
    <div class="flab">Pasti al giorno</div><div class="chips">${[2,3,4,5].map(n=>ach('aset','meals|'+n,String(n),Number(a.meals)===n)).join('')}</div>
    <div class="flab">Colazione</div><div class="chips">${ach('aset','bf|si','La faccio',a.bf==='si')}${ach('aset','bf|no','Di solito no',a.bf==='no')}</div>
    <label class="field">Allergie, intolleranze o cibi che non mangi <small>facoltativo</small><input type="text" id="a_al" value="${esc(a.al||'')}" placeholder="es. lattosio"></label>`;
  if(step===6)body=`<p class="note" style="margin:0 0 10px">Sette domande di idoneità all'attività fisica, le stesse che fa un personal trainer.</p>${F.PARQ.map((q,i)=>`<div class="pq"><span>${esc(q)}</span><div class="chips">${ach('apq',i+'|1','Sì',a.parq[i]===true)}${ach('apq',i+'|0','No',a.parq[i]===false)}</div></div>`).join('')}
    ${a.parq.some(x=>x===true)?`<div class="cnote warn"><b>Parlane con il medico</b><span>${esc(F.PARQ_YES)}</span></div>`:''}`;
  if(step===7)return `<section class="panel"><div class="anahead"><em>${step+1} di ${ANA_STEPS.length}</em><b>${ANA_STEPS[step]}</b></div>${testsBody(a)}
    <div class="anav"><button class="btn" data-g="aprev">Indietro</button><button class="btn pri" data-g="adone">Crea il mio programma</button></div></section>`;
  return `<section class="panel"><div class="anahead"><em>${step+1} di ${ANA_STEPS.length}</em><b>${ANA_STEPS[step]}</b><div class="anabar"><i style="width:${Math.round((step+1)/ANA_STEPS.length*100)}%"></i></div></div>${body}
    <div class="anav">${step?'<button class="btn" data-g="aprev">Indietro</button>':(anaOf(p)?'<button class="btn" data-g="aquit">Annulla</button>':'<span></span>')}<button class="btn pri" data-g="anext">Avanti</button></div></section>`}
function testsBody(a,vals){const F=FX(),knee=(a.pains||[]).includes('ginocchia'),rhrW=(dayLog(todayStr())||{}).rhr;
  return `<p class="note" style="margin:0 0 10px">Quattro prove semplici: servono a scegliere il livello giusto e, ripetute a fine ciclo, a misurare i progressi veri. Se una prova ti dà dolore, lasciala vuota.</p>
   ${F.TESTS.map(t=>t.k==='squat'&&knee?'':`<div class="tst"><b>${t.n}</b><span>${esc(t.x)}</span>${numIn('t_'+t.k,'',(vals&&vals[t.k])??(t.k==='rhr'&&rhrW?Math.round(rhrW):''),t.u)}</div>`).join('')}`}
function testsHtml(p,re){const prev=(p.tests||[]).slice(-1)[0];return `<section class="panel">${prev?`<p class="note" style="margin:0 0 10px">L'ultima volta (${shortDate(prev.date)}): ${FX().TESTS.filter(t=>prev[t.k]!=null).map(t=>`${t.n.toLowerCase()} ${prev[t.k]}`).join(' · ')}.</p>`:''}${testsBody(anaOf(p)||{})}
  <button class="btn pri" data-g="rtsave">Salva e inizia il ciclo ${fitCycle(p).n+1}</button></section>`}
/* ---------- seduta ---------- */
function workoutHtml(){const W=S.wk,ex=W.ex;
  return `${W.lightWhy?`<section class="panel"><div class="cnote ${W.light?'warn':'info'}"><b>${W.light?'Seduta alleggerita':'Recupero basso'}</b><span>${esc(W.lightWhy)}</span></div><button class="btn sm" data-g="wklight">${W.light?'Fai la seduta normale':'Alleggerisci'}</button></section>`:''}
  <section class="panel"><h2>Riscaldamento <small>5-8 minuti</small></h2><ul class="clist">${FX().WARMUP.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>
  ${ex.map((x,i)=>`<section class="panel wex"><h2>${esc(x.n)} <small>${esc(FX().PAT_N[x.pat]||'')}</small></h2>
   <p class="note" style="margin:0 0 6px">${x.sets} serie × ${x.r[0]}-${x.r[1]} ${x.time?'secondi':'ripetizioni'}${x.uni?' per lato':''} · recupero ${W.rest} s · livello ${x.pos} di ${x.of}${x.pos===x.of&&!x.isLoad?' (l\'ultimo: scendi in 3 secondi per renderlo più duro)':''}${x.isLoad?` · carico ${x.load?String(x.load).replace('.',',')+' kg':'da scegliere'}`:''}</p>
   <details class="cue"><summary>Come si fa</summary><p>${esc(x.cue)}</p></details>
   ${x.isLoad?`<label class="field" style="margin-bottom:8px">Carico (kg)<input type="text" inputmode="decimal" data-gw="load" data-i="${i}" value="${x.loadIn??x.load??''}"></label>`:''}
   <div class="sets">${[...Array(x.sets)].map((_,j)=>`<label><span>Serie ${j+1}</span><input type="number" inputmode="numeric" data-gw="rep" data-i="${i}" data-j="${j}" value="${x.reps[j]??''}" placeholder="${x.r[1]}"></label>`).join('')}</div>
   <button class="btn sm" data-g="rest">Recupero ${W.rest} s</button></section>`).join('')}
  <section class="panel"><h2>${esc(W.cond.n)} <small>${W.cond.min} minuti</small></h2><p style="margin:0">${esc(W.cond.x)}</p></section>
  <section class="panel"><h2>Defaticamento <small>5 minuti</small></h2><ul class="clist">${FX().COOL.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>
  <section class="panel"><h2>Com'è andata?</h2><div class="flab">Fatica, da 1 (facile) a 10 (al limite) <small>obiettivo ${W.rpe}</small></div>
   <div class="chips rpe">${[...Array(10)].map((_,k)=>ach('wkrpe',k+1,String(k+1),W.rpe_in===k+1)).join('')}</div>
   <div class="flab">Dolore alle articolazioni? <small>non la normale fatica muscolare</small></div><div class="chips">${[...new Set(ex.map(x=>x.pat))].map(k=>ach('wkpain',k,FX().PAT_N[k]||k,(W.pain||[]).includes(k))).join('')}</div></section>
  <button class="save" data-g="wkdone">Allenamento finito</button>`}
/* ---------- alimentazione ---------- */
function foodHtml(p){const a=anaOf(p),T=nutTargets(p),N=nutState(p),FD=GR.food||{},t=todayStr(),trainDay=dayEvents(t).some(e=>/^Allenamento/i.test(e.title))||wlogs().some(x=>x.date===t),w=weightTrend();
  const tip=FD.TIPS[Math.floor(Date.parse(t)/864e5)%FD.TIPS.length];
  return `<section class="panel rise" style="--i:0"><h2>Abitudine ${N.i+1} di ${N.H.length}</h2><div class="habit"><b>${esc(N.cur.t)}</b><span>${esc(N.cur.w)}</span></div>
   <ul class="clist">${N.cur.how.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
   <div class="flab">${esc(N.cur.q)}</div><div class="chips">${ach('hab','1','Sì',N.today===true)}${ach('hab','0','Non oggi',N.today===false)}</div>
   <div class="hdots" aria-label="Ultimi 14 giorni">${N.marks.map(m=>`<i class="${m===true?'y':m===false?'n':''}"></i>`).join('')}</div>
   <p class="note" style="margin:6px 0 0">${N.yes} su 14 giorni. Si passa alla prossima quando la rispetti almeno 5 giorni su 7 per due settimane.</p>
   ${N.ready?`<button class="btn pri" data-g="hnext">Passa alla prossima abitudine</button>`:''}</section>
  <section class="panel rise" style="--i:1"><h2>I tuoi numeri guida <small>stima indicativa</small></h2>
   ${T?`<div class="ngrid"><div class="wide"><em>Calorie al giorno</em><b>${T.kcal[0].toLocaleString('it-IT')}–${T.kcal[1].toLocaleString('it-IT')}</b><span>kcal</span></div><div><em>Proteine</em><b>${T.prot[0]}–${T.prot[1]}</b><span>g al giorno, ${T.palms} ${plur(T.palms,'palmo','palmi')} a pasto</span></div><div><em>Acqua</em><b>${fmt1(T.water)}</b><span>litri${trainDay?', +0,5 oggi':''}</span></div></div>
    ${subFold('conum','Come sono calcolati',`<p class="note" style="margin:0">Calcolata su peso, altezza, età, lavoro e allenamenti (consumo stimato ${T.tdee.toLocaleString('it-IT')} kcal). Per l'obiettivo «${esc(FX().GOALS[T.goal].n.toLowerCase())}» ${T.goal==='grasso'?'c\'è un taglio moderato, mai sotto il metabolismo di base':'resta vicina al consumo'}. Non è una dieta: è un punto di partenza che il coach corregge guardando il peso.</p>`)}
    ${w&&T.goal==='grasso'&&w.per>-0.15&&-daysTo(w.since)>=20?`<div class="cnote warn"><b>Il peso è fermo da 3 settimane</b><span>Abbassa la stima di 150 kcal: di solito basta un condimento o uno spuntino in meno.</span></div><button class="btn sm" data-g="nadj" data-v="-150">Aggiorna la stima</button>`:''}
    ${T.adj?`<p class="note">Correzione applicata: ${T.adj} kcal. <button class="lnk" data-g="nadj" data-v="0">Annulla</button></p>`:''}`:'<p class="note">Completa l\'anamnesi con altezza, età e peso per vedere i numeri.</p>'}</section>
  <section class="panel rise" style="--i:2"><h2>${trainDay?'Oggi ti alleni':'Oggi riposo'}</h2>
   ${trainDay?`<p style="margin:0 0 8px">${esc(FD.TRAIN_FOOD.pre)}</p><p style="margin:0">${esc(FD.TRAIN_FOOD.post)}</p>`:`<p style="margin:0">${esc(FD.TRAIN_FOOD.rest)}</p>`}
   <p class="note" style="margin:10px 0 0"><b>Consiglio del giorno.</b> ${esc(tip)}</p></section>
  ${fold('coprot','Le tue fonti di proteine',`<p style="margin:0">${esc(FD.PROTEIN[(a&&a.diet)||'onnivoro'])}</p>${a&&a.al?`<p class="note">Escludi sempre: ${esc(a.al)}.</p>`:''}`,false)}
  <p class="note" style="padding:0 6px">Indicazioni generali per persone sane. Con una malattia, in gravidanza o se assumi farmaci, il riferimento è il medico o un nutrizionista.</p>`}
/* riquadro richiudibile dentro un pannello, e misure registrate con la possibilità di togliere quella sbagliata */
const subFold=(key,title,body,n)=>`<details class="fold sub" data-fold="${key}"${ls.get('fold.'+key)==='1'?' open':''}><summary><h2>${title}${n?` <small>${n}</small>`:''}</h2></summary>${body}</details>`;
const logRows=(l,txt)=>l.map(x=>`<div class="crow lgrow"><b>${txt(x)}<em>${shortDate(x.date)}${x.time?' alle '+x.time:''}</em></b><button class="btn sm" data-g="logdel" data-v="${x.id}" aria-label="Togli la misura del ${shortDate(x.date)}">Togli</button></div>`).join('');
/* ---------- progressi ---------- */
function progHtml(p){const a=anaOf(p),tests=p.tests||[],first=tests[0],last=tests[tests.length-1],c=fitCycle(p),cs=cycleStats(p,c.n),lb=bodyLogs().filter(x=>x.weight).pop(),w=weightTrend(),F=FX();
  const pats=['squat','cerniera','spinta','tirata','spalle','core','core2'];
  const due=!lb||-daysTo(lb.date)>=7,bl=bodyLogs().filter(x=>x.weight),kg=x=>String(x).replace('.',',')+' kg';
  const form=`<div class="grid2" style="margin-top:12px"><label class="field">Peso (kg)<input type="text" inputmode="decimal" id="gw" placeholder="es. 98,4"></label><label class="field">Vita (cm)<input type="text" inputmode="decimal" id="gwa" placeholder="facoltativo"></label></div><button class="btn${due?' pri':''}" style="margin-top:10px" data-g="bodysave">Registra check-in</button>`;
  return `<section class="panel rise" style="--i:0" data-fold="cocheck"><h2>Peso e misure <small>${due?'check-in da fare':'prossimo '+dayName(addDays(lb.date,7))}</small></h2>
   ${lb?`<p class="cbig num">${kg(lb.weight)}${lb.waist?` · vita ${String(lb.waist).replace('.',',')} cm`:''}</p><p class="note" style="margin:0 0 10px">${shortDate(lb.date)}${w?` · ${w.per>=0?'+':''}${fmt1(w.per)} kg a settimana`:''}</p>`:''}
   ${bl.length>1?`<div class="wspark">${(()=>{const b=bl.slice(-12),mn=Math.min(...b.map(x=>x.weight)),mx=Math.max(...b.map(x=>x.weight)),r=Math.max(.5,mx-mn);return b.map(x=>`<i title="${x.weight}" style="height:${20+(x.weight-mn)/r*60}%"></i>`).join('')})()}</div>`:''}
   ${due?form:subFold('coform','Nuovo check-in',form)}
   ${bl.length?subFold('cobody','Misure registrate',logRows(bl.slice(-8).reverse(),x=>`${kg(x.weight)}${x.waist?` · ${String(x.waist).replace('.',',')} cm`:''}`),bl.length):''}</section>
  <section class="panel rise" style="--i:1"><h2>Ciclo ${c.n} <small>settimana ${Math.min(c.week,4)} di 4</small></h2>
   <p style="margin:0 0 10px">${cs.done} ${plur(cs.done,'seduta','sedute')} su ${cs.target} previste${cs.rpe?`, fatica media ${fmt1(cs.rpe)} su 10`:''}.</p>
   ${tests.length?`<table class="tbl"><tr><th>Test</th><th>${shortDate(first.date)}</th>${tests.length>1?`<th>${shortDate(last.date)}</th><th></th>`:''}</tr>${F.TESTS.map(t=>{const f=first[t.k],l=last[t.k];if(f==null&&l==null)return '';const dlt=f!=null&&l!=null?l-f:null,better=t.k==='rhr'?dlt<0:dlt>0;
     return `<tr><td>${t.n}</td><td class="num">${f??'—'}</td>${tests.length>1?`<td class="num">${l??'—'}</td><td class="num ${dlt?better?'up':'dn':''}">${dlt?(dlt>0?'+':'')+dlt:''}</td>`:''}</tr>`}).join('')}</table>`:''}
   <button class="btn${c.over?' pri':''}" style="margin-top:12px" data-g="rtopen">${c.over?'Ciclo finito: ripeti i test':tests.length?'Ripeti i test':'Fai i test'}</button></section>
  ${fold('colev','I tuoi livelli',`${pats.map(k=>{const ce=curEx(p,k);return ce.e?`<div class="crow lvrow"><span class="lvl">${ce.idx+1}/${ce.lad.length}</span><b>${esc(ce.e.n)}<em>${esc(F.PAT_N[k])}${ce.load?' · '+String(ce.load).replace('.',',')+' kg':''}</em></b></div>`:''}).join('')}
   <p class="note">Si sale quando completi il massimo delle ripetizioni in tutte le serie con fatica fino a 8. Con dolore si scende di un livello.</p>`,false)}
  <section class="panel rise" style="--i:4"><h2>La tua anamnesi</h2>
   <p style="margin:0 0 6px">${esc(F.GOALS[fitGoal(p)].n)} · ${fitFreq(p)} × ${fitDur(p)} min ${fitPlace(p)==='casa'?'a casa':'in palestra'}${(a.pains||[]).length?' · attenzione a '+a.pains.map(x=>(F.PAINS.find(y=>y[0]===x)||[0,x])[1].toLowerCase()).join(', '):''}</p>
   ${a.why?`<p class="note" style="margin:0 0 8px">Il tuo perché: «${esc(a.why)}»</p>`:''}
   <button class="btn" style="margin-top:10px" data-g="aedit">Modifica anamnesi</button></section>`}
/* ---------- anamnesi: lettura e salvataggio ---------- */
function anaRead(){const A=S.ana&&S.ana.a;if(!A)return;const num=id=>{const el=document.getElementById(id);if(!el)return undefined;const x=parseFloat(String(el.value).replace(',','.'));return x>0?x:null};const txt=id=>{const el=document.getElementById(id);return el?el.value.trim():undefined};
  for(const [id,k] of [['a_by','by'],['a_h','h'],['a_w','w'],['a_wa','wa'],['a_sl','sl']]){const x=num(id);if(x!==undefined)A[k]=x}
  for(const [id,k] of [['a_why','why'],['a_pn','pn'],['a_al','al']]){const x=txt(id);if(x!==undefined)A[k]=x}}
function readTests(){const T={date:todayStr()};let n=0;for(const t of FX().TESTS){const el=document.getElementById('t_'+t.k);if(!el)continue;const x=parseInt(el.value);if(x>=0&&el.value!==''){T[t.k]=x;n++}}return n?T:null}
async function anaSave(withTests){const A=S.ana.a,p0=fitP(),t=todayStr(),fresh=!p0||!anaOf(p0);A.parq=(A.parq||[]).map(Boolean);
  let tests=(p0&&p0.tests)||[];if(withTests){const T=readTests();if(T)tests=[...tests,T]}
  const base=p0||{_k:'fitp',id:'fitp',start:t,prog:{}};
  const rec={...base,ana:A,place:A.place,target:A.freq,dur:A.dur,tests,cyc:fresh?{n:1,start:t}:(base.cyc||{n:1,start:t}),prog:fresh?{}:(base.prog||{}),nut:base.nut||{h:0,from:t}};
  const items=[rec];if(A.w&&!bodyLogs().some(x=>x.date===t))items.push({_k:'body',id:nid(),date:t,weight:A.w,waist:A.wa||null});
  S.ana=null;S.coachTab='train';if(await saveItems(items))toast(fresh?'Programma pronto: ciclo 1, settimana 1':'Anamnesi aggiornata: il programma si adatta');scrollTo(0,0)}
/* ---------- salute: import dal comando «Atlas Salute» ---------- */
const HK_KEYS={passi:'steps',steps:'steps',kcal:'kcal',energia:'kcal',calorie:'kcal',attiva:'kcal',esercizio:'exm',exercise:'exm',minuti:'exm',riposo:'rhr',rhr:'rhr',battito:'rhr',hrv:'hrv',vo2:'vo2',vo2max:'vo2',sonno:'sleep',sleep:'sleep',peso:'weight',weight:'weight'};
const HK_RANGE={steps:[0,100000],kcal:[0,10000],exm:[0,600],rhr:[25,150],hrv:[5,300],vo2:[10,90],sleep:[0,16],weight:[30,300]};
function parseHealth(txt){const vals={},s=String(txt||'');let m;const re=/([a-zA-Zàèéìòù0-9]+)\s*[=:]\s*(\d[\d.,:]*)/g;
  const dm=s.match(/\b(?:d|data|date)\s*[=:]\s*(\d{4}-\d\d-\d\d)/i);
  while((m=re.exec(s))){const k=HK_KEYS[m[1].toLowerCase()];if(!k)continue;let raw=m[2].replace(/[.,:]$/,''),v;
    if(k==='sleep'&&/^\d+:\d\d$/.test(raw)){const [h,mi]=raw.split(':').map(Number);v=h+mi/60}
    else{if(['steps','kcal','exm'].includes(k)&&/^\d{1,3}([.,]\d{3})+$/.test(raw))raw=raw.replace(/[.,]/g,'');v=parseFloat(raw.replace(',','.'))}
    if(!isFinite(v))continue;if(k==='sleep')v=v>1440?v/3600:v>24?v/60:v;
    if(['steps','kcal','exm','rhr'].includes(k))v=Math.round(v);else v=Math.round(v*10)/10;
    const [lo,hi]=HK_RANGE[k];if(v<lo||v>hi||(v===0&&k!=='exm'))continue;vals[k]=v}
  return {vals,n:Object.keys(vals).length,date:dm?dm[1]:null}}
async function hkImport(txt){if(!/ATLAS-SALUTE/i.test(txt||'')&&!/(passi|riposo|hrv|sonno|steps)\s*[=:]/i.test(txt||'')){toast('Negli appunti non ci sono dati del comando Atlas Salute');S.hkManual=true;draw();return}
  const r=parseHealth(txt);if(!r.n){toast('Nessun valore riconosciuto');return}
  const t=todayStr(),y=addDays(t,-1),by={};for(const [k,v] of Object.entries(r.vals)){if(k==='weight')continue;const d=r.date||(['steps','kcal','exm'].includes(k)?y:t);(by[d]=by[d]||{})[k]=v}
  const items=Object.entries(by).map(([d,vals])=>({...(dayLog(d)||{_k:'daylog',id:nid(),date:d}),...vals,src:'watch'}));
  if(r.vals.weight){const d=r.date||t,cur=bodyLogs().find(x=>x.date===d);items.push({...(cur||{_k:'body',id:nid(),date:d}),weight:r.vals.weight,waist:(cur&&cur.waist)||null})}
  ls.set('hkWait','');S.hkManual=false;try{ls.set('hkLast',String(Date.now()))}catch(e){}
  if(await saveItems(items))toast(`Importati ${r.n} ${plur(r.n,'valore','valori')} dall'Apple Watch`)}
/* il comando si apre fuori da Atlas: al ritorno, anche se l'app è ripartita, il pulsante diventa «Importa» per 10 minuti */
const hkPending=()=>Date.now()-(Number(ls.get('hkWait'))||0)<6e5;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&hkPending()&&(S.view==='salute'||S.view==='crescita')){toast('Tocca «Importa» per salvare i dati copiati');draw()}});
/* ---------- salute: andamenti e segnali ---------- */
function bpClass(s,d){return s>=140||d>=90?['bad','Alta']:s>=120||d>=70?['warn','Elevata']:['ok','Nella norma']}
function healthNotes(){const out=[],t=todayStr(),rb=hkBase('rhr');
  if(rb){const l=hkSeries('rhr',3).filter(x=>x.date>addDays(t,-3));if(l.length===3&&l.every(x=>x.rhr>=rb+7))out.push(['warn','Battito a riposo alto da 3 giorni',`Circa ${Math.round(l[2].rhr-rb)} battiti sopra il tuo solito. Può essere stanchezza, stress, alcol o un malanno in arrivo: riposa di più e alleggerisci gli allenamenti. Se continua o hai altri sintomi, senti il medico.`])}
  const sl=avgLast('sleep',7);if(sl!=null&&sl<6)out.push(['info','Dormi meno di 6 ore',`Media ${fmt1(sl)} ore negli ultimi 7 giorni. Il sonno è il primo strumento di recupero: prova orari regolari e niente schermi nell'ultima mezz'ora.`]);else if(sl!=null&&sl<7)out.push(['info','Dormi poco',`Media ${fmt1(sl)} ore: sotto le 7 il recupero e la fame peggiorano. Prova ad andare a letto 30 minuti prima.`]);
  const st=avgLast('steps',7);if(st!=null&&st<4000)out.push(['info','Poco movimento',`Media ${Math.round(st).toLocaleString('it-IT')} passi. Due camminate di 10 minuti al giorno fanno già la differenza.`]);else if(st!=null&&st<stepsGoal()*.85)out.push(['info','Passi sotto l\'obiettivo',`Media ${Math.round(st).toLocaleString('it-IT')} al giorno, obiettivo ${stepsGoal().toLocaleString('it-IT')}. Una camminata di 15 minuti dopo pranzo vale circa 1.500 passi.`]);
  const bp=itemsOf('bp').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(-3),hi=bp.filter(x=>x.sys>=140||x.dia>=90).length;
  if(hi>=2)out.push(['warn','Pressione alta in più misurazioni','Due o più misurazioni recenti sopra 140/90: parlane con il tuo medico.']);else if(hi===1)out.push(['info','Una misurazione alta','Rimisurala dopo 5 minuti seduto e tranquillo, alla stessa ora per qualche giorno.']);
  return out}
function hkSpark(field){const t=todayStr(),days=[...Array(14)].map((_,i)=>addDays(t,-13+i)),vals=days.map(d=>{const x=dayLog(d);return x&&x[field]!=null?x[field]:null}),nn=vals.filter(v=>v!=null);
  if(nn.length<2)return '';const mn=Math.min(...nn),mx=Math.max(...nn),r=Math.max(1e-6,mx-mn);return `<div class="hsp">${vals.map(v=>`<i style="height:${v==null?0:15+(v-mn)/r*85}%"></i>`).join('')}</div>`}
function hkTile(label,field,unit,mode){const l=hkSeries(field,7);if(!l.length)return `<div class="htile"><em>${label}</em><b class="mut">—</b><span>nessun dato</span></div>`;
  const base=hkBase(field),last=l[l.length-1],v=mode==='avg'?l.reduce((s,x)=>s+x[field],0)/l.length:last[field],f=x=>field==='sleep'||field==='vo2'?fmt1(x):Math.round(x).toLocaleString('it-IT');
  let sub=mode==='avg'?`media ${l.length} ${plur(l.length,'giorno','giorni')}`:shortDate(last.date);
  if(field==='steps')sub+=` · obiettivo ${stepsGoal().toLocaleString('it-IT')}`;else if(base!=null&&mode!=='avg'){const dlt=v-base;sub+=` · di solito ${f(base)}`;if(Math.abs(dlt)>=1)sub+=` (${dlt>0?'+':''}${f(dlt)})`}
  return `<div class="htile"><em>${label}</em><b>${f(v)} <small>${unit}</small></b><span>${sub}</span>${hkSpark(field)}</div>`}
V.salute=function(){const t=todayStr(),rd=readiness(),lw=itemsOf('daylog').filter(x=>x.src==='watch').map(x=>x.date).sort().pop(),hl=Number(ls.get('hkLast'))||0,last=[hl?isoOf(new Date(hl)):'',lw||''].sort().pop(),wait=hkPending(),notes=healthNotes(),H=GR.health||{steps:[]},bp=itemsOf('bp').sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)),d=dayLog(t)||{},lb=bp[0],bc=lb?bpClass(lb.sys,lb.dia):null;
  const paste=`<button class="${wait?'btn pri':'lnk'}" data-g="hkpaste">Importa i dati copiati</button>`,run=`<button class="${wait?'lnk':'btn pri'}" data-g="hkrun">${wait?'Ripeti il comando':'Aggiorna da Apple Watch'}</button>`;
  const bform=`<div class="grid3"><label class="field">Massima<input type="number" inputmode="numeric" id="bps" placeholder="120"></label><label class="field">Minima<input type="number" inputmode="numeric" id="bpd" placeholder="80"></label><label class="field">Battito<input type="number" inputmode="numeric" id="bph" placeholder="64"></label></div>
   <button class="btn" style="margin-top:10px" data-g="bpsave">Registra pressione</button><p class="note" style="margin:8px 0 0">Misurala seduto, dopo 5 minuti di riposo, braccio all'altezza del cuore. Sopra 140/90 in più misurazioni parlane con il medico.</p>`;
  const how=`<p class="note" style="margin:0 0 8px">Il comando legge i dati sul telefono e li copia; qui li importi e Atlas li cifra. Non passano da nessun altro servizio.</p><ol class="hsteps">${H.steps.map(([a,b])=>`<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ol><p class="note">${esc(H.note)}</p>`;
  return creHead('Crescita','Salute')+`
  <section class="panel rise" style="--i:0"><h2>Apple Watch <small>${last?'aggiornato '+dayName(last):'mai aggiornato'}</small></h2>
   <div class="hkbtns">${wait?paste+run:run+paste}</div>
   ${S.hkManual?`<label class="field" style="margin-top:10px">Incolla il testo del comando<textarea id="hktxt" rows="3" placeholder="ATLAS-SALUTE passi=8123 riposo=58 …"></textarea></label><button class="btn" data-g="hktext">Importa</button>`:''}</section>
  ${last?'':`<section class="panel"><h2>Prima volta: crea il comando «${esc(H.shortcut)}»</h2>${how}</section>`}
  ${rd?`<section class="panel rise" style="--i:1"><h2>Prontezza di oggi</h2><div class="rdbig ${rd.lvl}"><b>${rd.label}</b><span>${esc(cap(rd.why.join(', ')))}. ${esc(rd.tip)}</span></div></section>`:''}
  ${notes.length?`<section class="panel rise" style="--i:2"><h2>Da tenere d'occhio</h2>${notes.map(([tone,a,b])=>`<div class="cnote ${tone}"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</section>`:''}
  ${lw||d.steps!=null||d.sleep!=null||d.rhr!=null?`<section class="panel rise" style="--i:3"><h2>Ultimi 7 giorni</h2><div class="hgrid">
   ${hkTile('Passi','steps','','avg')}${hkTile('Sonno','sleep','ore','avg')}${hkTile('Battito a riposo','rhr','bpm')}${hkTile('HRV','hrv','ms')}${hkTile('VO2 max','vo2','')}${hkTile('Energia attiva','kcal','kcal','avg')}</div>
   <p class="note" style="margin:8px 0 0">«Di solito» è la tua mediana delle ultime 4 settimane: la prontezza si calcola su quella.</p></section>`:''}
  <section class="panel rise" style="--i:4"><h2>Pressione <small>misurata a mano</small></h2>
   ${lb?`<p class="cbig num">${lb.sys}/${lb.dia}${lb.hr?` <small>· ${lb.hr} bpm</small>`:''}</p><p class="note" style="margin:0"><span class="tag ${bc[0]==='ok'?'good':bc[0]}">${bc[1]}</span> ${shortDate(lb.date)} alle ${lb.time}</p>
   ${subFold('hkbp','Nuova misurazione',bform)}${subFold('hkbpl','Misurazioni registrate',logRows(bp.slice(0,8),x=>`${x.sys}/${x.dia}${x.hr?` · ${x.hr} bpm`:''}`),bp.length)}`:bform}</section>
  ${fold('hkday','Inserisci a mano, senza orologio',`<div class="grid3"><label class="field">Passi<input type="number" inputmode="numeric" id="gsteps" value="${d.steps??''}" placeholder="6500"></label><label class="field">Sonno (ore)<input type="text" inputmode="decimal" id="gsleep" value="${d.sleep!=null?String(d.sleep).replace('.',','):''}" placeholder="7"></label><label class="field">Battito<input type="number" inputmode="numeric" id="grhr" value="${d.rhr??''}" placeholder="60"></label></div><button class="btn" style="margin-top:10px" data-g="daysave">Salva oggi</button>`,false)}
  ${last?fold('hkcmd','Come creare il comando «'+esc(H.shortcut)+'»',how,false):''}
  <p class="note" style="padding:0 6px">Atlas mostra andamenti e segnali generali, non fa diagnosi. Per sintomi o valori che ti preoccupano, il riferimento è il medico.</p>`};
/* ---------- Crescita: panoramica di oggi ----------
   Un nucleo stile Atlas con un arco per area (coach, salute, piano, chitarra, inglese),
   la «giornata di crescita» (poche cose concrete, che si spuntano da sole quando le fai) e il brief parlato. */
const CRE_COL={coach:'#E8A065',salute:'#E58A9A',piano:'#D9B77C',chitarra:'#7FBF95',inglese:'#8FADDE'};
const EDU_VIEW_OF={piano:'pianoforte',chitarra:'chitarra',inglese:'inglese'};
function eduToday(k){const r=eduRec(k),t=todayStr();return Object.values(r.done||{}).includes(t)||Object.values(r.checks||{}).some(v=>v&&(v.d===t||v===t))}
/* sessione d'inglese da fare adesso: la tappa in corso, oppure il ripasso quando sono tutte finite */
const duoCur=r=>duoSkills().findIndex((s,i)=>duoUnlocked(i,r)&&(r.sk[s.id]||0)<3);
const duoNextAct=r=>{const i=duoCur(r);return i>=0?'duostart|'+i:duoDue(r).length?'duorev|':'duostart|'+Math.max(0,duoSkills().length-1)};
function creData(){const t=todayStr(),p=fitP(),A=p&&anaOf(p),d=dayLog(t)||{},y=dayLog(addDays(t,-1))||{},rd=A?readiness():null,dr=duoRec(),xp=dr.days[t]||0,goal=dr.goal||20,streak=duoStreak(dr);
  const trainToday=dayEvents(t).find(e=>/^Allenamento/i.test(e.title)),trained=wlogs().some(x=>x.date===t),N=A?nutState(p):null,lb=bodyLogs().filter(x=>x.weight).pop(),hk=itemsOf('daylog').filter(x=>x.src==='watch').sort((a,b)=>a.date.localeCompare(b.date)).pop();
  const edu={};for(const k of EDU_KEYS){const s=eduState(k),a=eduNextAppt(k),r=eduRec(k),last=Object.values(r.done||{}).sort().pop();edu[k]={s,a,today:!!(a&&a.d===t),done:eduToday(k),gap:last?-daysTo(last):null}}
  const day=[];
  if(!A)day.push({k:'coach',t:'Anamnesi e programma',s:'Qualche domanda e il coach costruisce il programma.',done:false,act:['crego','coach|train','Inizia']});
  if(A&&fitCycle(p).over)day.push({k:'coach',t:'Test di fine ciclo',s:'Misurano i progressi e aprono il ciclo nuovo.',done:false,act:['growth','rtopen|','Inizia']});
  if(A){if(trainToday||trained)day.push({k:'coach',t:trained?'Allenamento fatto':`${FX().SES_N[fitNextLetter()]}${trainToday&&trainToday.time?' alle '+trainToday.time:''}`,s:trained?'Ottimo: registrato.':rd&&rd.lvl==='low'?'Recupero basso: il coach l\'ha già alleggerita.':'Fatica obiettivo '+fitSession(p,fitNextLetter()).rpe+' su 10.',done:trained,act:trained?null:['growth','wkstart|'+fitNextLetter(),'Inizia']});
    else day.push({k:'coach',t:'Giorno senza allenamento',s:'Recupero attivo: una camminata di 20 minuti a passo svelto.',done:(d.steps||0)>=stepsGoal(),act:null});
    if(N)day.push({k:'coach',t:N.cur.t,s:N.cur.q,done:N.today===true,no:N.today===false,act:N.today==null?['growth','hab|1','Sì']:null,act2:N.today==null?['growth','hab|0','No']:null});
    if(!lb||-daysTo(lb.date)>=7)day.push({k:'coach',t:'Check-in settimanale',s:'Peso al mattino a digiuno e vita: 30 secondi.',done:false,act:['crego','coach|prog|cocheck','Registra']})}
  day.push({k:'salute',t:'Dati dell\'Apple Watch',s:hkPending()?'Il comando li ha copiati: ora importali.':'Sonno, battito e passi per la prontezza.',done:!!(hk&&hk.date===t),act:hk&&hk.date===t?null:hkPending()?['growth','hkpaste|','Importa']:['hkrun','','Aggiorna']});
  for(const k of ['piano','chitarra']){const e=edu[k];if(!e||!(e.today||e.done))continue;day.push({k,t:`${GR.edu[k].n}${e.a&&e.a.d===t?' alle '+e.a.time:''}`,s:e.s.next?e.s.next.t:e.s.testReady?'Verifica del modulo':'Ripasso libero',done:e.done,act:e.done?null:e.s.next||e.s.testReady?['growth',`lesopen|${k}|${e.s.next?e.s.next.id:'test'}`,'Inizia']:['go',EDU_VIEW_OF[k],'Apri']})}
  if(EDU_KEYS.includes('inglese'))day.push({k:'inglese',t:`Inglese: ${Math.min(xp,goal)} su ${goal} XP`,s:streak?`Serie di ${streak} ${plur(streak,'giorno','giorni')}: non interromperla.`:'Una sessione da 5 minuti basta per partire.',done:xp>=goal,act:xp>=goal?null:['growth',duoNextAct(dr),'Inizia']});
  return {t,p,A,d,y,rd,dr,xp,goal,streak,trainToday,trained,N,lb,hk,edu,day}}
function creBrief(D){D=D||creData();const out=[],h=new Date().getHours(),left=D.day.filter(x=>!x.done&&!x.no);
  if(!D.A)out.push('Il coach aspetta la tua anamnesi: dieci minuti e il programma è su misura.');
  else if(D.trained)out.push('Allenamento di oggi fatto.');else if(D.trainToday)out.push(`Oggi ti alleni${D.trainToday.time?' alle '+D.trainToday.time:''}: ${FX().SES_N[fitNextLetter()]}.`);
  else{const done=fitWeekDone(),tg=fitFreq(D.p);out.push(`Settimana: ${done} ${plur(done,'allenamento','allenamenti')} su ${tg}.`)}
  if(D.rd)out.push(D.rd.lvl==='ok'?'Recupero buono.':D.rd.label+': '+D.rd.why[0]+'.');
  for(const k of ['piano','chitarra']){const e=D.edu[k];if(e&&e.today&&!e.done)out.push(`${h<18?'Stasera':'Adesso'} ${GR.edu[k].n.toLowerCase()} alle ${e.a.time}${e.s.next?': «'+e.s.next.t+'»':''}.`)}
  if(EDU_KEYS.includes('inglese'))out.push(D.xp>=D.goal?`Inglese: obiettivo raggiunto${D.streak>1?', serie di '+D.streak+' giorni':''}.`:`Inglese: ${D.goal-Math.min(D.xp,D.goal)} XP all'obiettivo${D.streak?', serie di '+D.streak+' '+plur(D.streak,'giorno','giorni'):''}.`);
  out.push(left.length?`Ti ${plur(left.length,'manca','mancano')} ${left.length} ${plur(left.length,'cosa','cose')} per chiudere la giornata.`:'Giornata di crescita completata.');
  return out.join(' ')}
const creArc=(r,frac,col,delay)=>{const C=2*Math.PI*r,f=Math.max(0.002,Math.min(1,frac||0));return `<circle class="trk" cx="110" cy="110" r="${r}"/><circle class="arc" cx="110" cy="110" r="${r}" style="stroke:${col};--c:${C.toFixed(1)};--o:${(C*(1-f)).toFixed(1)};animation-delay:${delay}ms;filter:drop-shadow(0 0 3px ${col}88)" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-f)).toFixed(1)}"/>`};
/* prossimi appuntamenti che non sono di oggi: uno per area, aprono il punto dove si gestiscono */
function creNext(D){const t=D.t,out=[];
  if(D.A){const pl=fitPlannedThisWeek().find(x=>x.d>t),miss=fitFreq(D.p)-fitWeekDone()-fitPlannedThisWeek().length;
    if(pl)out.push({k:'coach',go:'coach',t:'Allenamento',w:pl.d,h:pl.e.time});else if(miss>0)out.push({k:'coach',go:'coach',t:'Allenamento',no:`${miss} da pianificare`})}
  for(const k of EDU_KEYS){const r=eduRec(k),e=D.edu[k];if(!(r.sched||[]).length)continue;const go=EDU_VIEW_OF[k],sec='esched_'+k;
    if(!(r.evIds||[]).length){out.push({k,go,sec,t:GR.edu[k].n,no:'da mettere in agenda'});continue}
    let b=null;for(const s of r.sched)for(let i=1;i<=7;i++){const d=addDays(t,i);if(new Date(d+'T12:00:00').getDay()===Number(s.wd)){if(!b||d+s.time<b.d+b.time)b={d,time:s.time};break}}
    if(b)out.push({k,go,sec,t:GR.edu[k].n,w:b.d,h:b.time,gap:e.gap>=5&&!e.today?e.gap:0})}
  return out.sort((a,b)=>(a.w||'9').localeCompare(b.w||'9'))}
V.crescita=function(){const D=creData(),doneN=D.day.filter(x=>x.done).length,tot=D.day.length,p=D.p,A=D.A,c=A&&fitCycle(p),wd=A?fitWeekDone():0,rdN=D.rd?{ok:'buono',mid:'medio',low:'basso'}[D.rd.lvl]:'—';
  const edu=k=>{const s=D.edu[k]&&D.edu[k].s;return s&&{go:EDU_VIEW_OF[k],label:k==='piano'?'Piano':GR.edu[k].n,ic:'music',col:CRE_COL[k],frac:s.modDone/Math.max(1,s.ls.length),val:s.testReady?'verifica':s.ls.length?s.modDone+'/'+s.ls.length:'in arrivo',aria:'lezioni del modulo '+(s.m+1)}};
  const head=!A?'Comincia dal coach':c.over?'Ciclo '+c.n+' finito':`Ciclo ${c.n}, settimana ${Math.min(c.week,4)} di 4${c.deload?' · scarico':''}`,next=creNext(D);
  const btn=(a,pri)=>a?`<button class="btn sm${pri?' pri':''}" data-act="${a[0]}" data-v="${esc(a[1])}">${a[2]}</button>`:'';
  return `<header class="hm-top"><p class="hm-date">${head}</p><button class="hx-spk" data-act="crespeak" aria-label="Ascolta il brief">${ico('vol')}</button></header>
   ${hubHtml({area:'cre',mini:true,big:String(doneN),small:'/'+tot,label:doneN>=tot?'giornata chiusa':'fatte oggi',nodes:[
     {go:'coach',label:'Coach',ic:'fit',col:CRE_COL.coach,frac:A?wd/fitFreq(p):0,val:A?wd+'/'+fitFreq(p):'inizia',aria:'allenamenti della settimana'},
     {go:'salute',label:'Recupero',ic:'heart',col:CRE_COL.salute,frac:D.rd?{ok:1,mid:.6,low:.3}[D.rd.lvl]:0,val:rdN,aria:'prontezza di oggi'},
     edu('piano'),edu('chitarra'),
     EDU_KEYS.includes('inglese')?{go:'inglese',label:'Inglese',ic:'book',col:CRE_COL.inglese,frac:D.xp/D.goal,val:D.xp+' XP',aria:'su '+D.goal+' di oggi'}:null]})}
   <section class="panel rise" style="--i:1"><h2>La giornata di crescita</h2>${[...D.day].sort((a,b)=>!!(a.done||a.no)-!!(b.done||b.no)).map(x=>`<div class="cday${x.done?' ok':''}${x.no?' no':''}" style="--cc:${CRE_COL[x.k]}"><span class="cdk">${x.done?'✓':x.no?'–':''}</span><span class="cdt"><b>${esc(x.t)}</b>${x.done||x.no?'':`<em>${esc(x.s)}</em>`}</span>${btn(x.act2)}${btn(x.act,true)}</div>`).join('')}</section>
   ${next.length?`<section class="panel rise" style="--i:2"><h2>Prossimi giorni</h2>${next.map(x=>`<button class="cnx" data-go="${x.go}"${x.sec?` data-sec="${x.sec}"`:''} style="--cc:${CRE_COL[x.k]}"><i></i><span><b>${esc(x.t)}</b>${x.gap?`<em>ultima lezione ${x.gap} giorni fa</em>`:''}</span><strong${x.no?' class="no"':''}>${x.no||esc(cap(dayName(x.w)))+(x.h?', '+x.h:'')}</strong></button>`).join('')}</section>`:''}`};
/* ---------- studio: i corsi con i maestri ---------- */
const EDU_DEF={piano:[[1,'21:15'],[4,'21:15']],chitarra:[[2,'21:15'],[0,'10:30']],inglese:[[3,'21:15'],[5,'21:15'],[0,'17:00']]};
const NOTE_IT={C:'Do',D:'Re',E:'Mi',F:'Fa',G:'Sol',A:'La',B:'Si'};
const noteIdx=n=>Number(n.slice(-1))*7+'CDEFGAB'.indexOf(n[0]);
const noteName=n=>NOTE_IT[n[0]];
function eduRec(k){const r=itemsOf('edu').find(x=>x.id==='edu-'+k);const base={_k:'edu',id:'edu-'+k,m:0,done:{},checks:{},tests:{},ex:{},om:{},drill:{},lis:{},sched:EDU_DEF[k].map(([wd,time])=>({wd,time})),evIds:[],start:todayStr()};
  return r?{...base,...r,m:r.m??0,done:r.done||{},checks:r.checks||{},tests:r.tests||{},ex:r.ex||{},om:r.om||{},drill:r.drill||{},lis:r.lis||{}}:base}
function eduState(k){const C=GR.edu[k],r=eduRec(k),m=Math.min(r.m||0,C.modules.length-1),mod=C.modules[m],ls=mod.lessons||[];
  const next=ls.find(l=>!r.done[l.id]),est=C.modules.reduce((a,x)=>a+(x.lessons?x.lessons.length:C.perWeek*4),0),doneN=C.modules.reduce((a,x)=>a+(x.lessons||[]).filter(l=>r.done[l.id]).length,0);
  return {C,r,m,mod,ls,next,locked:!mod.lessons,testReady:!!mod.lessons&&!next,pct:Math.round(doneN/est*100),doneN,modDone:ls.filter(l=>r.done[l.id]).length}}
/* una lezione di qualunque modulo già aperto: quelle dei moduli superati restano rileggibili */
function eduFind(k,lid){const ms=GR.edu[k].modules;for(let mi=0;mi<ms.length;mi++){const idx=(ms[mi].lessons||[]).findIndex(l=>l.id===lid);if(idx>=0)return {mi,idx,ls:ms[mi].lessons,L:ms[mi].lessons[idx]}}return null}
function eduNextAppt(k){const r=eduRec(k);let best=null;for(const s of r.sched||[]){for(let i=0;i<8;i++){const d=addDays(todayStr(),i);if(new Date(d+'T12:00:00').getDay()!==Number(s.wd))continue;if(i===0&&s.time<=nowHM())continue;const x={d,time:s.time};if(!best||x.d+x.time<best.d+best.time)best=x;break}}return best}
function eduSay(k){const s=eduState(k),a=eduNextAppt(k);if(s.locked)return `${s.C.teacher.name}: hai finito i moduli scritti finora, il prossimo è in preparazione.`;
  return `Modulo ${s.m+1}, «${s.mod.t}»: ${s.modDone} ${plur(s.modDone,'lezione','lezioni')} su ${s.ls.length}. ${s.testReady?'È il momento della verifica del modulo.':'Prossima: '+s.next.t+'.'}${a?' Appuntamento '+dayName(a.d)+' alle '+a.time+'.':''}`}
function teacherSays(k,s){const T=s.C.teacher,last=Object.values(s.r.done).sort().pop(),gap=last?-daysTo(last):null;
  if(!s.doneN)return T.hello;
  if(s.locked)return `Bravo: hai completato tutto quello che ho preparato finora. Sto scrivendo il modulo ${s.m+1}, «${s.mod.t}».`;
  if(s.testReady)return `Hai finito tutte le lezioni del modulo ${s.m+1}. Ripassa quello che ti sembra più debole e, quando ti senti pronto, fai la verifica: è lì che vedo davvero i tuoi progressi.`;
  if(gap!==null&&gap>=7)return `Non ci vediamo da ${gap} giorni. Nessun problema: ripassa due minuti la lezione precedente e poi riprendiamo con «${s.next.t}».`;
  if(!s.modDone)return `Si comincia il modulo ${s.m+1}, «${s.mod.t}». La prima lezione è «${s.next.t}»: con calma, come sempre.`;
  return `Ottimo ritmo: ${s.modDone} ${plur(s.modDone,'lezione','lezioni')} su ${s.ls.length} in questo modulo. Oggi ti aspetta «${s.next.t}».`}
/* ---------- disegni ---------- */
function svgKb(from,to,marks){const W='CDEFGAB',a=noteIdx(from),b=noteIdx(to),keys=[];for(let i=a;i<=b;i++)keys.push(W[i%7]+Math.floor(i/7));
  const kw=24,kh=96,w=keys.length*kw;let wh='',bl='';keys.forEach((n,i)=>{const mk=marks&&marks[n];wh+=`<rect x="${i*kw+.5}" y=".5" width="${kw-1}" height="${kh}" rx="3" class="kw${mk?' on':''}"/>${mk?`<text x="${i*kw+kw/2}" y="${kh-10}" class="kl">${esc(mk)}</text>`:''}`;
    if(n[0]==='C'&&n!==from)wh+='';if('CDFGA'.includes(n[0])&&i<keys.length-1)bl+=`<rect x="${i*kw+kw-7}" y=".5" width="14" height="${kh*.6}" rx="2" class="kb"/>`});
  keys.forEach((n,i)=>{if(n[0]==='C')wh+=`<text x="${i*kw+kw/2}" y="${kh+14}" class="kc">Do${n.slice(-1)}</text>`});
  return `<svg class="dkb" viewBox="0 0 ${w+1} ${kh+18}" role="img" aria-label="Tastiera">${wh}${bl}</svg>`}
function svgStaff(clef,notes,names,hl,cols){const ref=clef==='bass'?noteIdx('G2'):noteIdx('E4'),n=notes.length,x0=58,dx=40,w=x0+(cols||n)*dx+10,B=78,H=5;let s='';
  for(let i=0;i<5;i++)s+=`<line x1="6" x2="${w-4}" y1="${B-i*10}" y2="${B-i*10}" class="sl"/>`;
  s+=clef==='bass'?`<circle cx="22" cy="${B-30}" r="9" class="cl"/><text x="22" y="${B-26.5}" class="clt">Fa</text><circle cx="36" cy="${B-34}" r="2" class="cld"/><circle cx="36" cy="${B-26}" r="2" class="cld"/>`:`<circle cx="22" cy="${B-10}" r="9" class="cl"/><text x="22" y="${B-6.5}" class="clt">Sol</text>`;
  notes.forEach((nt,i)=>{const d=noteIdx(nt)-ref,x=x0+i*dx+dx/2,y=B-d*H;for(let k=-2;k>=d;k-=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;for(let k=10;k<=d;k+=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;
    s+=`<ellipse cx="${x}" cy="${y}" rx="6.5" ry="4.8" transform="rotate(-20 ${x} ${y})" class="nh${hl?' hl':''}"/>`;if(names)s+=`<text x="${x}" y="${B+30}" class="nn">${noteName(nt)}</text>`});
  return `<svg class="dst" viewBox="0 0 ${w} ${B+(names?40:22)}" role="img" aria-label="Pentagramma">${s}</svg>`}
/* spartito a una o due mani: le note che suonano insieme sono incolonnate. Formato delle note: vedi SC in courses.js */
const scParse=s=>s.split('|').map(bar=>bar.trim().split(/\s+/).map(tok=>{const m=/^([A-G]\d(?:\+[A-G]\d)*)(?:_(\d))?(?::(\d))?$/.exec(tok);return {n:m[1].split('+'),d:Number(m[2]||1),f:m[3]||''}}));
function svgScore(ts,rh,lh){const beats=Number(ts.split('/')[0]),R=rh&&scParse(rh),L=lh&&scParse(lh),N=(R||L).length,dx=beats===3?38:33,x0=62,gap=12,bw=beats*dx+gap,H=5,out=[];
  const staves=[R&&{bars:R,clef:'treble',B:70},L&&{bars:L,clef:'bass',B:R?164:70}].filter(Boolean),last=staves[staves.length-1],h=last.B+(L?40:24),top=staves[0].B-40;
  for(let r=0;r<N;r+=2){const w=x0+2*bw+8,nb=Math.min(2,N-r),xe=x0+nb*bw;let s='';
    for(const st of staves){const B=st.B,bass=st.clef==='bass',ref=noteIdx(bass?'G2':'E4');
      for(let i=0;i<5;i++)s+=`<line x1="6" x2="${xe}" y1="${B-i*10}" y2="${B-i*10}" class="sl"/>`;
      s+=bass?`<circle cx="22" cy="${B-30}" r="9" class="cl"/><text x="22" y="${B-26.5}" class="clt">Fa</text><circle cx="35" cy="${B-34}" r="2" class="cld"/><circle cx="35" cy="${B-26}" r="2" class="cld"/>`:`<circle cx="22" cy="${B-10}" r="9" class="cl"/><text x="22" y="${B-6.5}" class="clt">Sol</text>`;
      if(!r)s+=ts.split('/').map((t,i)=>`<text x="48" y="${B-22+i*20}" class="tsn">${t}</text>`).join('');
      for(let j=0;j<nb;j++){let t=0;for(const e of st.bars[r+j]){const x=x0+j*bw+14+t*dx,ds=e.n.map(n=>noteIdx(n)-ref),ys=ds.map(d=>B-d*H),hi=Math.min(...ys),lo=Math.max(...ys),up=(hi+lo)/2>B-20;
          for(let k=-2;k>=Math.min(...ds);k-=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;for(let k=10;k<=Math.max(...ds);k+=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;
          ys.forEach((y,i)=>{s+=`<ellipse cx="${x}" cy="${y}" rx="6.2" ry="4.6" transform="rotate(-20 ${x} ${y})" class="nh${e.d>1?' open':''}"/>`;if(e.d===3)s+=`<circle cx="${x+12}" cy="${ds[i]%2?y:y-5}" r="2" class="nd"/>`});
          if(e.d<4)s+=up?`<path class="stem" d="M${x+5.7} ${lo-1}V${hi-30}"/>`:`<path class="stem" d="M${x-5.7} ${hi+1}V${lo+30}"/>`;
          if(e.f)s+=`<text x="${x}" y="${bass?B+34:B-54}" class="nn">${e.f}</text>`;t+=e.d}}}
    s+=`<line x1="6" x2="6" y1="${top}" y2="${last.B}" class="sl"/>`;for(let j=1;j<=nb;j++)s+=`<line x1="${x0+j*bw}" x2="${x0+j*bw}" y1="${top}" y2="${last.B}" class="sl"/>`;
    if(r+nb===N)s+=`<line x1="${xe-4}" x2="${xe-4}" y1="${top}" y2="${last.B}" class="sl"/>`;
    out.push(`<svg class="dst dsc" viewBox="0 0 ${w} ${h}" role="img" aria-label="Spartito, battute ${r+1}-${r+nb}">${s}</svg>`)}
  return out.join('')}
/* ascolto dello spartito: stesso sintetizzatore della teoria; si ferma cambiando lezione o quando Atlas ascolta */
const SCP={key:null,out:null,t:null};
const scBtn=()=>{const b=SCP.key&&main.querySelector(`[data-g=scplay][data-v="${CSS.escape(SCP.key)}"]`);if(b){b.classList.remove('on');b.querySelector('b').textContent='Ascolta'}};
function scStop(){clearTimeout(SCP.t);scBtn();if(SCP.out)SCP.out.disconnect();SCP.key=null;SCP.out=null}
function scPlay(key,btn){const same=SCP.key===key;scStop();if(same)return;const [k,lid,bi]=key.split('|'),f=eduFind(k,lid),b=f&&f.L.blocks[bi],ctx=b&&(metroStop(),lisStop(true),audioOut(true));if(!ctx)return;
  const out=ctx.createGain();out.connect(ctx.destination);const via={createGain:()=>ctx.createGain(),createOscillator:()=>ctx.createOscillator(),destination:out},beat=60/b.bpm,t0=ctx.currentTime+.1;let end=0;
  for(const [h,vol] of [[b.rh,.32],[b.lh,.17]]){if(!h)continue;let t=0;for(const e of scParse(h).flat()){for(const n of e.n)tTone(via,midiOfNote(n),t0+t*beat,e.d*beat*.98,vol);t+=e.d}end=Math.max(end,t)}
  SCP.key=key;SCP.out=out;btn.classList.add('on');btn.querySelector('b').textContent='Stop';SCP.t=setTimeout(scStop,(end*beat+.4)*1000)}
function svgChord(name,frets,fingers){const x=i=>18+i*17,y=f=>34+f*24;let s=`<text x="60.5" y="14" class="cn">${esc(name)}</text><line x1="${x(0)}" x2="${x(5)}" y1="${y(0)}" y2="${y(0)}" class="nut"/>`;
  for(let f=1;f<=4;f++)s+=`<line x1="${x(0)}" x2="${x(5)}" y1="${y(f)}" y2="${y(f)}" class="fr"/>`;for(let i=0;i<6;i++)s+=`<line x1="${x(i)}" x2="${x(i)}" y1="${y(0)}" y2="${y(4)}" class="gs"/>`;
  frets.forEach((f,i)=>{if(f<0)s+=`<text x="${x(i)}" y="${y(0)-6}" class="xo">×</text>`;else if(f===0)s+=`<circle cx="${x(i)}" cy="${y(0)-9}" r="4" class="op"/>`;else s+=`<circle cx="${x(i)}" cy="${(y(f-1)+y(f))/2}" r="7" class="dot"/>${fingers&&fingers[i]?`<text x="${x(i)}" y="${(y(f-1)+y(f))/2+3.5}" class="fn">${fingers[i]}</text>`:''}`});
  s+=['Mi','La','Re','Sol','Si','Mi'].map((n,i)=>`<text x="${x(i)}" y="${y(4)+14}" class="sn">${n}</text>`).join('');
  return `<svg class="dch" viewBox="0 0 121 150" role="img" aria-label="Accordo ${esc(name)}">${s}</svg>`}
const mdl=x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
/* ---------- voce inglese, metronomo, timer ---------- */
function speakEn(txt){if(!('speechSynthesis' in window))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt),vs=speechSynthesis.getVoices().filter(v=>/^en[-_](GB|US)/i.test(v.lang)).sort((a,b)=>vScore(b)-vScore(a));u.lang=vs[0]?vs[0].lang:'en-GB';if(vs[0])u.voice=vs[0];u.rate=0.9;speechSynthesis.speak(u)}
/* suono in uscita, unico per metronomo, spartiti e teoria. Su iPhone un contesto audio può restare muto dopo il microfono,
   una telefonata o il ritorno nell'app, anche quando dice di funzionare: perciò ogni tocco che fa partire un suono (tap) ne apre uno nuovo.
   Mentre Atlas ascolta si usa lo stesso contesto del microfono. */
let AC=null;
function audioOut(tap){try{if(LIS.cur&&Ear.ctx)return Ear.ctx;
  if(tap||!AC||AC.state==='closed'){const old=AC;AC=new (window.AudioContext||window.webkitAudioContext)();if(old&&old.state!=='closed')old.close().catch(()=>{})}
  if(AC.state!=='running')AC.resume().catch(()=>{});
  if(tap){const c=AC;setTimeout(()=>{if(AC===c&&c.state!=='running'&&c.state!=='closed')toast('L\'audio del telefono non parte: chiudi Atlas e riaprilo')},1500)}
  return AC}catch(e){return null}}
function click(acc){const c=audioOut();if(!c)return;try{const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.frequency.value=acc?1500:1000;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.06);o.connect(g).connect(c.destination);o.start();o.stop(t+.07)}catch(e){}}
/* il pulsante si ritrova per chiave: la lezione può essere ridisegnata mentre il metronomo suona */
const metro={on:false,t:null,n:0,key:null};
const metroBtn=()=>metro.key?main.querySelector(`[data-g=met][data-mk="${CSS.escape(metro.key)}"]`):null;
function metroStop(){clearInterval(metro.t);const b=metroBtn();if(b){b.classList.remove('on','beat');b.querySelector('b').textContent='Metronomo'}metro.on=false;metro.key=null}
function metroToggle(btn){const bpm=Number(btn.dataset.bpm)||60,beats=Number(btn.dataset.beats)||4,key=btn.dataset.mk,same=metro.on&&metro.key===key;metroStop();if(same)return;
  if(LIS.cur)lisStop(true);scStop();audioOut(true);metro.on=true;metro.key=key;metro.n=0;
  const tick=()=>{const b=metroBtn();if(!b){metroStop();return}b.classList.add('on');b.querySelector('b').textContent='Stop';click(metro.n%beats===0);b.classList.toggle('beat',metro.n%2===0);metro.n++};tick();metro.t=setInterval(tick,60000/bpm)}
function timerRun(btn,sec,done){if(btn.dataset.run){clearInterval(Number(btn.dataset.run));delete btn.dataset.run;btn.querySelector('b').textContent=btn.dataset.lbl;return}
  audioOut(true);let n=sec;btn.dataset.lbl=btn.dataset.lbl||btn.querySelector('b').textContent;const f=()=>{btn.querySelector('b').textContent=Math.floor(n/60)+':'+pad(n%60);if(n--<=0){clearInterval(id);delete btn.dataset.run;btn.querySelector('b').textContent='Tempo!';click(true);setTimeout(()=>click(true),180);try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}done&&done()}};const id=setInterval(f,1000);btn.dataset.run=id;f()}
/* ---------- rendering dei blocchi ---------- */
function drillHtml(k,lid,bi,b){const key=lid+':'+bi,D=(S.drill=S.drill||{})[key];(S.drillDef=S.drillDef||{})[key]=b;
  if(!D)return `<div class="blk drill"><h3>Lettura delle note <small>${b.n} note</small></h3><p>Atlas ti mostra una nota sul pentagramma: tocca il suo nome. Se vuoi, suonala prima sulla tastiera.</p><button class="btn pri" data-g="drgo" data-v="${key}">Inizia</button>${eduRec(k).drill[key]!=null?`<p class="note">Miglior risultato: ${eduRec(k).drill[key]}/${b.n}</p>`:''}</div>`;
  if(D.i>=b.n)return `<div class="blk drill"><h3>Lettura delle note</h3><p class="dres ${D.ok>=Math.ceil(b.n*.8)?'ok':'ko'}">${D.ok}/${b.n} giuste${D.ok>=Math.ceil(b.n*.8)?': ottimo!':': ripeti finché arrivi ad almeno '+Math.ceil(b.n*.8)+'.'}</p><button class="btn" data-g="drgo" data-v="${key}">Ripeti</button></div>`;
  const nt=D.q,clef=b.clef==='mix'?(noteIdx(nt)>=noteIdx('C4')?'treble':'bass'):b.clef,opts=[...new Set(b.pool.map(noteName))];
  return `<div class="blk drill"><h3>Lettura delle note <small>${D.i+1} di ${b.n} · ${D.ok} giuste</small></h3>${svgStaff(clef,[nt],false,true)}<div class="dopts">${opts.map(o=>`<button data-g="drans" data-v="${key}|${o}"${D.fb?' disabled':''} class="${D.fb&&o===noteName(nt)?'ok':D.fb&&D.fb===o?'ko':''}">${o}</button>`).join('')}</div></div>`}
const nmF=x=>String(x).replace(/\{name\}/g,userName()||'Alex');
function blockHtml(k,L,b,bi){const r=eduRec(k),exd=(r.ex[L.id]||{})[bi];if(b.k==='say')b={...b,en:nmF(b.en),it:nmF(b.it)};
  switch(b.k){
  case 'p':return `<div class="blk">${b.h?`<h3>${esc(b.h)}</h3>`:''}<p>${mdl(b.x)}</p></div>`;
  case 'tip':return `<div class="blk tipb"><span class="tav">${esc(GR.edu[k].teacher.name[0])}</span><p>${mdl(b.x)}</p></div>`;
  case 'table':return `<div class="blk">${b.h?`<h3>${esc(b.h)}</h3>`:''}<table class="ltab">${b.rows.map((row,i)=>`<tr>${row.map(c=>i?`<td>${mdl(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>`;
  case 'kb':return `<figure class="blk fig">${svgKb(b.from,b.to,b.marks)}${b.cap?`<figcaption>${esc(b.cap)}</figcaption>`:''}</figure>`;
  case 'staff':return `<figure class="blk fig">${svgStaff(b.clef,b.notes,b.names)}${b.cap?`<figcaption>${esc(b.cap)}</figcaption>`:''}</figure>`;
  case 'score':{const key=k+'|'+L.id+'|'+bi,on=SCP.key===key;return `<figure class="blk fig spart"><h3>${esc(b.t)}</h3><p>${mdl(b.x)}</p>${svgScore(b.ts,b.rh,b.lh)}<div class="exbtn"><button class="btn${on?' on':''}" data-g="scplay" data-v="${key}">${ico('vol')}<b>${on?'Stop':'Ascolta'}</b></button></div></figure>`}
  case 'chord':return `<figure class="blk fig ch">${svgChord(b.name,b.frets,b.fingers)}${b.cap?`<figcaption>${mdl(b.cap)}</figcaption>`:''}</figure>`;
  case 'chords':return `<div class="blk chgrid">${b.list.map(c=>`<figure class="fig ch">${svgChord(c[0],c[1],c[2])}</figure>`).join('')}</div>`;
  case 'say':return `<div class="blk say"><button class="spk" data-g="en" data-v="${esc(b.en)}" aria-label="Ascolta">${ico('vol')}</button><div><b lang="en">${esc(b.en)}</b><span>${esc(b.it)}</span></div></div>`;
  case 'vocab':return `<div class="blk vocab">${b.list.map(([en,it])=>`<button class="vw" data-g="en" data-v="${esc(en)}"><b lang="en">${esc(en)}</b><span>${esc(it)}</span>${ico('vol')}</button>`).join('')}</div>`;
  case 'drill':return drillHtml(k,L.id,bi,b);
  case 'listen':return lisHtml(k,lisKey(L.id,bi),b);
  case 'onemin':{const key=b.a+'-'+b.b,hist=r.om[key]||[],best=hist.length?Math.max(...hist.map(x=>x.n)):null;
    return `<div class="blk exb${exd?' done':''}"><h3>Cambi in un minuto: ${esc(b.a)} ↔ ${esc(b.b)}</h3><p>Avvia il timer e cambia accordo il più velocemente possibile, suonando ogni volta tutte le corde. Conta i cambi. Obiettivo: <b>${b.goal}</b> al minuto.</p>
      <div class="exc">${svgChord(b.a,(CHORDS[b.a]||[])[0]||[0,0,0,0,0,0],(CHORDS[b.a]||[])[1])}${svgChord(b.b,(CHORDS[b.b]||[])[0]||[0,0,0,0,0,0],(CHORDS[b.b]||[])[1])}</div>
      <div class="exbtn"><button class="btn tim" data-g="tim" data-v="60">${ico('play')}<b>Avvia 1 minuto</b></button><input type="number" inputmode="numeric" placeholder="cambi" data-om="${key}" class="omin"><button class="btn sm" data-g="omsave" data-v="${key}|${k}|${L.id}|${bi}">Salva</button></div>
      ${hist.length?`<p class="note">Ultimo: ${hist[hist.length-1].n} · migliore: ${best} · obiettivo ${b.goal}${best>=b.goal?' ✓':''}</p>`:''}</div>`}
  case 'ex':return `<div class="blk exb${exd?' done':''}"><h3>${esc(b.t)}${b.min?` <small>${b.min} min</small>`:''}</h3><p>${mdl(b.x)}</p><div class="exbtn">
      ${b.bpm?`<button class="btn met" data-g="met" data-mk="${L.id}:${bi}" data-bpm="${b.bpm}"${b.beats?` data-beats="${b.beats}"`:''}>${ico('music')}<b>Metronomo</b><em>${b.bpm} bpm</em></button>`:''}${b.min?`<button class="btn tim" data-g="tim" data-v="${b.min*60}">${ico('play')}<b>Timer ${b.min} min</b></button>`:''}
      <button class="btn sm exdone${exd?' on':''}" data-g="exdone" data-v="${k}|${L.id}|${bi}">${exd?'✓ Fatto':'Segna fatto'}</button></div></div>`;
  default:return ''}}
function checkHtml(k,L,list,key,title){const Q=(S.chk=S.chk||{})[key]||{a:{}};
  return `<section class="panel chk"><h2>${title}</h2>${list.map((q,i)=>{const done=Q.done,ok=done&&(q.o?Q.a[i]===q.a:fillOk(q,Q.a[i]));
    return `<div class="qq">${'<b>'+(i+1)+'. '+mdl(q.q)+'</b>'}${q.o?`<div class="qo">${q.o.map((o,j)=>`<button class="${Q.a[i]===j?'on':''}${done?(j===q.a?' ok':Q.a[i]===j?' ko':''):''}" data-g="ca" data-v="${key}|${i}|${j}"${done?' disabled':''}>${esc(o)}</button>`).join('')}</div>`
      :`<input class="qf${done?(ok?' ok':' ko'):''}" data-cf="${key}|${i}" value="${esc(Q.a[i]||'')}" ${done?'disabled':''} autocomplete="off" autocapitalize="off" spellcheck="false">${done&&!ok?`<span class="qsol">Risposta: ${esc(q.fill.split('|')[0])}</span>`:''}`}</div>`}).join('')}
    ${Q.done?`<p class="qres ${Q.pass?'ok':'ko'}">${Q.score}% · ${Q.pass?'Superato!':'Non ancora: rileggi la spiegazione e riprova.'}</p>`:''}
    <div class="btns">${Q.done?(Q.pass?'':`<button class="btn pri" data-g="cretry" data-v="${key}">Riprova</button>`):`<button class="btn pri" data-g="csend" data-v="${k}|${key}">Correggi</button>`}</div></section>`}
const fillOk=(q,a)=>!!a&&q.fill.split('|').some(x=>nrm(x)===nrm(a));
/* ---------- ascolto: esercizi in cui Atlas ti sente suonare ---------- */
const CH_CANDS=[['Mi',4,'maj'],['La',9,'maj'],['Re',2,'maj'],['Sol',7,'maj'],['Do',0,'maj'],['Fa',5,'maj'],['Mi-',4,'min'],['La-',9,'min'],['Re-',2,'min']].map(([n,root,kind])=>({n,root,kind}));
const CH_TIPS={'Re':'nel Re non suonare la 6ª e la 5ª corda: parti dalla corda di Re','Do':'nel Do la 6ª corda non si suona e l\'anulare deve stare sulla 5ª','Sol':'nel Sol controlla che il Si (2ª corda) suoni a vuoto, senza essere toccato','La':'nel La le tre dita stanno strette nel 2° tasto: l\'anulare spesso spegne la 1ª corda','Mi':'nel Mi suonano tutte e sei le corde: controlla che l\'indice non tocchi il Sol a vuoto','Mi-':'nel Mi- suonano tutte le corde: medio e anulare sul 2° tasto, punte delle dita','La-':'nel La- non suonare la 6ª corda; l\'indice al 1° tasto del Si','Re-':'nel Re- suonano solo le prime 4 corde','Fa':'nel Fa semplificato l\'indice deve premere bene Si e Mi cantino insieme, sul lato osseo'};
const CH_TIPS_P={'Do':'Do è Do-Mi-Sol','Fa':'Fa è Fa-La-Do','Sol':'Sol è Sol-Si-Re'};
const LIS={cur:null};
const midiOfNote=n=>12*(Number(n.slice(-1))+1)+[0,2,4,5,7,9,11]['CDEFGAB'.indexOf(n[0])];
function lisKey(lid,bi){return lid+':L'+bi}
function lisHtml(k,key,b,inTest){const r=eduRec(k),hist=((r.lis||{})[key])||[],last=hist[hist.length-1],best=hist.length?Math.max(...hist.map(x=>x.score)):null,T=GR.edu[k].teacher;(S.lisDef=S.lisDef||{})[key]={...b,k};
  const live=LIS.cur&&LIS.cur.key===key;
  const what=b.mode==='seq'?`${b.notes.length} note${b.bpm?' a '+b.bpm+' bpm':''}`:b.mode==='chords'?`${b.chords.length} accordi`:b.mode==='rhythm'?`${b.beats} ${b.sub===2?'ottavi':'battiti'} a ${b.bpm} bpm`:b.mode==='play'?`${b.n} note da suonare`:'';
  let fig='';if(b.mode==='seq'&&!b.hideStaff){const tre=b.notes.every(n=>midiOfNote(n)>=60),bas=!tre&&b.notes.every(n=>midiOfNote(n)<=60);if(tre||bas){const n=b.notes.length,per=n>8?Math.ceil(n/Math.ceil(n/8)):n,rows=[];for(let i=0;i<n;i+=per)rows.push(svgStaff(tre?'treble':'bass',b.notes.slice(i,i+per),true,false,per));fig=`<div data-seqfig="1">${rows.join('')}</div>`}}
  if(b.mode==='chords')fig=`<div class="lchs">${b.chords.map((c,i)=>`<span data-ci="${i}">${esc(c)}</span>`).join('')}</div>`;
  return `<div class="blk lis${live?' on':''}" data-lk="${esc(key)}"><h3>${b.mode==='tuner'?'Accordatore':'Atlas ti ascolta'} <small>${what}</small></h3>${b.t?`<p><b>${esc(b.t)}</b></p>`:''}${b.x?`<p>${mdl(b.x)}</p>`:''}
   ${fig?`<div class="lfig">${fig}</div>`:''}
   <div class="lstat" data-ls="1">${b.mode==='tuner'?'<div class="tun"><b data-tn="1">—</b><div class="tbar"><i data-tc="1"></i></div><span data-tt="1">Suona una corda a vuoto</span></div>':b.mode==='play'?'<div data-pf="1"></div>':''}<div class="lbeat" data-lb="1"></div><p class="lmsg" data-lm="1">${live?'In ascolto…':''}</p></div>
   <div class="exbtn"><button class="btn pri lgo" data-g="lgo" data-v="${esc(key)}">${ico('mic')}<b>${live?'Stop':b.mode==='tuner'?'Accorda':'Ascoltami'}</b></button>${best!=null&&b.mode!=='tuner'?`<span class="note">Migliore: ${best}% · ultimo: ${last.score}%</span>`:''}</div>
   ${last&&last.judge&&!live?`<div class="tipb lj"><span class="tav">${esc(T.name[0])}</span><p>${mdl(last.judge)}</p></div>`:''}${inTest&&S.lisRes&&S.lisRes[key]!=null?`<p class="lres ${S.lisRes[key]>=b.pass?'ok':'ko'}">${S.lisRes[key]}% · ${S.lisRes[key]>=b.pass?'superata':'serve almeno '+b.pass+'%'}</p>`:''}</div>`}
function lisEl(key,sel){const box=main.querySelector(`[data-lk="${CSS.escape(key)}"]`);return box?(sel?box.querySelector(sel):box):null}
/* quanto aspettare, in secondi: dall'ultima nota sentita (quiet) e in tutto (max) */
function lisLimits(b){const beat=b.bpm?60/b.bpm:1;return b.mode==='tuner'?{quiet:120,max:600}:b.mode==='play'?{quiet:25,max:b.n*25}:b.mode==='chords'?{quiet:12,max:b.chords.length*8+10}
  :b.mode==='rhythm'?{quiet:1e3,max:b.beats*beat/(b.sub||1)+3}:{quiet:Math.max(6,5*beat),max:b.notes.length*(b.bpm?beat*1.6:3)+12}}
/* controllo con l'orologio del telefono, non con i fotogrammi del microfono: se il suono si ferma o tace, l'ascolto finisce comunque */
function lisWatch(st){const now=performance.now(),lim=lisLimits(st.b),n=st.played.length+st.errs.length+st.on.length;if(n!==st.wn){st.wn=n;st.wt=now}
  const first=n||st.b.mode==='tuner'?lim.quiet:Math.max(12,lim.quiet);if((now-st.wt)/1000>(st.b.mode==='rhythm'?lim.max:first)||(now-st.w0)/1000>lim.max)lisEnd(st)}
/* fine dell'ascolto: con almeno una nota c'è sempre un giudizio, altrimenti si dice che cosa non ha funzionato */
function lisEnd(st){if(LIS.cur!==st)return;if(st.b.mode==='tuner'){lisStop(true);return}if(st.played.length+st.errs.length+st.on.length){lisStop();return}
  lisStop(true);const m=lisEl(st.key,'[data-lm]');if(m)m.textContent=st.loud?'Ho sentito un suono ma nessuna nota chiara: avvicina il telefono alla tastiera e riprova.':st.alive?'Non ho sentito nulla: avvicina il telefono, alza il volume dello strumento e riprova.':'Il microfono non ha risposto: tocca di nuovo «Ascoltami». Se succede ancora, chiudi e riapri Atlas.'}
async function lisStart(key){scStop();metroStop();if(LIS.cur){const st=LIS.cur;if(st.key===key){if(st.phase==='listen'&&st.played.length+st.errs.length+st.on.length)lisStop();else lisStop(true);return}lisStop(true)}
  const b=S.lisDef[key];if(!b)return;const st={key,b,k:b.k,phase:'count',t0:0,played:[],errs:[],idx:0,on:[],hold:null,holdN:0,lastMidi:null,chroma:null,chN:0,waitCh:0,miss:[],low:1,wn:0};LIS.cur=st;
  lisEl(key)?.classList.add('on');const btn=lisEl(key,'.lgo b');if(btn)btn.textContent='Stop';
  try{await Ear.start(f=>lisFrame(st,f));if(LIS.cur!==st)return}catch(e){if(LIS.cur!==st)return;LIS.cur=null;lisEl(key)?.classList.remove('on');if(btn)btn.textContent='Ascoltami';toast(e&&e.name==='NotAllowedError'?'Permesso del microfono negato: abilitalo in Impostazioni › Safari › Microfono':'Microfono non disponibile: '+(e.message||e));return}
  const watch=()=>{st.w0=st.wt=performance.now();st.watch=setInterval(()=>lisWatch(st),250)};
  const ctx=Ear.ctx,msg=t=>{const m=lisEl(key,'[data-lm]');if(m)m.textContent=t};
  if(b.mode==='tuner'||b.mode==='play'||!b.bpm){st.phase='listen';st.t0=ctx.currentTime;watch();msg(b.mode==='tuner'?'Suona una corda alla volta':b.mode==='play'?'Suona la nota che vedi':'Suona quando vuoi: ti seguo');if(b.mode==='play')lisPlayNext(st);return}
  const beat=60/b.bpm,nc=b.mode==='seq'&&b.beats||4;msg(nc===3?'Conto: 1, 2, 3…':'Conto: 1, 2, 3, 4…');for(let i=0;i<nc;i++)setTimeout(()=>{if(LIS.cur!==st)return;click(i===0);lisPulse(st)},i*beat*1000);
  setTimeout(()=>{if(LIS.cur!==st)return;st.phase='listen';st.t0=Ear.ctx.currentTime;watch();msg('Vai! Segui il lampeggio');st.pulse=setInterval(()=>lisPulse(st),beat*1000/(b.sub||1));lisPulse(st)},nc*beat*1000)}
function lisPulse(st){const el=lisEl(st.key,'[data-lb]');if(!el)return;el.classList.remove('p');void el.offsetWidth;el.classList.add('p')}
function lisStop(silent){const st=LIS.cur;if(!st)return;clearInterval(st.pulse);clearInterval(st.watch);Ear.stop();LIS.cur=null;const box=lisEl(st.key);box&&box.classList.remove('on');const btn=lisEl(st.key,'.lgo b');if(btn)btn.textContent=st.b.mode==='tuner'?'Accorda':'Ascoltami';if(!silent&&st.b.mode!=='tuner')lisFinish(st)}
function lisPlayNext(st){const b=st.b;st.target=b.pool[Math.floor(Math.random()*b.pool.length)];const el=lisEl(st.key,'[data-pf]');if(el)el.innerHTML=svgStaff(midiOfNote(st.target)>=60?'treble':'bass',[st.target],false,true)+`<p class="note">${st.idx+1} di ${b.n}</p>`}
function lisFrame(st,f){const b=st.b,msg=t=>{const m=lisEl(st.key,'[data-lm]');if(m)m.textContent=t};
  if(f.rms>0)st.alive=true;if(f.rms>.02)st.loud=true;
  if(b.mode==='tuner'){if(!f.midi||f.rms<0.015)return;const strings=[40,45,50,55,59,64],m=f.midi,tg=strings.reduce((a,x)=>Math.abs(x-m)<Math.abs(a-m)?x:a),c=Math.round((m-tg)*100);
    const n=lisEl(st.key,'[data-tn]'),bar=lisEl(st.key,'[data-tc]'),tt=lisEl(st.key,'[data-tt]');if(n)n.textContent=Ear.nameOf(tg).replace(/\d/,'');if(bar){bar.style.left=(50+Math.max(-50,Math.min(50,c)))+'%';bar.className=Math.abs(c)<=5?'ok':''}if(tt)tt.textContent=Math.abs(c)<=5?'Intonata ✓':c>0?`Troppo alta di ${c} cent: allenta`:`Troppo bassa di ${-c} cent: tira`;return}
  if(st.phase!=='listen')return;const t=f.t-st.t0;
  if(b.mode==='rhythm'){if(f.onset){st.on.push(t);const n=st.on.length;msg(`${n} di ${b.beats}`)}const dur=b.beats*60/b.bpm/(b.sub||1);if(t>dur+0.4)lisStop();return}
  if(b.mode==='chords'){if(f.onset&&!st.waitCh){st.waitCh=f.t+0.12;st.chroma=new Float32Array(12);st.chN=0}
    if(st.waitCh&&f.t>=st.waitCh){for(let i=0;i<12;i++)st.chroma[i]+=f.chroma[i];st.chN++;if(st.chN>=10){const bc=Ear.bestChord(st.chroma,CH_CANDS),exp=b.chords[st.idx],ok=bc.n===exp;st.played.push({exp,got:bc.n,ok,s:bc.s});
      const sp=lisEl(st.key,`[data-ci="${st.idx}"]`);if(sp)sp.className=ok?'ok':'ko';msg(ok?`${exp} ✓`:`Sentito ${bc.n} invece di ${exp}`);st.idx++;st.waitCh=0;if(st.idx>=b.chords.length)setTimeout(()=>lisEnd(st),300)}}
    if(t>b.chords.length*6+8)lisStop();return}
  // note singole: una nota è "suonata" quando l'altezza resta stabile per 3 fotogrammi
  if(f.midi==null||f.rms<0.02){if(f.rms<0.01)st.lastMidi=null;st.hold=null;st.holdN=0;return}
  const m=Math.round(f.midi),le=st.errs[st.errs.length-1],pc=i=>b.mode==='seq'&&b.notes[i]?Ear.pcOf(midiOfNote(b.notes[i])):-1,skip=!!le&&le.i===st.idx&&Ear.pcOf(le.got)===pc(st.idx+1)&&Ear.pcOf(m)===pc(st.idx+2);
  // nota ribattuta (Mi Mi): l'altezza non cambia, conta il nuovo colpo. Solo se il brano la chiede, così un'eco non diventa un errore
  st.low=Math.min(st.low,f.rms);const again=m===st.lastMidi&&st.holdN>=3&&(Ear.pcOf(m)===pc(st.idx)||skip)&&t-st.lastT>Math.max(.2,b.bpm?27/b.bpm:0)&&f.rms>st.low*1.5;
  if(again)st.hold=null;if(m===st.hold)st.holdN++;else{st.hold=m;st.holdN=1;st.holdT=t-0.02}
  const fresh=st.holdN===3&&(m!==st.lastMidi||f.onset||t-(st.lastT||0)>0.35);if(!fresh)return;st.lastMidi=m;st.lastT=t;st.low=f.rms;
  if(b.mode==='play'){const want=midiOfNote(st.target),ok=Ear.pcOf(m)===Ear.pcOf(want);st.played.push({exp:st.target,got:m,ok,oct:ok&&m!==want});msg(ok?(m!==want?`${noteName(st.target)} ✓ (ottava diversa)`:`${noteName(st.target)} ✓`):`Hai suonato ${Ear.nameOf(m).replace(/-?\d+$/,'')}, era ${noteName(st.target)}`);
    st.idx++;st.lastMidi=null;if(st.idx>=b.n){setTimeout(()=>lisEnd(st),400);return}setTimeout(()=>{if(LIS.cur===st)lisPlayNext(st)},700);return}
  const exp=b.notes[st.idx],want=midiOfNote(exp),ok=Ear.pcOf(m)===Ear.pcOf(want);
  if(st.idx>=b.notes.length)return;
  // nota saltata: se le due successive sono giuste si prosegue da lì, invece di segnare sbagliato tutto il resto
  if(!ok&&skip){st.errs.pop();st.miss.push(st.idx);const E=lisEl(st.key,'[data-seqfig]')?.querySelectorAll('ellipse')||[];
    for(const [i,tt,g] of [[st.idx+1,le.t,le.got],[st.idx+2,st.holdT??t,m]]){st.played.push({i,t:tt,oct:g!==midiOfNote(b.notes[i])});E[i]?.classList.add('okn')}st.idx+=3;msg(`${st.idx} di ${b.notes.length}`);if(st.idx>=b.notes.length)setTimeout(()=>lisEnd(st),300);return}
  if(ok){st.played.push({i:st.idx,t:st.holdT??t,oct:m!==want});lisEl(st.key,'[data-seqfig]')?.querySelectorAll('ellipse')[st.idx]?.classList.add('okn');st.idx++;msg(`${st.idx} di ${b.notes.length}`);if(st.idx>=b.notes.length)setTimeout(()=>lisEnd(st),300)}
  else{st.errs.push({i:st.idx,exp,got:m,t:st.holdT??t});lisEl(st.key,'[data-seqfig]')?.querySelectorAll('ellipse')[st.idx]?.classList.add('kon');msg(`Nota ${st.idx+1}: hai suonato ${Ear.nameOf(m).replace(/-?\d+$/,'')}, serve ${noteName(exp)}`)}
}
/* il giudizio del maestro: preciso, concreto, con il prossimo passo */
function lisJudge(st){const b=st.b;let score=0,j='';
  if(b.mode==='seq'){const n=b.notes.length,okN=st.played.length,er=st.errs.length;score=Math.round(okN/(n+er)*100);
    const parts=[];if(st.idx<n)parts.push(st.idx?`Ti ho seguito fino alla nota ${st.idx} di ${n}: riprendi da lì, lentamente.`:`Non ho riconosciuto la prima nota: si parte dal ${noteName(b.notes[0])}.`);
    if(st.miss.length)parts.push(`Non ho sentito ${st.miss.length===1?'la nota':'le note'} ${st.miss.map(i=>`${i+1} (${noteName(b.notes[i])})`).join(', ')}.`);
    if(er){const e=st.errs[0];parts.push(`${er===1?'Un errore':er+' errori'}: ${er===1?'':'il primo '}alla nota ${e.i+1}, hai suonato ${Ear.nameOf(e.got).replace(/-?\d+$/,'')} invece di ${noteName(e.exp)}.`);const same=st.errs.filter(x=>x.i===e.i).length;if(same>1)parts.push('È sempre lo stesso punto: isolalo e ripetilo dieci volte lentissimo, poi rimettilo nel brano.')}
    if(b.bpm&&st.played.length>3){const LAT=0.06,beat=60/b.bpm,dev=st.played.map(p=>{const tt=p.t-LAT;return (tt-Math.round(tt/beat)*beat)*1000}),bias=dev.reduce((a,x)=>a+x,0)/dev.length,spread=Math.sqrt(dev.reduce((a,x)=>a+(x-bias)**2,0)/dev.length);
      const timeScore=Math.max(0,100-Math.round(spread/2));score=Math.round(score*0.7+timeScore*0.3);
      if(spread>120)parts.push(`Il tempo è irregolare (scarto medio ${Math.round(spread)} ms): abbassa il metronomo a ${b.bpm-10} e conta ad alta voce.`);else if(bias>90)parts.push('Tendi a ritardare: anticipa l\'attacco di un soffio, pensa la nota prima del clic.');else if(bias<-90)parts.push('Tendi a correre: aspetta il clic, lascia respirare ogni nota.');else parts.push('Tempo regolare: ottimo.')}
    if(st.played.some(p=>p.oct))parts.push('Qualche nota è nell\'ottava sbagliata: controlla di essere sul Do giusto.');
    j=(score>=95?'Pulito. ':score>=80?'Buono. ':'Ci siamo quasi. ')+parts.join(' ')+(score>=95&&b.bpm?` La prossima volta prova a ${b.bpm+5} bpm.`:'')}
  else if(b.mode==='play'){const ok=st.played.filter(p=>p.ok).length;score=Math.round(ok/b.n*100);const wrong=st.played.filter(p=>!p.ok).map(p=>noteName(p.exp));
    j=score===100?'Tutte giuste: occhio e mani parlano la stessa lingua.':`${ok} su ${b.n}. ${wrong.length?'Ripassa '+[...new Set(wrong)].join(', ')+': ritrova le note àncora e conta da lì.':''}`}
  else if(b.mode==='chords'){const pf=st.k==='piano',tips=pf?CH_TIPS_P:CH_TIPS,ok=st.played.filter(p=>p.ok).length,n=b.chords.length;score=Math.round(ok/n*100);const bad=[...new Set(st.played.filter(p=>!p.ok).map(p=>p.exp))];
    j=score===100?'Tutti gli accordi riconosciuti. Ora lavora sulla velocità dei cambi.':`${ok} ${plur(ok,'accordo','accordi')} su ${n} ${plur(ok,'riconosciuto','riconosciuti')}.${st.played.length<n?(pf?' Alcuni non li ho sentiti: suona le tre note insieme, decise, e lasciale suonare.':' Alcuni non li ho sentiti: pennella deciso, una volta, e lascia suonare.'):''} ${bad.map(c=>tips[c]?cap(tips[c])+'.':'').join(' ')}${pf&&bad.length?' Controlla che ci sia un tasto bianco libero tra un dito e l\'altro.':''}`;
    j+=' Ricorda: io sento quali note suonano, non come le suoni. '+(pf?'Dita e postura le controlli tu.':'Il controllo corda per corda resta tuo.')}
  else if(b.mode==='rhythm'){const beat=60/b.bpm/(b.sub||1),dev=st.on.map(t0=>{const t=t0-0.06,g=Math.round(t/beat);return (t-g*beat)*1000}),good=dev.filter(d=>Math.abs(d)<=60).length,bias=dev.length?dev.reduce((a,x)=>a+x,0)/dev.length:0;
    score=Math.round(good/Math.max(b.beats,dev.length)*100);
    j=`${good} colpi su ${b.beats} a tempo (entro 60 ms).`+(dev.length<b.beats*0.8?' Ne ho sentiti pochi: pennella più deciso o avvicina il telefono.':'')+(bias>70?' Sei leggermente in ritardo sul battito.':bias<-70?' Tendi ad anticipare il battito.':'')+(score>=85?' Solido: prossima volta +5 bpm.':' Rallenta di 10 bpm finché non superi l\'85%.')}
  return {score:Math.max(0,Math.min(100,score)),judge:j}}
async function lisFinish(st){const {score,judge}=lisJudge(st),key=st.key;
  if(key.startsWith('T:')){(S.lisRes=S.lisRes||{})[key]=Math.max(score,(S.lisRes[key]||0))}
  const r=eduRec(st.k),lis={...(r.lis||{})};lis[key]=[...(lis[key]||[]),{d:todayStr(),score,judge}].slice(-20);S.quiet=true;await saveItems([{...r,lis}]);S.quiet=false;
  toast(`${score}% · ${GR.edu[st.k].teacher.name} ti ha lasciato un commento`)}

/* ===================== INGLESE STILE DUOLINGO =====================
   Percorso a tappe, sessioni brevi, esercizi misti, errori che tornano in fondo, ripasso dilazionato (Leitner),
   serie di giorni, punti ed obiettivo giornaliero. Tutto sul telefono; i progressi nel record cifrato 'duo'. */
const DUO_INT=[0,1,2,4,8,16,32];
const duoRec=()=>{const r=itemsOf('duo')[0];return {_k:'duo',id:'duo',xp:0,days:{},srs:{},sk:{},seen:{},goal:20,...(r||{})}};
const duoSkills=()=>(GR.edu.inglese&&GR.edu.inglese.duo&&GR.edu.inglese.duo.skills)||[];
const tokEn=x=>String(x).replace(/[.,!?]/g,'').split(/\s+/).filter(Boolean);
const tokIt=x=>String(x).replace(/[.,!?]/g,'').split(/\s+/).filter(Boolean);
/* forme contratte e piene valgono uguale: don't = do not, I'm = I am, it's = it is… */
const CONTR={"don't":'do not',"doesn't":'does not',"isn't":'is not',"aren't":'are not',"i'm":'i am',"you're":'you are',"he's":'he is',"she's":'she is',"it's":'it is',"we're":'we are',"they're":'they are',"can't":'cannot',"what's":'what is',"that's":'that is'};
const tnorm=a=>a.map(w=>{const k=String(w).toLowerCase().replace(/[’`]/g,"'");return CONTR[k]||nrm(w)}).join(' ');
/* sicurezza: su iPhone il riconoscimento vocale nelle app aggiunte alla Home può bloccarsi senza mai rispondere */
const duoSR=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;return SR&&navigator.standalone!==true?SR:null};
const PRON=['io','tu','lui','lei','noi','voi','loro'];
function duoStreak(r){let n=0,d=todayStr();if(!(r.days[d]>0))d=addDays(d,-1);while(r.days[d]>0){n++;d=addDays(d,-1)}return n}
function duoUnlocked(i,r){if(i===0)return true;const prev=duoSkills()[i-1];return (r.sk[prev.id]||0)>=3}
function duoItems(sk){return [...sk.sents.map((x,i)=>({id:sk.id+':s'+i,kind:'s',en:nmF(x[0]),it:nmF(x[1]),alt:(x[2]||[]).map(nmF),sk})),...sk.words.map((x,i)=>({id:sk.id+':w'+i,kind:'w',en:x[0],it:x[1],sk}))]}
function duoDue(r){const t=todayStr(),out=[];duoSkills().forEach((sk,i)=>{if(!duoUnlocked(i,r))return;for(const it of duoItems(sk)){const s=r.srs[it.id];if(s&&s.due<=t)out.push(it)}});return out}
function duoDistract(lang,not,n){const pool=[];for(const sk of duoSkills())for(const x of sk.sents)pool.push(...(lang==='en'?tokEn(nmF(x[0])):tokIt(nmF(x[1]))));const bad=new Set(not.map(w=>nrm(w)));const out=[];for(let k=0;k<200&&out.length<n;k++){const w=pool[Math.floor(Math.random()*pool.length)];if(!bad.has(nrm(w))&&!out.some(o=>nrm(o)===nrm(w)))out.push(w)}return out}
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* V14 · livelli veri: 1 riconoscere (capire l'inglese), 2 produrre con aiuto (comporre, ascoltare), 3 produrre libero (scrivere, parlare).
   Dentro una tappa le frasi non si ripetono finché non le hai viste tutte (r.seen). */
const DUO_LV=[{s:6,w:3},{s:6,w:2},{s:6,w:2}];
function duoMake(item,r,lv){const SR=duoSR(),L=lv===undefined?(r.srs[item.id]?1:0):lv,pick=a=>a[Math.floor(Math.random()*a.length)];
  if(item.kind==='w'){const others=shuffle(duoSkills().flatMap(s=>s.words).filter(w=>w[0]!==item.en&&w[1]!==item.it)).slice(0,3);
    return L===0?{type:'choice',q:`Che cosa significa «${item.en}»?`,o:shuffle([item.it,...others.map(o=>o[1])]),ans:item.it,say:item.en,item}
      :L===2&&tokEn(item.en).length<=3?{type:'type',q:'Scrivi in inglese',prompt:item.it,target:tokEn(item.en),say:item.en,item}
      :{type:'choice',q:`Come si dice «${item.it}»?`,o:shuffle([item.en,...others.map(o=>o[0])]),ans:item.en,say:item.en,item}}
  let ty;
  if(L===0)ty=pick(['tiles_it','tiles_it','mean']);
  else if(L===1)ty=pick(['tiles_en','tiles_en','listen']);
  else{const t=['listen'];if(tokEn(item.en).length<=8)t.push('type','type');if(SR)t.push('speak');if(t.length<2)t.push('tiles_en');ty=pick(t)}
  if(ty==='mean'){const others=shuffle(duoItems(item.sk).filter(x=>x.kind==='s'&&x.id!==item.id)).slice(0,3).map(x=>x.it);
    return {type:'choice',q:`Che cosa significa «${item.en}»?`,o:shuffle([item.it,...others]),ans:item.it,say:item.en,item}}
  if(ty==='tiles_en'||ty==='listen'){const tg=tokEn(item.en);return {type:ty,q:ty==='listen'?'Ascolta e componi la frase':'Traduci in inglese',prompt:ty==='listen'?'':item.it,bank:shuffle([...tg,...duoDistract('en',tg,L>=1?4:3)]),target:tg,say:item.en,item}}
  if(ty==='tiles_it'){const tg=tokIt(item.it);return {type:ty,q:'Traduci in italiano',prompt:item.en,bank:shuffle([...tg,...duoDistract('it',tg,3)]),target:tg,say:item.en,item}}
  if(ty==='type')return {type:'type',q:'Scrivi in inglese',prompt:item.it,target:tokEn(item.en),say:item.en,item};
  return {type:'speak',q:'Leggi ad alta voce',prompt:item.en,target:tokEn(item.en),say:item.en,item}}
function duoPairs(sk,avoid){const pool=sk.words.filter(w=>!avoid||!avoid.has(w[0])),w=shuffle(pool.length>=4?pool:sk.words).slice(0,5);return {type:'pairs',q:'Abbina le coppie',left:shuffle(w.map(x=>x[0])),right:shuffle(w.map(x=>x[1])),map:Object.fromEntries(w.map(x=>[x[0],x[1]])),done:{},item:null}}
/* domande di grammatica della tappa: quelle della lezione di Emma + quelle aggiunte (sk.gram) */
function duoGram(sk){const L=GR.edu.inglese.modules[0].lessons.find(l=>l.id===sk.lesson);return [...(L?L.check:[]),...(sk.gram||[])].map((q,i)=>({...q,gid:'g:'+sk.id+':'+i}))}
function duoGramEx(q){return q.o?{type:'choice',q:q.q,o:q.o,ans:q.o[q.a],item:null,gid:q.gid}:{type:'fill',q:q.q,fill:q.fill,item:null,gid:q.gid}}
/* sceglie n elementi non ancora visti nella tappa; finiti tutti, il giro ricomincia */
function duoFresh(list,seen,n){const a=shuffle(list.filter(x=>!seen.has(x.id||x.gid))),b=shuffle(list.filter(x=>seen.has(x.id||x.gid)));return [...a,...b].slice(0,n)}
function duoSession(skillIdx,review){const r=duoRec(),ex=[],used=[];
  if(review){const due=shuffle(duoDue(r)).slice(0,10);if(!due.length)return null;due.forEach(it=>ex.push(duoMake(it,r)))}
  else{const sk=duoSkills()[skillIdx],n=r.sk[sk.id]||0,lv=n>=3?Math.floor(Math.random()*3):n,cfg=DUO_LV[lv],seen=new Set((r.seen||{})[sk.id]||[]),items=duoItems(sk);
    const S1=duoFresh(items.filter(x=>x.kind==='s'),seen,cfg.s),W1=duoFresh(items.filter(x=>x.kind==='w'),seen,cfg.w),G=duoFresh(duoGram(sk),seen,lv===0?1:2);
    [...S1,...W1].forEach(it=>{ex.push(duoMake(it,r,lv));used.push(it.id)});G.forEach(q=>{ex.push(duoGramEx(q));used.push(q.gid)});
    const due=shuffle(duoDue(r).filter(it=>it.sk.id!==sk.id)).slice(0,1);due.forEach(it=>ex.push(duoMake(it,r)));
    ex.splice(2,0,duoPairs(sk,new Set(W1.map(w=>w.en))));
    return {skill:skillIdx,review:false,lv,used,ex:[ex[0],...shuffle(ex.slice(1))],i:0,ok:0,ko:0,res:{},fb:null,pick:[],t0:Date.now()}}
  return {skill:skillIdx,review:!!review,used,ex,i:0,ok:0,ko:0,res:{},fb:null,pick:[],t0:Date.now()}}
function duoCheck(e,pick,text){if(e.type==='tiles_en'||e.type==='listen'){return tnorm(pick)===tnorm(e.target)}
  if(e.type==='tiles_it'){const a=tnorm(pick),t=tnorm(e.target);if(a===t)return true;if(PRON.includes(nrm(e.target[0]))&&a===tnorm(e.target.slice(1)))return true;return false}
  if(e.type==='type'){const a=tnorm(tokEn(text||''));return a===tnorm(e.target)||(e.item&&e.item.alt||[]).some(x=>a===tnorm(tokEn(x)))}
  if(e.type==='fill')return fillOk({fill:e.fill},text);
  return false}
/* ---------- viste ---------- */
function duoPathHtml(){const r=duoRec(),sk=duoSkills(),st=duoStreak(r),xt=r.days[todayStr()]||0,due=duoDue(r).length,cur=duoCur(r),S0=sk[cur],full=sk.filter(s=>(r.sk[s.id]||0)>=3).length;
  return `<section class="panel duo-top rise" style="--i:0"><div class="dstat"><span class="flame${st?' on':''}"><b>${st}</b><em>${st===1?'giorno':'giorni'} di fila</em></span>
    <span class="xpring" style="--p:${Math.min(1,xt/r.goal)}"><b>${xt}</b><em>XP oggi su ${r.goal}</em></span><span class="xptot"><b>${r.xp}</b><em>XP totali</em></span></div>
    ${S0?`<button class="cont" data-g="duostart" data-v="${cur}"><span>${ico('play')}</span><div><em>Tappa ${cur+1} · livello ${(r.sk[S0.id]||0)+1} di 3</em><b>${esc(S0.t)}</b><i>Sessione da 5 minuti</i></div></button>`:''}
    ${due?`<button class="cont" data-g="duorev"><span>${ico('spark')}</span><div><em>Ripasso del giorno</em><b>${due} ${plur(due,'frase o parola','frasi e parole')} da ripassare</b><i>Rinfresca prima che le dimentichi</i></div></button>`:''}</section>
  ${fold('duopath',`Tutte le tappe <small>${full}/${sk.length}</small>`,`<div class="dpath">${sk.map((s,i)=>{const n=r.sk[s.id]||0,open=duoUnlocked(i,r),now=i===cur;return `<div class="dnode${open?'':' lock'}${n>=3?' done':''}${now?' now':''}" style="--x:${[0,1,2,1][i%4]}">
      <button ${open?`data-g="duosk" data-v="${i}"`:'disabled'} aria-label="${esc(s.t)}"><span>${n>=3?ico('check'):open?(i+1):ico('lock')}</span><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" style="stroke-dashoffset:${100-Math.min(3,n)/3*100}"/></svg></button>
      <b>${esc(s.t)}</b>${now?`<em>${n?'Livello '+(n+1)+' di 3':'Inizia qui'}</em>`:''}</div>`}).join('')}</div>
  <p class="note" style="text-align:center">Ogni tappa si completa con 3 sessioni da 5 minuti. La teoria è nelle lezioni con Emma.</p>`,false)}`}
function duoSkillSheet(i){const r=duoRec(),s=duoSkills()[i],n=r.sk[s.id]||0,L=GR.edu.inglese.modules[0].lessons.find(l=>l.id===s.lesson);
  return `<section class="panel duo-sk"><div class="tbub in"><span class="tav big">E</span><div><em>Emma</em><p>Tappa ${i+1}: <b>${esc(s.t)}</b>. ${n>=3?'Completata: puoi rifarla quando vuoi per tenerla fresca.':`Livello ${n+1} di 3: ${['capire le frasi in inglese','comporle e riconoscerle ascoltando','scriverle e dirle da solo'][n]}. Ogni sessione dura circa 5 minuti e non ripete le frasi già viste.`}</p></div></div>
   <div class="btns"><button class="btn pri" data-g="duostart" data-v="${i}">Inizia la sessione</button>${L?`<button class="btn" data-g="lesopen" data-v="inglese|${L.id}" aria-label="Teoria: ${esc(L.t)}">Rivedi la teoria</button>`:''}<button class="btn" data-g="duoskclose">Chiudi</button></div></section>`}
function duoExHtml(){const D=S.duo,e=D.ex[D.i],n=D.ex.length,fb=D.fb;let body='';
  const spk=e.say&&e.type!=='speak'?`<button class="spk" data-g="en" data-v="${esc(e.say)}" aria-label="Ascolta">${ico('vol')}</button>`:'';
  if(e.type==='tiles_en'||e.type==='tiles_it'||e.type==='listen'){const used=new Set(D.pick.map(p=>p.i));
    body=`${e.type==='listen'?`<button class="bigspk" data-g="en" data-v="${esc(e.say)}">${ico('vol')}<b>Ascolta</b></button>`:`<div class="dprompt">${e.type==='tiles_it'?spk:''}<b${e.type==='tiles_it'?' lang="en"':''}>${esc(e.prompt)}</b></div>`}
     <div class="dans">${D.pick.map((p,j)=>`<button class="tile" data-g="dun" data-v="${j}"${fb?' disabled':''}>${esc(e.bank[p.i])}</button>`).join('')||'<span class="dph">Tocca le parole qui sotto</span>'}</div>
     <div class="dbank">${e.bank.map((w,i)=>`<button class="tile${used.has(i)?' used':''}" data-g="dpick" data-v="${i}"${used.has(i)||fb?' disabled':''}>${esc(w)}</button>`).join('')}</div>`}
  else if(e.type==='choice')body=`<div class="dprompt">${spk}<b>${mdl(e.q)}</b></div><div class="qo">${e.o.map(o=>`<button class="${D.sel===o?'on':''}${fb?(o===e.ans?' ok':D.sel===o?' ko':''):''}" data-g="dsel" data-v="${esc(o)}"${fb?' disabled':''}>${esc(o)}</button>`).join('')}</div>`;
  else if(e.type==='type'||e.type==='fill')body=`<div class="dprompt">${e.type==='fill'?'':spk}<b>${mdl(e.type==='fill'?e.q:e.prompt)}</b></div><input class="qf dtype" id="dtype" autocomplete="off" autocapitalize="off" spellcheck="false" ${fb?'disabled':''} value="${esc(D.text||'')}" placeholder="${e.type==='fill'?'Scrivi la risposta':'Scrivi in inglese'}">`;
  else if(e.type==='speak')body=`<div class="dprompt"><button class="spk" data-g="en" data-v="${esc(e.say)}">${ico('vol')}</button><b lang="en">${esc(e.prompt)}</b></div><button class="bigspk mic${D.rec?' on':''}" data-g="dspeak">${ico('mic')}<b>${D.rec?'Ti ascolto…':'Tocca e leggi'}</b></button>${D.heard?`<p class="note">Ho sentito: «${esc(D.heard)}»</p>`:''}<button class="lnk" data-g="dskip">Non posso parlare ora</button>`;
  else if(e.type==='pairs'){body=`<div class="dpairs"><div>${e.left.map(w=>`<button class="tile${e.done[w]?' used':''}${D.pl===w?' on':''}" data-g="dpl" data-v="${esc(w)}"${e.done[w]?' disabled':''}>${esc(w)}</button>`).join('')}</div><div>${e.right.map(w=>`<button class="tile${Object.values(e.done).includes(w)?' used':''}" data-g="dpr" data-v="${esc(w)}"${Object.values(e.done).includes(w)?' disabled':''}>${esc(w)}</button>`).join('')}</div></div>`}
  const canCheck=e.type==='pairs'?false:true;
  return `<div class="duo-run"><div class="dtop"><button class="ib" data-g="duoquit" aria-label="Esci">×</button><div class="dprog"><i style="width:${Math.round(D.i/n*100)}%"></i></div><span class="dko">${D.ko?'✗ '+D.ko:''}</span></div>
   <h2 class="dq">${esc(e.type==='choice'||e.type==='fill'?(e.item?'Scegli la risposta':'Grammatica'):e.q)}</h2>${body}
   ${fb?`<div class="dfb ${fb.ok?'ok':'ko'}"><b>${fb.ok?['Ottimo!','Perfetto!','Esatto!','Bravo!'][D.i%4]:'Non proprio'}</b>${fb.ok?'':`<span>Risposta giusta: ${esc(fb.sol)}</span>`}<button class="btn pri" data-g="dnext">Continua</button></div>`:canCheck?`<button class="save dchk" data-g="dcheck">Controlla</button>`:''}</div>`}
function duoEndHtml(){const D=S.duo,r=duoRec(),acc=Math.round(D.ok/Math.max(1,D.ok+D.ko)*100);
  return `<div class="duo-end"><div class="dendc"><b>${D.xp} XP</b><span>Sessione completata</span></div><div class="dstat"><span><b>${acc}%</b><em>precisione</em></span><span class="flame on">🔥 <b>${duoStreak(r)}</b><em>giorni di fila</em></span><span><b>${Math.round((Date.now()-D.t0)/60000)||1}′</b><em>minuti</em></span></div>
   <div class="tbub"><span class="tav big">E</span><div><em>Emma</em><p>${acc===100?'Perfect! Nessun errore.':acc>=80?'Great job! Gli errori li rivedremo nei prossimi giorni.':'Good effort. Le frasi sbagliate torneranno presto nel ripasso: è così che si impara.'}${(r.days[todayStr()]||0)>=r.goal?' Obiettivo di oggi raggiunto.':''}</p></div></div>
   <button class="save" data-g="duodone">Continua</button></div>`}
/* ---------- azioni ---------- */
/* microfono: un solo riconoscimento alla volta, che si ferma da solo dopo pochi secondi */
let duoMic=null,duoMicT=null;const DUO_MIC_MS=8000;
function duoMicStop(){clearTimeout(duoMicT);try{duoMic&&duoMic.abort()}catch(e){}duoMic=null}
async function duoAct(g,v,el){const D=S.duo;
  if(g==='duosk'){S.duoSk=Number(v);draw();main.querySelector('.duo-sk')?.scrollIntoView({block:'center'});return}
  if(g==='duoskclose'){S.duoSk=null;draw();return}
  if(g==='duostart'||g==='duorev'){const s=duoSession(Number(v),g==='duorev');if(!s){toast('Niente da ripassare oggi');return}S.duo=s;S.duoSk=null;draw();scrollTo(0,0);return}
  if(g==='duoquit'){duoMicStop();D&&(D.rec=false);if(confirm('Uscire dalla sessione? I progressi di questa sessione non vengono salvati.')){S.duo=null;draw()}return}
  if(!D)return;const e=D.ex[D.i];
  if(g==='dpick'){D.pick.push({i:Number(v)});draw();return}
  if(g==='dun'){D.pick.splice(Number(v),1);draw();return}
  if(g==='dsel'){D.sel=v;draw();return}
  if(g==='dpl'){D.pl=v;draw();return}
  if(g==='dpr'){if(!D.pl)return;if(e.map[D.pl]===v){e.done[D.pl]=v;D.pl=null;if(Object.keys(e.done).length===e.left.length){D.ok++;D.i++;D.fb=null}}else{D.ko++;D.pl=null;toast('Non è la coppia giusta')}draw();if(D.i>=D.ex.length)duoFinish();return}
  if(g==='dspeak'){const SR=duoSR();if(!SR){duoAct('dskip');return}
    if(D.rec){duoMicStop();D.rec=false;draw();return} /* secondo tocco: smetti di ascoltare */
    const rc=new SR();duoMic=rc;rc.lang='en-US';rc.interimResults=false;D.rec=true;draw();
    const done=()=>{clearTimeout(duoMicT);duoMic=null};
    duoMicT=setTimeout(()=>{duoMicStop();if(D.rec){D.rec=false;toast('Non ti ho sentito: riprova, oppure «Non posso parlare ora»');draw()}},DUO_MIC_MS);
    rc.onresult=ev=>{done();const heard=ev.results[0][0].transcript;D.heard=heard;const a=tokEn(heard).map(nrm),t=e.target.map(nrm),hit=t.filter(w=>a.includes(w)).length;const ok=hit/t.length>=0.7;D.rec=false;duoGrade(ok,e.prompt)};
    rc.onerror=()=>{done();D.rec=false;toast('Non ti ho sentito: riprova o salta');draw()};rc.onend=()=>{done();if(D.rec){D.rec=false;draw()}};try{rc.start()}catch(err){done();D.rec=false;draw()}return}
  if(g==='dskip'){D.ex.splice(D.i,1,duoMake({...e.item},duoRec()));if(D.ex[D.i].type==='speak')D.ex[D.i]={...D.ex[D.i],type:'tiles_en',q:'Traduci in inglese',prompt:e.item.it,bank:shuffle([...e.target,...duoDistract('en',e.target,3)])};draw();return}
  if(g==='dcheck'){if(D.fb)return;let ok=false,sol='';
    if(['tiles_en','listen','tiles_it'].includes(e.type)){if(!D.pick.length){toast('Componi la frase');return}ok=duoCheck(e,D.pick.map(p=>e.bank[p.i]));sol=e.target.join(' ')}
    else if(e.type==='choice'){if(!D.sel){toast('Scegli una risposta');return}ok=D.sel===e.ans;sol=e.ans}
    else if(e.type==='type'||e.type==='fill'){D.text=document.getElementById('dtype')?.value||'';if(!D.text.trim()){toast('Scrivi la risposta');return}ok=duoCheck(e,null,D.text);sol=e.type==='fill'?e.fill.split('|')[0]:e.target.join(' ')}
    duoGrade(ok,sol);return}
  if(g==='dnext'){if(!D.fb.ok)D.ex.push({...D.ex[D.i],retry:true});D.i++;D.fb=null;D.pick=[];D.sel=null;D.text='';D.heard='';if(D.i>=D.ex.length){duoFinish();return}draw();if(D.ex[D.i].type==='listen')setTimeout(()=>speakEn(D.ex[D.i].say),250);return}
  if(g==='duodone'){S.duo=null;draw();scrollTo(0,0);return}}
function duoGrade(ok,sol){const D=S.duo,e=D.ex[D.i];D.fb={ok,sol};if(ok){D.ok++;click(true)}else D.ko++;
  if(e.item&&!e.retry){const id=e.item.id;D.res[id]=D.res[id]===false?false:ok}else if(e.item&&!ok)D.res[e.item.id]=false;
  if(e.say&&ok)setTimeout(()=>speakEn(e.say),150);draw()}
async function duoFinish(){const D=S.duo,r=duoRec(),t=todayStr(),srs={...r.srs};
  for(const [id,ok] of Object.entries(D.res)){const s=srs[id]||{b:0};const b=ok?Math.min(DUO_INT.length-1,(s.b||0)+1):1;srs[id]={b,due:addDays(t,DUO_INT[b]||1)}}
  const xp=10+(D.ko?0:5);D.xp=xp;const sk={...r.sk},seen={...(r.seen||{})};if(!D.review){const S0=duoSkills()[D.skill],id=S0.id;sk[id]=(sk[id]||0)+1;
    const all=duoItems(S0).length+duoGram(S0).length,cur=new Set([...(seen[id]||[]),...(D.used||[])]);seen[id]=cur.size>=all?[...(D.used||[])]:[...cur]}
  S.duoEnd=true;S.quiet=true;await saveItems([{...r,xp:(r.xp||0)+xp,days:{...r.days,[t]:(r.days[t]||0)+xp},srs,sk,seen}]);S.quiet=false;scrollTo(0,0)}

/* ---------- viste ---------- */
function lessonHtml(k,lid){const s=eduState(k),C=s.C,f=eduFind(k,lid);if(!f)return '';const {L,idx}=f,done=s.r.done[L.id];
  return `<header class="top"><button class="ib" data-g="lesclose" aria-label="Indietro">‹</button><h1><span class="kick">Modulo ${f.mi+1} · lezione ${idx+1}/${f.ls.length}</span>${esc(L.t)}</h1><span style="width:44px"></span></header>
  <div class="tbub"><span class="tav big">${esc(C.teacher.name[0])}</span><div><em>${esc(C.teacher.name)}</em><p>${mdl(L.intro)}</p></div></div>
  <p class="note" style="margin:0 2px 12px">Durata: circa ${L.min} minuti · fai gli esercizi con calma, poi il controllo finale.${C.n==='Inglese'?' Tocca 🔊 per ascoltare.':' Per sentire il metronomo togli la modalità silenziosa.'}</p>
  <section class="panel lesson-body">${L.blocks.map((b,i)=>blockHtml(k,L,b,i)).join('')}</section>
  ${checkHtml(k,L,L.check,'L:'+k+':'+L.id,'Controllo finale')}
  ${done?`<div class="ldone">${ico('check')}<span>Lezione completata ${shortDate(done)}</span>${s.next?`<button class="btn pri" data-g="lesopen" data-v="${k}|${s.next.id}">Prossima lezione</button>`:s.testReady?`<button class="btn pri" data-g="lesopen" data-v="${k}|test">Verifica del modulo</button>`:''}</div>`:''}`}
function testHtml(k){const s0=eduState(k);if(!s0.mod.test){S.les=null;return eduView(k)}const s=s0,T=s.mod.test,C=s.C,key='T:'+k+':'+s.m,Pk=(S.prac=S.prac||{})[key]||{},dk=key+':d';S.drill=S.drill||{};
  return `<header class="top"><button class="ib" data-g="lesclose" aria-label="Indietro">‹</button><h1><span class="kick">${esc(C.n)} · modulo ${s.m+1}</span>Verifica</h1><span style="width:44px"></span></header>
  <div class="tbub"><span class="tav big">${esc(C.teacher.name[0])}</span><div><em>${esc(C.teacher.name)}</em><p>${T.practical?'La verifica ha tre parti: domande, lettura e prove pratiche. Per superarla servono il 70% delle domande, '+(T.drill?Math.ceil(T.drill.n*.8)+' note giuste su '+T.drill.n+' e ':'')+'tutte le prove pratiche. Sii onesto con te stesso: le prove le segni tu.':'Domande su tutto il modulo. Superi con il 70%.'}</p></div></div>
  ${checkHtml(k,null,T.quiz,key,'Domande')}
  ${T.drill?`<section class="panel">${drillHtml(k,key,'d',T.drill).replace('data-v="'+key+':d"','data-v="'+dk+'"')}</section>`:''}
  ${T.listen?`<section class="panel"><h2>Prove d'ascolto <small>le valuta Atlas</small></h2>${T.listen.map((b,i)=>lisHtml(k,key+':L'+i,b,true)).join('')}</section>`:''}
  ${T.practical?`<section class="panel"><h2>Prove pratiche <small>col metronomo</small></h2>${T.practical.map((c,i)=>`<button class="qc${Pk[i]?' on':''}" data-g="pc" data-v="${key}|${i}"><span>${Pk[i]?ico('check'):''}</span>${esc(c)}</button>`).join('')}</section>`:''}
  <button class="save" data-g="tsend" data-v="${k}">Concludi la verifica</button>
  ${s.r.tests['m'+s.m]?`<p class="note" style="text-align:center">Ultimo tentativo: ${s.r.tests['m'+s.m].pass?'superato':'non superato'} · ${shortDate(s.r.tests['m'+s.m].date)}</p>`:''}`}
function eduView(k){const s=eduState(k),C=s.C,r=s.r,a=eduNextAppt(k);
  if(S.les&&S.les.k===k)return S.les.id==='test'?testHtml(k):lessonHtml(k,S.les.id);
  if(k==='inglese'&&C.duo){if(S.duo)return S.duo.i>=S.duo.ex.length?duoEndHtml():duoExHtml();
    const tab=S.engTab||'duo',tabs=`<div class="seg etabs"><button class="${tab==='duo'?'on':''}" data-g="engtab" data-v="duo">Percorso</button><button class="${tab==='les'?'on':''}" data-g="engtab" data-v="les">Lezioni con Emma</button></div>`;
    if(tab==='duo')return creHead(C.level,C.n)+tabs+(S.duoSk!=null?duoSkillSheet(S.duoSk):'')+duoPathHtml();
    return creHead(C.level,C.n)+tabs+eduBody(k,s,C,r,a)}
  return creHead(C.level,C.n)+eduBody(k,s,C,r,a)}
function eduBody(k,s,C,r,a){
  const cont=s.next||(s.testReady?{id:'test',t:'Verifica del modulo '+(s.m+1)}:null);
  return `
  <section class="panel rise tcard" style="--i:0"><div class="tbub in"><span class="tav big">${esc(C.teacher.name[0])}</span><div><em>${esc(C.teacher.name)} · ${esc(C.teacher.role)}</em><p>${mdl(teacherSays(k,s))}</p></div></div>
    ${cont?`<button class="cont" data-g="lesopen" data-v="${k}|${cont.id}"><span>${cont.id==='test'?ico('check'):ico('play')}</span><div><em>${cont.id==='test'?'Verifica':'Continua · lezione '+(s.ls.indexOf(cont)+1)}</em><b>${esc(cont.t)}</b>${cont.min?`<i>${cont.min} minuti</i>`:''}</div></button>`:''}
    <div class="ebar"><i style="width:${s.pct}%"></i></div><p class="note" style="margin:6px 0 0">Corso completato al ${s.pct}%${a&&(r.evIds||[]).length?`, prossima lezione ${dayName(a.d)} alle ${a.time}`:''}</p></section>
  ${C.modules.map((M,mi)=>{if(!M.lessons&&mi!==s.m)return '';const cur=mi===s.m,past=mi<s.m;const body=M.lessons?M.lessons.map((L,li)=>{const d=r.done[L.id],open=d||(past||cur)&&(li===0||r.done[M.lessons[li-1].id]);
      return `<button class="lrow${d?' done':''}${open?'':' lock'}" ${open?`data-g="lesopen" data-v="${k}|${L.id}"`:'disabled'}><span>${d?ico('check'):open?ico('play'):ico('lock')}</span><b>${li+1}. ${esc(L.t)}</b><em>${d?shortDate(d):L.min+' min'}</em></button>`}).join('')+`<button class="lrow test${r.tests['m'+mi]&&r.tests['m'+mi].pass?' done':''}${(cur&&s.testReady)||past?'':' lock'}" ${cur&&s.testReady?`data-g="lesopen" data-v="${k}|test"`:'disabled'}><span>${r.tests['m'+mi]&&r.tests['m'+mi].pass?ico('check'):ico('star')}</span><b>Verifica del modulo</b><em>${r.tests['m'+mi]?(r.tests['m'+mi].pass?'superata':'da ripetere'):''}</em></button>`
      :`<p class="note" style="margin:0">${esc(M.g)}</p><p class="note">${C.teacher.name} sta preparando le lezioni: arriveranno prima che tu ci arrivi.</p>`;
    return fold('elez_'+k+'_'+mi,`<span class="mnum">${mi+1}</span><span class="mt">${esc(M.t)}${M.lessons?'':'<i class="msub">in arrivo</i>'}</span>${M.lessons?`<small>${M.lessons.filter(L=>r.done[L.id]).length}/${M.lessons.length}</small>`:''}`,(M.lessons?`<p class="note" style="margin:0 0 8px">${esc(M.g)}</p>`:'')+body,cur&&!M.lessons)}).join('')}
  ${(()=>{const L=C.modules.map((M,mi)=>[M,mi]).filter(([M,mi])=>!M.lessons&&mi!==s.m);return L.length?fold('enext_'+k,`Moduli in arrivo <small>${L.length}</small>`,L.map(([M,mi])=>`<div class="crow lgrow"><span class="mnum">${mi+1}</span><b>${esc(M.t)}<em>${esc(M.g)}</em></b></div>`).join(''),false):''})()}
  ${fold('esched_'+k,'Appuntamenti settimanali',`${(r.sched||[]).map((x,i)=>`<div class="grid2 sch"><label class="field">Giorno<select data-ge="wd" data-k="${k}" data-i="${i}">${WDN.map((n,j)=>`<option value="${j}"${j===Number(x.wd)?' selected':''}>${n}</option>`).join('')}</select></label><label class="field">Ora<input type="time" data-ge="time" data-k="${k}" data-i="${i}" value="${x.time}"></label></div>`).join('')}
    <p class="note">${C.perWeek} ${plur(C.perWeek,'sessione','sessioni')} da ${C.dur} minuti. «Metti in agenda» li trasforma in impegni che si ripetono ogni settimana.</p>
    <button class="btn pri" data-g="eduagenda" data-v="${k}">${(r.evIds||[]).length?'Aggiorna gli appuntamenti':'Metti in agenda'}</button>`,!(r.evIds||[]).length)}`}
V.pianoforte=()=>eduView('piano');V.chitarra=()=>eduView('chitarra');V.inglese=()=>eduView('inglese');
const EDU_VIEW={pianoforte:'piano',chitarra:'chitarra',inglese:'inglese'};

/* ---------- azioni ---------- */
async function growthAct(g,v,el){const t=todayStr();
  if(g==='engtab'){S.engTab=v;S.duoSk=null;draw();return}
  if(/^duo/.test(g)||['dpick','dun','dsel','dpl','dpr','dspeak','dskip','dcheck','dnext'].includes(g))return duoAct(g,v,el);
  /* ---------- coach: anamnesi, seduta, alimentazione ---------- */
  if(g==='ctab'){S.coachTab=v;draw();scrollTo(0,0);return}
  if(g==='aset'||g==='atog'||g==='apq'){const A=S.ana&&S.ana.a;if(!A)return;anaRead();
    if(g==='apq'){const [i,b]=v.split('|');A.parq[Number(i)]=b==='1'}
    else{const i=v.indexOf('|'),k=v.slice(0,i),x=v.slice(i+1);
      if(g==='atog'){const cur=(A[k]||[]).map(String);A[k]=cur.includes(x)?cur.filter(y=>y!==x):[...cur,x];if(k==='days')A.days=A.days.map(Number)}
      else A[k]=k==='pains'&&x===''?[]:['freq','dur','meals','stress'].includes(k)?Number(x):x}
    S.quiet=true;draw();S.quiet=false;return}
  if(g==='aprev'){anaRead();S.ana.step=Math.max(0,S.ana.step-1);draw();scrollTo(0,0);return}
  if(g==='aquit'){S.ana=null;draw();return}
  if(g==='aedit'){S.ana=null;const p0=fitP();S.ana={step:0,a:JSON.parse(JSON.stringify(anaOf(p0)))};S.ana.a.parq=S.ana.a.parq||[null,null,null,null,null,null,null];draw();scrollTo(0,0);return}
  if(g==='anext'){anaRead();const A=S.ana.a,st=S.ana.step,y=new Date().getFullYear();
    const err=st===0?(!A.sex?'Indica il sesso':!(A.by>=y-90&&A.by<=y-14)?'Controlla l\'anno di nascita':!(A.h>=130&&A.h<=220)?'Controlla l\'altezza in cm':!(A.w>=35&&A.w<=250)?'Controlla il peso':'')
      :st===1?(!A.goal?'Scegli un obiettivo':''):st===2?(!A.exp?'Indica la tua esperienza':!A.job?'Indica il tipo di lavoro':'')
      :st===3?(!A.freq?'Quanti allenamenti a settimana?':(A.days||[]).length&&A.days.length<A.freq?`Indica almeno ${A.freq} giorni, o nessuno`:'')
      :st===6?(A.parq.some(x=>x===null)?'Rispondi a tutte e sette le domande':''):'';
    if(err){toast(err);return}
    const p0=fitP();if(st===6&&p0&&(p0.tests||[]).length){await anaSave(false);return}
    S.ana.step++;draw();scrollTo(0,0);return}
  if(g==='adone'){anaRead();await anaSave(true);return}
  if(g==='rtopen'){S.retest=true;draw();scrollTo(0,0);return}
  if(g==='rtquit'){S.retest=false;draw();return}
  if(g==='rtsave'){const p0=fitP(),T=readTests();if(!T){toast('Inserisci almeno un risultato');return}
    const L=testLevels(T,anaOf(p0)),prog=JSON.parse(JSON.stringify(p0.prog||{})),pl=fitPlace(p0),pp=prog[pl]=prog[pl]||{},ups=[];
    if(pl==='casa')for(const k of Object.keys(L)){const ce=curEx(p0,k),tgt=pickAt(ce.lad,L[k]);if(tgt&&ce.lad.indexOf(tgt)>ce.idx){pp[k]={id:tgt.id,load:null};ups.push(tgt.n)}}
    S.retest=false;if(await saveItems([{...p0,tests:[...(p0.tests||[]),T],prog,cyc:{n:fitCycle(p0).n+1,start:t}}]))toast(`Ciclo ${fitCycle(p0).n+1} iniziato${ups.length?'. Sali di livello: '+ups.join(', '):''}`);scrollTo(0,0);return}
  const p=fitP();
  if(g==='wkstart'&&p&&anaOf(p)){const rd=readiness(),ses=fitSession(p,v,{light:rd&&rd.lvl==='low'});
    S.wk={s:v,name:ses.name,light:ses.light,lightWhy:rd&&rd.lvl!=='ok'?`${cap(rd.why.join(', '))}. ${rd.tip}`:'',ex:ses.ex.map(x=>({...x,reps:[],loadIn:null})),rest:ses.rest,cond:ses.cond,rpe:ses.rpe,cyc:ses.cyc.n,wk:ses.cyc.week,t0:Date.now(),pain:[]};draw();scrollTo(0,0);return}
  if(g==='wklight'&&p&&S.wk){const W=S.wk,ses=fitSession(p,W.s,{light:!W.light});W.ex=ses.ex.map((x,i)=>({...x,reps:(W.ex[i]||{}).reps||[],loadIn:(W.ex[i]||{}).loadIn??null}));Object.assign(W,{light:ses.light,cond:ses.cond,rpe:ses.rpe});draw();return}
  if(g==='wkquit'){if(confirm('Interrompere l\'allenamento? Quello che hai segnato non viene salvato.')){S.wk=null;draw()}return}
  if(g==='wkrpe'&&S.wk){S.wk.rpe_in=Number(v);S.quiet=true;draw();S.quiet=false;return}
  if(g==='wkpain'&&S.wk){const P=S.wk.pain||[];S.wk.pain=P.includes(v)?P.filter(x=>x!==v):[...P,v];S.quiet=true;draw();S.quiet=false;return}
  if(g==='rest'){let n=S.wk?S.wk.rest:90;const n0=n;el.disabled=true;const tick=()=>{el.textContent=n>0?`Recupero: ${n} s`:'Via!';if(n--<=0){el.disabled=false;setTimeout(()=>{el.textContent=`Recupero ${n0} s`},1500);try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}return}setTimeout(tick,1000)};tick();return}
  if(g==='wkdone'&&p&&S.wk){const W=S.wk;if(!W.rpe_in){toast('Indica la fatica da 1 a 10');main.querySelector('.rpe')?.scrollIntoView({block:'center'});return}
    const prog=JSON.parse(JSON.stringify(p.prog||{})),pl=fitPlace(p),pp=prog[pl]=prog[pl]||{},ups=[],downs=[];
    const log={_k:'wlog',id:nid(),date:t,ts:Date.now(),s:W.s,place:pl,min:Math.round((Date.now()-W.t0)/6e4),rpe:W.rpe_in,light:W.light,pain:W.pain||[],cyc:W.cyc,wk:W.wk,ex:[]};
    for(const x of W.ex){const reps=[...Array(x.sets)].map((_,j)=>x.reps[j]==null||x.reps[j]===''?null:Number(x.reps[j])||0),full=reps.every(r=>r!=null),load=x.isLoad?(Number(x.loadIn)||x.load||null):null;log.ex.push({id:x.id,pat:x.pat,load,reps});
      const ce=curEx(p,x.pat),e=exById(x.id),st=pp[x.pat]={id:x.id,load:x.isLoad?load:null};
      if((W.pain||[]).includes(x.pat)){const lo=ce.lad[Math.max(0,ce.idx-1)];if(lo&&lo.id!==x.id){pp[x.pat]={id:lo.id,load:null};downs.push(lo.n)}continue}
      if(W.light||!full)continue;
      if(reps.every(r=>r>=x.r[1])&&W.rpe_in<=8){if(x.isLoad&&load){st.load=Math.round((load+(e.load||2))*2)/2;ups.push(`${x.n}: ${String(st.load).replace('.',',')} kg`)}
        else if(!x.isLoad){const nx=ce.lad[ce.idx+1];if(nx){pp[x.pat]={id:nx.id,load:null};ups.push(nx.n)}}}
      else if(!x.isLoad&&reps.every(r=>r<x.r[0])){const lo=ce.lad[Math.max(0,ce.idx-1)];if(lo&&lo.id!==x.id){pp[x.pat]={id:lo.id,load:null};downs.push(lo.n)}}}
    S.wk=null;if(await saveItems([log,{...p,prog}]))toast(ups.length?'Fatto! Si sale: '+ups.join(' · '):downs.length?'Salvato. Torniamo a: '+downs.join(' · '):W.ex.some(x=>[...Array(x.sets)].some((_,j)=>x.reps[j]==null||x.reps[j]===''))?'Salvato. Segna tutte le serie: il coach decide i livelli solo sui numeri veri.':'Allenamento salvato. Ottimo lavoro.');scrollTo(0,0);return}
  if(g==='wkplan'&&p){const [d,time]=v.split('|'),o={_k:'ev',id:nid(),title:'Allenamento: '+(FX().SES_N[fitNextLetter()]||'seduta').toLowerCase(),date:d,time,end:minToHM(Math.min(1439,mm(time)+fitDur(p))),cat:'crescita',rep:'none'};
    if(await saveItems([o]))calOffer('ev-'+o.id,'Allenamento in agenda '+dayName(d)+' alle '+time);return}
  if(g==='hab'&&p){const N=nutState(p),cur=dayLog(t)||{_k:'daylog',id:nid(),date:t};S.quiet=true;await saveItems([{...cur,hab:v==='1',habi:N.i}]);S.quiet=false;return}
  if(g==='hnext'&&p){const N=nutState(p);await saveItems([{...p,nut:{...(p.nut||{}),h:N.i+1,from:t}}]);toast('Nuova abitudine: '+N.H[N.i+1].t);return}
  if(g==='nadj'&&p){await saveItems([{...p,nut:{...(p.nut||{}),adj:Number(v)?((p.nut||{}).adj||0)+Number(v):0}}]);toast(Number(v)?'Stima aggiornata':'Correzione annullata');return}
  if(g==='bodysave'){const w=parseFloat(String(document.getElementById('gw').value).replace(',','.')),wa=parseFloat(String(document.getElementById('gwa').value).replace(',','.'));if(!(w>30)){toast('Inserisci il peso');return}
    const cur=bodyLogs().find(x=>x.date===t);await saveItems([{...(cur||{_k:'body',id:nid(),date:t}),weight:w,waist:wa>40?wa:(cur&&cur.waist)||null}]);toast('Check-in registrato');return}
  /* ---------- salute ---------- */
  if(g==='hkrun'){ls.set('hkWait',String(Date.now()));location.href='shortcuts://run-shortcut?name='+encodeURIComponent(GR.health.shortcut);return}
  if(g==='hkpaste'){let txt='';try{txt=await navigator.clipboard.readText()}catch(e){}
    if(!txt){S.hkManual=true;draw();toast('Non riesco a leggere gli appunti: incolla qui sotto');return}await hkImport(txt);return}
  if(g==='hktext'){await hkImport(document.getElementById('hktxt').value);return}
  if(g==='hkman'){S.hkManual=!S.hkManual;draw();return}
  if(g==='daysave'){const f=id=>{const x=parseFloat(String(document.getElementById(id)?.value||'').replace(',','.'));return x>0?x:null};const st=f('gsteps'),sl=f('gsleep'),rh=f('grhr');
    if(!st&&!sl&&!rh){toast('Inserisci almeno un valore');return}const cur=dayLog(t)||{_k:'daylog',id:nid(),date:t};await saveItems([{...cur,steps:st?Math.round(st):cur.steps??null,sleep:sl??cur.sleep??null,rhr:rh??cur.rhr??null}]);toast('Salvato');return}
  if(g==='logdel'){const x=getItem(v);if(!x||!confirm('Togliere questa misura?'))return;await saveItems([],[v]);toast('Misura tolta');return}
  if(g==='bpsave'){const s=parseInt(document.getElementById('bps').value),d=parseInt(document.getElementById('bpd').value),h=parseInt(document.getElementById('bph').value);
    if(!(s>=70&&s<=250&&d>=40&&d<=150&&s>d)){toast('Controlla i valori: massima e minima');return}await saveItems([{_k:'bp',id:nid(),date:t,time:nowHM(),sys:s,dia:d,hr:h>=30&&h<=200?h:null}]);toast('Pressione registrata');return}
  if(g==='lgo'){lisStart(v);return}
  if(g==='lesopen'){const [k,id]=v.split('|');S.les={k,id};metroStop();scStop();lisStop(true);S.lisRes={};const view=Object.keys(EDU_VIEW).find(x=>EDU_VIEW[x]===k);if(S.view!==view){go(view);}else{draw();}scrollTo(0,0);return}
  if(g==='lesclose'){S.les=null;metroStop();scStop();lisStop(true);draw();scrollTo(0,0);return}
  if(g==='met'){metroToggle(el);return}
  if(g==='scplay'){scPlay(v,el);return}
  if(g==='tim'){timerRun(el,Number(v));return}
  if(g==='en'){speakEn(v);return}
  if(g==='exdone'){const [k,lid,bi]=v.split('|'),r=eduRec(k),ex={...r.ex,[lid]:{...(r.ex[lid]||{}),[bi]:!((r.ex[lid]||{})[bi])}};S.quiet=true;await saveItems([{...r,ex}]);S.quiet=false;return}
  if(g==='omsave'){const [key,k,lid,bi]=v.split('|'),n=parseInt(main.querySelector(`[data-om="${key}"]`)?.value);if(!(n>0)){toast('Scrivi quanti cambi hai fatto');return}const r=eduRec(k);
    const om={...r.om,[key]:[...(r.om[key]||[]),{d:t,n}].slice(-30)},ex={...r.ex,[lid]:{...(r.ex[lid]||{}),[bi]:true}};S.quiet=true;await saveItems([{...r,om,ex}]);S.quiet=false;toast(n+' cambi al minuto: salvato');return}
  if(g==='drgo'){const b=(S.drillDef||{})[v];if(!b)return;S.drill=S.drill||{};S.drill[v]={i:0,ok:0,q:b.pool[Math.floor(Math.random()*b.pool.length)],fb:null};S.quiet=true;draw();S.quiet=false;return}
  if(g==='drans'){const [key,name]=v.split('|'),D=S.drill[key],b=S.drillDef[key];if(!D||D.fb)return;D.fb=name;if(name===noteName(D.q))D.ok++;else click(false);S.quiet=true;draw();S.quiet=false;
    setTimeout(async()=>{D.i++;D.fb=null;let q;do{q=b.pool[Math.floor(Math.random()*b.pool.length)]}while(q===D.q&&b.pool.length>1);D.q=q;
      if(D.i>=b.n&&!key.startsWith('T:')&&S.les){const r=eduRec(S.les.k);if(r.drill[key]==null||D.ok>r.drill[key]){S.quiet=true;await saveItems([{...r,drill:{...r.drill,[key]:D.ok}}]);S.quiet=false;return}}
      S.quiet=true;draw();S.quiet=false},650);return}
  if(g==='ca'){const [key,i,j]=v.split('|');S.chk=S.chk||{};const Q=S.chk[key]=S.chk[key]||{a:{}};if(Q.done)return;Q.a[Number(i)]=Number(j);el.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===el));return}
  if(g==='cretry'){S.chk[v]={a:{}};S.quiet=true;draw();S.quiet=false;return}
  if(g==='csend'){const [k,...rest]=v.split('|'),key=rest.join('|'),s=eduState(k);S.chk=S.chk||{};const Q=S.chk[key]=S.chk[key]||{a:{}};
    const isL=key.startsWith('L:'),f=isL?eduFind(k,key.split(':')[2]):null,L=f&&f.L,list=isL?L.check:s.mod.test.quiz;
    if(Object.keys(Q.a).filter(i=>Q.a[i]!==''&&Q.a[i]!=null).length<list.length){toast('Rispondi a tutte le domande');return}
    const ok=list.filter((q,i)=>q.o?Q.a[i]===q.a:fillOk(q,Q.a[i])).length;Q.score=Math.round(ok/list.length*100);Q.pass=ok>=Math.ceil(list.length*2/3);Q.done=true;
    if(isL&&Q.pass){const r=eduRec(k),again=!!r.done[L.id];S.quiet=true;await saveItems([{...r,done:{...r.done,[L.id]:r.done[L.id]||t},checks:{...r.checks,[L.id]:Q.score}}]);S.quiet=false;toast(again?'Ripasso completato':f.idx===f.ls.length-1?'Lezione completata! Ora c\'è la verifica del modulo':'Lezione completata! Si è sbloccata la prossima')}
    else{S.quiet=true;draw();S.quiet=false}return}
  if(g==='pc'){const [key,i]=v.split('|');S.prac=S.prac||{};const P=S.prac[key]=S.prac[key]||{};P[i]=!P[i];el.classList.toggle('on',!!P[i]);el.querySelector('span').innerHTML=P[i]?ico('check'):'';return}
  if(g==='tsend'){const k=v,s=eduState(k),T=s.mod.test,key='T:'+k+':'+s.m,Q=(S.chk||{})[key],D=(S.drill||{})[key+':d'],P=(S.prac||{})[key]||{};
    if(!Q||!Q.done){toast('Prima correggi le domande');return}if(T.drill&&(!D||D.i<T.drill.n)){toast('Completa la lettura delle note');return}
    const okL=!T.listen||T.listen.every((b,i)=>((S.lisRes||{})[key+':L'+i]||0)>=b.pass);if(T.listen&&!okL&&!confirm('Alcune prove d\'ascolto non sono ancora superate. Concludere lo stesso?'))return;
    const okQ=Q.pass,okD=!T.drill||D.ok>=Math.ceil(T.drill.n*.8),okP=!T.practical||T.practical.every((c,i)=>P[i]),pass=okQ&&okD&&okP&&okL,r=eduRec(k);
    if(pass)S.les=null;
    await saveItems([{...r,tests:{...r.tests,['m'+s.m]:{pass,date:t,q:Q.score,d:D?D.ok:null}},m:pass?s.m+1:s.m}]);
    if(pass){delete S.chk[key];delete S.drill[key+':d'];delete S.prac[key];draw();scrollTo(0,0);toast(`Modulo ${s.m+1} superato! ${s.C.teacher.name} è fiera di te`.replace('fiera',s.C.teacher.name==='Leo'?'fiero':'fiera'))}
    else toast('Non ancora: '+[!okQ&&'domande sotto il 70%',!okD&&'lettura delle note da migliorare',!okP&&'mancano prove pratiche',!okL&&'prove d\'ascolto sotto la soglia'].filter(Boolean).join(', '));return}
  if(g==='eduagenda'){const k=v,r=eduRec(k),D=GR.edu[k];const old=(r.evIds||[]).map(getItem).filter(Boolean),ids=[],items=[];
    (r.sched||[]).forEach((x,i)=>{let d=t;while(new Date(d+'T12:00:00').getDay()!==Number(x.wd))d=addDays(d,1);const prev=old[i];
      const o={...(prev||{_k:'ev',id:nid()}),title:D.n+' · '+(k==='inglese'?'studio':'lezione'),date:prev&&prev.date<=t&&new Date(prev.date+'T12:00:00').getDay()===Number(x.wd)?prev.date:d,time:x.time,end:minToHM(Math.min(1439,mm(x.time)+D.dur)),cat:'crescita',rep:'weekly'};items.push(o);ids.push(o.id)});
    const del=old.slice((r.sched||[]).length).map(e=>e.id);items.push({...r,evIds:ids});
    if(await saveItems(items,del)){const p2=calPending().filter(e=>ids.some(id=>e.uid==='ev-'+id));p2.length?toast(`${D.n}: appuntamenti in agenda`,()=>calAdd(p2.map(e=>e.uid)),'Al calendario'):toast(`${D.n}: appuntamenti aggiornati`)}return}
}
/* ===================== TEORIA MUSICALE (V14) =====================
   Corso unico per pianoforte e chitarra: 12 unità con spiegazione (courses.js → teoria) ed esercizi generati qui,
   sempre diversi: lettura delle note, alterazioni, durate e battute, ritmo all'ascolto, intervalli, scale, accordi, orecchio.
   Progressi nel record cifrato 'teoria'. Una sessione = lezione breve + 20 domande (10-15 minuti). */
const T_IT=['Do','Re','Mi','Fa','Sol','La','Si'],T_NAT=[0,2,4,5,7,9,11],TQ=20;
const TEO=()=>GR.edu.teoria||{units:[]};
const tRnd=n=>Math.floor(Math.random()*n),tPick=a=>a[tRnd(a.length)];
/* nota = {d: gradino assoluto (ottava*7 + lettera), a: alterazione -1/0/+1} */
const tN=(d,a)=>({d,a:a||0});
const tS=n=>((n.d%7)+7)%7,tO=n=>Math.floor(n.d/7);
const tMidi=n=>12*(tO(n)+1)+T_NAT[tS(n)]+n.a;
const tName=n=>T_IT[tS(n)]+(n.a>0?'♯':n.a<0?'♭':'');
const tD=s=>{const m=/^([A-G])(\d)$/.exec(s);return 'CDEFGAB'.indexOf(m[1])+7*Number(m[2])};
/* nota a una certa distanza (num = 2…8) e semitoni, con il nome giusto */
function tUp(n,steps,semis){const d=n.d+steps,nat=12*(Math.floor(d/7)+1)+T_NAT[((d%7)+7)%7];return tN(d,tMidi(n)+semis-nat)}
const tIvName=(num,q)=>num+'ª '+q;
const T_IVQ={2:[[1,'minore'],[2,'maggiore']],3:[[3,'minore'],[4,'maggiore']],4:[[5,'giusta']],5:[[7,'giusta']],6:[[8,'minore'],[9,'maggiore']],7:[[10,'minore'],[11,'maggiore']],8:[[12,'giusta']]};
/* tonalità maggiori usate (tonica): Do Sol Re La Mi Fa Si♭ */
const T_KEYS=[tN(tD('C4')),tN(tD('G4')),tN(tD('D4')),tN(tD('A4')),tN(tD('E4')),tN(tD('F4')),tN(tD('B3'),-1)];
const T_MAJ=[0,2,4,5,7,9,11];
const tScale=t=>T_MAJ.map((st,i)=>tUp(t,i,st));
const T_TRI={maggiore:[4,7],minore:[3,7],diminuito:[3,6]};
const tTriad=(r,k)=>[r,tUp(r,2,T_TRI[k][0]),tUp(r,4,T_TRI[k][1])];
const T_SEV={maj7:[4,7,11],'7':[4,7,10],m7:[3,7,10]};
const tSev=(r,k)=>[r,tUp(r,2,T_SEV[k][0]),tUp(r,4,T_SEV[k][1]),tUp(r,6,T_SEV[k][2])];
const tOk=ns=>ns.every(n=>Math.abs(n.a)<=1);
const tList=ns=>ns.map(tName).join(' – ');
function tOpts(right,pool,n){const o=[right];for(const x of shuffle(pool))if(o.length<n&&!o.includes(x))o.push(x);return shuffle(o)}

/* ---------- disegni: pentagramma con alterazioni, tastiera, ritmo ---------- */
function tStaff(clef,notes,chord){const ref=clef==='bass'?tD('G2'):tD('E4'),B=78,H=5,x0=chord?64:54,dx=chord?0:44,n=notes.length,w=x0+(chord?1:n)*(dx||44)+14;let s='';
  for(let i=0;i<5;i++)s+=`<line x1="6" x2="${w-4}" y1="${B-i*10}" y2="${B-i*10}" class="sl"/>`;
  s+=clef==='bass'?`<circle cx="22" cy="${B-30}" r="9" class="cl"/><text x="22" y="${B-26.5}" class="clt">Fa</text><circle cx="36" cy="${B-34}" r="2" class="cld"/><circle cx="36" cy="${B-26}" r="2" class="cld"/>`:`<circle cx="22" cy="${B-10}" r="9" class="cl"/><text x="22" y="${B-6.5}" class="clt">Sol</text>`;
  let na=0;notes.forEach((nt,i)=>{const d=nt.d-ref,x=x0+(chord?0:i*dx)+22,y=B-d*H,sh=chord&&nt.a?(na++%2)*10:0; /* negli accordi le alterazioni si sfalsano */
    for(let k=-2;k>=d;k-=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;for(let k=10;k<=d;k+=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;
    if(nt.a>0){const ax=x-17-sh;s+=`<path class="acc" d="M${ax-2} ${y-8}v16M${ax+2} ${y-9}v16M${ax-5} ${y-1}l10 -3M${ax-5} ${y+4}l10 -3"/>`}
    if(nt.a<0){const ax=x-16-sh;s+=`<path class="acc" d="M${ax-3} ${y-13}v15c5 -1 8 -5 4 -7c-2 -1 -4 0 -4 1"/>`}
    s+=`<ellipse cx="${x}" cy="${y}" rx="6.5" ry="4.8" transform="rotate(-20 ${x} ${y})" class="nh"/>`});
  return `<svg class="dst teo-st" viewBox="0 0 ${w} ${B+24}" role="img" aria-label="Pentagramma">${s}</svg>`}
function tKb(mark){const W=['C','D','E','F','G','A','B','C'],kw=30,kh=110;let wh='',bl='';const mm=((mark%12)+12)%12;
  W.forEach((l,i)=>{const on=i<7&&T_NAT['CDEFGAB'.indexOf(l)]===mm;wh+=`<rect x="${i*kw+.5}" y=".5" width="${kw-1}" height="${kh}" rx="3" class="kw${on?' on':''}"/>`});
  [0,1,3,4,5].forEach(i=>{const st=T_NAT[i]+1,on=st===mm;bl+=`<rect x="${i*kw+kw-8}" y=".5" width="16" height="${kh*.6}" rx="2" class="kb${on?' on':''}"/>`});
  return `<svg class="dkb teo-kb" viewBox="0 0 ${W.length*kw+1} ${kh+2}" role="img" aria-label="Tastiera con un tasto evidenziato">${wh}${bl}</svg>`}
/* ritmo su una riga: durate in movimenti (4, 3, 2, 1.5, 1, 0.5); '?' = casella da completare */
function tRhy(durs,ts){const B=44;let x=ts?40:12,s=ts?`<text x="18" y="34" class="tsn">${ts[0]}</text><text x="18" y="56" class="tsn">${ts[1]}</text>`:'';
  s+=`<line x1="4" x2="100%" y1="${B}" y2="${B}" class="sl"/>`;let i=0;
  while(i<durs.length){const d=durs[i];
    if(d==='?'){s+=`<rect x="${x-2}" y="${B-22}" width="26" height="30" rx="6" class="tq"/><text x="${x+11}" y="${B-1}" class="tqm">?</text>`;x+=40;i++;continue}
    if(d===.5&&durs[i+1]===.5){const x2=x+24;s+=`<ellipse cx="${x}" cy="${B}" rx="6" ry="4.5" transform="rotate(-20 ${x} ${B})" class="nh"/><ellipse cx="${x2}" cy="${B}" rx="6" ry="4.5" transform="rotate(-20 ${x2} ${B})" class="nh"/><path class="stem" d="M${x+5.5} ${B-1}V${B-30}M${x2+5.5} ${B-1}V${B-30}"/><path class="beam" d="M${x+5} ${B-30}H${x2+6}"/>`;x+=58;i+=2;continue}
    const open=d>=2,stem=d<4,flag=d===.5,dot=d===3||d===1.5;
    s+=`<ellipse cx="${x}" cy="${B}" rx="6" ry="4.5" transform="rotate(-20 ${x} ${B})" class="nh${open?' open':''}"/>`;
    if(stem)s+=`<path class="stem" d="M${x+5.5} ${B-1}V${B-30}"/>`;if(flag)s+=`<path class="stem" d="M${x+5.5} ${B-30}q8 6 6 16"/>`;if(dot)s+=`<circle cx="${x+12}" cy="${B-3}" r="2" class="nd"/>`;
    x+=d>=4?52:d>=2?40:30;i++}
  s+=`<line x1="${x}" x2="${x}" y1="${B-10}" y2="${B+10}" class="bl"/>`;
  return `<svg class="teo-rh" viewBox="0 0 ${x+8} 64" role="img" aria-label="Ritmo">${s}</svg>`}

/* ---------- suono: note, accordi e ritmi con un piccolo sintetizzatore ---------- */
function tTone(ctx,midi,t,dur,vol){const f=440*Math.pow(2,(midi-69)/12),g=ctx.createGain(),o1=ctx.createOscillator(),o2=ctx.createOscillator(),g2=ctx.createGain();
  o1.type='triangle';o1.frequency.value=f;o2.type='sine';o2.frequency.value=f*2;g2.gain.value=.25;o1.connect(g);o2.connect(g2);g2.connect(g);g.connect(ctx.destination);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(vol*.35,t+.25);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o1.start(t);o2.start(t);o1.stop(t+dur+.05);o2.stop(t+dur+.05)}
function tClick(ctx,t,acc){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=acc?1600:1100;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.06)}
function tPlay(p,tap){const ctx=audioOut(tap);if(!ctx||!p)return;const t0=ctx.currentTime+.05;
  if(p.rhythm){const beat=60/(p.bpm||80);for(let i=0;i<4;i++)tClick(ctx,t0+i*beat,i===0);let t=t0+4*beat;for(let i=0;i<4;i++)tClick(ctx,t+i*beat,i===0);for(const d of p.rhythm){tTone(ctx,72,t,Math.max(.12,d*beat*.85),.3);t+=d*beat}return}
  if(p.harm){p.notes.forEach(m=>tTone(ctx,m,t0,1.6,.22/Math.sqrt(p.notes.length)*1.4));if(p.arp)p.notes.forEach((m,i)=>tTone(ctx,m,t0+1.9+i*.45,.6,.25));return}
  p.notes.forEach((m,i)=>tTone(ctx,m,t0+i*.75,.7,.3))}

/* ---------- generatori di domande ---------- */
const tLinePos=(n,clef)=>{const d=n.d-(clef==='bass'?tD('G2'):tD('E4'));if(d<0||d>8)return 'su un taglio addizionale';return d%2===0?`sulla ${d/2+1}ª linea`:`nel ${(d-1)/2+1}° spazio`};
/* lettura: una nota, tre note di fila, oppure trovare dove sta una nota */
function tRead(clef,lo,extra){const rn=()=>tN(tRnd(10)<8?lo+tRnd(9):tPick(extra)),k=tRnd(10),cl=clef==='bass'?' (chiave di basso)':'';
  if(k<5){const n=rn();return {q:'Che nota è?'+cl,fig:tStaff(clef,[n]),o:tOpts(tName(n),T_IT,4),ans:tName(n),why:`È ${tName(n)}: si trova ${tLinePos(n,clef)}.`}}
  if(k<8){const ns=[rn(),rn(),rn()],r=tList(ns),alts=[0,1,2].map(i=>tList(ns.map((n,j)=>j===i?tN(n.d+(tRnd(2)?1:-1)):n))).concat(tList(ns.map(n=>tN(n.d+1))));
    return {q:'Leggi le tre note, da sinistra'+cl,fig:tStaff(clef,ns),o:tOpts(r,alts,4),ans:r,why:`Sono ${r}.`}}
  const n=rn(),ds=[n.d];while(ds.length<3){const d=n.d+tPick([-3,-2,-1,1,2,3]);if(!ds.includes(d))ds.push(d)}const o=shuffle(ds.map(String));
  return {q:`Dove si trova il ${tName(n)}?`+cl,html:true,optHtml:v=>tStaff(clef,[tN(Number(v))]),o,ans:String(n.d),ansTxt:tName(n),why:`Il ${tName(n)} sta ${tLinePos(n,clef)}.`}}
const TGEN={
  nt(){return tRead('treble',tD('E4'),[tD('C4'),tD('D4'),tD('G5'),tD('A5')])},
  nb(){return tRead('bass',tD('G2'),[tD('E2'),tD('F2'),tD('B3'),tD('C4')])},
  eh(){const a=tN(tD('C4')+tRnd(8)),b=tN(a.d+(tRnd(2)?1:-1)*(1+tRnd(4))),up=tMidi(b)>tMidi(a);
    return {q:'Ascolta: la seconda nota è più alta o più bassa della prima?',play:{notes:[tMidi(a),tMidi(b)]},o:['Più alta','Più bassa'],ans:up?'Più alta':'Più bassa',why:`Erano ${tName(a)} e poi ${tName(b)}: la seconda è ${up?'più acuta':'più grave'}.`}},
  kb(){const m=60+tRnd(12),blk=[1,3,6,8,10].includes(m%12),nm=blk?{1:'Do♯ / Re♭',3:'Re♯ / Mi♭',6:'Fa♯ / Sol♭',8:'Sol♯ / La♭',10:'La♯ / Si♭'}[m%12]:T_IT[T_NAT.indexOf(m%12)];
    const pool=['Do','Re','Mi','Fa','Sol','La','Si','Do♯ / Re♭','Re♯ / Mi♭','Fa♯ / Sol♭','Sol♯ / La♭','La♯ / Si♭'];
    return {q:'Come si chiama il tasto evidenziato?',fig:tKb(m),o:tOpts(nm,pool,4),ans:nm,why:blk?`Un tasto nero ha due nomi: ${nm}.`:`È il ${nm}: ${nm==='Do'?'il tasto bianco subito a sinistra dei due neri':nm==='Fa'?'il tasto bianco subito a sinistra dei tre neri':'contalo partendo dal Do, a sinistra dei due tasti neri'}.`}},
  st(){let a,b,st;do{a=tN(tD('C4')+tRnd(7),tRnd(5)?0:tPick([1,-1]));b=tN(a.d+1,tRnd(5)?0:tPick([1,-1]));st=tMidi(b)-tMidi(a)}while(st<1||st>3);
    const r=['un semitono','un tono','un tono e mezzo'][st-1];return {q:`Tra ${tName(a)} e ${tName(b)} (salendo) c'è…`,o:['un semitono','un tono','un tono e mezzo'],ans:r,why:`${tName(a)} → ${tName(b)}: ${st} ${st===1?'semitono':'semitoni'}.`}},
  acc(){const a=tN(tD('C4')+tRnd(7)),k=tRnd(3);let r,q;
    if(k===0){q=`Un semitono sopra ${tName(a)} è…`;r=[2,6].includes(tS(a))?tN(a.d+1):tN(a.d,1)}
    else if(k===1){q=`Un semitono sotto ${tName(a)} è…`;r=[0,3].includes(tS(a))?tN(a.d-1):tN(a.d,-1)}
    else{q=`Un tono sopra ${tName(a)} è…`;r=tUp(a,1,2)}
    const pool=[tN(a.d+1),tN(a.d,1),tN(a.d,-1),tN(a.d-1),tN(a.d+1,1),tN(a.d+1,-1),tN(a.d+2)].map(tName);
    return {q,o:tOpts(tName(r),pool,4),ans:tName(r),why:`La risposta è ${tName(r)}${k<2?'':' (due semitoni)'}. Ricorda: tra Mi–Fa e Si–Do c'è già un semitono.`}},
  dur(){const F=[[4,'la semibreve'],[2,'la minima'],[1,'la semiminima'],[3,'la minima col punto'],[.5,'la croma'],[1.5,'la semiminima col punto']],x=tPick(F),fmt=v=>v===.5?'½':v===1.5?'1 e ½':String(v);
    if(tRnd(3)===0){const A=tPick([[4,1],[2,.5],[4,.5],[2,1]]),n=A[0]/A[1],nm={4:'una semibreve',2:'una minima'}[A[0]],sm={1:'semiminime',.5:'crome'}[A[1]];
      return {q:`Quante ${sm} valgono quanto ${nm}?`,o:tOpts(String(n),['2','4','8','3','6'],4),ans:String(n),why:`${nm[0].toUpperCase()+nm.slice(1)} vale ${A[0]} movimenti, ogni ${sm==='crome'?'croma':'semiminima'} ${A[1]===1?'1':'½'}: ${n}.`}}
    return {q:'Quanti movimenti vale questa figura (in 4/4)?',fig:tRhy([x[0]]),o:tOpts(fmt(x[0]),['4','3','2','1','½','1 e ½'],4),ans:fmt(x[0]),why:`È ${x[1]}: vale ${fmt(x[0])} ${x[0]===1?'movimento':'movimenti'}.`}},
  bar(){const ts=tPick([[4,4],[3,4],[2,4]]),N=ts[0],FIG=[[2,'Minima (2)'],[1,'Semiminima (1)'],[3,'Minima col punto (3)'],[4,'Semibreve (4)']];let parts,miss;
    for(let k=0;k<50;k++){const m=tPick(FIG.filter(f=>f[0]<N||(N===4&&f[0]<4))),rest=N-m[0];if(rest<0)continue;const p=[];let left=rest;while(left>0){const v=tPick([1,1,2,.5].filter(v=>v<=left));if(v===.5){if(left>=1){p.push(.5,.5);left-=1}continue}p.push(v);left-=v}
      parts=p;miss=m;break}
    const pos=tRnd(parts.length+1),durs=[...parts.slice(0,pos),'?',...parts.slice(pos)],names=FIG.map(f=>f[1]);
    return {q:`In ${N}/4: quale figura completa la battuta?`,fig:tRhy(durs,ts),o:tOpts(miss[1],names.filter(n=>n!==miss[1]),3),ans:miss[1],why:`In ${N}/4 servono ${N} movimenti: le altre figure ne fanno ${N-miss[0]}, ne manca ${miss[0]}.`}},
  rh(){const CELLS=[[1],[2],[.5,.5],[1],[.5,.5]],mk=()=>{let left=4,r=[];while(left>0){const c=tPick(CELLS.filter(c=>c.reduce((a,b)=>a+b,0)<=left));r.push(...c);left-=c.reduce((a,b)=>a+b,0)}return r};
    const a=mk(),set=[a];for(let k=0;k<40&&set.length<3;k++){const b=mk();if(!set.some(x=>x.join()===b.join()))set.push(b)}
    const o=shuffle(set.map(x=>x.join(',')));
    return {q:'Ascolta (4 click di attacco, poi la battuta) e scegli il ritmo che hai sentito.',play:{rhythm:a,bpm:76},html:true,o,ans:a.join(','),optHtml:v=>tRhy(v.split(',').map(Number)),why:'Conta «uno, due, tre, quattro» insieme ai click: le note lunghe lasciano spazi senza suono.'}},
  inum(u){const a=tN(tD('C4')+tRnd(6)),num=2+tRnd(7),b=tN(a.d+num-1);
    return {q:'Che intervallo è? (conta i nomi delle note)',fig:tStaff('treble',[a,b]),o:tOpts(num+'ª',['2ª','3ª','4ª','5ª','6ª','7ª','8ª'],4),ans:num+'ª',why:`${tName(a)} → ${tName(b)}: ${num} note contando la prima e l'ultima.`}},
  iq(){let a,b,num,q;for(let k=0;k<60;k++){a=tN(tD('C4')+tRnd(7),tRnd(6)?0:tPick([1,-1]));num=2+tRnd(7);const opt=tPick(T_IVQ[num]);q=opt[1];b=tUp(a,num-1,opt[0]);if(tOk([a,b]))break}
    const right=tIvName(num,q),pool=[...(T_IVQ[num].map(x=>tIvName(num,x[1]))),...(T_IVQ[num-1]||[]).map(x=>tIvName(num-1,x[1])),...(T_IVQ[num+1]||[]).map(x=>tIvName(num+1,x[1])),tIvName(num,'eccedente')];
    const st=tMidi(b)-tMidi(a);return {q:`${tName(a)} – ${tName(b)}: che intervallo è?`,fig:tStaff('treble',[a,b]),o:tOpts(right,pool,4),ans:right,why:`${num} note di distanza e ${st} semitoni: ${right}.`}},
  ie(u){const L=u&&u.id==='t8'?[[4,'3ª maggiore'],[3,'3ª minore'],[7,'5ª giusta'],[5,'4ª giusta']]:[[2,'2ª'],[4,'3ª'],[7,'5ª'],[12,'8ª']],x=tPick(L),lo=55+tRnd(10);
    return {q:'Ascolta le due note: che intervallo è?',play:{notes:[lo,lo+x[0]]},o:shuffle(L.map(y=>y[1])),ans:x[1],why:`Erano ${x[0]} semitoni: ${x[1]}.${x[0]===12?' L\'ottava suona come la stessa nota più alta.':x[0]===7?' La quinta è «vuota» e stabile.':''}`}},
  sc(){const t=tPick(T_KEYS),sc=tScale(t),k=tRnd(3),key=tName(t)+' maggiore';
    if(k===0){const g=1+tRnd(6),r=sc[g];return {q:`Qual è il ${['I','II','III','IV','V','VI','VII'][g]} grado di ${key}?`,o:tOpts(tName(r),[tName(tN(r.d,r.a?0:1)),tName(tN(r.d,r.a?0:-1)),tName(sc[(g+1)%7]),tName(sc[g-1]),tName(tN(r.d+1))],4),ans:tName(r),why:`${key}: ${sc.map(tName).join(' ')}.`}}
    if(k===1){const g=1+tRnd(6),show=sc.map((n,i)=>i===g?'_':tName(n)).join(' '),r=sc[g];return {q:`Quale nota manca in ${key}? ${show}`,o:tOpts(tName(r),[tName(tN(r.d,r.a?0:1)),tName(tN(r.d,r.a?0:-1)),tName(tN(r.d+1)),tName(tN(r.d-1))],4),ans:tName(r),why:`Lo schema T T S T T T S dà ${tName(r)} al ${g+1}° posto.`}}
    const acc=sc.filter(n=>n.a).map(tName),r=acc.length?acc.join(' e '):'nessuna',pool=['nessuna','Fa♯','Fa♯ e Do♯','Si♭','Fa♯ e Do♯ e Sol♯','Si♭ e Mi♭','Do♯','Sol♯'];
    return {q:`Quali alterazioni ha la scala di ${key}?`,o:tOpts(r,pool,4),ans:r,why:`${key}: ${sc.map(tName).join(' ')}.`}},
  tr(){let r,k,n;for(let i=0;i<60;i++){r=tN(tD('C4')+tRnd(7),tRnd(6)?0:tPick([1,-1]));k=tPick(['maggiore','minore','maggiore','minore','diminuito']);n=tTriad(r,k);if(tOk(n))break}
    const name=tName(r)+' '+k;
    if(tRnd(2)){const alts=[tTriad(r,k==='maggiore'?'minore':'maggiore'),tTriad(tN(r.d+1),k),[r,tUp(r,2,T_TRI[k][0]),tUp(r,3,5)]].filter(tOk).map(tList);
      return {q:`Quali note formano l'accordo di ${name}?`,o:tOpts(tList(n),alts,4),ans:tList(n),why:`Fondamentale, terza ${k==='maggiore'?'maggiore (4 semitoni)':'minore (3 semitoni)'} e quinta ${k==='diminuito'?'diminuita':'giusta'}.`}}
    return {q:`${tList(n)}: che accordo è?`,fig:tStaff('treble',n,true),o:['maggiore','minore','diminuito'].map(x=>tName(r)+' '+x),ans:name,why:`Da ${tName(n[0])} a ${tName(n[1])} ci sono ${tMidi(n[1])-tMidi(n[0])} semitoni: terza ${tMidi(n[1])-tMidi(n[0])===4?'maggiore':'minore'}${k==='diminuito'?', e la quinta è diminuita':''}.`}},
  te(){const k=tRnd(2)?'maggiore':'minore',root=55+tRnd(8),n=[root,root+(k==='maggiore'?4:3),root+7];
    return {q:'Ascolta l\'accordo (poi le sue note una alla volta): è maggiore o minore?',play:{notes:n,harm:true,arp:true},o:['Maggiore','Minore'],ans:k==='maggiore'?'Maggiore':'Minore',why:k==='maggiore'?'Suono luminoso: la terza è maggiore (4 semitoni).':'Suono più scuro: la terza è minore (3 semitoni).'}},
  deg(){const t=tPick(T_KEYS),sc=tScale(t),K=['maggiore','minore','minore','maggiore','maggiore','minore','diminuito'],key=tName(t)+' maggiore';
    if(tRnd(3)===0){const r=[0,3,4].map(i=>tName(sc[i])).join(' – ');const pool=[[0,3,5],[0,4,5],[1,3,4],[0,2,4]].map(a=>a.map(i=>tName(sc[i])).join(' – '));
      return {q:`Quali sono gli accordi del I, IV e V grado in ${key}?`,o:tOpts(r,pool,4),ans:r,why:`I = ${tName(sc[0])}, IV = ${tName(sc[3])}, V = ${tName(sc[4])}: tutti maggiori.`}}
    const g=tRnd(7),r=tName(sc[g])+' '+K[g],pool=['maggiore','minore','diminuito'].map(x=>tName(sc[g])+' '+x).concat([tName(sc[(g+1)%7])+' '+K[(g+1)%7]]);
    return {q:`In ${key}, qual è l'accordo del ${['I','II','III','IV','V','VI','VII'][g]} grado?`,o:tOpts(r,pool,4),ans:r,why:`Schema della scala maggiore: I magg., II min., III min., IV magg., V magg., VI min., VII dim.`}},
  sev(){let r,k,n;for(let i=0;i<60;i++){r=tN(tD('C4')+tRnd(7),tRnd(6)?0:tPick([1,-1]));k=tPick(['maj7','7','m7']);n=tSev(r,k);if(tOk(n))break}
    const sym=x=>tName(r)+({maj7:'maj7','7':'7',m7:'m7'}[x]),right=sym(k);
    if(tRnd(2))return {q:`${tList(n)}: che accordo è?`,fig:tStaff('treble',n,true),o:shuffle(['maj7','7','m7'].map(sym).concat(tName(r))),ans:right,why:{maj7:'Triade maggiore + settima maggiore (11 semitoni dalla fondamentale).','7':'Triade maggiore + settima minore: settima di dominante.',m7:'Triade minore + settima minore.'}[k]};
    const alts=['maj7','7','m7'].filter(x=>x!==k).map(x=>tList(tSev(r,x))).filter((x,i,a)=>a.indexOf(x)===i);
    return {q:`Quali note formano ${right}?`,o:tOpts(tList(n),alts.concat(tList(tTriad(r,'maggiore'))),4),ans:tList(n),why:{maj7:'Triade maggiore + settima maggiore.','7':'Triade maggiore + settima minore.',m7:'Triade minore + settima minore.'}[k]}}
};
/* 20 domande: tre quarti dall'unità, un quarto di ripasso dalle unità già completate (allenamento: tutte quelle completate) */
function teoQuestions(ui){const U=TEO().units,r=teoRec(),done=U.filter(u=>(r.u[u.id]||{}).done),out=[];
  const own=ui>=0?U[ui]:null,rev=done.filter(u=>!own||u.id!==own.id);
  for(let i=0;i<TQ;i++){const u=own&&(!rev.length||i%4!==3)?own:tPick(rev.length?rev:[own||U[0]]),g=tPick(u.gen);
    let q;for(let k=0;k<6;k++){q=TGEN[g](u);if(!out.some(x=>x.q===q.q&&x.ans===q.ans&&(x.fig||'')===(q.fig||'')&&JSON.stringify(x.play||0)===JSON.stringify(q.play||0)))break}out.push({...q,u:u.id,g})}
  return out}

/* ---------- dati ---------- */
const teoRec=()=>{const r=itemsOf('teoria')[0];return {_k:'teoria',id:'teoria',u:{},days:{},...(r||{})}};
const teoOpen=(r,i)=>i===0||!!(r.u[TEO().units[i-1].id]||{}).done;
function teoNext(){const U=TEO().units,r=teoRec();const i=U.findIndex((u,k)=>teoOpen(r,k)&&!(r.u[u.id]||{}).done);return i<0?null:{i,u:U[i]}}

/* ---------- viste ---------- */
function teoHead(){return `<header class="top"><button class="ib" data-act="teoback" aria-label="Indietro">‹</button><h1><span class="kick">Crescita</span>Teoria</h1><span style="width:44px"></span></header>`}
function teoBlock(b){switch(b.k){
  case 'p':return `<div class="blk">${b.h?`<h3>${esc(b.h)}</h3>`:''}<p>${mdl(b.x)}</p></div>`;
  case 'tip':return `<div class="blk tipb"><span class="tav">T</span><p>${mdl(b.x)}</p></div>`;
  case 'table':return `<div class="blk">${b.h?`<h3>${esc(b.h)}</h3>`:''}<div class="tabw"><table class="ltab">${b.rows.map((row,i)=>`<tr>${row.map(c=>i?`<td>${mdl(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div></div>`;
  case 'kb':return `<figure class="blk fig">${svgKb(b.from,b.to,b.marks)}${b.cap?`<figcaption>${esc(b.cap)}</figcaption>`:''}</figure>`;
  case 'staff':return `<figure class="blk fig">${svgStaff(b.clef,b.notes,b.names)}${b.cap?`<figcaption>${esc(b.cap)}</figcaption>`:''}</figure>`;
  default:return ''}}
function teoPath(){const U=TEO().units,r=teoRec(),nx=teoNext(),nd=U.filter(u=>(r.u[u.id]||{}).done).length;
  return `<section class="panel rise" style="--i:0"><div class="tbub in"><span class="tav big">T</span><div><em>Teoria per pianoforte e chitarra</em><p>${nx?`Prossima: <b>unità ${nx.i+1} · ${esc(nx.u.t)}</b>. Leggi la spiegazione (5 minuti), poi 20 domande sempre diverse. Con 16 giuste su 20 l'unità è completata.`:'Hai completato tutte le unità: usa l\'allenamento misto per tenerle fresche.'}</p></div></div>
    <div class="btns">${nx?`<button class="btn pri" data-act="teounit" data-v="${nx.i}">Continua</button>`:''}${nd?`<button class="btn" data-act="teomix">Allenamento misto · 20 domande</button>`:''}</div></section>
   <section class="panel"><h2>Unità <span class="mut num" style="font-size:14px">${nd}/${U.length}</span></h2>${U.map((u,i)=>{const s=r.u[u.id]||{},open=teoOpen(r,i);
     return `<button class="teo-u${s.done?' done':''}${open?'':' lock'}" ${open?`data-act="teounit" data-v="${i}"`:'disabled'}><span class="n">${s.done?ico('check'):open?i+1:ico('lock')}</span><span class="tx"><b>${esc(u.t)}</b><em>${s.best!==undefined?'migliore: '+s.best+'/20':open?'da fare':'si sblocca con l\'unità '+i}</em></span></button>`}).join('')}</section>
   <p class="note" style="text-align:center">Vuoi altri esercizi? Su <b>Musicca</b> (sito gratuito) trovi esercitazioni sugli stessi argomenti.</p>`}
function teoLesson(i){const u=TEO().units[i];
  return `<section class="panel les rise" style="--i:0"><p class="kick">Unità ${i+1} · ${u.min} minuti</p><h2>${esc(u.t)}</h2><p class="lede">${esc(u.intro)}</p>${u.blocks.map(teoBlock).join('')}
   <div class="btns" style="margin-top:14px"><button class="btn pri full" data-act="teostart" data-v="${i}">Esercizi · 20 domande</button></div></section>`}
function teoEx(){const T=S.teo,e=T.qs[T.i],U=TEO().units,u=U.find(x=>x.id===e.u),ans=T.sel!==null;
  const opt=(o,k)=>{const cls=ans?(o===e.ans?' ok':T.sel===k?' ko':''):'';return `<button class="teo-o${cls}${e.html?' wide':''}" data-act="teoans" data-v="${k}"${ans?' disabled':''}>${e.html?e.optHtml(o):esc(o)}</button>`};
  return `<section class="panel teo-q"><div class="teo-bar" aria-hidden="true"><span style="width:${(T.i/T.qs.length*100).toFixed(1)}%"></span></div>
   <p class="kick">Domanda ${T.i+1} di ${T.qs.length} · ${T.ui>=0&&u?'unità '+(TEO().units.indexOf(u)+1):'ripasso'}${T.ui>=0&&u&&u.id!==TEO().units[T.ui].id?' (ripasso)':''}</p><h2 class="teo-qt">${esc(e.q)}</h2>
   ${e.fig?`<div class="teo-fig">${e.fig}</div>`:''}${e.play?`<button class="btn teo-play" data-act="teoplay">${ico('vol')} Ascolta${T.played?' di nuovo':''}</button>`:''}
   <div class="teo-os${e.html||e.o.some(o=>o.length>11)?' col':''}">${e.o.map(opt).join('')}</div>
   ${ans?`<div class="teo-fb ${e.o[T.sel]===e.ans?'ok':'ko'}"><b>${e.o[T.sel]===e.ans?'Giusto.':'Non proprio.'}</b> ${esc(e.why)}</div><button class="btn pri full" data-act="teonext">${T.i+1<T.qs.length?'Continua':'Vedi il risultato'}</button>`:''}</section>`}
function teoEnd(){const T=S.teo,U=TEO().units,u=T.ui>=0?U[T.ui]:null,ok=T.ok,pass=ok>=16;
  return `<section class="panel teo-end rise" style="--i:0"><p class="kick">${u?'Unità '+(T.ui+1):'Allenamento misto'}</p><h2>${ok} su ${T.qs.length}</h2>
   <p>${u?(pass?`Unità completata${T.ui+1<U.length?': si sblocca «'+esc(U[T.ui+1].t)+'».':'.'}`:'Per completare l\'unità servono 16 risposte giuste: rileggi la spiegazione e riprova, le domande saranno diverse.'):'Ottimo ripasso.'}</p>
   ${T.wrong.length?`<h3>Da rivedere</h3><ul class="teo-wr">${T.wrong.slice(0,5).map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
   <div class="btns"><button class="btn pri" data-act="teoclose">Fatto</button>${u&&!pass?`<button class="btn" data-act="teostart" data-v="${T.ui}">Riprova</button>`:''}</div></section>`}
function teoView(){return teoHead()+(S.teo?(S.teo.end?teoEnd():teoEx()):S.teoU!=null?teoLesson(S.teoU):teoPath())}
V.teoria=teoView;
/* scheda nei corsi di pianoforte e chitarra */
function teoCard(){const nx=teoNext(),r=teoRec(),U=TEO().units,nd=U.filter(u=>(r.u[u.id]||{}).done).length;
  return `<section class="panel teo-card rise" style="--i:1"><button class="cont" data-act="teogo"><span>${ico('music')}</span><div><em>Teoria musicale · ${nd}/${U.length}</em><b>${nx?'Unità '+(nx.i+1)+': '+esc(nx.u.t):'Allenamento misto'}</b><i>Spiegazione e 20 domande, 10-15 minuti</i></div></button></section>`}
for(const v of ['pianoforte','chitarra']){const f=V[v];V[v]=()=>{const h=f();if(S.les||!TEO().units.length)return h;const i=h.indexOf('</section>');return i<0?h+teoCard():h.slice(0,i+10)+teoCard()+h.slice(i+10)}}

/* ---------- azioni ---------- */
const TEO_ACTS=new Set(['teogo','teoback','teounit','teostart','teomix','teoans','teonext','teoplay','teoclose']);
async function teoAct(act,el){const v=el.dataset.v;
  if(act==='teogo'){S.teoFrom=S.view;S.teo=null;S.teoU=null;go('teoria');return}
  if(act==='teoback'){if(S.teo&&!S.teo.end){S.teo=null}else if(S.teo){S.teo=null;S.teoU=null}else if(S.teoU!=null)S.teoU=null;else{go(S.teoFrom||'crescita');return}draw();scrollTo(0,0);return}
  if(act==='teounit'){S.teoU=Number(v);S.teo=null;draw();scrollTo(0,0);return}
  if(act==='teostart'||act==='teomix'){const ui=act==='teomix'?-1:Number(v);S.teo={ui,qs:teoQuestions(ui),i:0,sel:null,ok:0,wrong:[],t0:Date.now(),played:false};draw();scrollTo(0,0);teoAuto();return}
  if(act==='teoplay'){tPlay(S.teo.qs[S.teo.i].play,true);if(!S.teo.played){S.teo.played=true;draw()}return}
  if(act==='teoans'){const T=S.teo;if(T.sel!==null)return;T.sel=Number(v);const e=T.qs[T.i];if(e.o[T.sel]===e.ans)T.ok++;else T.wrong.push(e.q.replace(/\?$/,'')+' → '+(e.ansTxt||(e.html?'ascolta di nuovo il ritmo':e.ans)));draw();return}
  if(act==='teonext'){const T=S.teo;if(T.i+1<T.qs.length){T.i++;T.sel=null;T.played=false;draw();teoAuto()}else await teoFinish();scrollTo(0,0);return}
  if(act==='teoclose'){S.teo=null;S.teoU=null;draw();scrollTo(0,0);return}}
/* le domande d'ascolto partono da sole quando l'audio è già stato sbloccato da un tocco */
function teoAuto(){const e=S.teo&&S.teo.qs[S.teo.i];if(e&&e.play&&AC&&AC.state==='running')setTimeout(()=>tPlay(e.play),250)}
async function teoFinish(){const T=S.teo,U=TEO().units,r=teoRec(),t=todayStr(),min=Math.max(1,Math.round((Date.now()-T.t0)/60000));T.end=true;const u={...r.u};
  if(T.ui>=0){const id=U[T.ui].id,o=u[id]||{};u[id]={...o,best:Math.max(o.best||0,T.ok),n:(o.n||0)+1,done:!!o.done||T.ok>=16,last:t}}
  S.quiet=true;await saveItems([{...r,u,days:{...r.days,[t]:(r.days[t]||0)+min}}]);S.quiet=false;draw()}
/* tocchi e campi del modulo, senza toccare i gestori esistenti */
main.addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b||!main.contains(b))return;e.preventDefault();e.stopPropagation();growthAct(b.dataset.g,b.dataset.v,b)},true);
main.addEventListener('input',e=>{const x=e.target;if(x.dataset.cf){const parts=x.dataset.cf.split('|'),i=Number(parts.pop()),key=parts.join('|');S.chk=S.chk||{};(S.chk[key]=S.chk[key]||{a:{}}).a[i]=x.value;return}if(x.dataset.gw&&S.wk){const i=Number(x.dataset.i);if(x.dataset.gw==='load')S.wk.ex[i].load=x.value===''?null:parseFloat(String(x.value).replace(',','.'))||null;else S.wk.ex[i].reps[Number(x.dataset.j)]=x.value===''?undefined:Number(x.value)}});
main.addEventListener('change',async e=>{const x=e.target;if(!x.dataset.ge)return;const k=x.dataset.k,i=Number(x.dataset.i),r=eduRec(k),sched=(r.sched||[]).map(s=>({...s}));sched[i][x.dataset.ge==='wd'?'wd':'time']=x.dataset.ge==='wd'?Number(x.value):x.value;await saveItems([{...r,sched}])});
draw();(async()=>{const fromLink=/access_token|type=recovery|[?&]code=/.test(location.hash+location.search);if(sb&&!fromLink)await idleCheck();else touch();route()})();
}
