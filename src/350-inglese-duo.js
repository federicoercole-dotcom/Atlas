/* ===================== INGLESE STILE DUOLINGO =====================
   Percorso a tappe, sessioni brevi, esercizi misti, errori che tornano in fondo, ripasso dilazionato (Leitner),
   serie di giorni, punti ed obiettivo giornaliero. Tutto sul telefono; i progressi nel record cifrato 'duo'. */
const DUO_INT=[0,1,2,4,8,16,32];
const duoRec=()=>{const r=itemsOf('duo')[0];return {_k:'duo',id:'duo',xp:0,days:{},srs:{},sk:{},goal:20,...(r||{})}};
const duoSkills=()=>(GR.edu.inglese&&GR.edu.inglese.duo&&GR.edu.inglese.duo.skills)||[];
const tokEn=x=>String(x).replace(/[.,!?]/g,'').split(/\s+/).filter(Boolean);
const tokIt=x=>String(x).replace(/[.,!?]/g,'').split(/\s+/).filter(Boolean);
const tnorm=a=>a.map(w=>nrm(w)).join(' ');
const PRON=['io','tu','lui','lei','noi','voi','loro'];
function duoStreak(r){let n=0,d=todayStr();if(!(r.days[d]>0))d=addDays(d,-1);while(r.days[d]>0){n++;d=addDays(d,-1)}return n}
function duoUnlocked(i,r){if(i===0)return true;const prev=duoSkills()[i-1];return (r.sk[prev.id]||0)>=3}
function duoItems(sk){return [...sk.sents.map((x,i)=>({id:sk.id+':s'+i,kind:'s',en:nmF(x[0]),it:nmF(x[1]),sk})),...sk.words.map((x,i)=>({id:sk.id+':w'+i,kind:'w',en:x[0],it:x[1],sk}))]}
function duoDue(r){const t=todayStr(),out=[];duoSkills().forEach((sk,i)=>{if(!duoUnlocked(i,r))return;for(const it of duoItems(sk)){const s=r.srs[it.id];if(s&&s.due<=t)out.push(it)}});return out}
function duoDistract(lang,not,n){const pool=[];for(const sk of duoSkills())for(const x of sk.sents)pool.push(...(lang==='en'?tokEn(nmF(x[0])):tokIt(nmF(x[1]))));const bad=new Set(not.map(w=>nrm(w)));const out=[];for(let k=0;k<200&&out.length<n;k++){const w=pool[Math.floor(Math.random()*pool.length)];if(!bad.has(nrm(w))&&!out.some(o=>nrm(o)===nrm(w)))out.push(w)}return out}
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function duoMake(item,r){const L=GR.edu.inglese.modules[0].lessons.find(l=>l.id===item.sk.lesson),SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(item.kind==='w'){const others=shuffle(duoSkills().flatMap(s=>s.words).filter(w=>w[0]!==item.en)).slice(0,3);return Math.random()<.5?{type:'choice',q:`Come si dice «${item.it}»?`,o:shuffle([item.en,...others.map(o=>o[0])]),ans:item.en,say:item.en,item}:{type:'choice',q:`Che cosa significa «${item.en}»?`,o:shuffle([item.it,...others.map(o=>o[1])]),ans:item.it,say:item.en,item}}
  const seen=r.srs[item.id],roll=Math.random(),types=['tiles_en','tiles_en','tiles_it','listen'];if(SR&&seen)types.push('speak');if(seen&&tokEn(item.en).length<=6)types.push('type');
  const ty=seen?types[Math.floor(roll*types.length)]:(roll<.6?'tiles_en':'tiles_it');
  if(ty==='tiles_en'||ty==='listen'){const tg=tokEn(item.en);return {type:ty,q:ty==='listen'?'Ascolta e componi la frase':'Traduci in inglese',prompt:ty==='listen'?'':item.it,bank:shuffle([...tg,...duoDistract('en',tg,3)]),target:tg,say:item.en,item}}
  if(ty==='tiles_it'){const tg=tokIt(item.it);return {type:ty,q:'Traduci in italiano',prompt:item.en,bank:shuffle([...tg,...duoDistract('it',tg,3)]),target:tg,say:item.en,item}}
  if(ty==='type')return {type:'type',q:'Scrivi in inglese',prompt:item.it,target:tokEn(item.en),say:item.en,item};
  return {type:'speak',q:'Leggi ad alta voce',prompt:item.en,target:tokEn(item.en),say:item.en,item}}
