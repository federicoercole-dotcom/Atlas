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
