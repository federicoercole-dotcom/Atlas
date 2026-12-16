/* ---------- Crescita: panoramica di oggi ----------
   Un nucleo stile Atlas con un arco per area (coach, salute, piano, chitarra, inglese),
   la «giornata di crescita» (poche cose concrete, che si spuntano da sole quando le fai) e il brief parlato. */
const CRE_COL={coach:'#E8A065',salute:'#E58A9A',piano:'#D9B77C',chitarra:'#7FBF95',inglese:'#8FADDE'};
const EDU_VIEW_OF={piano:'pianoforte',chitarra:'chitarra',inglese:'inglese'};
function eduToday(k){const r=eduRec(k),t=todayStr();return Object.values(r.done||{}).includes(t)||Object.values(r.checks||{}).some(v=>v&&(v.d===t||v===t))}
function creData(){const t=todayStr(),p=fitP(),A=p&&anaOf(p),d=dayLog(t)||{},y=dayLog(addDays(t,-1))||{},rd=A?readiness():null,dr=duoRec(),xp=dr.days[t]||0,goal=dr.goal||20,streak=duoStreak(dr);
  const trainToday=dayEvents(t).find(e=>/^Allenamento/i.test(e.title)),trained=wlogs().some(x=>x.date===t),N=A?nutState(p):null,lb=bodyLogs().filter(x=>x.weight).pop(),hk=itemsOf('daylog').filter(x=>x.src==='watch').sort((a,b)=>a.date.localeCompare(b.date)).pop();
  const edu={};for(const k of EDU_KEYS){const s=eduState(k),a=eduNextAppt(k),r=eduRec(k),last=Object.values(r.done||{}).sort().pop();edu[k]={s,a,today:!!(a&&a.d===t),done:eduToday(k),gap:last?-daysTo(last):null}}
  const day=[];
  if(A){if(trainToday||trained)day.push({k:'coach',t:trained?'Allenamento fatto':`${FX().SES_N[fitNextLetter()]}${trainToday&&trainToday.time?' alle '+trainToday.time:''}`,s:trained?'Ottimo: registrato.':rd&&rd.lvl==='low'?'Recupero basso: il coach l\'ha già alleggerita.':'Fatica obiettivo '+fitSession(p,fitNextLetter()).rpe+' su 10.',done:trained,act:trained?null:['growth','wkstart|'+fitNextLetter(),'Inizia']});
    else day.push({k:'coach',t:'Giorno senza allenamento',s:'Recupero attivo: una camminata di 20 minuti a passo svelto.',done:(d.steps||0)>=stepsGoal(),act:null});
    if(N)day.push({k:'coach',t:N.cur.t,s:N.cur.q,done:N.today===true,no:N.today===false,act:N.today==null?['hab','1','Fatto']:null,act2:N.today==null?['hab','0','Non oggi']:null});
    if(!lb||-daysTo(lb.date)>=7)day.push({k:'coach',t:'Check-in settimanale',s:'Peso al mattino a digiuno e vita: 30 secondi.',done:false,act:['crego','coach|prog','Registra']})}
  day.push({k:'salute',t:'Dati dell\'Apple Watch',s:hk&&hk.date>=addDays(t,-1)?'Aggiornati: prontezza e andamenti sono precisi.':'Un tocco per importare sonno, battito e passi.',done:!!(hk&&hk.date===t),act:hk&&hk.date===t?null:['hkrun','','Aggiorna']});
  for(const k of ['piano','chitarra']){const e=edu[k];if(!e||!(e.today||e.done))continue;day.push({k,t:`${GR.edu[k].n}${e.a&&e.a.d===t?' alle '+e.a.time:''}`,s:e.s.next?'Lezione: '+e.s.next.t:'Ripasso e verifica del modulo',done:e.done,act:e.done?null:['go',EDU_VIEW_OF[k],'Apri']})}
  if(EDU_KEYS.includes('inglese'))day.push({k:'inglese',t:`Inglese: ${Math.min(xp,goal)} su ${goal} XP`,s:streak?`Serie di ${streak} ${plur(streak,'giorno','giorni')}: non interromperla.`:'Una sessione da 5 minuti basta per partire.',done:xp>=goal,act:xp>=goal?null:['go','inglese','Sessione']});
  return {t,p,A,d,y,rd,dr,xp,goal,streak,trainToday,trained,N,lb,hk,edu,day}}