function duoPairs(sk){const w=shuffle(sk.words).slice(0,5);return {type:'pairs',q:'Abbina le coppie',left:shuffle(w.map(x=>x[0])),right:shuffle(w.map(x=>x[1])),map:Object.fromEntries(w.map(x=>[x[0],x[1]])),done:{},item:null}}
function duoGrammar(sk){const L=GR.edu.inglese.modules[0].lessons.find(l=>l.id===sk.lesson);if(!L)return null;const q=L.check[Math.floor(Math.random()*L.check.length)];return q.o?{type:'choice',q:q.q,o:q.o,ans:q.o[q.a],item:null}:{type:'fill',q:q.q,fill:q.fill,item:null}}
function duoSession(skillIdx,review){const r=duoRec(),ex=[];
  if(review){const due=shuffle(duoDue(r)).slice(0,10);if(!due.length)return null;due.forEach(it=>ex.push(duoMake(it,r)))}
  else{const sk=duoSkills()[skillIdx],items=duoItems(sk),fresh=items.filter(it=>!r.srs[it.id]&&it.kind==='s').slice(0,3),known=shuffle(items.filter(it=>r.srs[it.id]||it.kind==='w')).slice(0,4),due=shuffle(duoDue(r).filter(it=>it.sk.id!==sk.id)).slice(0,2);
    [...fresh,...known,...due].forEach(it=>ex.push(duoMake(it,r)));ex.splice(2,0,duoPairs(sk));const g=duoGrammar(sk);if(g)ex.push(g)}
  return {skill:skillIdx,review:!!review,ex:shuffle(ex.slice(1)).length?[ex[0],...shuffle(ex.slice(1))]:ex,i:0,ok:0,ko:0,res:{},fb:null,pick:[],t0:Date.now()}}
function duoCheck(e,pick,text){if(e.type==='tiles_en'||e.type==='listen'){return tnorm(pick)===tnorm(e.target)}
  if(e.type==='tiles_it'){const a=tnorm(pick),t=tnorm(e.target);if(a===t)return true;if(PRON.includes(nrm(e.target[0]))&&a===tnorm(e.target.slice(1)))return true;return false}
  if(e.type==='type')return tnorm(tokEn(text||''))===tnorm(e.target);
  if(e.type==='fill')return fillOk({fill:e.fill},text);
  return false}
/* ---------- viste ---------- */
function duoPathHtml(){const r=duoRec(),sk=duoSkills(),st=duoStreak(r),xt=r.days[todayStr()]||0,due=duoDue(r).length,cur=sk.findIndex((s,i)=>duoUnlocked(i,r)&&(r.sk[s.id]||0)<3);
  const ring=Math.min(1,xt/r.goal);
  return `<section class="panel duo-top rise" style="--i:0"><div class="dstat"><span class="flame${st?' on':''}"><b>${st}</b><em>🔥 ${st===1?'giorno':'giorni'} di fila</em></span>
    <span class="xpring" style="--p:${ring}"><b>${xt}</b><em>XP oggi su ${r.goal}</em></span><span class="xptot"><b>${r.xp}</b><em>XP totali</em></span></div>
    ${due?`<button class="cont" data-g="duorev"><span>${ico('spark')}</span><div><em>Ripasso del giorno</em><b>${due} ${plur(due,'frase o parola','frasi e parole')} da ripassare</b><i>Rinfresca prima che le dimentichi</i></div></button>`:''}</section>
  <div class="dpath">${sk.map((s,i)=>{const n=r.sk[s.id]||0,open=duoUnlocked(i,r),now=i===cur;return `<div class="dnode${open?'':' lock'}${n>=3?' done':''}${now?' now':''}" style="--x:${[0,1,2,1][i%4]}">
      <button ${open?`data-g="duosk" data-v="${i}"`:'disabled'} aria-label="${esc(s.t)}"><span>${n>=3?ico('check'):open?(i+1):ico('lock')}</span><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" style="stroke-dashoffset:${100-Math.min(3,n)/3*100}"/></svg></button>
      <b>${esc(s.t)}</b>${now?`<em>${n?'Livello '+(n+1)+' di 3':'Inizia qui'}</em>`:''}</div>`}).join('')}</div>
  <p class="note" style="text-align:center">Ogni tappa si completa con 3 sessioni da 5 minuti. La teoria è nelle lezioni con Emma.</p>`}
