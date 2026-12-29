/* ===================== CRESCITA: coach fitness e studio =====================
   Tutto sul telefono, nessuna IA esterna: programmi scritti in growth.js, progressione con regole.
   Record cifrati: fitp (profilo coach), wlog (allenamenti), body (peso e misure), daylog (passi, sonno),
   edu (stato di ogni materia). */
const GR=window.GROWTH||{fit:null};GR.edu=window.COURSES||{};const CHORDS=GR.edu.CHORDS||{};
const EDU_KEYS=['piano','chitarra','inglese'].filter(k=>GR.edu[k]);
const WDN=['dom','lun','mar','mer','gio','ven','sab'];
const fitP=()=>itemsOf('fitp')[0]||null;
const wlogs=()=>itemsOf('wlog').sort((a,b)=>a.date.localeCompare(b.date)||(a.ts||0)-(b.ts||0));
const bodyLogs=()=>itemsOf('body').sort((a,b)=>a.date.localeCompare(b.date));
const dayLog=d=>itemsOf('daylog').find(x=>x.date===d)||null;
const weekStartOf=d=>{const wd=(new Date(d+'T12:00:00').getDay()+6)%7;return addDays(d,-wd)};
const isoOf=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const minToHM=m=>pad(Math.floor(m/60))+':'+pad(m%60);
/* ---------- coach: anamnesi e programma su misura ----------
   Come un personal trainer: anamnesi → test iniziali → cicli di 4 settimane (la quarta di scarico) →
   fatica percepita dopo ogni seduta → si sale, si tiene o si scende → ritest a fine ciclo.
   Gli esercizi sono filtrati in base a dolori e attrezzi; la prontezza dell'Apple Watch alleggerisce le giornate no. */
const FX=()=>GR.fit||{};
const exById=id=>(FX().EX||[]).find(e=>e.id===id)||null;
const anaOf=p=>(p&&p.ana)||null;
const fitPlace=p=>(anaOf(p)&&anaOf(p).place)||(p&&p.place)||'casa';
const fitFreq=p=>Math.min(4,Math.max(2,Number((anaOf(p)||{}).freq)||(p&&p.target)||3));
const fitDur=p=>Number((anaOf(p)||{}).dur)||(p&&p.dur)||60;
const fitGoal=p=>(FX().GOALS||{})[(anaOf(p)||{}).goal]?(anaOf(p).goal):'salute';
const parqYes=p=>!!(anaOf(p)&&(anaOf(p).parq||[]).some(Boolean));
const ageOf=a=>a&&a.by?new Date().getFullYear()-Number(a.by):null;
function ladder(p,pat,place){const a=anaOf(p)||{},pains=a.pains||[],eq=a.equip||[],pl=place||fitPlace(p);
  const l=(FX().EX||[]).filter(e=>e.pat===pat&&e.pl===pl&&!e.avoid.some(x=>pains.includes(x))&&(!e.eq||pl!=='casa'||eq.includes(e.eq)));
  return l.map((e,i)=>({e,i})).sort((x,y)=>x.e.lv-y.e.lv||x.i-y.i).map(x=>x.e)}
/* livello di partenza per ogni schema, dai test e dall'esperienza */
function testLevels(t,a){const push=t&&t.push!=null?t.push:null,sq=t&&t.squat!=null?t.squat:null,pl=t&&t.plank!=null?t.plank:null,exp=(a&&a.exp)||'mai';
  const L={};L.spinta=push==null?1:push<1?0:push<4?1:push<10?2:push<20?3:4;
  L.squat=sq==null?1:sq<15?0:sq<30?1:sq<40?2:3;
  L.core=pl==null?1:pl<20?0:pl<45?1:pl<90?2:3;L.core2=pl==null?1:pl<20?0:pl<60?1:2;
  L.tirata=Math.min(3,(exp==='regolare'?2:exp==='mai'?0:1)+(push!=null&&push>=10?1:0));
  L.cerniera=sq==null?1:sq<15?0:sq<30?1:2;L.spalle=push!=null&&push>=10?1:0;return L}