function creBrief(D){D=D||creData();const out=[],h=new Date().getHours(),left=D.day.filter(x=>!x.done&&!x.no);
  if(!D.A)out.push('Il coach aspetta la tua anamnesi: dieci minuti e il programma è su misura.');
  else if(D.trained)out.push('Allenamento di oggi fatto.');else if(D.trainToday)out.push(`Oggi ti alleni${D.trainToday.time?' alle '+D.trainToday.time:''}: ${FX().SES_N[fitNextLetter()]}.`);
  else{const c=fitCycle(D.p),done=fitWeekDone(),tg=fitFreq(D.p);out.push(`Settimana: ${done} ${plur(done,'allenamento','allenamenti')} su ${tg}.`)}
  if(D.rd)out.push(D.rd.lvl==='ok'?'Recupero buono.':D.rd.label+': '+D.rd.why[0]+'.');
  for(const k of ['piano','chitarra']){const e=D.edu[k];if(e&&e.today&&!e.done)out.push(`${h<18?'Stasera':'Adesso'} ${GR.edu[k].n.toLowerCase()} alle ${e.a.time}${e.s.next?': «'+e.s.next.t+'»':''}.`)}
  if(EDU_KEYS.includes('inglese'))out.push(D.xp>=D.goal?`Inglese: obiettivo raggiunto${D.streak>1?', serie di '+D.streak+' giorni':''}.`:`Inglese: ${D.goal-Math.min(D.xp,D.goal)} XP all'obiettivo${D.streak?', serie di '+D.streak+' '+plur(D.streak,'giorno','giorni'):''}.`);
  out.push(left.length?`Ti ${plur(left.length,'manca','mancano')} ${left.length} ${plur(left.length,'cosa','cose')} per chiudere la giornata.`:'Giornata di crescita completata.');
  return out.join(' ')}