function duoSkillSheet(i){const r=duoRec(),s=duoSkills()[i],n=r.sk[s.id]||0,L=GR.edu.inglese.modules[0].lessons.find(l=>l.id===s.lesson);
  return `<section class="panel duo-sk"><div class="tbub in"><span class="tav big">E</span><div><em>Emma</em><p>Tappa ${i+1}: <b>${esc(s.t)}</b>. ${n>=3?'Completata: puoi rifarla quando vuoi per tenerla fresca.':`Livello ${n+1} di 3. Ogni sessione dura circa 5 minuti.`}</p></div></div>
   <div class="btns"><button class="btn pri" data-g="duostart" data-v="${i}">Inizia la sessione</button>${L?`<button class="btn" data-g="lesopen" data-v="inglese|${L.id}">Teoria: ${esc(L.t)}</button>`:''}<button class="btn" data-g="duoskclose">Chiudi</button></div></section>`}
function duoExHtml(){const D=S.duo,e=D.ex[D.i],n=D.ex.length,fb=D.fb;let body='';
  const spk=e.say&&e.type!=='speak'?`<button class="spk" data-g="en" data-v="${esc(e.say)}" aria-label="Ascolta">${ico('vol')}</button>`:'';
  if(e.type==='tiles_en'||e.type==='tiles_it'||e.type==='listen'){const used=new Set(D.pick.map(p=>p.i));
    body=`${e.type==='listen'?`<button class="bigspk" data-g="en" data-v="${esc(e.say)}">${ico('vol')}<b>Ascolta</b></button>`:`<div class="dprompt">${e.type==='tiles_it'?spk:''}<b${e.type==='tiles_it'?' lang="en"':''}>${esc(e.prompt)}</b></div>`}
     <div class="dans">${D.pick.map((p,j)=>`<button class="tile" data-g="dun" data-v="${j}"${fb?' disabled':''}>${esc(e.bank[p.i])}</button>`).join('')||'<span class="dph">Tocca le parole qui sotto</span>'}</div>
     <div class="dbank">${e.bank.map((w,i)=>`<button class="tile${used.has(i)?' used':''}" data-g="dpick" data-v="${i}"${used.has(i)||fb?' disabled':''}>${esc(w)}</button>`).join('')}</div>`}
  else if(e.type==='choice')body=`<div class="dprompt">${spk}<b>${mdl(e.q)}</b></div><div class="qo">${e.o.map(o=>`<button class="${D.sel===o?'on':''}${fb?(o===e.ans?' ok':D.sel===o?' ko':''):''}" data-g="dsel" data-v="${esc(o)}"${fb?' disabled':''}>${esc(o)}</button>`).join('')}</div>`;
  else if(e.type==='type'||e.type==='fill')body=`<div class="dprompt">${e.type==='fill'?'':spk}<b>${mdl(e.type==='fill'?e.q:e.prompt)}</b></div><input class="qf dtype" id="dtype" autocomplete="off" autocapitalize="off" spellcheck="false" ${fb?'disabled':''} value="${esc(D.text||'')}" placeholder="${e.type==='fill'?'Scrivi la risposta':'Scrivi in inglese'}">`;
  else if(e.type==='speak')body=`<div class="dprompt"><button class="spk" data-g="en" data-v="${esc(e.say)}">${ico('vol')}</button><b lang="en">${esc(e.prompt)}</b></div><button class="bigspk mic${D.rec?' on':''}" data-g="dspeak">${ico('mic')}<b>${D.rec?'Ti ascolto…':'Tocca e leggi'}</b></button>${D.heard?`<p class="note">Ho sentito: «${esc(D.heard)}»</p>`:''}<button class="lnk" data-g="dskip">Non posso parlare ora</button>`;
  else if(e.type==='pairs'){body=`<div class="dpairs"><div>${e.left.map(w=>`<button class="tile${e.done[w]?' used':''}${D.pl===w?' on':''}" data-g="dpl" data-v="${esc(w)}"${e.done[w]?' disabled':''}>${esc(w)}</button>`).join('')}</div><div>${e.right.map(w=>`<button class="tile${Object.values(e.done).includes(w)?' used':''}" data-g="dpr" data-v="${esc(w)}"${Object.values(e.done).includes(w)?' disabled':''}>${esc(w)}</button>`).join('')}</div></div>`}
  const canCheck=e.type==='pairs'?false:true;
  return `<div class="duo-run"><div class="dtop"><button class="ib" data-g="duoquit" aria-label="Esci">×</button><div class="dprog"><i style="width:${Math.round(D.i/n*100)}%"></i></div><span class="dko">${D.ko?'✗ '+D.ko:''}</span></div>
   <h2 class="dq">${esc(e.type==='choice'||e.type==='fill'?(e.item?'Scegli la risposta':'Grammatica'):e.q)}</h2>${body}
   ${fb?`<div class="dfb ${fb.ok?'ok':'ko'}"><b>${fb.ok?['Ottimo!','Perfetto!','Esatto!','Bravo!'][D.i%4]:'Non proprio'}</b>${fb.ok?'':`<span>Risposta giusta: ${esc(fb.sol)}</span>`}<button class="btn pri" data-g="dnext">Continua</button></div>`:canCheck?`<button class="save dchk" data-g="dcheck">Controlla</button>`:''}</div>`}