function pickAt(lad,lv){let best=lad[0]||null;for(const e of lad)if(e.lv<=lv)best=e;return best}
/* esercizio attuale di uno schema: quello salvato se ancora adatto, altrimenti il più vicino al livello */
function curEx(p,pat,place){const pl=place||fitPlace(p),lad=ladder(p,pat,pl),st=(((p.prog||{})[pl])||{})[pat]||{},cur=lad.find(e=>e.id===st.id);
  if(cur)return {e:cur,load:st.load??null,idx:lad.indexOf(cur),lad};
  const tl=testLevels((p.tests||[]).slice(-1)[0],anaOf(p)),e=pickAt(lad,pl==='casa'?tl[pat]??0:0);return {e,load:null,idx:Math.max(0,lad.indexOf(e)),lad}}
function fitCycle(p){const c=p.cyc||{n:1,start:p.start||todayStr()},days=Math.max(0,-daysTo(c.start)),week=Math.floor(days/7)+1;
  return {n:c.n,start:c.start,week,w:Math.min(week,4),over:week>4,deload:week===4}}
function fitSplit(p){return (FX().SPLITS||{})[fitFreq(p)]||(FX().SPLITS||{})[3]}
function fitNextLetter(){const p=fitP();if(!p)return 'A';const sp=fitSplit(p),c=fitCycle(p),l=wlogs().filter(x=>(x.cyc||1)===c.n&&sp.order.includes(x.s));
  if(!l.length)return sp.order[0];const done=l.length%sp.order.length;return sp.order[done]}
const nEx=d=>d<=30?3:d<=45?4:5;
/* la seduta di oggi: esercizi, serie, recupero, condizionamento */
function fitSession(p,letter,opt){opt=opt||{};const a=anaOf(p)||{},sp=fitSplit(p),c=fitCycle(p),G=FX().GOALS[fitGoal(p)],pl=fitPlace(p),dur=fitDur(p),light=!!opt.light,parq=parqYes(p);
  const pats=[...new Set(sp.s[letter]||sp.s[sp.order[0]])].slice(0,nEx(dur));
  const base=(a.exp==='mai'||a.exp==='passato')&&c.n===1,setsW=base?[2,3,3,2]:[3,3,4,2];
  let sets=setsW[c.w-1];if(parq)sets=Math.min(sets,2);if(light)sets=Math.max(1,sets-1);
  const ex=pats.map((pat,i)=>{const ce=curEx(p,pat,pl),e=ce.e;let s=sets;if(s===4&&i>1)s=3;
    return {pat,id:e.id,n:e.n,cue:e.cue,r:e.r,time:!!e.time,uni:!!e.uni,isLoad:!!e.load,load:ce.load,sets:s,pos:ce.idx+1,of:ce.lad.length}});
  const kneeOk=!(a.pains||[]).some(x=>x==='ginocchia'||x==='anche');
  const ck=light?'leggero':pl==='palestra'?'palestra':(!kneeOk||a.exp==='mai'||parq)?'basso':'medio';
  const cmin=light?20:Math.min(15,Math.round(({30:5,45:8,60:10}[dur]||10)*G.cond));
  const rpe=parq?6:light?6:c.deload?6:[7,7,8][c.w-1]||7;
  return {letter,name:FX().SES_N[letter]||'Seduta',ex,sets,rest:G.rest+(pl==='palestra'?30:0),cond:{...FX().COND[ck],min:cmin},rpe,deload:c.deload,light,cyc:c}}
function fitWeekDone(d){const ws=weekStartOf(d||todayStr());return wlogs().filter(x=>x.date>=ws&&x.date<=addDays(ws,6)).length}
function fitPlannedThisWeek(){const t=todayStr(),ws=weekStartOf(t),out=[];for(let i=0;i<7;i++){const d=addDays(ws,i);if(d<t)continue;for(const e of dayEvents(d))if(/^Allenamento/i.test(e.title))out.push({d,e})}return out}
/* momenti liberi nei giorni che hai indicato, mai due giorni di fila */
function fitSuggestSlots(n){const t=todayStr(),p=fitP(),dur=p?fitDur(p):60,a=anaOf(p)||{},okDays=(a.days&&a.days.length)?a.days.map(Number):null,pref=a.time?[a.time,'19:00','18:30','20:00','07:00']:['19:00','18:30','20:00','07:00','13:00'],now=nowHM(),out=[];
  const taken=new Set([...wlogs().map(x=>x.date),...fitPlannedThisWeek().map(x=>x.d)]);
  for(let i=0;i<8&&out.length<n;i++){const d=addDays(t,i),wd=new Date(d+'T12:00:00').getDay();if(okDays&&!okDays.includes(wd))continue;
    if(taken.has(d)||taken.has(addDays(d,-1))||taken.has(addDays(d,1))||out.some(o=>Math.abs(daysTo(o.d)-daysTo(d))<2))continue;
    const ev=dayEvents(d).filter(e=>e.time);for(const s of [...new Set(pref)]){if(i===0&&s<=now)continue;const a0=mm(s),b=a0+dur;if(ev.some(e=>mm(e.time)<b&&mm(evEnd(e))>a0))continue;out.push({d,time:s});break}}
  return out}
