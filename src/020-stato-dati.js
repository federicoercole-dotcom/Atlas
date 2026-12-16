/* ================= stato ================= */
const CFG=window.BUDGET_CONFIG||{};
const sb=window.supabase&&CFG.url?window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const S={agDay:null,agYm:null,agDone:false,lastView:null,mview:(()=>{try{return localStorage.getItem('mview')||'cat'}catch(e){return 'cat'}})(),phase:'boot',view:'home',ym:curYm(),uid:null,settings:null,tx:new Map(),items:new Map(),byM:{},loadedFrom:null,q:'',fcat:'',auth:{mode:'login',msg:'',err:''},enroll:null};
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
