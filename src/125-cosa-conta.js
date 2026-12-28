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
