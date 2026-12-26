/* ===== briefing parlato per area: si ricalcola a ogni disegno ===== */
const plur=(n,a,b)=>n===1?a:b;
const AREA_SAY={
 agenda(){const d=S.agDay||todayStr(),t=todayStr(),ev=dayEvents(d),hm=nowHM();if(d!==t)return `${cap(shortDate(d))}: ${ev.length?ev.length+' '+plur(ev.length,'impegno','impegni')+(ev[0].time?', il primo alle '+ev[0].time:''):'nessun impegno'}.`;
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
const liveSig=()=>{if(S.view==='home'){const p=dayPlan(todayStr());return JSON.stringify([p.map(x=>x.id+(x.past?1:0)+(x.now?1:0)),calPending().length,homeBrief().map(x=>x.t),brainList().map(x=>x.key)])}if(AREA_SAY[S.view])return AREA_SAY[S.view]();return ''};
function liveTick(){S.memo={};if(S.phase!=='app'||document.visibilityState!=='visible'||ov.classList.contains('open')||portalBusy)return;
  const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))return;
  const sig=liveSig();if(S.liveSig!==undefined&&S.liveView===S.view&&sig!==S.liveSig){const y=scrollY;S.quiet=true;draw();S.quiet=false;scrollTo(0,y)}
  else{const el=document.getElementById('hmline');if(el){const line=homeLine();if(el.textContent!==line)el.textContent=line}}
  S.liveSig=liveSig();S.liveView=S.view}
setInterval(liveTick,30000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(liveTick,400)});
/* piano della giornata: impegni, attività, casa e scadenze in un'unica linea del tempo */
function evEnd(e){if(e.end&&e.end>e.time)return e.end;const [h,m]=e.time.split(':').map(Number),x=Math.min(1439,h*60+m+60);return pad(Math.floor(x/60))+':'+pad(x%60)}
function dayPlan(d){const t=todayStr(),hm=nowHM(),out=[];
  for(const e of dayEvents(d)){const c=EVCAT[e.cat||'personale']||EVCAT.altro;out.push({k:'ev',time:e.time||'',end:e.time?evEnd(e):'',title:e.title,sub:[e.place,c[0]].filter(Boolean).join(' · '),col:c[1],id:e.id,past:d===t&&e.time&&evEnd(e)<=hm,now:d===t&&e.time&&e.time<=hm&&evEnd(e)>hm})}
  if(d!==t)for(const k of openTasks())if(k.due===d)out.push({k:'task',time:'',title:k.title,sub:'Da fare',prio:k.prio,id:k.id});
  if(d===t){for(const k of openTasks()){if(!k.due||k.due>t)continue;out.push({k:'task',time:'',title:k.title,sub:k.due<t?'In ritardo · era '+shortDate(k.due):'Da fare oggi',late:k.due<t,prio:k.prio,id:k.id})}
    for(const m of itemsOf('maint')){if(!m.last)continue;const nd=maintNext(m);if(nd>t)continue;out.push({k:'maint',time:'',title:m.name,sub:nd<t?'Manutenzione in ritardo':'Manutenzione di oggi',late:nd<t,id:m.id})}}
  for(const x of S.settings.deadlines||[])if(x.date===d)out.push({k:'dl',time:'',title:x.name,sub:'Scadenza'+(x.amount?' · '+eur0(x.amount):''),id:x.id});
  return out.sort((a,b)=>(a.time?1:0)-(b.time?1:0)||(a.time||'').localeCompare(b.time||'')||(b.late?1:0)-(a.late?1:0))}
function nextEvent(){const t=todayStr(),hm=nowHM();
  for(let i=0;i<14;i++){const d=addDays(t,i);for(const e of dayEvents(d)){if(!e.time)continue;if(i===0&&e.time<=hm)continue;return {e,d}}}return null}
const untilTxt=(d,time)=>{const ms=new Date(d+'T'+time+':00')-new Date(),m=Math.round(ms/6e4);if(m<60)return 'tra '+Math.max(1,m)+' min';if(m<24*60)return 'tra '+Math.floor(m/60)+' h'+(m%60?' '+(m%60)+' min':'');return shortDate(d)+' alle '+time};
function planRow(x,i){const ic={ev:'cal',task:'check',maint:'wrench',dl:'coin'}[x.k];
  const act=x.k==='ev'?`data-act="form" data-k="ev" data-id="${x.id}"`:x.k==='task'?`data-act="form" data-k="task" data-id="${x.id}"`:x.k==='maint'?`data-go="cman"`:`data-go="xprom"`;
  const chk=x.k==='task'?`<button class="pl-chk" data-act="tdone" data-v="${x.id}" aria-label="Segna fatta">${ico('check')}</button>`:x.k==='maint'?`<button class="pl-chk" data-act="mdone" data-v="${x.id}" aria-label="Segna fatta">${ico('check')}</button>`:'';
  return `<div class="pl-row k-${x.k}${x.past?' past':''}${x.now?' now':''}${x.late?' late':''} rise" style="--i:${i}${x.col?';--c:'+x.col:''}">
   <span class="pl-t">${x.time?`<b class="num">${x.time}</b><i class="num">${x.end}</i>`:(x.k==='ev'?'<b>Tutto</b><i>il giorno</i>':'<b>Oggi</b>')}</span>
   <span class="pl-dot">${ico(ic)}</span>
   <button class="pl-x" ${act}><b>${x.prio?'<span class="prio">!</span> ':''}${esc(x.title)}</b><span>${esc(x.sub||'')}</span></button>${chk}</div>`}
