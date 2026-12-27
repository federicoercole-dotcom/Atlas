/* ---------- Crescita: panoramica di oggi ----------
   Un nucleo stile Atlas con un arco per area (coach, salute, piano, chitarra, inglese),
   la «giornata di crescita» (poche cose concrete, che si spuntano da sole quando le fai) e il brief parlato. */
const CRE_COL={coach:'#E8A065',salute:'#E58A9A',piano:'#D9B77C',chitarra:'#7FBF95',inglese:'#8FADDE'};
const EDU_VIEW_OF={piano:'pianoforte',chitarra:'chitarra',inglese:'inglese'};
function eduToday(k){const r=eduRec(k),t=todayStr();return Object.values(r.done||{}).includes(t)||Object.values(r.checks||{}).some(v=>v&&(v.d===t||v===t))}
/* sessione d'inglese da fare adesso: la tappa in corso, oppure il ripasso quando sono tutte finite */
const duoCur=r=>duoSkills().findIndex((s,i)=>duoUnlocked(i,r)&&(r.sk[s.id]||0)<3);
const duoNextAct=r=>{const i=duoCur(r);return i>=0?'duostart|'+i:duoDue(r).length?'duorev|':'duostart|'+Math.max(0,duoSkills().length-1)};
function creData(){const t=todayStr(),p=fitP(),A=p&&anaOf(p),d=dayLog(t)||{},y=dayLog(addDays(t,-1))||{},rd=A?readiness():null,dr=duoRec(),xp=dr.days[t]||0,goal=dr.goal||20,streak=duoStreak(dr);
  const trainToday=dayEvents(t).find(e=>/^Allenamento/i.test(e.title)),trained=wlogs().some(x=>x.date===t),N=A?nutState(p):null,lb=bodyLogs().filter(x=>x.weight).pop(),hk=itemsOf('daylog').filter(x=>x.src==='watch').sort((a,b)=>a.date.localeCompare(b.date)).pop();
  const edu={};for(const k of EDU_KEYS){const s=eduState(k),a=eduNextAppt(k),r=eduRec(k),last=Object.values(r.done||{}).sort().pop();edu[k]={s,a,today:!!(a&&a.d===t),done:eduToday(k),gap:last?-daysTo(last):null}}
  const day=[];
  if(!A)day.push({k:'coach',t:'Anamnesi e programma',s:'Qualche domanda e il coach costruisce il programma.',done:false,act:['crego','coach|train','Inizia']});
  if(A&&fitCycle(p).over)day.push({k:'coach',t:'Test di fine ciclo',s:'Misurano i progressi e aprono il ciclo nuovo.',done:false,act:['growth','rtopen|','Inizia']});
  if(A){if(trainToday||trained)day.push({k:'coach',t:trained?'Allenamento fatto':`${FX().SES_N[fitNextLetter()]}${trainToday&&trainToday.time?' alle '+trainToday.time:''}`,s:trained?'Ottimo: registrato.':rd&&rd.lvl==='low'?'Recupero basso: il coach l\'ha già alleggerita.':'Fatica obiettivo '+fitSession(p,fitNextLetter()).rpe+' su 10.',done:trained,act:trained?null:['growth','wkstart|'+fitNextLetter(),'Inizia']});
    else day.push({k:'coach',t:'Giorno senza allenamento',s:'Recupero attivo: una camminata di 20 minuti a passo svelto.',done:(d.steps||0)>=stepsGoal(),act:null});
    if(N)day.push({k:'coach',t:N.cur.t,s:N.cur.q,done:N.today===true,no:N.today===false,act:N.today==null?['growth','hab|1','Sì']:null,act2:N.today==null?['growth','hab|0','No']:null});
    if(!lb||-daysTo(lb.date)>=7)day.push({k:'coach',t:'Check-in settimanale',s:'Peso al mattino a digiuno e vita: 30 secondi.',done:false,act:['crego','coach|prog|cocheck','Registra']})}
  day.push({k:'salute',t:'Dati dell\'Apple Watch',s:hkPending()?'Il comando li ha copiati: ora importali.':'Sonno, battito e passi per la prontezza.',done:!!(hk&&hk.date===t),act:hk&&hk.date===t?null:hkPending()?['growth','hkpaste|','Importa']:['hkrun','','Aggiorna']});
  for(const k of ['piano','chitarra']){const e=edu[k];if(!e||!(e.today||e.done))continue;day.push({k,t:`${GR.edu[k].n}${e.a&&e.a.d===t?' alle '+e.a.time:''}`,s:e.s.next?e.s.next.t:e.s.testReady?'Verifica del modulo':'Ripasso libero',done:e.done,act:e.done?null:e.s.next||e.s.testReady?['growth',`lesopen|${k}|${e.s.next?e.s.next.id:'test'}`,'Inizia']:['go',EDU_VIEW_OF[k],'Apri']})}
  if(EDU_KEYS.includes('inglese'))day.push({k:'inglese',t:`Inglese: ${Math.min(xp,goal)} su ${goal} XP`,s:streak?`Serie di ${streak} ${plur(streak,'giorno','giorni')}: non interromperla.`:'Una sessione da 5 minuti basta per partire.',done:xp>=goal,act:xp>=goal?null:['growth',duoNextAct(dr),'Inizia']});
  return {t,p,A,d,y,rd,dr,xp,goal,streak,trainToday,trained,N,lb,hk,edu,day}}
