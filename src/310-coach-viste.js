/* ---------- viste del coach ---------- */
function creHead(kick,title,right){return `<header class="top"><span style="width:44px"></span><h1><span class="kick">${kick}</span>${title}</h1>${right||'<span style="width:44px"></span>'}</header>`}
const ach=(g,v,label,on)=>`<button type="button" class="chip ach${on?' on':''}" data-g="${g}" data-v="${esc(String(v))}">${label}</button>`;
const numIn=(id,label,val,ph,small)=>`<label class="field">${label}${small?` <small>${small}</small>`:''}<input type="text" inputmode="decimal" id="${id}" value="${val??''}" placeholder="${ph||''}"></label>`;
V.coach=function(){const p=fitP();if(S.ana&&S.ana.auto&&anaOf(p))S.ana=null;
  if(S.ana||!p||!anaOf(p))return creHead('Crescita','Il tuo coach')+anaHtml(p);
  if(S.retest)return creHead('Fine ciclo','Ripeti i test','<button class="ib" data-g="rtquit" aria-label="Chiudi">×</button>')+testsHtml(p,true);
  if(S.wk)return creHead(S.wk.light?'Seduta leggera':'Allenamento',esc(S.wk.name),'<button class="ib" data-g="wkquit" aria-label="Interrompi">×</button>')+workoutHtml();
  const tab=S.coachTab||'train';
  return creHead('Crescita','Il tuo coach')+`<div class="seg3 rise ctabs">${[['train','Allenamento'],['food','Nutrizione'],['prog','Progressi']].map(([k,l])=>`<button class="${tab===k?'on':''}" data-g="ctab" data-v="${k}">${l}</button>`).join('')}</div>`
    +(tab==='food'?foodHtml(p):tab==='prog'?progHtml(p):trainHtml(p))};
function trainHtml(p){const tg=fitFreq(p),d=fitWeekDone(),letter=fitNextLetter(),rd=readiness(),ses=fitSession(p,letter,{light:rd&&rd.lvl==='low'}),c=ses.cyc,planned=fitPlannedThisWeek(),sug=d+planned.length<tg?fitSuggestSlots(tg-d-planned.length):[],notes=coachNotes().filter(n=>n[3]!=='salute'&&n[3]!=='check').sort((a,b)=>(a[0]==='ok')-(b[0]==='ok')),G=FX().GOALS[fitGoal(p)];
  return `<section class="panel rise" style="--i:0"><div class="cw"><div class="cw-ring">${[...Array(tg)].map((_,i)=>`<i class="${i<d?'on':''}"></i>`).join('')}</div><div><b>${d} su ${tg} ${plur(tg,'allenamento','allenamenti')}</b><span>Ciclo ${c.n}, settimana ${Math.min(c.week,4)} di 4${c.deload?', scarico':''}</span></div>${rd&&rd.lvl==='ok'?`<span class="rdy ok">${rd.label}</span>`:''}</div>
   <div class="nextw"><div><em>Prossima</em><b>${esc(ses.name)}</b><span>${fitDur(p)} minuti · fatica ${ses.rpe} su 10</span></div><button class="btn pri" data-g="wkstart" data-v="${letter}">Inizia</button></div>
   ${subFold('cosed','Gli esercizi',`<ul class="sesl">${ses.ex.map(x=>`<li><b>${esc(x.n)}</b><span>${x.sets} × ${x.r[0]}-${x.r[1]}${x.time?' s':''}${x.uni?' per lato':''}</span></li>`).join('')}<li><b>${esc(ses.cond.n)}</b><span>${ses.cond.min} min</span></li></ul>
   <p class="note" style="margin:8px 0 0">${esc(FX().SPLITS[tg].n)} · ${esc(G.n.toLowerCase())}: ${esc(G.focus)}</p>`,ses.ex.length+' esercizi, '+ses.sets+' serie')}</section>
  ${notes.length?`<section class="panel rise" style="--i:1"><h2>Il coach dice</h2>${notes.map(([tone,t,s])=>`<div class="cnote ${tone}"><b>${esc(t)}</b><span>${esc(s)}</span></div>`).join('')}</section>`:''}
  <section class="panel rise" style="--i:2"><h2>Questa settimana</h2>
   ${planned.map(x=>`<div class="crow"><span>${ico('cal')}</span><b>${cap(dayName(x.d))}${x.e.time?' alle '+x.e.time:''}</b><em>in agenda</em></div>`).join('')}
   ${sug.length?`<p class="note" style="margin:8px 0 6px">Momenti liberi nei giorni che hai indicato, mai due di fila:</p>`+sug.map(x=>`<div class="crow"><span>${ico('spark')}</span><b>${cap(dayName(x.d))} alle ${x.time}</b><button class="btn sm pri" data-g="wkplan" data-v="${x.d}|${x.time}">Aggiungi</button></div>`).join(''):d+planned.length>=tg?'<p class="note" style="margin:6px 0 0">Settimana pianificata.</p>':'<p class="note" style="margin:6px 0 0">Nessun momento libero trovato: aggiungi l\'allenamento a mano in Agenda.</p>'}</section>`}