const creArc=(r,frac,col,delay)=>{const C=2*Math.PI*r,f=Math.max(0.002,Math.min(1,frac||0));return `<circle class="trk" cx="110" cy="110" r="${r}"/><circle class="arc" cx="110" cy="110" r="${r}" style="stroke:${col};--c:${C.toFixed(1)};--o:${(C*(1-f)).toFixed(1)};animation-delay:${delay}ms;filter:drop-shadow(0 0 3px ${col}88)" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-f)).toFixed(1)}"/>`};
V.crescita=function(){const D=creData(),t=D.t,doneN=D.day.filter(x=>x.done).length,tot=D.day.length,p=D.p,A=D.A;
  const fr={coach:A?Math.min(1,fitWeekDone()/fitFreq(p)):0,salute:D.rd?({ok:1,mid:.6,low:.3})[D.rd.lvl]:(D.hk?.5:0),piano:D.edu.piano?D.edu.piano.s.modDone/Math.max(1,D.edu.piano.s.ls.length):0,chitarra:D.edu.chitarra?D.edu.chitarra.s.modDone/Math.max(1,D.edu.chitarra.s.ls.length):0,inglese:Math.min(1,D.xp/D.goal)};
  const keys=['coach','salute',...EDU_KEYS],R={coach:98,salute:86,piano:74,chitarra:62,inglese:50},brief=creBrief(D);
  const nodes=[['coach','Coach','fit'],['salute','Salute','heart'],['pianoforte','Piano','music','piano'],['chitarra','Chitarra','music','chitarra'],['inglese','Inglese','book','inglese']];
  const card=(k,go,ic,name,st,lines,pct,acts)=>`<section class="panel ccard rise" style="--i:${keys.indexOf(k)+3};--cc:${CRE_COL[k]}"><button class="cch" data-go="${go}"><span class="cci">${ico(ic)}</span><b>${name}</b>${st?`<span class="ccs">${st}</span>`:''}<span class="cca">›</span></button>
    ${lines.filter(Boolean).map(l=>`<p class="ccl">${l}</p>`).join('')}${pct!=null?`<div class="ccbar"><i style="width:${Math.round(Math.max(0,Math.min(1,pct))*100)}%"></i></div>`:''}${acts?`<div class="btns" style="margin-top:10px">${acts}</div>`:''}</section>`;
  let coachC;if(!A)coachC=card('coach','coach','fit','Coach','da configurare',['Anamnesi, test e programma su misura: è il primo passo.'],null,'<button class="btn sm pri" data-go="coach">Inizia l\'anamnesi</button>');
  else{const c=fitCycle(p),d=fitWeekDone(),tg=fitFreq(p),pl=fitPlannedThisWeek().filter(x=>x.d>=t)[0],cs=cycleStats(p,c.n),notes=coachNotes().filter(x=>x[0]!=='ok'),reg=[];
    if(!D.lb||-daysTo(D.lb.date)>=7)reg.push('peso e vita');if(D.N&&D.N.today==null)reg.push('l\'abitudine di oggi');if(c.over)reg.push('i test di fine ciclo');
    coachC=card('coach','coach','fit','Coach',c.over?'ritest':c.deload?'scarico':`${d}/${tg}`,[
      `<b>Prossimo:</b> ${esc(FX().SES_N[fitNextLetter()])}${pl?' · '+cap(dayName(pl.d))+(pl.e.time?' alle '+pl.e.time:''):' · da mettere in agenda'}`,
      `<b>Avanzamento:</b> ciclo ${c.n}, settimana ${Math.min(c.week,4)} di 4 · ${cs.done} ${plur(cs.done,'seduta','sedute')} su ${cs.target}${cs.rpe?' · fatica media '+fmt1(cs.rpe):''}`,
      notes.length?`<b>Stato:</b> ${esc(notes[0][1])}`:'<b>Stato:</b> tutto in linea con il programma',
      reg.length?`<b>Da registrare:</b> ${reg.join(', ')}`:''],cs.done/Math.max(1,cs.target),`<button class="btn sm pri" data-act="growth" data-v="wkstart|${fitNextLetter()}">Inizia la seduta</button><button class="btn sm" data-act="crego" data-v="coach|prog">Progressi</button>`)}
  const hs=hkSeries('steps',7),stAvg=hs.length?Math.round(hs.reduce((s,x)=>s+x.steps,0)/hs.length):null,sl=D.d.sleep??null,bp=itemsOf('bp').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).pop();
  const salC=card('salute','salute','heart','Salute',D.rd?D.rd.label.toLowerCase():'',[
    D.rd?`<b>Prontezza:</b> ${esc(cap(D.rd.why.join(', ')))}`:'<b>Prontezza:</b> servono qualche giorno di dati dell\'orologio',
    `<b>Passi:</b> ${stAvg!=null?stAvg.toLocaleString('it-IT')+' al giorno (media 7 giorni) · obiettivo '+stepsGoal().toLocaleString('it-IT'):'nessun dato'}`,
    `<b>Sonno:</b> ${sl!=null?fmt1(sl)+' ore stanotte':'—'}${D.d.rhr!=null?' · <b>battito a riposo</b> '+Math.round(D.d.rhr):''}${D.d.hrv!=null?' · <b>HRV</b> '+Math.round(D.d.hrv)+' ms':''}`,
    bp?`<b>Pressione:</b> ${bp.sys}/${bp.dia} · ${esc(shortDate(bp.date))}`:'',
    `<b>Tracciamento:</b> ${D.hk?'ultimo import '+esc(dayName(D.hk.date)):'non ancora collegato'}`],D.rd?fr.salute:null,`<button class="btn sm pri" data-act="hkrun">Aggiorna da Apple Watch</button>`);
  const eduC=k=>{const e=D.edu[k];if(!e)return '';const s=e.s,T=s.C.teacher,go=EDU_VIEW_OF[k];
    if(k==='inglese')return card(k,go,'book','Inglese',D.streak?D.streak+' 🔥':'',[
      `<b>Oggi:</b> ${Math.min(D.xp,D.goal)} su ${D.goal} XP${D.streak?' · serie di '+D.streak+' '+plur(D.streak,'giorno','giorni'):''}`,
      `<b>Corso con ${esc(T.name)}:</b> modulo ${s.m+1}, ${s.modDone} ${plur(s.modDone,'lezione','lezioni')} su ${s.ls.length||'—'}${s.next?' · prossima «'+esc(s.next.t)+'»':''}`,
      e.a?`<b>Appuntamento:</b> ${esc(cap(dayName(e.a.d)))} alle ${e.a.time}`:''],D.xp/D.goal,`<button class="btn sm pri" data-act="crego" data-v="inglese">Sessione</button>`);
    return card(k,go,'music',s.C.n,s.locked?'in arrivo':s.testReady?'verifica':`${s.modDone}/${s.ls.length}`,[
      `<b>Prossima:</b> ${s.locked?'modulo in preparazione':s.testReady?'verifica del modulo '+(s.m+1):'«'+esc(s.next.t)+'»'}${e.a?' · '+esc(cap(dayName(e.a.d)))+' alle '+e.a.time:''}`,
      `<b>Progressi:</b> modulo ${s.m+1} «${esc(s.mod.t)}» · corso al ${s.pct}%`,
      e.gap!=null&&e.gap>=5?`<b>Stato:</b> ultima lezione ${e.gap} giorni fa: ${esc(T.name)} ti aspetta`:e.gap!=null?`<b>Stato:</b> ultima lezione ${e.gap===0?'oggi':e.gap===1?'ieri':e.gap+' giorni fa'}`:''],s.ls.length?s.modDone/s.ls.length:null,`<button class="btn sm pri" data-act="crego" data-v="${go}">${s.testReady?'Fai la verifica':'Apri la lezione'}</button>`)};
  return `<header class="top"><span style="width:44px"></span><h1><span class="kick">Crescita</span>Oggi</h1><button class="ib" data-act="crespeak" aria-label="Ascolta il brief">${ico('vol')}</button></header>
   <section class="crehero rise" style="--i:0"><div class="crecore"><div class="hx-glow"></div><div class="hx-ring r1"></div><div class="hx-ring r2"></div><div class="hx-ring r3"></div>
     <svg class="hx-arcs" viewBox="0 0 220 220" aria-hidden="true"><circle class="ticks" cx="110" cy="110" r="108"/>${keys.map((k,i)=>creArc(R[k],fr[k],CRE_COL[k],150+i*140)).join('')}</svg>
     <div class="crec"><b class="num">${doneN}<small>/${tot}</small></b><span>${doneN>=tot?'giornata chiusa':'fatte oggi'}</span></div></div>
    <div class="crenodes">${nodes.filter(n=>!n[3]||EDU_KEYS.includes(n[3])).map((n,i)=>{const k=n[3]||n[0];return `<button class="cnode" data-go="${n[0]}" style="--cc:${CRE_COL[k]};--d:${400+i*90}ms"><i>${ico(n[2])}</i><span>${n[1]}</span><em class="num">${Math.round(fr[k]*100)}%</em></button>`}).join('')}</div>
    <p class="cresay">${esc(brief)}</p></section>
   <section class="panel rise" style="--i:1"><h2>La giornata di crescita <small>${doneN} su ${tot}</small></h2>${D.day.map(x=>`<div class="cday${x.done?' ok':''}${x.no?' no':''}" style="--cc:${CRE_COL[x.k]}"><span class="cdk">${x.done?'✓':x.no?'–':''}</span><span class="cdt"><b>${esc(x.t)}</b><em>${esc(x.s)}</em></span>${x.act2?`<button class="btn sm" data-act="${x.act2[0]==='hab'?'growth':x.act2[0]}" data-v="${x.act2[0]==='hab'?'hab|'+x.act2[1]:x.act2[1]}">${x.act2[2]}</button>`:''}${x.act?`<button class="btn sm pri" data-act="${x.act[0]==='hab'?'growth':x.act[0]==='growth'?'growth':x.act[0]}" data-v="${x.act[0]==='hab'?'hab|'+x.act[1]:x.act[1]}">${x.act[2]}</button>`:''}</div>`).join('')}
    <p class="note" style="margin:8px 0 0">Le voci si spuntano da sole quando registri quello che hai fatto.</p></section>
   ${coachC}${salC}${EDU_KEYS.map(eduC).join('')}`};

