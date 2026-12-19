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
  const lim=ym+'-'+pad(Math.max(day,until)),billPend=billsOpen().filter(b=>b.due<=lim).reduce((s,b)=>s+b.amount,0)+(S.settings.deadlines||[]).filter(x=>x.amount&&x.date>=todayStr()&&x.date<=lim).reduce((s,x)=>s+x.amount,0);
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

