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