function creBrief(D){D=D||creData();const out=[],h=new Date().getHours(),left=D.day.filter(x=>!x.done&&!x.no);
  if(!D.A)out.push('Il coach aspetta la tua anamnesi: dieci minuti e il programma è su misura.');
  else if(D.trained)out.push('Allenamento di oggi fatto.');else if(D.trainToday)out.push(`Oggi ti alleni${D.trainToday.time?' alle '+D.trainToday.time:''}: ${FX().SES_N[fitNextLetter()]}.`);
  else{const done=fitWeekDone(),tg=fitFreq(D.p);out.push(`Settimana: ${done} ${plur(done,'allenamento','allenamenti')} su ${tg}.`)}
  if(D.rd)out.push(D.rd.lvl==='ok'?'Recupero buono.':D.rd.label+': '+D.rd.why[0]+'.');
  for(const k of ['piano','chitarra']){const e=D.edu[k];if(e&&e.today&&!e.done)out.push(`${h<18?'Stasera':'Adesso'} ${GR.edu[k].n.toLowerCase()} alle ${e.a.time}${e.s.next?': «'+e.s.next.t+'»':''}.`)}
  if(EDU_KEYS.includes('inglese'))out.push(D.xp>=D.goal?`Inglese: obiettivo raggiunto${D.streak>1?', serie di '+D.streak+' giorni':''}.`:`Inglese: ${D.goal-Math.min(D.xp,D.goal)} XP all'obiettivo${D.streak?', serie di '+D.streak+' '+plur(D.streak,'giorno','giorni'):''}.`);
  out.push(left.length?`Ti ${plur(left.length,'manca','mancano')} ${left.length} ${plur(left.length,'cosa','cose')} per chiudere la giornata.`:'Giornata di crescita completata.');
  return out.join(' ')}
const creArc=(r,frac,col,delay)=>{const C=2*Math.PI*r,f=Math.max(0.002,Math.min(1,frac||0));return `<circle class="trk" cx="110" cy="110" r="${r}"/><circle class="arc" cx="110" cy="110" r="${r}" style="stroke:${col};--c:${C.toFixed(1)};--o:${(C*(1-f)).toFixed(1)};animation-delay:${delay}ms;filter:drop-shadow(0 0 3px ${col}88)" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-f)).toFixed(1)}"/>`};
/* prossimi appuntamenti che non sono di oggi: uno per area, aprono il punto dove si gestiscono */
function creNext(D){const t=D.t,out=[];
  if(D.A){const pl=fitPlannedThisWeek().find(x=>x.d>t),miss=fitFreq(D.p)-fitWeekDone()-fitPlannedThisWeek().length;
    if(pl)out.push({k:'coach',go:'coach',t:'Allenamento',w:pl.d,h:pl.e.time});else if(miss>0)out.push({k:'coach',go:'coach',t:'Allenamento',no:`${miss} da pianificare`})}
  for(const k of EDU_KEYS){const r=eduRec(k),e=D.edu[k];if(!(r.sched||[]).length)continue;const go=EDU_VIEW_OF[k],sec='esched_'+k;
    if(!(r.evIds||[]).length){out.push({k,go,sec,t:GR.edu[k].n,no:'da mettere in agenda'});continue}
    let b=null;for(const s of r.sched)for(let i=1;i<=7;i++){const d=addDays(t,i);if(new Date(d+'T12:00:00').getDay()===Number(s.wd)){if(!b||d+s.time<b.d+b.time)b={d,time:s.time};break}}
    if(b)out.push({k,go,sec,t:GR.edu[k].n,w:b.d,h:b.time,gap:e.gap>=5&&!e.today?e.gap:0})}
  return out.sort((a,b)=>(a.w||'9').localeCompare(b.w||'9'))}
