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

/* Home: una frase, la barra, due numeri, una sola lista di cose da decidere, la giornata.
   Regola: una cosa da decidere compare UNA volta sola; il dettaglio sta nella sua sezione. */
function homeLine(){const t=todayStr(),hm=nowHM(),name=userName(),cur=dayEvents(t).find(e=>e.time&&e.time<=hm&&evEnd(e)>hm),nx=nextEvent();
  const at=nx?(nx.d===t?`alle ${nx.e.time}, ${untilTxt(nx.d,nx.e.time)}`:untilTxt(nx.d,nx.e.time)):'';
  return `${greetNow()}${name?' '+name:''}. `+(cur?`Adesso ${cur.title}, fino alle ${evEnd(cur)}.`+(nx&&nx.d===t?` Poi ${nx.e.title} alle ${nx.e.time}.`:''):nx?`${nx.d===t?'':'Oggi niente orari. '}${nx.e.title} ${at}.`:'Niente in vista.')}
/* proposte del cervello, segnali e calendario in un'unica lista ordinata per urgenza, senza doppioni:
   se la stessa cosa (scadenza, manutenzione) arriva da più parti resta la voce con cui si può agire */
function todoList(area){const sig=homeBrief().filter(x=>area?x.area===area:x.area!=='ag'),ref=x=>x.btn&&x.btn[1]?String(x.btn[1]):'',out=[],seen=new Map();
  for(const b of brainList()){if(area&&b.area!==area)continue;const k=b.key.split(':'),id=['late','maint','dlm'].includes(k[0])?k[1]:'';if(k[0]==='dlm'&&sig.some(x=>ref(x)===id))continue;if(id)seen.set(id,1);out.push({p:b.p,id,t:b.t,html:()=>brainCards([b])})}
  for(const x of sig.slice().sort((a,b)=>(a.btn&&a.btn[0]==='dlpaid'?0:1)-(b.btn&&b.btn[0]==='dlpaid'?0:1))){const id=ref(x);if(id&&seen.has(id))continue;if(id)seen.set(id,1);out.push({p:x.p,pay:x.btn&&/pay|paid/.test(x.btn[0])?0:1,id,t:deEnt(x.t),html:()=>briefCards([x])})}
  const n=area?0:calPending().length;if(n){const x={area:'ag',tone:'info',ic:'cal',t:`${n===1?'1 voce non è':n+' voci non sono'} nel calendario dell'iPhone`,s:'Le aggiungo io, con gli avvisi.',btn:['calsync','','Aggiungi']};out.push({p:4,id:'',t:'calendario dell\'iPhone',html:()=>briefCards([x])})}
  return out.sort((a,b)=>a.p-b.p||(a.pay??1)-(b.pay??1))}
const todoOpen=todo=>S.brainAll===S.view?todo.length:Math.max(1,Math.min(3,todo.filter(x=>x.p<=1).length));
function todoHtml(todo){if(!todo.length)return '';const all=S.brainAll===S.view,open=todoOpen(todo),rest=todo.slice(open);
  return `<section class="brief hm-todo"><div class="bh"><h2>Da decidere</h2><span>${todo.length}</span></div>${todo.slice(0,open).map(x=>x.html()).join('')}${rest.length||all&&todo.length>1?`<button class="hm-more" data-act="brainall">${all?'<b>Mostra solo le urgenti</b>':`<b>${rest.length===1?'Un\'altra':'Altre '+rest.length}</b><span>${esc(rest.map(x=>x.t).join(' · '))}</span>`}</button>`:''}</section>`}
function homeView(){const t=todayStr(),st=stats(curYm()),daily=spendToday(),todo=todoList(),ids=new Set(todo.map(x=>x.id).filter(Boolean));
  const plan=dayPlan(t).filter(x=>!(x.late&&ids.has(x.id))&&!(['dl','bill'].includes(x.k)&&ids.has(x.id))),tom=dayPlan(addDays(t,1)).filter(x=>x.k==='ev'),p=fitP();
  const nums=[{k:'fin',go:'oggi',v:eur0(daily!==null?daily:st.exp),s:daily!==null?'per oggi':'spesi nel mese'},p?{k:'cre',go:'coach',v:fitWeekDone()+'/'+(p.target||3),s:'allenamenti'}:null].filter(Boolean);
  return `<header class="hm-top"><p class="hm-date"><i class="${S.offline?'off':''}"></i>${esc(longDay(t))}${S.offline?' · offline':S.syncing?' · sincronizzo':''}</p><button class="hx-spk" data-act="speak" aria-label="Leggi il briefing ad alta voce">${ico('vol')}</button></header>
  <p class="hm-line" id="hmline">${esc(homeLine())}</p>
  <label class="say hx-cmd">${ico('spark')}<input id="say2" placeholder="Chiedi…" enterkeyhint="go" autocomplete="off" aria-label="Chiedi o comanda"><button class="clipb" data-act="clip" aria-label="Incolla da Apple Pay o Siri"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9.5 11h5M9.5 15h3"/></svg></button><button class="clipb mic" data-act="mic" data-v="say2" aria-label="Parla con Atlas">${ico('mic')}</button><button class="go" data-act="say2" aria-label="Esegui">→</button></label><p class="hx-ans" id="hxans"${S.ans?'':' hidden'}>${ansHtml(S.ans)}</p>
  <div class="hm-nums">${nums.map(x=>`<button class="a-${x.k}" data-go="${x.go}" data-portal="1"><b class="num">${x.v}</b><span>${x.s}</span></button>`).join('')}</div>
  ${todoHtml(todo)}
  <section class="hx-plan hm-plan"><div class="bh"><h2>Oggi</h2><button class="lnk" data-go="agenda">Agenda</button></div>${planHtml(t,plan)}
   ${tom.length?`<p class="pl-tom">Domani: ${tom.length===1?'1 impegno':tom.length+' impegni'}${tom[0].time?', il primo alle '+tom[0].time:''} · ${esc(tom[0].title)}</p>`:''}</section>`}
{let lastY=0,tk=false;addEventListener('scroll',()=>{if(tk)return;tk=true;requestAnimationFrame(()=>{const y=scrollY,d=y-lastY;if(Math.abs(d)>6){document.body.classList.toggle('fab-off',d>0&&y>120&&innerHeight+y<document.documentElement.scrollHeight-40)}lastY=y;tk=false})},{passive:true})}