/* ---------- anamnesi guidata ---------- */
const ANA_STEPS=['Tu','Obiettivo','Punto di partenza','Disponibilità','Limitazioni','Alimentazione','Idoneità','Test iniziali'];
function anaHtml(p){if(!S.ana){const old=anaOf(p);S.ana={step:0,auto:true,a:old?JSON.parse(JSON.stringify(old)):{place:(p&&p.place)||'casa',dur:(p&&p.dur)||60,freq:(p&&p.target)||3,pains:[],equip:[],days:[],parq:[null,null,null,null,null,null,null],diet:'onnivoro',meals:3}}}
  const {step,a}=S.ana,F=FX(),lb=bodyLogs().filter(x=>x.weight).pop();let body='';
  if(step===0)body=`<p class="note" style="margin:0 0 12px">Come un personal trainer al primo incontro: qualche domanda per costruire il programma su di te. Resta tutto cifrato su Atlas.</p>
    <div class="flab">Sesso <small>serve per le stime</small></div><div class="chips">${ach('aset','sex|m','Uomo',a.sex==='m')}${ach('aset','sex|f','Donna',a.sex==='f')}</div>
    <div class="grid2">${numIn('a_by','Anno di nascita',a.by,'es. 1990')}${numIn('a_h','Altezza',a.h,'es. 178','cm')}</div>
    <div class="grid2">${numIn('a_w','Peso',a.w??(lb&&lb.weight),'es. 98,4','kg')}${numIn('a_wa','Vita',a.wa??(lb&&lb.waist),'facoltativo','cm')}</div>`;
  if(step===1)body=`<div class="flab">Obiettivo principale</div><div class="chips col">${Object.entries(F.GOALS).map(([k,g])=>ach('aset','goal|'+k,`<b>${g.n}</b>`,a.goal===k)).join('')}</div>
    <label class="field">Cosa vorresti vedere tra 3 mesi? <small>facoltativo</small><input type="text" id="a_why" value="${esc(a.why||'')}" placeholder="es. salire le scale senza fiatone"></label>`;
  if(step===2)body=`<div class="flab">Esperienza con l'allenamento</div><div class="chips">${[['mai','Mai fatto'],['passato','In passato'],['saltuaria','Ogni tanto'],['regolare','Regolarmente']].map(([k,l])=>ach('aset','exp|'+k,l,a.exp===k)).join('')}</div>
    <div class="flab">Il tuo lavoro</div><div class="chips">${[['seduto','Seduto'],['piedi','In piedi'],['fisico','Fisico']].map(([k,l])=>ach('aset','job|'+k,l,a.job===k)).join('')}</div>
    <div class="grid2">${numIn('a_sl','Sonno medio',a.sl,'es. 7','ore')}<span></span></div>
    <div class="flab">Stress in questo periodo</div><div class="chips">${[1,2,3,4,5].map(n=>ach('aset','stress|'+n,String(n),Number(a.stress)===n)).join('')}</div>`;
  if(step===3)body=`<div class="flab">Allenamenti a settimana</div><div class="chips">${[2,3,4].map(n=>ach('aset','freq|'+n,String(n),Number(a.freq)===n)).join('')}</div>
    <div class="flab">Giorni in cui di solito puoi <small>il coach propone solo questi</small></div><div class="chips">${[1,2,3,4,5,6,0].map(n=>ach('atog','days|'+n,WDN[n],(a.days||[]).map(Number).includes(n))).join('')}</div>
    <div class="flab">Durata</div><div class="chips">${[30,45,60].map(n=>ach('aset','dur|'+n,n+' min',Number(a.dur)===n)).join('')}</div>
    <div class="flab">Dove</div><div class="chips">${ach('aset','place|casa','A casa',a.place==='casa')}${ach('aset','place|palestra','In palestra',a.place==='palestra')}</div>
    ${a.place==='casa'?`<div class="flab">Attrezzi che hai in casa</div><div class="chips">${F.EQUIP.map(([k,l])=>ach('atog','equip|'+k,l,(a.equip||[]).includes(k))).join('')}</div>`:''}`;
  if(step===4)body=`<div class="flab">Hai dolori o vecchi infortuni? <small>gli esercizi a rischio vengono esclusi</small></div><div class="chips">${F.PAINS.map(([k,l])=>ach('atog','pains|'+k,l,(a.pains||[]).includes(k))).join('')}${ach('aset','pains|','Nessuno',!(a.pains||[]).length)}</div>
    <label class="field">Altro da sapere <small>facoltativo</small><input type="text" id="a_pn" value="${esc(a.pn||'')}" placeholder="es. tendinite al gomito l'anno scorso"></label>
    <p class="note">Il coach non sostituisce un fisioterapista: con dolore acuto o che peggiora, fermati e fatti vedere.</p>`;
  if(step===5)body=`<div class="flab">Come mangi</div><div class="chips">${[['onnivoro','Di tutto'],['vegetariano','Vegetariano'],['vegano','Vegano']].map(([k,l])=>ach('aset','diet|'+k,l,a.diet===k)).join('')}</div>
    <div class="flab">Pasti al giorno</div><div class="chips">${[2,3,4,5].map(n=>ach('aset','meals|'+n,String(n),Number(a.meals)===n)).join('')}</div>
    <div class="flab">Colazione</div><div class="chips">${ach('aset','bf|si','La faccio',a.bf==='si')}${ach('aset','bf|no','Di solito no',a.bf==='no')}</div>
    <label class="field">Allergie, intolleranze o cibi che non mangi <small>facoltativo</small><input type="text" id="a_al" value="${esc(a.al||'')}" placeholder="es. lattosio"></label>`;
  if(step===6)body=`<p class="note" style="margin:0 0 10px">Sette domande di idoneità all'attività fisica, le stesse che fa un personal trainer.</p>${F.PARQ.map((q,i)=>`<div class="pq"><span>${esc(q)}</span><div class="chips">${ach('apq',i+'|1','Sì',a.parq[i]===true)}${ach('apq',i+'|0','No',a.parq[i]===false)}</div></div>`).join('')}
    ${a.parq.some(x=>x===true)?`<div class="cnote warn"><b>Parlane con il medico</b><span>${esc(F.PARQ_YES)}</span></div>`:''}`;
  if(step===7)return `<section class="panel"><div class="anahead"><em>${step+1} di ${ANA_STEPS.length}</em><b>${ANA_STEPS[step]}</b></div>${testsBody(a)}
    <div class="anav"><button class="btn" data-g="aprev">Indietro</button><button class="btn pri" data-g="adone">Crea il mio programma</button></div></section>`;
  return `<section class="panel"><div class="anahead"><em>${step+1} di ${ANA_STEPS.length}</em><b>${ANA_STEPS[step]}</b><div class="anabar"><i style="width:${Math.round((step+1)/ANA_STEPS.length*100)}%"></i></div></div>${body}
    <div class="anav">${step?'<button class="btn" data-g="aprev">Indietro</button>':(anaOf(p)?'<button class="btn" data-g="aquit">Annulla</button>':'<span></span>')}<button class="btn pri" data-g="anext">Avanti</button></div></section>`}
