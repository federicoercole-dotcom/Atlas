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