function planHtml(d,only){const all=only||dayPlan(d),past=only?all.filter(x=>x.past).length:0,plan=past&&!S.planPast?all.filter(x=>!x.past):all,isT=d===todayStr(),hm=nowHM();let rows='',done=!isT,i=0;
  for(const x of plan){if(!done&&x.time&&!x.past&&!x.now){rows+=`<div class="pl-nowline" aria-hidden="true"><span class="num">${hm}</span></div>`;done=true}rows+=planRow(x,i++)}
  if(!done&&plan.some(x=>x.time))rows+=`<div class="pl-nowline" aria-hidden="true"><span class="num">${hm}</span></div>`;
  const pb=past?`<button class="pl-old" data-act="planpast">${S.planPast?'Nascondi i passati':past===1?'1 impegno già passato':past+' impegni già passati'}</button>`:'';
  return plan.length||pb?`<div class="pl">${rows}${pb}</div>`:`<p class="pl-empty">${isT?'Giornata libera: niente impegni, attività o scadenze.':'Niente in programma.'}</p>`}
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

function homeCore(){const t=todayStr(),st=stats(curYm()),tb=totBudget(),d=new Date(),mins=d.getHours()*60+d.getMinutes(),T=itemsOf('task').filter(x=>x.due===t||(x.done&&x.doneAt===t)),dn=T.filter(x=>x.done).length;
  return `<div class="hm-hero"><div class="hx-core"><div class="hx-glow"></div><div class="hx-ring r1"></div><svg class="hx-arcs" viewBox="0 0 220 220" aria-hidden="true">${hudArc(86,mins/1440,'day',150)}${hudArc(72,tb?st.budExp/tb:0,'bud',300)}${hudArc(58,T.length?dn/T.length:0,'tsk',450)}</svg><div class="hx-center"><b class="num" id="clock">${nowHM()}</b></div></div>`}
/* Home: una frase, la barra, due numeri, una sola lista di cose da decidere, la giornata.
   Regola: ogni cosa compare UNA volta sola; il dettaglio sta nella sua sezione. */
function homeLine(){const t=todayStr(),hm=nowHM(),name=userName(),cur=dayEvents(t).find(e=>e.time&&e.time<=hm&&evEnd(e)>hm),nx=nextEvent();
  const at=nx?(nx.d===t?`alle ${nx.e.time}, ${untilTxt(nx.d,nx.e.time)}`:untilTxt(nx.d,nx.e.time)):'';
  return `${greetNow()}${name?' '+name:''}. `+(cur?`Adesso ${cur.title}, fino alle ${evEnd(cur)}.`+(nx&&nx.d===t?` Poi ${nx.e.title} alle ${nx.e.time}.`:''):nx?`${nx.d===t?'':'Oggi niente orari. '}${nx.e.title} ${at}.`:'Niente in vista.')}
/* proposte del cervello, segnali e calendario in un'unica lista ordinata per urgenza, senza doppioni:
   se la stessa cosa (scadenza, manutenzione) arriva da più parti resta la voce con cui si può agire */
function homeTodo(){const sig=homeBrief().filter(x=>x.area!=='ag'),ref=x=>x.btn&&x.btn[1]?String(x.btn[1]):'',out=[],seen=new Map();
  for(const b of brainList()){const k=b.key.split(':'),id=['late','maint','dlm'].includes(k[0])?k[1]:'';if(k[0]==='dlm'&&sig.some(x=>ref(x)===id))continue;if(id)seen.set(id,1);out.push({p:b.p,id,t:b.t,html:()=>brainCards([b])})}
  for(const x of sig.slice().sort((a,b)=>(a.btn&&a.btn[0]==='dlpaid'?0:1)-(b.btn&&b.btn[0]==='dlpaid'?0:1))){const id=ref(x);if(id&&seen.has(id))continue;if(id)seen.set(id,1);out.push({p:x.p,pay:x.btn&&/pay|paid/.test(x.btn[0])?0:1,id,t:deEnt(x.t),html:()=>briefCards([x])})}
  const n=calPending().length;if(n){const x={area:'ag',tone:'info',ic:'cal',t:`${n===1?'1 voce non è':n+' voci non sono'} nel calendario dell'iPhone`,s:'Le aggiungo io, con gli avvisi.',btn:['calsync','','Aggiungi']};out.push({p:4,id:'',t:'calendario dell\'iPhone',html:()=>briefCards([x])})}
  return out.sort((a,b)=>a.p-b.p||(a.pay??1)-(b.pay??1))}