function testsBody(a,vals){const F=FX(),knee=(a.pains||[]).includes('ginocchia'),rhrW=(dayLog(todayStr())||{}).rhr;
  return `<p class="note" style="margin:0 0 10px">Quattro prove semplici: servono a scegliere il livello giusto e, ripetute a fine ciclo, a misurare i progressi veri. Se una prova ti dà dolore, lasciala vuota.</p>
   ${F.TESTS.map(t=>t.k==='squat'&&knee?'':`<div class="tst"><b>${t.n}</b><span>${esc(t.x)}</span>${numIn('t_'+t.k,'',(vals&&vals[t.k])??(t.k==='rhr'&&rhrW?Math.round(rhrW):''),t.u)}</div>`).join('')}`}
function testsHtml(p,re){const prev=(p.tests||[]).slice(-1)[0];return `<section class="panel">${prev?`<p class="note" style="margin:0 0 10px">L'ultima volta (${shortDate(prev.date)}): ${FX().TESTS.filter(t=>prev[t.k]!=null).map(t=>`${t.n.toLowerCase()} ${prev[t.k]}`).join(' · ')}.</p>`:''}${testsBody(anaOf(p)||{})}
  <button class="btn pri" data-g="rtsave">Salva e inizia il ciclo ${fitCycle(p).n+1}</button></section>`}
/* ---------- seduta ---------- */
function workoutHtml(){const W=S.wk,ex=W.ex;
  return `${W.lightWhy?`<section class="panel"><div class="cnote ${W.light?'warn':'info'}"><b>${W.light?'Seduta alleggerita':'Recupero basso'}</b><span>${esc(W.lightWhy)}</span></div><button class="btn sm" data-g="wklight">${W.light?'Fai la seduta normale':'Alleggerisci'}</button></section>`:''}
  <section class="panel"><h2>Riscaldamento <small>5-8 minuti</small></h2><ul class="clist">${FX().WARMUP.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>
  ${ex.map((x,i)=>`<section class="panel wex"><h2>${esc(x.n)} <small>${esc(FX().PAT_N[x.pat]||'')}</small></h2>
   <p class="note" style="margin:0 0 6px">${x.sets} serie × ${x.r[0]}-${x.r[1]} ${x.time?'secondi':'ripetizioni'}${x.uni?' per lato':''} · recupero ${W.rest} s · livello ${x.pos} di ${x.of}${x.pos===x.of&&!x.isLoad?' (l\'ultimo: scendi in 3 secondi per renderlo più duro)':''}${x.isLoad?` · carico ${x.load?String(x.load).replace('.',',')+' kg':'da scegliere'}`:''}</p>
   <details class="cue"><summary>Come si fa</summary><p>${esc(x.cue)}</p></details>
   ${x.isLoad?`<label class="field" style="margin-bottom:8px">Carico (kg)<input type="text" inputmode="decimal" data-gw="load" data-i="${i}" value="${x.loadIn??x.load??''}"></label>`:''}
   <div class="sets">${[...Array(x.sets)].map((_,j)=>`<label><span>Serie ${j+1}</span><input type="number" inputmode="numeric" data-gw="rep" data-i="${i}" data-j="${j}" value="${x.reps[j]??''}" placeholder="${x.r[1]}"></label>`).join('')}</div>
   <button class="btn sm" data-g="rest">Recupero ${W.rest} s</button></section>`).join('')}
  <section class="panel"><h2>${esc(W.cond.n)} <small>${W.cond.min} minuti</small></h2><p style="margin:0">${esc(W.cond.x)}</p></section>
  <section class="panel"><h2>Defaticamento <small>5 minuti</small></h2><ul class="clist">${FX().COOL.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>
  <section class="panel"><h2>Com'è andata?</h2><div class="flab">Fatica, da 1 (facile) a 10 (al limite) <small>obiettivo ${W.rpe}</small></div>
   <div class="chips rpe">${[...Array(10)].map((_,k)=>ach('wkrpe',k+1,String(k+1),W.rpe_in===k+1)).join('')}</div>
   <div class="flab">Dolore alle articolazioni? <small>non la normale fatica muscolare</small></div><div class="chips">${[...new Set(ex.map(x=>x.pat))].map(k=>ach('wkpain',k,FX().PAT_N[k]||k,(W.pain||[]).includes(k))).join('')}</div></section>
  <button class="save" data-g="wkdone">Allenamento finito</button>`}
/* ---------- alimentazione ---------- */
function foodHtml(p){const a=anaOf(p),T=nutTargets(p),N=nutState(p),FD=GR.food||{},t=todayStr(),trainDay=dayEvents(t).some(e=>/^Allenamento/i.test(e.title))||wlogs().some(x=>x.date===t),w=weightTrend();
  const tip=FD.TIPS[Math.floor(Date.parse(t)/864e5)%FD.TIPS.length];
  return `<section class="panel rise" style="--i:0"><h2>Abitudine ${N.i+1} di ${N.H.length}</h2><div class="habit"><b>${esc(N.cur.t)}</b><span>${esc(N.cur.w)}</span></div>
   <ul class="clist">${N.cur.how.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
   <div class="flab">${esc(N.cur.q)}</div><div class="chips">${ach('hab','1','Sì',N.today===true)}${ach('hab','0','Non oggi',N.today===false)}</div>
   <div class="hdots" aria-label="Ultimi 14 giorni">${N.marks.map(m=>`<i class="${m===true?'y':m===false?'n':''}"></i>`).join('')}</div>
   <p class="note" style="margin:6px 0 0">${N.yes} su 14 giorni. Si passa alla prossima quando la rispetti almeno 5 giorni su 7 per due settimane.</p>
   ${N.ready?`<button class="btn pri" data-g="hnext">Passa alla prossima abitudine</button>`:''}</section>
  <section class="panel rise" style="--i:1"><h2>I tuoi numeri guida <small>stima indicativa</small></h2>
   ${T?`<div class="ngrid"><div class="wide"><em>Calorie al giorno</em><b>${T.kcal[0].toLocaleString('it-IT')}–${T.kcal[1].toLocaleString('it-IT')}</b><span>kcal</span></div><div><em>Proteine</em><b>${T.prot[0]}–${T.prot[1]}</b><span>g al giorno, ${T.palms} ${plur(T.palms,'palmo','palmi')} a pasto</span></div><div><em>Acqua</em><b>${fmt1(T.water)}</b><span>litri${trainDay?', +0,5 oggi':''}</span></div></div>
    ${subFold('conum','Come sono calcolati',`<p class="note" style="margin:0">Calcolata su peso, altezza, età, lavoro e allenamenti (consumo stimato ${T.tdee.toLocaleString('it-IT')} kcal). Per l'obiettivo «${esc(FX().GOALS[T.goal].n.toLowerCase())}» ${T.goal==='grasso'?'c\'è un taglio moderato, mai sotto il metabolismo di base':'resta vicina al consumo'}. Non è una dieta: è un punto di partenza che il coach corregge guardando il peso.</p>`)}
    ${w&&T.goal==='grasso'&&w.per>-0.15&&-daysTo(w.since)>=20?`<div class="cnote warn"><b>Il peso è fermo da 3 settimane</b><span>Abbassa la stima di 150 kcal: di solito basta un condimento o uno spuntino in meno.</span></div><button class="btn sm" data-g="nadj" data-v="-150">Aggiorna la stima</button>`:''}
    ${T.adj?`<p class="note">Correzione applicata: ${T.adj} kcal. <button class="lnk" data-g="nadj" data-v="0">Annulla</button></p>`:''}`:'<p class="note">Completa l\'anamnesi con altezza, età e peso per vedere i numeri.</p>'}</section>
  <section class="panel rise" style="--i:2"><h2>${trainDay?'Oggi ti alleni':'Oggi riposo'}</h2>
   ${trainDay?`<p style="margin:0 0 8px">${esc(FD.TRAIN_FOOD.pre)}</p><p style="margin:0">${esc(FD.TRAIN_FOOD.post)}</p>`:`<p style="margin:0">${esc(FD.TRAIN_FOOD.rest)}</p>`}
   <p class="note" style="margin:10px 0 0"><b>Consiglio del giorno.</b> ${esc(tip)}</p></section>
  ${fold('coprot','Le tue fonti di proteine',`<p style="margin:0">${esc(FD.PROTEIN[(a&&a.diet)||'onnivoro'])}</p>${a&&a.al?`<p class="note">Escludi sempre: ${esc(a.al)}.</p>`:''}`,false)}
  <p class="note" style="padding:0 6px">Indicazioni generali per persone sane. Con una malattia, in gravidanza o se assumi farmaci, il riferimento è il medico o un nutrizionista.</p>`}
/* riquadro richiudibile dentro un pannello, e misure registrate con la possibilità di togliere quella sbagliata */
const subFold=(key,title,body,n)=>`<details class="fold sub" data-fold="${key}"${ls.get('fold.'+key)==='1'?' open':''}><summary><h2>${title}${n?` <small>${n}</small>`:''}</h2></summary>${body}</details>`;
const logRows=(l,txt)=>l.map(x=>`<div class="crow lgrow"><b>${txt(x)}<em>${shortDate(x.date)}${x.time?' alle '+x.time:''}</em></b><button class="btn sm" data-g="logdel" data-v="${x.id}" aria-label="Togli la misura del ${shortDate(x.date)}">Togli</button></div>`).join('');
/* ---------- progressi ---------- */
function progHtml(p){const a=anaOf(p),tests=p.tests||[],first=tests[0],last=tests[tests.length-1],c=fitCycle(p),cs=cycleStats(p,c.n),lb=bodyLogs().filter(x=>x.weight).pop(),w=weightTrend(),F=FX();
  const pats=['squat','cerniera','spinta','tirata','spalle','core','core2'];
  const due=!lb||-daysTo(lb.date)>=7,bl=bodyLogs().filter(x=>x.weight),kg=x=>String(x).replace('.',',')+' kg';
  const form=`<div class="grid2" style="margin-top:12px"><label class="field">Peso (kg)<input type="text" inputmode="decimal" id="gw" placeholder="es. 98,4"></label><label class="field">Vita (cm)<input type="text" inputmode="decimal" id="gwa" placeholder="facoltativo"></label></div><button class="btn${due?' pri':''}" style="margin-top:10px" data-g="bodysave">Registra check-in</button>`;
  return `<section class="panel rise" style="--i:0" data-fold="cocheck"><h2>Peso e misure <small>${due?'check-in da fare':'prossimo '+dayName(addDays(lb.date,7))}</small></h2>
   ${lb?`<p class="cbig num">${kg(lb.weight)}${lb.waist?` · vita ${String(lb.waist).replace('.',',')} cm`:''}</p><p class="note" style="margin:0 0 10px">${shortDate(lb.date)}${w?` · ${w.per>=0?'+':''}${fmt1(w.per)} kg a settimana`:''}</p>`:''}
   ${bl.length>1?`<div class="wspark">${(()=>{const b=bl.slice(-12),mn=Math.min(...b.map(x=>x.weight)),mx=Math.max(...b.map(x=>x.weight)),r=Math.max(.5,mx-mn);return b.map(x=>`<i title="${x.weight}" style="height:${20+(x.weight-mn)/r*60}%"></i>`).join('')})()}</div>`:''}
   ${due?form:subFold('coform','Nuovo check-in',form)}
   ${bl.length?subFold('cobody','Misure registrate',logRows(bl.slice(-8).reverse(),x=>`${kg(x.weight)}${x.waist?` · ${String(x.waist).replace('.',',')} cm`:''}`),bl.length):''}</section>
  <section class="panel rise" style="--i:1"><h2>Ciclo ${c.n} <small>settimana ${Math.min(c.week,4)} di 4</small></h2>
   <p style="margin:0 0 10px">${cs.done} ${plur(cs.done,'seduta','sedute')} su ${cs.target} previste${cs.rpe?`, fatica media ${fmt1(cs.rpe)} su 10`:''}.</p>
   ${tests.length?`<table class="tbl"><tr><th>Test</th><th>${shortDate(first.date)}</th>${tests.length>1?`<th>${shortDate(last.date)}</th><th></th>`:''}</tr>${F.TESTS.map(t=>{const f=first[t.k],l=last[t.k];if(f==null&&l==null)return '';const dlt=f!=null&&l!=null?l-f:null,better=t.k==='rhr'?dlt<0:dlt>0;
     return `<tr><td>${t.n}</td><td class="num">${f??'—'}</td>${tests.length>1?`<td class="num">${l??'—'}</td><td class="num ${dlt?better?'up':'dn':''}">${dlt?(dlt>0?'+':'')+dlt:''}</td>`:''}</tr>`}).join('')}</table>`:''}
   <button class="btn${c.over?' pri':''}" style="margin-top:12px" data-g="rtopen">${c.over?'Ciclo finito: ripeti i test':tests.length?'Ripeti i test':'Fai i test'}</button></section>
  ${fold('colev','I tuoi livelli',`${pats.map(k=>{const ce=curEx(p,k);return ce.e?`<div class="crow lvrow"><span class="lvl">${ce.idx+1}/${ce.lad.length}</span><b>${esc(ce.e.n)}<em>${esc(F.PAT_N[k])}${ce.load?' · '+String(ce.load).replace('.',',')+' kg':''}</em></b></div>`:''}).join('')}
   <p class="note">Si sale quando completi il massimo delle ripetizioni in tutte le serie con fatica fino a 8. Con dolore si scende di un livello.</p>`,false)}
  <section class="panel rise" style="--i:4"><h2>La tua anamnesi</h2>
   <p style="margin:0 0 6px">${esc(F.GOALS[fitGoal(p)].n)} · ${fitFreq(p)} × ${fitDur(p)} min ${fitPlace(p)==='casa'?'a casa':'in palestra'}${(a.pains||[]).length?' · attenzione a '+a.pains.map(x=>(F.PAINS.find(y=>y[0]===x)||[0,x])[1].toLowerCase()).join(', '):''}</p>
   ${a.why?`<p class="note" style="margin:0 0 8px">Il tuo perché: «${esc(a.why)}»</p>`:''}
   <button class="btn" style="margin-top:10px" data-g="aedit">Modifica anamnesi</button></section>`}
/* ---------- anamnesi: lettura e salvataggio ---------- */
function anaRead(){const A=S.ana&&S.ana.a;if(!A)return;const num=id=>{const el=document.getElementById(id);if(!el)return undefined;const x=parseFloat(String(el.value).replace(',','.'));return x>0?x:null};const txt=id=>{const el=document.getElementById(id);return el?el.value.trim():undefined};
  for(const [id,k] of [['a_by','by'],['a_h','h'],['a_w','w'],['a_wa','wa'],['a_sl','sl']]){const x=num(id);if(x!==undefined)A[k]=x}
  for(const [id,k] of [['a_why','why'],['a_pn','pn'],['a_al','al']]){const x=txt(id);if(x!==undefined)A[k]=x}}
function readTests(){const T={date:todayStr()};let n=0;for(const t of FX().TESTS){const el=document.getElementById('t_'+t.k);if(!el)continue;const x=parseInt(el.value);if(x>=0&&el.value!==''){T[t.k]=x;n++}}return n?T:null}
async function anaSave(withTests){const A=S.ana.a,p0=fitP(),t=todayStr(),fresh=!p0||!anaOf(p0);A.parq=(A.parq||[]).map(Boolean);
  let tests=(p0&&p0.tests)||[];if(withTests){const T=readTests();if(T)tests=[...tests,T]}
  const base=p0||{_k:'fitp',id:'fitp',start:t,prog:{}};
  const rec={...base,ana:A,place:A.place,target:A.freq,dur:A.dur,tests,cyc:fresh?{n:1,start:t}:(base.cyc||{n:1,start:t}),prog:fresh?{}:(base.prog||{}),nut:base.nut||{h:0,from:t}};
  const items=[rec];if(A.w&&!bodyLogs().some(x=>x.date===t))items.push({_k:'body',id:nid(),date:t,weight:A.w,waist:A.wa||null});
  S.ana=null;S.coachTab='train';if(await saveItems(items))toast(fresh?'Programma pronto: ciclo 1, settimana 1':'Anamnesi aggiornata: il programma si adatta');scrollTo(0,0)}