/* ---------- prontezza: battito a riposo, HRV e sonno rispetto ai tuoi valori di base ---------- */
function hkSeries(field,days,upto){const t=upto||todayStr(),from=addDays(t,-(days||30));return itemsOf('daylog').filter(x=>x[field]!=null&&x.date>from&&x.date<=t).sort((a,b)=>a.date.localeCompare(b.date))}
function median(a){if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2}
function hkBase(field){const t=todayStr(),l=hkSeries(field,31,addDays(t,-1)).map(x=>x[field]);return l.length>=5?median(l):null}
function readiness(){const t=todayStr(),d=dayLog(t);if(!d)return null;let sc=0,n=0;const why=[];
  const hb=hkBase('hrv'),rb=hkBase('rhr');
  if(d.hrv!=null&&hb){n++;const r=(d.hrv-hb)/hb;if(r<=-0.2){sc-=2;why.push(`HRV ${Math.round(d.hrv)} ms, sotto la tua media (${Math.round(hb)})`)}else if(r<=-0.1){sc-=1;why.push(`HRV un po' sotto la media`)}else if(r>=0.05){sc+=1;why.push('HRV buona')}}
  if(d.rhr!=null&&rb){n++;const r=d.rhr-rb;if(r>=7){sc-=2;why.push(`battito a riposo ${Math.round(d.rhr)}, ${Math.round(r)} sopra il solito`)}else if(r>=4){sc-=1;why.push('battito a riposo un po\' alto')}else if(r<=-2){sc+=1;why.push('battito a riposo basso')}}
  if(d.sleep!=null){n++;if(d.sleep<5.5){sc-=2;why.push(`hai dormito ${fmt1(d.sleep)} ore`)}else if(d.sleep<6.5){sc-=1;why.push(`sonno corto (${fmt1(d.sleep)} ore)`)}else if(d.sleep>=7.5){sc+=1;why.push('hai dormito bene')}}
  if(!n)return null;const lvl=sc<=-3?'low':sc<=-1?'mid':'ok';
  return {lvl,sc,why,label:lvl==='low'?'Recupero basso':lvl==='mid'?'Recupero medio':'Pronto',tip:lvl==='low'?'Oggi seduta leggera o una camminata: il corpo sta ancora recuperando.':lvl==='mid'?'Allenati, ma senza cercare il massimo: fermati a fatica 7.':'Giornata buona per spingere sugli esercizi.'}}
const fmt1=x=>(Math.round(x*10)/10).toLocaleString('it-IT');
/* ---------- alimentazione: stime indicative e abitudini ---------- */
function nutTargets(p){const a=anaOf(p);if(!a||!a.h)return null;const lb=bodyLogs().filter(x=>x.weight).pop(),w=(lb&&lb.weight)||a.w,h=a.h/100,age=ageOf(a);if(!w||!h||!age)return null;
  const bmr=10*w+6.25*a.h-5*age+(a.sex==='f'?-161:5),bmi=w/(h*h);
  let f={seduto:1.2,piedi:1.35,fisico:1.5}[a.job]||1.25;f+=Math.min(0.12,fitFreq(p)*fitDur(p)/60*0.025);
  const st=avgLast('steps',14);if(st!=null)f+=Math.max(0,Math.min(0.15,(st-5000)/2500*0.04));
  const tdee=bmr*f,g=fitGoal(p);let k=g==='grasso'?0.8:g==='forza'?(bmi>=28?0.9:1.05):(bmi>=27?0.9:1);
  const adj=(p.nut&&p.nut.adj)||0,mid=Math.max(bmr,tdee*k+adj),r50=x=>Math.round(x/50)*50;
  const ref=bmi>27?27*h*h:w,pr=[Math.round(ref*1.6/5)*5,Math.round(ref*2.0/5)*5],meals=Number(a.meals)||3;
  return {bmr:Math.round(bmr),tdee:Math.round(tdee),kcal:[Math.max(Math.ceil(bmr/50)*50,r50(mid*0.95)),Math.max(Math.ceil(bmr/50)*50+100,r50(mid*1.05))],prot:pr,palms:Math.max(1,Math.round(pr[0]/meals/25)),water:Math.min(3.5,Math.max(2,Math.round(w*0.033*10)/10)),bmi,w,goal:g,adj}}