function homeView(){const t=todayStr(),st=stats(curYm()),daily=spendToday(),todo=homeTodo(),open=S.brainAll?todo.length:Math.max(1,Math.min(3,todo.filter(x=>x.p<=1).length)),rest=todo.slice(open),ids=new Set(todo.map(x=>x.id).filter(Boolean));
  const plan=dayPlan(t).filter(x=>!(x.late&&ids.has(x.id))&&!(x.k==='dl'&&ids.has(x.id))),tom=dayPlan(addDays(t,1)).filter(x=>x.k==='ev'),p=fitP();
  const nums=[{k:'fin',go:'oggi',v:eur0(daily!==null?daily:st.exp),s:daily!==null?'per oggi':'spesi nel mese'},p?{k:'cre',go:'coach',v:fitWeekDone()+'/'+(p.target||3),s:'allenamenti'}:null].filter(Boolean);
  return `<header class="hm-top"><p class="hm-date"><i class="${S.offline?'off':''}"></i>${esc(longDay(t))}${S.offline?' · offline':S.syncing?' · sincronizzo':''}</p><button class="hx-spk" data-act="speak" aria-label="Leggi il briefing ad alta voce">${ico('vol')}</button></header>
  ${window.__core?homeCore():''}<p class="hm-line" id="hmline">${esc(homeLine())}</p>${window.__core?'</div>':''}
  <label class="say hx-cmd">${ico('spark')}<input id="say2" placeholder="Chiedi…" enterkeyhint="go" autocomplete="off" aria-label="Chiedi o comanda"><button class="clipb" data-act="clip" aria-label="Incolla da Apple Pay o Siri"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9.5 11h5M9.5 15h3"/></svg></button><button class="clipb mic" data-act="mic" data-v="say2" aria-label="Parla con Atlas">${ico('mic')}</button><button class="go" data-act="say2" aria-label="Esegui">→</button></label><p class="hx-ans" id="hxans"${S.ans?'':' hidden'}>${ansHtml(S.ans)}</p>
  <div class="hm-nums">${nums.map(x=>`<button class="a-${x.k}" data-go="${x.go}" data-portal="1"><b class="num">${x.v}</b><span>${x.s}</span></button>`).join('')}</div>
  ${todo.length?`<section class="brief hm-todo"><div class="bh"><h2>Da decidere</h2><span>${todo.length}</span></div>${todo.slice(0,open).map(x=>x.html()).join('')}${rest.length||S.brainAll?`<button class="hm-more" data-act="brainall">${S.brainAll?'<b>Mostra solo le urgenti</b>':`<b>${rest.length===1?'Un\'altra':'Altre '+rest.length}</b><span>${esc(rest.map(x=>x.t).join(' · '))}</span>`}</button>`:''}</section>`:''}
  <section class="hx-plan hm-plan"><div class="bh"><h2>Oggi</h2><button class="lnk" data-go="agenda">Agenda</button></div>${planHtml(t,plan)}
   ${tom.length?`<p class="pl-tom">Domani: ${tom.length===1?'1 impegno':tom.length+' impegni'}${tom[0].time?', il primo alle '+tom[0].time:''} · ${esc(tom[0].title)}</p>`:''}</section>`}
{let lastY=0,tk=false;addEventListener('scroll',()=>{if(tk)return;tk=true;requestAnimationFrame(()=>{const y=scrollY,d=y-lastY;if(Math.abs(d)>6){document.body.classList.toggle('fab-off',d>0&&y>120&&innerHeight+y<document.documentElement.scrollHeight-40)}lastY=y;tk=false})},{passive:true})}
setInterval(()=>{const c=document.getElementById('clock');if(!c)return;const d=new Date();c.textContent=nowHM();const s=document.getElementById('clocks');if(s)s.textContent=pad(d.getSeconds())},1000);

/* ---------- effetti: scrittura, conteggi ---------- */
let fxRun=0;
function runFx(){const run=++fxRun,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const say=document.getElementById('hxsay');
  if(say&&!S.saidOnce){const txt=say.dataset.text||'';S.saidOnce=true;if(reduce){say.textContent=txt}else{let i=0;say.classList.add('typing');const step=()=>{if(run!==fxRun||!say.isConnected){say.textContent=txt;return}i=Math.min(txt.length,i+2);say.textContent=txt.slice(0,i);if(i<txt.length)setTimeout(step,22);else say.classList.remove('typing')};setTimeout(step,450)}}
  if(reduce)return;
  for(const el of main.querySelectorAll('[data-cu]')){const to=Number(el.dataset.cu)||0,money=el.dataset.money==='1';if(!to)continue;const t0=performance.now(),dur=900;
    const f=now=>{if(run!==fxRun||!el.isConnected)return;const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3),v=to*e;el.textContent=money?eur0(Math.round(v/100)*100):String(Math.round(v));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}}

