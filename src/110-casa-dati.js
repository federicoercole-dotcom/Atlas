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
  for(const m of itemsOf('maint')){if(!m.last)continue;const nd=maintNext(m);if(nd>lim)continue;const n=daysTo(nd);out.push({d:nd,n,k:'maint',tone:n<0?'bad':n<=7?'warn':'info',t:m.name,s:n<0?'In ritardo di '+(-n)+' '+plur(-n,'giorno','giorni'):'Da fare '+inDays(n),btn:['mfatto',m.id,'Fatto']})}
  for(const u of itemsOf('util')){if(!u.unit||u.kind==='internet')continue;const st=utilStats(u),l=st.last;const nd=l?addDays(l.d,30):t;if(nd>lim)continue;const n=Math.max(0,daysTo(nd));out.push({d:l?nd:t,n,k:'read',tone:'info',t:`Lettura ${u.name.toLowerCase()}`,s:l?`Ultima ${shortDate(l.d)}: una al mese tiene precisi consumi e stime`:'Prima lettura: con due letture calcolo i consumi',btn:['reading',u.id,'+ Lettura']})}
  for(const k of openTasks().filter(x=>x.area==='casa')){if(k.due&&k.due>lim)continue;const n=k.due?daysTo(k.due):null;out.push({d:k.due||t,n:n??0,k:'task',tone:n!=null&&n<0?'bad':'info',t:k.title,s:k.due?(n<0?'In ritardo '+inDays(n):'Entro '+shortDate(k.due)):'Senza data',btn:['tdone',k.id,'Fatta']})}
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
  const grp=[['Scaduti',items.filter(i=>i.d<t)],['Entro 7 giorni',items.filter(i=>i.d>=t&&i.d<=addDays(t,7))],['Più avanti',items.filter(i=>i.d>addDays(t,7))]];
  const paid=itemsOf('bill').filter(b=>b.paid&&b.paid>=addDays(t,-365)).sort((a,b)=>b.paid.localeCompare(a.paid)),byM={};for(const b of paid)(byM[b.paid.slice(0,7)]=byM[b.paid.slice(0,7)]||[]).push(b);
  const tot=paid.reduce((s,b)=>s+b.amount,0),toPay=open.reduce((s,b)=>s+b.amount,0)+dl.filter(x=>daysTo(x.date)<=30).reduce((s,x)=>s+x.amount,0);
  return {top:`<section class="panel rise" style="--i:0"><h2>Pagamenti <button class="btn sm" data-act="form" data-k="bill">+ Bolletta</button></h2><div class="paytop"><div><em>Da pagare</em><b class="num">${eur(toPay)}</b><span>bollette aperte e scadenze entro 30 giorni</span></div><div><em>Pagato in 12 mesi</em><b class="num">${eur0(tot)}</b><span>${paid.length} ${plur(paid.length,'bolletta','bollette')}</span></div></div>
    <button class="btn pri" data-act="billpaste">Incolla una bolletta</button><p class="note" style="margin:8px 0 0">Copia il testo dell'email o del PDF della bolletta: leggo importo, scadenza, periodo, consumi e se è domiciliata.</p></section>`,open:`${items.length?grp.filter(([,l])=>l.length).map(([n,l],i)=>`<section class="panel rise" style="--i:${i+1}"><h2>${n} <small>${eur(l.reduce((s,x)=>s+(x.b?x.b.amount:x.x.amount),0))}</small></h2>${l.map(x=>x.b?billRow(x.b):dlPayRow(x.x)).join('')}</section>`).join(''):`<section class="panel rise" style="--i:1"><p class="empty-s" style="margin:0">Nessun pagamento in sospeso.</p></section>`}`,paid:`${paid.length?`<section class="panel rise" style="--i:6"><h2>Pagati negli ultimi mesi</h2>${Object.entries(byM).slice(0,6).map(([ym,l])=>`<div class="pm"><span>${cap(mLabel(ym))}</span><b class="num">${eur(l.reduce((s,b)=>s+b.amount,0))}</b></div>${l.map(b=>`<button class="tx" data-act="form" data-k="bill" data-id="${b.id}"><span class="ic a-casa">${ico('check')}</span><span><span class="t1">${esc(billName(b))}</span><span class="t2">pagata ${esc(shortDate(b.paid))}${b.from&&b.to?' · '+esc(shortDate(b.from))+'–'+esc(shortDate(b.to)):''}</span></span><span class="am num">${eur(b.amount)}</span></button>`).join('')}`).join('')}</section>`:''}`}}
function casaRow(x){const b=x.btn||[];return `<div class="crw ${x.tone}"><span class="crd"><b>${x.n<0?'!':x.n===0?'oggi':x.n===1?'dom':esc(shortDate(x.d).replace(/ \d{4}$/,''))}</b></span><span class="crt"><b>${esc(x.t)}</b><em>${esc(x.s)}</em></span>${b[0]?`<button class="btn sm${x.tone==='bad'||x.k==='bill'?' pri':''}" data-act="${b[0]}" data-v="${b[1]}">${b[2]}</button>`:''}</div>`}
function billRow(b){const n=daysTo(b.due),tone=b.paid?'ok':n<0?'bad':n<=3?'warn':'info',rid=b.pay==='rid';
  return `<div class="crw ${tone} bill"><button class="crt" data-act="form" data-k="bill" data-id="${b.id}"><b>${esc(billName(b))} · ${eur(b.amount)}</b><em>${rid?(n>0?'Addebito automatico '+inDays(n):'Addebito previsto '+(n===0?'oggi':inDays(n))+': confermi?'):(n<0?'Scaduta '+inDays(n):'Scade '+inDays(n))}${b.from&&b.to?' · '+esc(shortDate(b.from))+'–'+esc(shortDate(b.to)):''}${b.est?' · consumi stimati':''}</em></button>${rid&&n>0?'':`<button class="btn sm pri" data-act="billpay" data-v="${b.id}">${rid?'Addebitata':'Pagata'}</button>`}</div>`}
function dlPayRow(x){const n=daysTo(x.date),tone=n<0?'bad':n<=3?'warn':'info';
  return `<div class="crw ${tone}"><button class="crt" data-act="form" data-k="dl" data-id="${x.id}"><b>${esc(x.name)} · ${eur(x.amount)}</b><em>${n<0?'Scaduta '+inDays(n):'Scade '+inDays(n)}${x.repeat==='monthly'?' · ogni mese':x.repeat==='yearly'?' · ogni anno':''}</em></button><button class="btn sm pri" data-act="dlpaid" data-v="${x.id}">Pagata</button></div>`}