function nutState(p){const H=(GR.food||{}).HABITS||[],n=p.nut||{h:0,from:p.start||todayStr()},i=Math.min(n.h||0,H.length-1),t=todayStr(),last14=[...Array(14)].map((_,k)=>addDays(t,-13+k));
  const marks=last14.map(d=>{const x=dayLog(d);return x&&x.habi===i?x.hab:null}),yes=marks.filter(x=>x===true).length,since=-daysTo(n.from||t);
  return {H,i,cur:H[i],from:n.from,marks,yes,today:marks[13],ready:since>=13&&yes>=10&&i<H.length-1,done:i>=H.length-1&&yes>=10}}
/* ---------- note del coach (regole) ---------- */
function stepsGoal(){const l=itemsOf('daylog').filter(x=>x.steps).sort((a,b)=>a.date.localeCompare(b.date));if(!l.length)return 6000;
  const first=l.slice(0,7),base=Math.round(first.reduce((s,x)=>s+x.steps,0)/first.length/500)*500,weeks=Math.floor(-daysTo(l[0].date)/14);return Math.min(10000,Math.max(5000,base+1000*weeks))}
function avgLast(field,days){const t=todayStr(),l=itemsOf('daylog').filter(x=>x[field]!=null&&x.date>addDays(t,-days)&&x.date<=t);return l.length?l.reduce((s,x)=>s+x[field],0)/l.length:null}
function weightTrend(){const b=bodyLogs().filter(x=>x.weight);if(b.length<2)return null;const last=b[b.length-1],ref=b.filter(x=>x.date<=addDays(last.date,-6)).pop();if(!ref)return null;
  const wk=Math.max(1,-daysTo(ref.date)+daysTo(last.date))/7;return {per:(last.weight-ref.weight)/wk,last:last.weight,from:ref.weight,since:ref.date}}
function cycleStats(p,n){const l=wlogs().filter(x=>(x.cyc||1)===n),rp=l.filter(x=>x.rpe).map(x=>x.rpe);return {done:l.length,target:fitFreq(p)*4,rpe:rp.length?rp.reduce((a,b)=>a+b,0)/rp.length:null}}
function coachNotes(){const p=fitP();if(!p||!anaOf(p))return [];const out=[],t=todayStr(),wd=(new Date(t+'T12:00:00').getDay()+6)%7,done=fitWeekDone(),plan=fitPlannedThisWeek().length,tg=fitFreq(p),c=fitCycle(p),g=fitGoal(p);
  if(parqYes(p))out.push(['warn','Prima il parere del medico',FX().PARQ_YES]);
  if(c.over)out.push(['warn','Ciclo finito: ripeti i test',`Sono passate ${c.week-1} settimane. In Progressi rifai i 4 test: il coach confronta i risultati e prepara il ciclo ${c.n+1}.`]);
  else if(c.deload)out.push(['info','Settimana di scarico','Meno serie e fatica 6 su 10: non è una settimana persa, è quella in cui il corpo assorbe il lavoro fatto. A fine settimana i test.']);
  const lastL=wlogs().slice(-2);if(lastL.length===2&&lastL.every(x=>x.rpe>=9))out.push(['warn','Le ultime sedute erano al limite','Fatica 9-10 per due volte: la prossima tieni lo stesso livello e recupera bene tra le serie.']);
  const pn=wlogs().filter(x=>x.pain&&x.pain.length&&-daysTo(x.date)<=14).pop();if(pn)out.push(['warn','Hai segnalato dolore',`Su ${pn.pain.map(k=>FX().PAT_N[k]||k).join(', ')} ho abbassato di un livello. Se il dolore torna, aggiungilo nelle limitazioni (Progressi, Modifica anamnesi) e parlane con un fisioterapista.`]);
  if(done>=tg)out.push(['ok','Settimana completata',`${done} ${plur(done,'allenamento','allenamenti')} su ${tg}: ottimo lavoro. Recupera bene.`]);
  else if(wd>=3&&done+plan<tg)out.push(['warn','Sei indietro con gli allenamenti',`${done} su ${tg} e mancano ${7-wd} ${plur(7-wd,'giorno','giorni')}: pianificane ${tg-done-plan} qui sotto.`]);
  const rd=readiness();if(rd&&rd.lvl!=='ok')out.push([rd.lvl==='low'?'warn':'info',rd.label,`${cap(rd.why.join(', '))}. ${rd.tip}`]);
  const w=weightTrend();if(w){const lim=-0.01*w.last;
    if(g==='grasso'&&w.per>-0.15&&-daysTo(w.since)>=13)out.push(['warn','Il peso è fermo',`Da ${shortDate(w.since)} ${w.per>=0?'+':''}${fmt1(w.per)} kg a settimana. In Nutrizione puoi aggiornare la stima delle calorie.`]);
    else if(w.per<lim)out.push(['info','Stai scendendo molto in fretta',`${fmt1(w.per)} kg a settimana, oltre l'1% del peso: rischi di perdere muscolo. Mangia le proteine indicate e non saltare i pasti.`]);
    else if(g==='grasso'&&w.per<=-0.15)out.push(['ok','Peso in discesa al ritmo giusto',`${fmt1(w.per)} kg a settimana: è il ritmo sostenibile.`])}
  const st=avgLast('steps',7),sg=stepsGoal();if(st!==null&&st<sg*0.85)out.push(['info','Passi sotto l\'obiettivo',`Media ${Math.round(st).toLocaleString('it-IT')} al giorno, obiettivo ${sg.toLocaleString('it-IT')}. Una camminata di 15 minuti dopo pranzo vale circa 1.500 passi.`,'salute']);
  const sl=avgLast('sleep',7);if(sl!==null&&sl<7)out.push(['info','Dormi poco',`Media ${fmt1(sl)} ore: sotto le 7 il recupero e la fame peggiorano. Prova ad andare a letto 30 minuti prima.`,'salute']);
  const lb=bodyLogs().filter(x=>x.weight).pop();if(!lb||-daysTo(lb.date)>=7)out.push(['info','Check-in settimanale','In Progressi: peso al mattino a digiuno e vita all\'ombelico. Bastano 30 secondi.','check']);
  return out}