V.crescita=function(){const D=creData(),doneN=D.day.filter(x=>x.done).length,tot=D.day.length,p=D.p,A=D.A,c=A&&fitCycle(p),wd=A?fitWeekDone():0,rdN=D.rd?{ok:'buono',mid:'medio',low:'basso'}[D.rd.lvl]:'—';
  const edu=k=>{const s=D.edu[k]&&D.edu[k].s;return s&&{go:EDU_VIEW_OF[k],label:k==='piano'?'Piano':GR.edu[k].n,ic:'music',col:CRE_COL[k],frac:s.modDone/Math.max(1,s.ls.length),val:s.testReady?'verifica':s.ls.length?s.modDone+'/'+s.ls.length:'in arrivo',aria:'lezioni del modulo '+(s.m+1)}};
  const head=!A?'Comincia dal coach':c.over?'Ciclo '+c.n+' finito':`Ciclo ${c.n}, settimana ${Math.min(c.week,4)} di 4${c.deload?' · scarico':''}`,next=creNext(D);
  const btn=(a,pri)=>a?`<button class="btn sm${pri?' pri':''}" data-act="${a[0]}" data-v="${esc(a[1])}">${a[2]}</button>`:'';
  return `<header class="hm-top"><p class="hm-date">${head}</p><button class="hx-spk" data-act="crespeak" aria-label="Ascolta il brief">${ico('vol')}</button></header>
   ${hubHtml({area:'cre',mini:true,big:String(doneN),small:'/'+tot,label:doneN>=tot?'giornata chiusa':'fatte oggi',nodes:[
     {go:'coach',label:'Coach',ic:'fit',col:CRE_COL.coach,frac:A?wd/fitFreq(p):0,val:A?wd+'/'+fitFreq(p):'inizia',aria:'allenamenti della settimana'},
     {go:'salute',label:'Recupero',ic:'heart',col:CRE_COL.salute,frac:D.rd?{ok:1,mid:.6,low:.3}[D.rd.lvl]:0,val:rdN,aria:'prontezza di oggi'},
     edu('piano'),edu('chitarra'),
     EDU_KEYS.includes('inglese')?{go:'inglese',label:'Inglese',ic:'book',col:CRE_COL.inglese,frac:D.xp/D.goal,val:D.xp+' XP',aria:'su '+D.goal+' di oggi'}:null]})}
   <section class="panel rise" style="--i:1"><h2>La giornata di crescita</h2>${[...D.day].sort((a,b)=>!!(a.done||a.no)-!!(b.done||b.no)).map(x=>`<div class="cday${x.done?' ok':''}${x.no?' no':''}" style="--cc:${CRE_COL[x.k]}"><span class="cdk">${x.done?'✓':x.no?'–':''}</span><span class="cdt"><b>${esc(x.t)}</b>${x.done||x.no?'':`<em>${esc(x.s)}</em>`}</span>${btn(x.act2)}${btn(x.act,true)}</div>`).join('')}</section>
   ${next.length?`<section class="panel rise" style="--i:2"><h2>Prossimi giorni</h2>${next.map(x=>`<button class="cnx" data-go="${x.go}"${x.sec?` data-sec="${x.sec}"`:''} style="--cc:${CRE_COL[x.k]}"><i></i><span><b>${esc(x.t)}</b>${x.gap?`<em>ultima lezione ${x.gap} giorni fa</em>`:''}</span><strong${x.no?' class="no"':''}>${x.no||esc(cap(dayName(x.w)))+(x.h?', '+x.h:'')}</strong></button>`).join('')}</section>`:''}`};
