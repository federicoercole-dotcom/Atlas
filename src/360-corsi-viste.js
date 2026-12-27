/* ---------- viste ---------- */
function lessonHtml(k,lid){const s=eduState(k),C=s.C,f=eduFind(k,lid);if(!f)return '';const {L,idx}=f,done=s.r.done[L.id];
  return `<header class="top"><button class="ib" data-g="lesclose" aria-label="Indietro">‹</button><h1><span class="kick">Modulo ${f.mi+1} · lezione ${idx+1}/${f.ls.length}</span>${esc(L.t)}</h1><span style="width:44px"></span></header>
  <div class="tbub"><span class="tav big">${esc(C.teacher.name[0])}</span><div><em>${esc(C.teacher.name)}</em><p>${mdl(L.intro)}</p></div></div>
  <p class="note" style="margin:0 2px 12px">Durata: circa ${L.min} minuti · fai gli esercizi con calma, poi il controllo finale.${C.n==='Inglese'?' Tocca 🔊 per ascoltare.':' Per sentire il metronomo togli la modalità silenziosa.'}</p>
  <section class="panel lesson-body">${L.blocks.map((b,i)=>blockHtml(k,L,b,i)).join('')}</section>
  ${checkHtml(k,L,L.check,'L:'+k+':'+L.id,'Controllo finale')}
  ${done?`<div class="ldone">${ico('check')}<span>Lezione completata ${shortDate(done)}</span>${s.next?`<button class="btn pri" data-g="lesopen" data-v="${k}|${s.next.id}">Prossima lezione</button>`:s.testReady?`<button class="btn pri" data-g="lesopen" data-v="${k}|test">Verifica del modulo</button>`:''}</div>`:''}`}