function duoEndHtml(){const D=S.duo,r=duoRec(),acc=Math.round(D.ok/Math.max(1,D.ok+D.ko)*100);
  return `<div class="duo-end"><div class="dendc"><b>${D.xp} XP</b><span>Sessione completata</span></div><div class="dstat"><span><b>${acc}%</b><em>precisione</em></span><span class="flame on">🔥 <b>${duoStreak(r)}</b><em>giorni di fila</em></span><span><b>${Math.round((Date.now()-D.t0)/60000)||1}′</b><em>minuti</em></span></div>
   <div class="tbub"><span class="tav big">E</span><div><em>Emma</em><p>${acc===100?'Perfect! Nessun errore.':acc>=80?'Great job! Gli errori li rivedremo nei prossimi giorni.':'Good effort. Le frasi sbagliate torneranno presto nel ripasso: è così che si impara.'}${(r.days[todayStr()]||0)>=r.goal?' Obiettivo di oggi raggiunto.':''}</p></div></div>
   <button class="save" data-g="duodone">Continua</button></div>`}
/* ---------- azioni ---------- */
async function duoAct(g,v,el){const D=S.duo;
  if(g==='duosk'){S.duoSk=Number(v);draw();return}
  if(g==='duoskclose'){S.duoSk=null;draw();return}
  if(g==='duostart'||g==='duorev'){const s=duoSession(Number(v),g==='duorev');if(!s){toast('Niente da ripassare oggi');return}S.duo=s;S.duoSk=null;draw();scrollTo(0,0);return}
  if(g==='duoquit'){if(confirm('Uscire dalla sessione? I progressi di questa sessione non vengono salvati.')){S.duo=null;draw()}return}
  if(!D)return;const e=D.ex[D.i];
  if(g==='dpick'){D.pick.push({i:Number(v)});draw();return}
  if(g==='dun'){D.pick.splice(Number(v),1);draw();return}
  if(g==='dsel'){D.sel=v;draw();return}
  if(g==='dpl'){D.pl=v;draw();return}
  if(g==='dpr'){if(!D.pl)return;if(e.map[D.pl]===v){e.done[D.pl]=v;D.pl=null;if(Object.keys(e.done).length===e.left.length){D.ok++;D.i++;D.fb=null}}else{D.ko++;D.pl=null;toast('Non è la coppia giusta')}draw();if(D.i>=D.ex.length)duoFinish();return}
  if(g==='dspeak'){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){duoAct('dskip');return}const rc=new SR();rc.lang='en-US';rc.interimResults=false;D.rec=true;draw();
    rc.onresult=ev=>{const heard=ev.results[0][0].transcript;D.heard=heard;const a=tokEn(heard).map(nrm),t=e.target.map(nrm),hit=t.filter(w=>a.includes(w)).length;const ok=hit/t.length>=0.7;D.rec=false;duoGrade(ok,e.prompt)};
    rc.onerror=()=>{D.rec=false;toast('Non ti ho sentito: riprova o salta');draw()};rc.onend=()=>{if(D.rec){D.rec=false;draw()}};try{rc.start()}catch(err){D.rec=false;draw()}return}
  if(g==='dskip'){D.ex.splice(D.i,1,duoMake({...e.item},duoRec()));if(D.ex[D.i].type==='speak')D.ex[D.i]={...D.ex[D.i],type:'tiles_en',q:'Traduci in inglese',prompt:e.item.it,bank:shuffle([...e.target,...duoDistract('en',e.target,3)])};draw();return}
  if(g==='dcheck'){if(D.fb)return;let ok=false,sol='';
    if(['tiles_en','listen','tiles_it'].includes(e.type)){if(!D.pick.length){toast('Componi la frase');return}ok=duoCheck(e,D.pick.map(p=>e.bank[p.i]));sol=e.target.join(' ')}
    else if(e.type==='choice'){if(!D.sel){toast('Scegli una risposta');return}ok=D.sel===e.ans;sol=e.ans}
    else if(e.type==='type'||e.type==='fill'){D.text=document.getElementById('dtype')?.value||'';if(!D.text.trim()){toast('Scrivi la risposta');return}ok=duoCheck(e,null,D.text);sol=e.type==='fill'?e.fill.split('|')[0]:e.target.join(' ')}
    duoGrade(ok,sol);return}
  if(g==='dnext'){if(!D.fb.ok)D.ex.push({...D.ex[D.i],retry:true});D.i++;D.fb=null;D.pick=[];D.sel=null;D.text='';D.heard='';if(D.i>=D.ex.length){duoFinish();return}draw();if(D.ex[D.i].type==='listen')setTimeout(()=>speakEn(D.ex[D.i].say),250);return}
  if(g==='duodone'){S.duo=null;draw();scrollTo(0,0);return}}
function duoGrade(ok,sol){const D=S.duo,e=D.ex[D.i];D.fb={ok,sol};if(ok){D.ok++;click(true)}else D.ko++;
  if(e.item&&!e.retry){const id=e.item.id;D.res[id]=D.res[id]===false?false:ok}else if(e.item&&!ok)D.res[e.item.id]=false;
  if(e.say&&ok)setTimeout(()=>speakEn(e.say),150);draw()}
async function duoFinish(){const D=S.duo,r=duoRec(),t=todayStr(),srs={...r.srs};
  for(const [id,ok] of Object.entries(D.res)){const s=srs[id]||{b:0};const b=ok?Math.min(DUO_INT.length-1,(s.b||0)+1):1;srs[id]={b,due:addDays(t,DUO_INT[b]||1)}}
  const xp=10+(D.ko?0:5);D.xp=xp;const sk={...r.sk};if(!D.review){const id=duoSkills()[D.skill].id;sk[id]=(sk[id]||0)+1}
  S.duoEnd=true;S.quiet=true;await saveItems([{...r,xp:(r.xp||0)+xp,days:{...r.days,[t]:(r.days[t]||0)+xp},srs,sk}]);S.quiet=false;scrollTo(0,0)}