/* ---------- briefing e risposte ---------- */
Object.assign(AREA_SAY,{
 coach(){const p=fitP();if(!p||!anaOf(p))return 'Facciamo l\'anamnesi: qualche domanda e il coach costruisce il programma su di te.';if(S.wk||S.ana||S.retest)return '';const d=fitWeekDone(),tg=fitFreq(p),c=fitCycle(p),n=coachNotes().filter(x=>x[0]!=='ok')[0];
  return `Ciclo ${c.n}, settimana ${Math.min(c.week,4)}: ${d} ${plur(d,'allenamento','allenamenti')} su ${tg}. Prossima: ${FX().SES_N[fitNextLetter()]}.${n?' '+n[1]+'.':''}`},
 salute(){const rd=readiness(),st=avgLast('steps',7);if(!rd&&st==null)return 'Collega l\'Apple Watch con il comando «Atlas Salute», oppure inserisci i valori a mano.';return [rd?rd.label+'. '+rd.tip:'',st!=null?`Media passi ${Math.round(st).toLocaleString('it-IT')}.`:''].filter(Boolean).join(' ')},
 pianoforte(){return S.les?'':GR.edu.piano?eduSay('piano'):''},chitarra(){return S.les?'':GR.edu.chitarra?eduSay('chitarra'):''},inglese(){if(S.les||S.duo)return '';if(GR.edu.inglese&&(S.engTab||'duo')==='duo'){const r=duoRec(),st=duoStreak(r),xt=r.days[todayStr()]||0,due=duoDue(r).length;return `${st?st+' '+plur(st,'giorno','giorni')+' di fila. ':''}Oggi ${xt} XP su ${r.goal}.${due?' '+due+' da ripassare.':''}`}return GR.edu.inglese?eduSay('inglese'):''}});
function growthLine(){const p=fitP(),t=todayStr(),bits=[];
  if(p){const tw=dayEvents(t).find(e=>/^Allenamento/i.test(e.title));if(tw)bits.push('allenamento'+(tw.time?' alle '+tw.time:''))}
  for(const k of EDU_KEYS){const e=dayEvents(t).find(e=>e.title.startsWith(GR.edu[k].n));if(e)bits.push(GR.edu[k].n.toLowerCase()+(e.time?' alle '+e.time:''))}
  return bits.length?`Per la crescita oggi: ${bits.join(', ')}.`:''}
