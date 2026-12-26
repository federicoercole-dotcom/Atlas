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