function testHtml(k){const s0=eduState(k);if(!s0.mod.test){S.les=null;return eduView(k)}const s=s0,T=s.mod.test,C=s.C,key='T:'+k+':'+s.m,Pk=(S.prac=S.prac||{})[key]||{},dk=key+':d';S.drill=S.drill||{};
  return `<header class="top"><button class="ib" data-g="lesclose" aria-label="Indietro">‹</button><h1><span class="kick">${esc(C.n)} · modulo ${s.m+1}</span>Verifica</h1><span style="width:44px"></span></header>
  <div class="tbub"><span class="tav big">${esc(C.teacher.name[0])}</span><div><em>${esc(C.teacher.name)}</em><p>${T.practical?'La verifica ha tre parti: domande, lettura e prove pratiche. Per superarla servono il 70% delle domande, '+(T.drill?Math.ceil(T.drill.n*.8)+' note giuste su '+T.drill.n+' e ':'')+'tutte le prove pratiche. Sii onesto con te stesso: le prove le segni tu.':'Domande su tutto il modulo. Superi con il 70%.'}</p></div></div>
  ${checkHtml(k,null,T.quiz,key,'Domande')}
  ${T.drill?`<section class="panel">${drillHtml(k,key,'d',T.drill).replace('data-v="'+key+':d"','data-v="'+dk+'"')}</section>`:''}
  ${T.listen?`<section class="panel"><h2>Prove d'ascolto <small>le valuta Atlas</small></h2>${T.listen.map((b,i)=>lisHtml(k,key+':L'+i,b,true)).join('')}</section>`:''}
  ${T.practical?`<section class="panel"><h2>Prove pratiche <small>col metronomo</small></h2>${T.practical.map((c,i)=>`<button class="qc${Pk[i]?' on':''}" data-g="pc" data-v="${key}|${i}"><span>${Pk[i]?ico('check'):''}</span>${esc(c)}</button>`).join('')}</section>`:''}
  <button class="save" data-g="tsend" data-v="${k}">Concludi la verifica</button>
  ${s.r.tests['m'+s.m]?`<p class="note" style="text-align:center">Ultimo tentativo: ${s.r.tests['m'+s.m].pass?'superato':'non superato'} · ${shortDate(s.r.tests['m'+s.m].date)}</p>`:''}`}
function eduView(k){const s=eduState(k),C=s.C,r=s.r,a=eduNextAppt(k);
  if(S.les&&S.les.k===k)return S.les.id==='test'?testHtml(k):lessonHtml(k,S.les.id);
  if(k==='inglese'&&C.duo){if(S.duo)return S.duo.i>=S.duo.ex.length?duoEndHtml():duoExHtml();
    const tab=S.engTab||'duo',tabs=`<div class="seg etabs"><button class="${tab==='duo'?'on':''}" data-g="engtab" data-v="duo">Percorso</button><button class="${tab==='les'?'on':''}" data-g="engtab" data-v="les">Lezioni con Emma</button></div>`;
    if(tab==='duo')return creHead(C.level,C.n)+tabs+(S.duoSk!=null?duoSkillSheet(S.duoSk):'')+duoPathHtml();
    return creHead(C.level,C.n)+tabs+eduBody(k,s,C,r,a)}
  return creHead(C.level,C.n)+eduBody(k,s,C,r,a)}
function eduBody(k,s,C,r,a){
  const cont=s.next||(s.testReady?{id:'test',t:'Verifica del modulo '+(s.m+1)}:null);
  return `
  <section class="panel rise tcard" style="--i:0"><div class="tbub in"><span class="tav big">${esc(C.teacher.name[0])}</span><div><em>${esc(C.teacher.name)} · ${esc(C.teacher.role)}</em><p>${mdl(teacherSays(k,s))}</p></div></div>
    ${cont?`<button class="cont" data-g="lesopen" data-v="${k}|${cont.id}"><span>${cont.id==='test'?ico('check'):ico('play')}</span><div><em>${cont.id==='test'?'Verifica':'Continua · lezione '+(s.ls.indexOf(cont)+1)}</em><b>${esc(cont.t)}</b>${cont.min?`<i>${cont.min} minuti</i>`:''}</div></button>`:''}
    <div class="ebar"><i style="width:${s.pct}%"></i></div><p class="note" style="margin:6px 0 0">Corso completato al ${s.pct}%${a&&(r.evIds||[]).length?`, prossima lezione ${dayName(a.d)} alle ${a.time}`:''}</p></section>
  ${C.modules.map((M,mi)=>{if(!M.lessons&&mi!==s.m)return '';const cur=mi===s.m,past=mi<s.m;const body=M.lessons?M.lessons.map((L,li)=>{const d=r.done[L.id],open=d||(past||cur)&&(li===0||r.done[M.lessons[li-1].id]);
      return `<button class="lrow${d?' done':''}${open?'':' lock'}" ${open?`data-g="lesopen" data-v="${k}|${L.id}"`:'disabled'}><span>${d?ico('check'):open?ico('play'):ico('lock')}</span><b>${li+1}. ${esc(L.t)}</b><em>${d?shortDate(d):L.min+' min'}</em></button>`}).join('')+`<button class="lrow test${r.tests['m'+mi]&&r.tests['m'+mi].pass?' done':''}${(cur&&s.testReady)||past?'':' lock'}" ${cur&&s.testReady?`data-g="lesopen" data-v="${k}|test"`:'disabled'}><span>${r.tests['m'+mi]&&r.tests['m'+mi].pass?ico('check'):ico('star')}</span><b>Verifica del modulo</b><em>${r.tests['m'+mi]?(r.tests['m'+mi].pass?'superata':'da ripetere'):''}</em></button>`
      :`<p class="note" style="margin:0">${esc(M.g)}</p><p class="note">${C.teacher.name} sta preparando le lezioni: arriveranno prima che tu ci arrivi.</p>`;
    return fold('elez_'+k+'_'+mi,`<span class="mnum">${mi+1}</span><span class="mt">${esc(M.t)}${M.lessons?'':'<i class="msub">in arrivo</i>'}</span>${M.lessons?`<small>${M.lessons.filter(L=>r.done[L.id]).length}/${M.lessons.length}</small>`:''}`,(M.lessons?`<p class="note" style="margin:0 0 8px">${esc(M.g)}</p>`:'')+body,cur&&!M.lessons)}).join('')}
  ${(()=>{const L=C.modules.map((M,mi)=>[M,mi]).filter(([M,mi])=>!M.lessons&&mi!==s.m);return L.length?fold('enext_'+k,`Moduli in arrivo <small>${L.length}</small>`,L.map(([M,mi])=>`<div class="crow lgrow"><span class="mnum">${mi+1}</span><b>${esc(M.t)}<em>${esc(M.g)}</em></b></div>`).join(''),false):''})()}
  ${fold('esched_'+k,'Appuntamenti settimanali',`${(r.sched||[]).map((x,i)=>`<div class="grid2 sch"><label class="field">Giorno<select data-ge="wd" data-k="${k}" data-i="${i}">${WDN.map((n,j)=>`<option value="${j}"${j===Number(x.wd)?' selected':''}>${n}</option>`).join('')}</select></label><label class="field">Ora<input type="time" data-ge="time" data-k="${k}" data-i="${i}" value="${x.time}"></label></div>`).join('')}
    <p class="note">${C.perWeek} ${plur(C.perWeek,'sessione','sessioni')} da ${C.dur} minuti. «Metti in agenda» li trasforma in impegni che si ripetono ogni settimana.</p>
    <button class="btn pri" data-g="eduagenda" data-v="${k}">${(r.evIds||[]).length?'Aggiorna gli appuntamenti':'Metti in agenda'}</button>`,!(r.evIds||[]).length)}`}
V.pianoforte=()=>eduView('piano');V.chitarra=()=>eduView('chitarra');V.inglese=()=>eduView('inglese');
const EDU_VIEW={pianoforte:'piano',chitarra:'chitarra',inglese:'inglese'};

/* ---------- azioni ---------- */
async function growthAct(g,v,el){const t=todayStr();
  if(g==='engtab'){S.engTab=v;S.duoSk=null;draw();return}
  if(/^duo/.test(g)||['dpick','dun','dsel','dpl','dpr','dspeak','dskip','dcheck','dnext'].includes(g))return duoAct(g,v,el);
  /* ---------- coach: anamnesi, seduta, alimentazione ---------- */
  if(g==='ctab'){S.coachTab=v;draw();scrollTo(0,0);return}
  if(g==='aset'||g==='atog'||g==='apq'){const A=S.ana&&S.ana.a;if(!A)return;anaRead();
    if(g==='apq'){const [i,b]=v.split('|');A.parq[Number(i)]=b==='1'}
    else{const i=v.indexOf('|'),k=v.slice(0,i),x=v.slice(i+1);
      if(g==='atog'){const cur=(A[k]||[]).map(String);A[k]=cur.includes(x)?cur.filter(y=>y!==x):[...cur,x];if(k==='days')A.days=A.days.map(Number)}
      else A[k]=k==='pains'&&x===''?[]:['freq','dur','meals','stress'].includes(k)?Number(x):x}
    S.quiet=true;draw();S.quiet=false;return}
  if(g==='aprev'){anaRead();S.ana.step=Math.max(0,S.ana.step-1);draw();scrollTo(0,0);return}
  if(g==='aquit'){S.ana=null;draw();return}
  if(g==='aedit'){S.ana=null;const p0=fitP();S.ana={step:0,a:JSON.parse(JSON.stringify(anaOf(p0)))};S.ana.a.parq=S.ana.a.parq||[null,null,null,null,null,null,null];draw();scrollTo(0,0);return}
  if(g==='anext'){anaRead();const A=S.ana.a,st=S.ana.step,y=new Date().getFullYear();
    const err=st===0?(!A.sex?'Indica il sesso':!(A.by>=y-90&&A.by<=y-14)?'Controlla l\'anno di nascita':!(A.h>=130&&A.h<=220)?'Controlla l\'altezza in cm':!(A.w>=35&&A.w<=250)?'Controlla il peso':'')
      :st===1?(!A.goal?'Scegli un obiettivo':''):st===2?(!A.exp?'Indica la tua esperienza':!A.job?'Indica il tipo di lavoro':'')
      :st===3?(!A.freq?'Quanti allenamenti a settimana?':(A.days||[]).length&&A.days.length<A.freq?`Indica almeno ${A.freq} giorni, o nessuno`:'')
      :st===6?(A.parq.some(x=>x===null)?'Rispondi a tutte e sette le domande':''):'';
    if(err){toast(err);return}
    const p0=fitP();if(st===6&&p0&&(p0.tests||[]).length){await anaSave(false);return}
    S.ana.step++;draw();scrollTo(0,0);return}
  if(g==='adone'){anaRead();await anaSave(true);return}
  if(g==='rtopen'){S.retest=true;draw();scrollTo(0,0);return}
  if(g==='rtquit'){S.retest=false;draw();return}
  if(g==='rtsave'){const p0=fitP(),T=readTests();if(!T){toast('Inserisci almeno un risultato');return}
    const L=testLevels(T,anaOf(p0)),prog=JSON.parse(JSON.stringify(p0.prog||{})),pl=fitPlace(p0),pp=prog[pl]=prog[pl]||{},ups=[];
    if(pl==='casa')for(const k of Object.keys(L)){const ce=curEx(p0,k),tgt=pickAt(ce.lad,L[k]);if(tgt&&ce.lad.indexOf(tgt)>ce.idx){pp[k]={id:tgt.id,load:null};ups.push(tgt.n)}}
    S.retest=false;if(await saveItems([{...p0,tests:[...(p0.tests||[]),T],prog,cyc:{n:fitCycle(p0).n+1,start:t}}]))toast(`Ciclo ${fitCycle(p0).n+1} iniziato${ups.length?'. Sali di livello: '+ups.join(', '):''}`);scrollTo(0,0);return}
  const p=fitP();
  if(g==='wkstart'&&p&&anaOf(p)){const rd=readiness(),ses=fitSession(p,v,{light:rd&&rd.lvl==='low'});
    S.wk={s:v,name:ses.name,light:ses.light,lightWhy:rd&&rd.lvl!=='ok'?`${cap(rd.why.join(', '))}. ${rd.tip}`:'',ex:ses.ex.map(x=>({...x,reps:[],loadIn:null})),rest:ses.rest,cond:ses.cond,rpe:ses.rpe,cyc:ses.cyc.n,wk:ses.cyc.week,t0:Date.now(),pain:[]};draw();scrollTo(0,0);return}
  if(g==='wklight'&&p&&S.wk){const W=S.wk,ses=fitSession(p,W.s,{light:!W.light});W.ex=ses.ex.map((x,i)=>({...x,reps:(W.ex[i]||{}).reps||[],loadIn:(W.ex[i]||{}).loadIn??null}));Object.assign(W,{light:ses.light,cond:ses.cond,rpe:ses.rpe});draw();return}
  if(g==='wkquit'){if(confirm('Interrompere l\'allenamento? Quello che hai segnato non viene salvato.')){S.wk=null;draw()}return}
  if(g==='wkrpe'&&S.wk){S.wk.rpe_in=Number(v);S.quiet=true;draw();S.quiet=false;return}
  if(g==='wkpain'&&S.wk){const P=S.wk.pain||[];S.wk.pain=P.includes(v)?P.filter(x=>x!==v):[...P,v];S.quiet=true;draw();S.quiet=false;return}
  if(g==='rest'){let n=S.wk?S.wk.rest:90;const n0=n;el.disabled=true;const tick=()=>{el.textContent=n>0?`Recupero: ${n} s`:'Via!';if(n--<=0){el.disabled=false;setTimeout(()=>{el.textContent=`Recupero ${n0} s`},1500);try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}return}setTimeout(tick,1000)};tick();return}
  if(g==='wkdone'&&p&&S.wk){const W=S.wk;if(!W.rpe_in){toast('Indica la fatica da 1 a 10');main.querySelector('.rpe')?.scrollIntoView({block:'center'});return}
    const prog=JSON.parse(JSON.stringify(p.prog||{})),pl=fitPlace(p),pp=prog[pl]=prog[pl]||{},ups=[],downs=[];
    const log={_k:'wlog',id:nid(),date:t,ts:Date.now(),s:W.s,place:pl,min:Math.round((Date.now()-W.t0)/6e4),rpe:W.rpe_in,light:W.light,pain:W.pain||[],cyc:W.cyc,wk:W.wk,ex:[]};
    for(const x of W.ex){const reps=[...Array(x.sets)].map((_,j)=>x.reps[j]==null||x.reps[j]===''?null:Number(x.reps[j])||0),full=reps.every(r=>r!=null),load=x.isLoad?(Number(x.loadIn)||x.load||null):null;log.ex.push({id:x.id,pat:x.pat,load,reps});
      const ce=curEx(p,x.pat),e=exById(x.id),st=pp[x.pat]={id:x.id,load:x.isLoad?load:null};
      if((W.pain||[]).includes(x.pat)){const lo=ce.lad[Math.max(0,ce.idx-1)];if(lo&&lo.id!==x.id){pp[x.pat]={id:lo.id,load:null};downs.push(lo.n)}continue}
      if(W.light||!full)continue;
      if(reps.every(r=>r>=x.r[1])&&W.rpe_in<=8){if(x.isLoad&&load){st.load=Math.round((load+(e.load||2))*2)/2;ups.push(`${x.n}: ${String(st.load).replace('.',',')} kg`)}
        else if(!x.isLoad){const nx=ce.lad[ce.idx+1];if(nx){pp[x.pat]={id:nx.id,load:null};ups.push(nx.n)}}}
      else if(!x.isLoad&&reps.every(r=>r<x.r[0])){const lo=ce.lad[Math.max(0,ce.idx-1)];if(lo&&lo.id!==x.id){pp[x.pat]={id:lo.id,load:null};downs.push(lo.n)}}}
    S.wk=null;if(await saveItems([log,{...p,prog}]))toast(ups.length?'Fatto! Si sale: '+ups.join(' · '):downs.length?'Salvato. Torniamo a: '+downs.join(' · '):W.ex.some(x=>[...Array(x.sets)].some((_,j)=>x.reps[j]==null||x.reps[j]===''))?'Salvato. Segna tutte le serie: il coach decide i livelli solo sui numeri veri.':'Allenamento salvato. Ottimo lavoro.');scrollTo(0,0);return}
  if(g==='wkplan'&&p){const [d,time]=v.split('|'),o={_k:'ev',id:nid(),title:'Allenamento: '+(FX().SES_N[fitNextLetter()]||'seduta').toLowerCase(),date:d,time,end:minToHM(Math.min(1439,mm(time)+fitDur(p))),cat:'crescita',rep:'none'};
    if(await saveItems([o]))calOffer('ev-'+o.id,'Allenamento in agenda '+dayName(d)+' alle '+time);return}
  if(g==='hab'&&p){const N=nutState(p),cur=dayLog(t)||{_k:'daylog',id:nid(),date:t};S.quiet=true;await saveItems([{...cur,hab:v==='1',habi:N.i}]);S.quiet=false;return}
  if(g==='hnext'&&p){const N=nutState(p);await saveItems([{...p,nut:{...(p.nut||{}),h:N.i+1,from:t}}]);toast('Nuova abitudine: '+N.H[N.i+1].t);return}
  if(g==='nadj'&&p){await saveItems([{...p,nut:{...(p.nut||{}),adj:Number(v)?((p.nut||{}).adj||0)+Number(v):0}}]);toast(Number(v)?'Stima aggiornata':'Correzione annullata');return}
  if(g==='bodysave'){const w=parseFloat(String(document.getElementById('gw').value).replace(',','.')),wa=parseFloat(String(document.getElementById('gwa').value).replace(',','.'));if(!(w>30)){toast('Inserisci il peso');return}
    const cur=bodyLogs().find(x=>x.date===t);await saveItems([{...(cur||{_k:'body',id:nid(),date:t}),weight:w,waist:wa>40?wa:(cur&&cur.waist)||null}]);toast('Check-in registrato');return}
  /* ---------- salute ---------- */
  if(g==='hkrun'){ls.set('hkWait',String(Date.now()));location.href='shortcuts://run-shortcut?name='+encodeURIComponent(GR.health.shortcut);return}
  if(g==='hkpaste'){let txt='';try{txt=await navigator.clipboard.readText()}catch(e){}
    if(!txt){S.hkManual=true;draw();toast('Non riesco a leggere gli appunti: incolla qui sotto');return}await hkImport(txt);return}
  if(g==='hktext'){await hkImport(document.getElementById('hktxt').value);return}
  if(g==='hkman'){S.hkManual=!S.hkManual;draw();return}
  if(g==='daysave'){const f=id=>{const x=parseFloat(String(document.getElementById(id)?.value||'').replace(',','.'));return x>0?x:null};const st=f('gsteps'),sl=f('gsleep'),rh=f('grhr');
    if(!st&&!sl&&!rh){toast('Inserisci almeno un valore');return}const cur=dayLog(t)||{_k:'daylog',id:nid(),date:t};await saveItems([{...cur,steps:st?Math.round(st):cur.steps??null,sleep:sl??cur.sleep??null,rhr:rh??cur.rhr??null}]);toast('Salvato');return}
  if(g==='logdel'){const x=getItem(v);if(!x||!confirm('Togliere questa misura?'))return;await saveItems([],[v]);toast('Misura tolta');return}
  if(g==='bpsave'){const s=parseInt(document.getElementById('bps').value),d=parseInt(document.getElementById('bpd').value),h=parseInt(document.getElementById('bph').value);
    if(!(s>=70&&s<=250&&d>=40&&d<=150&&s>d)){toast('Controlla i valori: massima e minima');return}await saveItems([{_k:'bp',id:nid(),date:t,time:nowHM(),sys:s,dia:d,hr:h>=30&&h<=200?h:null}]);toast('Pressione registrata');return}
  if(g==='lgo'){lisStart(v);return}
  if(g==='lesopen'){const [k,id]=v.split('|');S.les={k,id};metroStop();scStop();lisStop(true);S.lisRes={};const view=Object.keys(EDU_VIEW).find(x=>EDU_VIEW[x]===k);if(S.view!==view){go(view);}else{draw();}scrollTo(0,0);return}
  if(g==='lesclose'){S.les=null;metroStop();scStop();lisStop(true);draw();scrollTo(0,0);return}
  if(g==='met'){metroToggle(el);return}
  if(g==='scplay'){scPlay(v,el);return}
  if(g==='tim'){timerRun(el,Number(v));return}
  if(g==='en'){speakEn(v);return}
  if(g==='exdone'){const [k,lid,bi]=v.split('|'),r=eduRec(k),ex={...r.ex,[lid]:{...(r.ex[lid]||{}),[bi]:!((r.ex[lid]||{})[bi])}};S.quiet=true;await saveItems([{...r,ex}]);S.quiet=false;return}
  if(g==='omsave'){const [key,k,lid,bi]=v.split('|'),n=parseInt(main.querySelector(`[data-om="${key}"]`)?.value);if(!(n>0)){toast('Scrivi quanti cambi hai fatto');return}const r=eduRec(k);
    const om={...r.om,[key]:[...(r.om[key]||[]),{d:t,n}].slice(-30)},ex={...r.ex,[lid]:{...(r.ex[lid]||{}),[bi]:true}};S.quiet=true;await saveItems([{...r,om,ex}]);S.quiet=false;toast(n+' cambi al minuto: salvato');return}
  if(g==='drgo'){const b=(S.drillDef||{})[v];if(!b)return;S.drill=S.drill||{};S.drill[v]={i:0,ok:0,q:b.pool[Math.floor(Math.random()*b.pool.length)],fb:null};S.quiet=true;draw();S.quiet=false;return}
  if(g==='drans'){const [key,name]=v.split('|'),D=S.drill[key],b=S.drillDef[key];if(!D||D.fb)return;D.fb=name;if(name===noteName(D.q))D.ok++;else click(false);S.quiet=true;draw();S.quiet=false;
    setTimeout(async()=>{D.i++;D.fb=null;let q;do{q=b.pool[Math.floor(Math.random()*b.pool.length)]}while(q===D.q&&b.pool.length>1);D.q=q;
      if(D.i>=b.n&&!key.startsWith('T:')&&S.les){const r=eduRec(S.les.k);if(r.drill[key]==null||D.ok>r.drill[key]){S.quiet=true;await saveItems([{...r,drill:{...r.drill,[key]:D.ok}}]);S.quiet=false;return}}
      S.quiet=true;draw();S.quiet=false},650);return}
  if(g==='ca'){const [key,i,j]=v.split('|');S.chk=S.chk||{};const Q=S.chk[key]=S.chk[key]||{a:{}};if(Q.done)return;Q.a[Number(i)]=Number(j);el.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===el));return}
  if(g==='cretry'){S.chk[v]={a:{}};S.quiet=true;draw();S.quiet=false;return}
  if(g==='csend'){const [k,...rest]=v.split('|'),key=rest.join('|'),s=eduState(k);S.chk=S.chk||{};const Q=S.chk[key]=S.chk[key]||{a:{}};
    const isL=key.startsWith('L:'),f=isL?eduFind(k,key.split(':')[2]):null,L=f&&f.L,list=isL?L.check:s.mod.test.quiz;
    if(Object.keys(Q.a).filter(i=>Q.a[i]!==''&&Q.a[i]!=null).length<list.length){toast('Rispondi a tutte le domande');return}
    const ok=list.filter((q,i)=>q.o?Q.a[i]===q.a:fillOk(q,Q.a[i])).length;Q.score=Math.round(ok/list.length*100);Q.pass=ok>=Math.ceil(list.length*2/3);Q.done=true;
    if(isL&&Q.pass){const r=eduRec(k),again=!!r.done[L.id];S.quiet=true;await saveItems([{...r,done:{...r.done,[L.id]:r.done[L.id]||t},checks:{...r.checks,[L.id]:Q.score}}]);S.quiet=false;toast(again?'Ripasso completato':f.idx===f.ls.length-1?'Lezione completata! Ora c\'è la verifica del modulo':'Lezione completata! Si è sbloccata la prossima')}
    else{S.quiet=true;draw();S.quiet=false}return}
  if(g==='pc'){const [key,i]=v.split('|');S.prac=S.prac||{};const P=S.prac[key]=S.prac[key]||{};P[i]=!P[i];el.classList.toggle('on',!!P[i]);el.querySelector('span').innerHTML=P[i]?ico('check'):'';return}
  if(g==='tsend'){const k=v,s=eduState(k),T=s.mod.test,key='T:'+k+':'+s.m,Q=(S.chk||{})[key],D=(S.drill||{})[key+':d'],P=(S.prac||{})[key]||{};
    if(!Q||!Q.done){toast('Prima correggi le domande');return}if(T.drill&&(!D||D.i<T.drill.n)){toast('Completa la lettura delle note');return}
    const okL=!T.listen||T.listen.every((b,i)=>((S.lisRes||{})[key+':L'+i]||0)>=b.pass);if(T.listen&&!okL&&!confirm('Alcune prove d\'ascolto non sono ancora superate. Concludere lo stesso?'))return;
    const okQ=Q.pass,okD=!T.drill||D.ok>=Math.ceil(T.drill.n*.8),okP=!T.practical||T.practical.every((c,i)=>P[i]),pass=okQ&&okD&&okP&&okL,r=eduRec(k);
    if(pass)S.les=null;
    await saveItems([{...r,tests:{...r.tests,['m'+s.m]:{pass,date:t,q:Q.score,d:D?D.ok:null}},m:pass?s.m+1:s.m}]);
    if(pass){delete S.chk[key];delete S.drill[key+':d'];delete S.prac[key];draw();scrollTo(0,0);toast(`Modulo ${s.m+1} superato! ${s.C.teacher.name} è fiera di te`.replace('fiera',s.C.teacher.name==='Leo'?'fiero':'fiera'))}
    else toast('Non ancora: '+[!okQ&&'domande sotto il 70%',!okD&&'lettura delle note da migliorare',!okP&&'mancano prove pratiche',!okL&&'prove d\'ascolto sotto la soglia'].filter(Boolean).join(', '));return}
  if(g==='eduagenda'){const k=v,r=eduRec(k),D=GR.edu[k];const old=(r.evIds||[]).map(getItem).filter(Boolean),ids=[],items=[];
    (r.sched||[]).forEach((x,i)=>{let d=t;while(new Date(d+'T12:00:00').getDay()!==Number(x.wd))d=addDays(d,1);const prev=old[i];
      const o={...(prev||{_k:'ev',id:nid()}),title:D.n+' · '+(k==='inglese'?'studio':'lezione'),date:prev&&prev.date<=t&&new Date(prev.date+'T12:00:00').getDay()===Number(x.wd)?prev.date:d,time:x.time,end:minToHM(Math.min(1439,mm(x.time)+D.dur)),cat:'crescita',rep:'weekly'};items.push(o);ids.push(o.id)});
    const del=old.slice((r.sched||[]).length).map(e=>e.id);items.push({...r,evIds:ids});
    if(await saveItems(items,del)){const p2=calPending().filter(e=>ids.some(id=>e.uid==='ev-'+id));p2.length?toast(`${D.n}: appuntamenti in agenda`,()=>calAdd(p2.map(e=>e.uid)),'Al calendario'):toast(`${D.n}: appuntamenti aggiornati`)}return}
}
