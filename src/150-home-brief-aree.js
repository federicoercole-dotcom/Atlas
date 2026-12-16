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
 oggi(){const TA=trueAvailable(),st=stats(curYm()),tb=totBudget();let s='';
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
  else{const say=document.getElementById('hxsay');if(say&&!say.classList.contains('typing')&&S.view==='home'){const h=new Date().getHours(),line=hudLine(homeBrief(),userName(),h<5?'Buonanotte':h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera');if(say.textContent!==line)say.textContent=line}
   const nx=document.getElementById('hnnx'),n=nextEvent();if(nx&&n)nx.textContent=untilTxt(n.d,n.e.time)}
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
function planHtml(d){const plan=dayPlan(d),isT=d===todayStr(),hm=nowHM();let rows='',done=!isT,i=0;
  for(const x of plan){if(!done&&x.time&&!x.past&&!x.now){rows+=`<div class="pl-nowline" aria-hidden="true"><span class="num">${hm}</span></div>`;done=true}rows+=planRow(x,i++)}
  if(!done&&plan.some(x=>x.time))rows+=`<div class="pl-nowline" aria-hidden="true"><span class="num">${hm}</span></div>`;
  return plan.length?`<div class="pl">${rows}</div>`:`<p class="pl-empty">${isT?'Giornata libera: niente impegni, attività o scadenze.':'Niente in programma.'}</p>`}
function hudLine(all,name,greet){const t=todayStr(),evs=dayEvents(t),hm=nowHM(),left=evs.filter(e=>e.time&&e.time>hm),ot=openTasks(),late=ot.filter(x=>x.due&&x.due<t).length,due=ot.filter(x=>x.due===t).length,TA=trueAvailable(),nx=nextEvent();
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
function homeView(){const h=new Date().getHours(),greet=h<5?'Buonanotte':h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera',name=userName();
  const t=todayStr(),st=stats(curYm()),tb=totBudget(),now=new Date(),mins=now.getHours()*60+now.getMinutes(),hm=nowHM();
  const tdT=itemsOf('task').filter(x=>x.due===t||(x.done&&x.doneAt===t)),tdDone=tdT.filter(x=>x.done).length;
  const all=homeBrief(),sig=all.filter(x=>x.area!=='ag'),shown=S.briefAll?sig:sig.slice(0,4),line=hudLine(all,name,greet);
  const plan=dayPlan(t),cur=plan.find(x=>x.now),nx=nextEvent(),tom=dayPlan(addDays(t,1)).filter(x=>x.k==='ev'),pend=calPending();
  const TA=trueAvailable(),daily=spendToday(),np=itemsOf('prop').filter(p=>p.kind==='proposal'&&p.status==='nuova').length;
  const ot=openTasks(),late=ot.filter(x=>x.due&&x.due<t).length,cm=itemsOf('maint'),dueC=cm.filter(m=>m.last&&maintState(m).n<=7).length,opps=(S.settings.opps||[]).filter(o=>o.status!=='archiviata').length;
  const tiles=[{k:'fin',go:'oggi',ic:'coin',name:'Finanze',v:daily!==null?eur0(daily):eur0(st.exp),cu:daily!==null?daily:st.exp,money:1,s:daily!==null?'puoi spendere oggi':'spesi nel mese',x:tb?'budget al '+pct(st.budExp,tb)+'%':''},
   {k:'ag',go:'agenda',ic:'cal',name:'Agenda',v:String(dayEvents(t).length),cu:dayEvents(t).length,s:dayEvents(t).length===1?'impegno oggi':'impegni oggi',x:ot.length?ot.length+' attività aperte'+(late?' · '+late+' in ritardo':''):'nessuna attività aperta',bad:late},
   {k:'casa',go:'casa',ic:'house',name:'Casa',v:String(dueC),cu:dueC,s:dueC===1?'cosa da fare in 7 giorni':'cose da fare in 7 giorni',x:cm.length?cm.length+' '+plur(cm.length,'manutenzione seguita','manutenzioni seguite'):'da configurare'},
   (()=>{const p=fitP(),d=p?fitWeekDone():0,nx=EDU_KEYS.map(k=>({k,a:eduNextAppt(k)})).filter(x=>x.a).sort((a,b)=>(a.a.d+a.a.time).localeCompare(b.a.d+b.a.time))[0];return {k:'cre',go:'coach',ic:'fit',name:'Crescita',v:p?String(d):'—',cu:d,s:p?'su '+(p.target||3)+' allenamenti questa settimana':'configura il coach',x:nx?'Prossima: '+GR.edu[nx.k].n+' '+dayName(nx.a.d)+' alle '+nx.a.time:''}})(),
   {k:'opp',go:'opportunita',ic:'star',name:'Opportunità',v:String(np||opps),cu:np||opps,s:np?(np===1?'proposta nuova':'proposte nuove'):'in corso',x:np?'dalla squadra AI':''}];
  return `<section class="hx hx2">
   <header class="hx-top"><div><span class="hx-logo">ATLAS</span><span class="hx-st"><i></i>${S.offline?'offline':'online'} · cifrato${S.syncing?' · sincronizzo':''}</span></div><button class="hx-av" data-go="altro" aria-label="Impostazioni">${esc((name||'A')[0].toUpperCase())}</button></header>
   <div class="hx-hero">
    <div class="hx-core"><div class="hx-glow"></div><div class="hx-ring r1"></div><div class="hx-ring r2"></div><div class="hx-ring r3"></div>
     <svg class="hx-arcs" viewBox="0 0 220 220" aria-hidden="true"><circle class="ticks" cx="110" cy="110" r="100"/>${hudArc(86,mins/1440,'day',150)}${hudArc(72,tb?st.budExp/tb:0,'bud',300)}${hudArc(58,tdT.length?tdDone/tdT.length:0,'tsk',450)}</svg>
     <div class="hx-center"><b class="num" id="clock">${hm}</b><span class="hx-sec num" id="clocks">${pad(now.getSeconds())}</span></div></div>
    <div class="hx-htx"><p class="hx-date">${esc(longDay(t))}<button class="hx-spk" data-act="speak" aria-label="Leggi il briefing ad alta voce">${ico('vol')}</button></p><p class="hx-say" id="hxsay" data-text="${esc(line)}">${S.saidOnce?esc(line):''}</p></div>
   </div>
   <div class="hx-legend"><span><i class="day"></i>giorno ${Math.round(mins/14.4)}%</span><span><i class="bud"></i>budget ${tb?pct(st.budExp,tb)+'%':'—'}</span><span><i class="tsk"></i>attività oggi ${tdT.length?tdDone+'/'+tdT.length:'—'}</span></div>
  </section>
  <section class="hx-now rise" style="--i:1">
   <div class="hn ${cur?'on':''}"><em>Adesso</em>${cur?`<b>${esc(cur.title)}</b><span>fino alle ${cur.end}${cur.sub?' · '+esc(cur.sub):''}</span>`:`<b>Libero</b><span>${plan.filter(x=>!x.time).length?'hai cose da chiudere in giornata':'nessun impegno in corso'}</span>`}</div>
   <button class="hn nx" ${nx?`data-act="form" data-k="ev" data-id="${nx.e.id}"`:'data-act="form" data-k="ev"'}><em>Prossimo</em>${nx?`<b>${esc(nx.e.title)}</b><span class="num" id="hnnx">${esc(untilTxt(nx.d,nx.e.time))}</span>`:'<b>Niente in vista</b><span>tocca per aggiungere</span>'}</button>
  </section>
  ${(()=>{const b=brainList();return b.length?`<section class="brief hx-brain"><div class="bh"><h2>Atlas propone</h2><span>${b.length}</span></div>${brainCards(S.brainAll?b:b.slice(0,3))}${b.length>3?`<button class="lnk" data-act="brainall">${S.brainAll?'Mostra meno':'Mostra tutte ('+b.length+')'}</button>`:''}</section>`:''})()}
  ${pend.length?`<button class="hx-cal rise" style="--i:2" data-act="calsync">${ico('cal')}<span><b>${pend.length===1?'1 voce non è':pend.length+' voci non sono'} nel calendario dell'iPhone</b><i>Un tocco: le aggiungo con gli avvisi${pend.some(x=>x.changed)?' · alcune sono modificate':''}</i></span><em>Aggiungi</em></button>`:''}
  <section class="hx-plan rise" style="--i:2"><div class="bh"><h2>La tua giornata</h2><button class="lnk" data-go="agenda">Agenda</button></div>
   ${planHtml(t)}
   <p class="pl-tom">${tom.length?`Domani: ${tom.length===1?'1 impegno':tom.length+' impegni'}${tom[0].time?', il primo alle '+tom[0].time:''} · ${esc(tom[0].title)}`:'Domani: nessun impegno.'}</p></section>
  <section class="hx-tiles">${tiles.map((x,j)=>`<button class="ht a-${x.k} rise" style="--i:${j+3}" data-go="${x.go}" data-portal="1"><span class="ht-h">${ico(x.ic)}<em>${x.name}</em></span><b class="num" data-cu="${x.cu}"${x.money?' data-money="1"':''}>${x.v}</b><span class="ht-s">${x.s}</span>${x.x?`<span class="ht-x${x.bad?' bad':''}">${esc(x.x)}</span>`:''}</button>`).join('')}</section>
  <label class="say hx-cmd rise" style="--i:7">${ico('spark')}<input id="say2" placeholder="Chiedi o comanda: «cosa ho domani?», «pizza 18»" enterkeyhint="go" autocomplete="off"><button class="clipb" data-act="clip" aria-label="Incolla da Apple Pay o Siri"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9.5 11h5M9.5 15h3"/></svg></button><button class="clipb mic" data-act="mic" data-v="say2" aria-label="Parla con Atlas">${ico('mic')}</button><button class="go" data-act="say2" aria-label="Esegui">→</button></label><p class="hx-ans" id="hxans"${S.ans?'':' hidden'}>${ansHtml(S.ans)}</p>
  <section class="brief hx-brief"><div class="bh"><h2>Segnali</h2><span>${sig.length?sig.length+' in tutto':'nessuno'}</span></div>
   ${sig.length?briefCards(shown)+(sig.length>4?`<button class="lnk" data-act="briefall">${S.briefAll?'Mostra meno':'Mostra tutto ('+sig.length+')'}</button>`:''):'<div class="bcard ok"><span class="bic" aria-hidden="true"><svg viewBox="0 0 24 24">'+ICONS.check+'</svg></span><div class="btx"><b>Niente da segnalare</b><span>Conti e casa sono in ordine.</span></div></div>'}</section>`}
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

