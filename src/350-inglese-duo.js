/* ===================== INGLESE STILE DUOLINGO =====================
   Percorso a tappe, sessioni brevi, esercizi misti, errori che tornano in fondo, ripasso dilazionato (Leitner),
   serie di giorni, punti ed obiettivo giornaliero. Tutto sul telefono; i progressi nel record cifrato 'duo'. */
const DUO_INT=[0,1,2,4,8,16,32];
const duoRec=()=>{const r=itemsOf('duo')[0];return {_k:'duo',id:'duo',xp:0,days:{},srs:{},sk:{},seen:{},goal:20,...(r||{})}};
const duoSkills=()=>(GR.edu.inglese&&GR.edu.inglese.duo&&GR.edu.inglese.duo.skills)||[];
const tokEn=x=>String(x).replace(/[.,!?]/g,'').split(/\s+/).filter(Boolean);
const tokIt=x=>String(x).replace(/[.,!?]/g,'').split(/\s+/).filter(Boolean);
/* forme contratte e piene valgono uguale: don't = do not, I'm = I am, it's = it is… */
const CONTR={"don't":'do not',"doesn't":'does not',"isn't":'is not',"aren't":'are not',"i'm":'i am',"you're":'you are',"he's":'he is',"she's":'she is',"it's":'it is',"we're":'we are',"they're":'they are',"can't":'cannot',"what's":'what is',"that's":'that is'};
const tnorm=a=>a.map(w=>{const k=String(w).toLowerCase().replace(/[’`]/g,"'");return CONTR[k]||nrm(w)}).join(' ');
/* sicurezza: su iPhone il riconoscimento vocale nelle app aggiunte alla Home può bloccarsi senza mai rispondere */
const duoSR=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;return SR&&navigator.standalone!==true?SR:null};
const PRON=['io','tu','lui','lei','noi','voi','loro'];
function duoStreak(r){let n=0,d=todayStr();if(!(r.days[d]>0))d=addDays(d,-1);while(r.days[d]>0){n++;d=addDays(d,-1)}return n}
function duoUnlocked(i,r){if(i===0)return true;const prev=duoSkills()[i-1];return (r.sk[prev.id]||0)>=3}
function duoItems(sk){return [...sk.sents.map((x,i)=>({id:sk.id+':s'+i,kind:'s',en:nmF(x[0]),it:nmF(x[1]),alt:(x[2]||[]).map(nmF),sk})),...sk.words.map((x,i)=>({id:sk.id+':w'+i,kind:'w',en:x[0],it:x[1],sk}))]}
function duoDue(r){const t=todayStr(),out=[];duoSkills().forEach((sk,i)=>{if(!duoUnlocked(i,r))return;for(const it of duoItems(sk)){const s=r.srs[it.id];if(s&&s.due<=t)out.push(it)}});return out}
function duoDistract(lang,not,n){const pool=[];for(const sk of duoSkills())for(const x of sk.sents)pool.push(...(lang==='en'?tokEn(nmF(x[0])):tokIt(nmF(x[1]))));const bad=new Set(not.map(w=>nrm(w)));const out=[];for(let k=0;k<200&&out.length<n;k++){const w=pool[Math.floor(Math.random()*pool.length)];if(!bad.has(nrm(w))&&!out.some(o=>nrm(o)===nrm(w)))out.push(w)}return out}
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* V14 · livelli veri: 1 riconoscere (capire l'inglese), 2 produrre con aiuto (comporre, ascoltare), 3 produrre libero (scrivere, parlare).
   Dentro una tappa le frasi non si ripetono finché non le hai viste tutte (r.seen). */
const DUO_LV=[{s:6,w:3},{s:6,w:2},{s:6,w:2}];
function duoMake(item,r,lv){const SR=duoSR(),L=lv===undefined?(r.srs[item.id]?1:0):lv,pick=a=>a[Math.floor(Math.random()*a.length)];
  if(item.kind==='w'){const others=shuffle(duoSkills().flatMap(s=>s.words).filter(w=>w[0]!==item.en&&w[1]!==item.it)).slice(0,3);
    return L===0?{type:'choice',q:`Che cosa significa «${item.en}»?`,o:shuffle([item.it,...others.map(o=>o[1])]),ans:item.it,say:item.en,item}
      :L===2&&tokEn(item.en).length<=3?{type:'type',q:'Scrivi in inglese',prompt:item.it,target:tokEn(item.en),say:item.en,item}
      :{type:'choice',q:`Come si dice «${item.it}»?`,o:shuffle([item.en,...others.map(o=>o[0])]),ans:item.en,say:item.en,item}}
  let ty;
  if(L===0)ty=pick(['tiles_it','tiles_it','mean']);
  else if(L===1)ty=pick(['tiles_en','tiles_en','listen']);
  else{const t=['listen'];if(tokEn(item.en).length<=8)t.push('type','type');if(SR)t.push('speak');if(t.length<2)t.push('tiles_en');ty=pick(t)}
  if(ty==='mean'){const others=shuffle(duoItems(item.sk).filter(x=>x.kind==='s'&&x.id!==item.id)).slice(0,3).map(x=>x.it);
    return {type:'choice',q:`Che cosa significa «${item.en}»?`,o:shuffle([item.it,...others]),ans:item.it,say:item.en,item}}
  if(ty==='tiles_en'||ty==='listen'){const tg=tokEn(item.en);return {type:ty,q:ty==='listen'?'Ascolta e componi la frase':'Traduci in inglese',prompt:ty==='listen'?'':item.it,bank:shuffle([...tg,...duoDistract('en',tg,L>=1?4:3)]),target:tg,say:item.en,item}}
  if(ty==='tiles_it'){const tg=tokIt(item.it);return {type:ty,q:'Traduci in italiano',prompt:item.en,bank:shuffle([...tg,...duoDistract('it',tg,3)]),target:tg,say:item.en,item}}
  if(ty==='type')return {type:'type',q:'Scrivi in inglese',prompt:item.it,target:tokEn(item.en),say:item.en,item};
  return {type:'speak',q:'Leggi ad alta voce',prompt:item.en,target:tokEn(item.en),say:item.en,item}}
function duoPairs(sk,avoid){const pool=sk.words.filter(w=>!avoid||!avoid.has(w[0])),w=shuffle(pool.length>=4?pool:sk.words).slice(0,5);return {type:'pairs',q:'Abbina le coppie',left:shuffle(w.map(x=>x[0])),right:shuffle(w.map(x=>x[1])),map:Object.fromEntries(w.map(x=>[x[0],x[1]])),done:{},item:null}}
/* domande di grammatica della tappa: quelle della lezione di Emma + quelle aggiunte (sk.gram) */
function duoGram(sk){const L=GR.edu.inglese.modules[0].lessons.find(l=>l.id===sk.lesson);return [...(L?L.check:[]),...(sk.gram||[])].map((q,i)=>({...q,gid:'g:'+sk.id+':'+i}))}
function duoGramEx(q){return q.o?{type:'choice',q:q.q,o:q.o,ans:q.o[q.a],item:null,gid:q.gid}:{type:'fill',q:q.q,fill:q.fill,item:null,gid:q.gid}}
/* sceglie n elementi non ancora visti nella tappa; finiti tutti, il giro ricomincia */
function duoFresh(list,seen,n){const a=shuffle(list.filter(x=>!seen.has(x.id||x.gid))),b=shuffle(list.filter(x=>seen.has(x.id||x.gid)));return [...a,...b].slice(0,n)}
function duoSession(skillIdx,review){const r=duoRec(),ex=[],used=[];
  if(review){const due=shuffle(duoDue(r)).slice(0,10);if(!due.length)return null;due.forEach(it=>ex.push(duoMake(it,r)))}
  else{const sk=duoSkills()[skillIdx],n=r.sk[sk.id]||0,lv=n>=3?Math.floor(Math.random()*3):n,cfg=DUO_LV[lv],seen=new Set((r.seen||{})[sk.id]||[]),items=duoItems(sk);
    const S1=duoFresh(items.filter(x=>x.kind==='s'),seen,cfg.s),W1=duoFresh(items.filter(x=>x.kind==='w'),seen,cfg.w),G=duoFresh(duoGram(sk),seen,lv===0?1:2);
    [...S1,...W1].forEach(it=>{ex.push(duoMake(it,r,lv));used.push(it.id)});G.forEach(q=>{ex.push(duoGramEx(q));used.push(q.gid)});
    const due=shuffle(duoDue(r).filter(it=>it.sk.id!==sk.id)).slice(0,1);due.forEach(it=>ex.push(duoMake(it,r)));
    ex.splice(2,0,duoPairs(sk,new Set(W1.map(w=>w.en))));
    return {skill:skillIdx,review:false,lv,used,ex:[ex[0],...shuffle(ex.slice(1))],i:0,ok:0,ko:0,res:{},fb:null,pick:[],t0:Date.now()}}
  return {skill:skillIdx,review:!!review,used,ex,i:0,ok:0,ko:0,res:{},fb:null,pick:[],t0:Date.now()}}
function duoCheck(e,pick,text){if(e.type==='tiles_en'||e.type==='listen'){return tnorm(pick)===tnorm(e.target)}
  if(e.type==='tiles_it'){const a=tnorm(pick),t=tnorm(e.target);if(a===t)return true;if(PRON.includes(nrm(e.target[0]))&&a===tnorm(e.target.slice(1)))return true;return false}
  if(e.type==='type'){const a=tnorm(tokEn(text||''));return a===tnorm(e.target)||(e.item&&e.item.alt||[]).some(x=>a===tnorm(tokEn(x)))}
  if(e.type==='fill')return fillOk({fill:e.fill},text);
  return false}
/* ---------- viste ---------- */
function duoPathHtml(){const r=duoRec(),sk=duoSkills(),st=duoStreak(r),xt=r.days[todayStr()]||0,due=duoDue(r).length,cur=duoCur(r),S0=sk[cur],full=sk.filter(s=>(r.sk[s.id]||0)>=3).length;
  return `<section class="panel duo-top rise" style="--i:0"><div class="dstat"><span class="flame${st?' on':''}"><b>${st}</b><em>${st===1?'giorno':'giorni'} di fila</em></span>
    <span class="xpring" style="--p:${Math.min(1,xt/r.goal)}"><b>${xt}</b><em>XP oggi su ${r.goal}</em></span><span class="xptot"><b>${r.xp}</b><em>XP totali</em></span></div>
    ${S0?`<button class="cont" data-g="duostart" data-v="${cur}"><span>${ico('play')}</span><div><em>Tappa ${cur+1} · livello ${(r.sk[S0.id]||0)+1} di 3</em><b>${esc(S0.t)}</b><i>Sessione da 5 minuti</i></div></button>`:''}
    ${due?`<button class="cont" data-g="duorev"><span>${ico('spark')}</span><div><em>Ripasso del giorno</em><b>${due} ${plur(due,'frase o parola','frasi e parole')} da ripassare</b><i>Rinfresca prima che le dimentichi</i></div></button>`:''}</section>
  ${fold('duopath',`Tutte le tappe <small>${full}/${sk.length}</small>`,`<div class="dpath">${sk.map((s,i)=>{const n=r.sk[s.id]||0,open=duoUnlocked(i,r),now=i===cur;return `<div class="dnode${open?'':' lock'}${n>=3?' done':''}${now?' now':''}" style="--x:${[0,1,2,1][i%4]}">
      <button ${open?`data-g="duosk" data-v="${i}"`:'disabled'} aria-label="${esc(s.t)}"><span>${n>=3?ico('check'):open?(i+1):ico('lock')}</span><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" style="stroke-dashoffset:${100-Math.min(3,n)/3*100}"/></svg></button>
      <b>${esc(s.t)}</b>${now?`<em>${n?'Livello '+(n+1)+' di 3':'Inizia qui'}</em>`:''}</div>`}).join('')}</div>
  <p class="note" style="text-align:center">Ogni tappa si completa con 3 sessioni da 5 minuti. La teoria è nelle lezioni con Emma.</p>`,false)}`}
function duoSkillSheet(i){const r=duoRec(),s=duoSkills()[i],n=r.sk[s.id]||0,L=GR.edu.inglese.modules[0].lessons.find(l=>l.id===s.lesson);
  return `<section class="panel duo-sk"><div class="tbub in"><span class="tav big">E</span><div><em>Emma</em><p>Tappa ${i+1}: <b>${esc(s.t)}</b>. ${n>=3?'Completata: puoi rifarla quando vuoi per tenerla fresca.':`Livello ${n+1} di 3: ${['capire le frasi in inglese','comporle e riconoscerle ascoltando','scriverle e dirle da solo'][n]}. Ogni sessione dura circa 5 minuti e non ripete le frasi già viste.`}</p></div></div>
   <div class="btns"><button class="btn pri" data-g="duostart" data-v="${i}">Inizia la sessione</button>${L?`<button class="btn" data-g="lesopen" data-v="inglese|${L.id}" aria-label="Teoria: ${esc(L.t)}">Rivedi la teoria</button>`:''}<button class="btn" data-g="duoskclose">Chiudi</button></div></section>`}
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
/* microfono: un solo riconoscimento alla volta, che si ferma da solo dopo pochi secondi */
let duoMic=null,duoMicT=null;const DUO_MIC_MS=8000;
function duoMicStop(){clearTimeout(duoMicT);try{duoMic&&duoMic.abort()}catch(e){}duoMic=null}
async function duoAct(g,v,el){const D=S.duo;
  if(g==='duosk'){S.duoSk=Number(v);draw();main.querySelector('.duo-sk')?.scrollIntoView({block:'center'});return}
  if(g==='duoskclose'){S.duoSk=null;draw();return}
  if(g==='duostart'||g==='duorev'){const s=duoSession(Number(v),g==='duorev');if(!s){toast('Niente da ripassare oggi');return}S.duo=s;S.duoSk=null;draw();scrollTo(0,0);return}
  if(g==='duoquit'){duoMicStop();D&&(D.rec=false);if(confirm('Uscire dalla sessione? I progressi di questa sessione non vengono salvati.')){S.duo=null;draw()}return}
  if(!D)return;const e=D.ex[D.i];
  if(g==='dpick'){D.pick.push({i:Number(v)});draw();return}
  if(g==='dun'){D.pick.splice(Number(v),1);draw();return}
  if(g==='dsel'){D.sel=v;draw();return}
  if(g==='dpl'){D.pl=v;draw();return}
  if(g==='dpr'){if(!D.pl)return;if(e.map[D.pl]===v){e.done[D.pl]=v;D.pl=null;if(Object.keys(e.done).length===e.left.length){D.ok++;D.i++;D.fb=null}}else{D.ko++;D.pl=null;toast('Non è la coppia giusta')}draw();if(D.i>=D.ex.length)duoFinish();return}
  if(g==='dspeak'){const SR=duoSR();if(!SR){duoAct('dskip');return}
    if(D.rec){duoMicStop();D.rec=false;draw();return} /* secondo tocco: smetti di ascoltare */
    const rc=new SR();duoMic=rc;rc.lang='en-US';rc.interimResults=false;D.rec=true;draw();
    const done=()=>{clearTimeout(duoMicT);duoMic=null};
    duoMicT=setTimeout(()=>{duoMicStop();if(D.rec){D.rec=false;toast('Non ti ho sentito: riprova, oppure «Non posso parlare ora»');draw()}},DUO_MIC_MS);
    rc.onresult=ev=>{done();const heard=ev.results[0][0].transcript;D.heard=heard;const a=tokEn(heard).map(nrm),t=e.target.map(nrm),hit=t.filter(w=>a.includes(w)).length;const ok=hit/t.length>=0.7;D.rec=false;duoGrade(ok,e.prompt)};
    rc.onerror=()=>{done();D.rec=false;toast('Non ti ho sentito: riprova o salta');draw()};rc.onend=()=>{done();if(D.rec){D.rec=false;draw()}};try{rc.start()}catch(err){done();D.rec=false;draw()}return}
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
  const xp=10+(D.ko?0:5);D.xp=xp;const sk={...r.sk},seen={...(r.seen||{})};if(!D.review){const S0=duoSkills()[D.skill],id=S0.id;sk[id]=(sk[id]||0)+1;
    const all=duoItems(S0).length+duoGram(S0).length,cur=new Set([...(seen[id]||[]),...(D.used||[])]);seen[id]=cur.size>=all?[...(D.used||[])]:[...cur]}
  S.duoEnd=true;S.quiet=true;await saveItems([{...r,xp:(r.xp||0)+xp,days:{...r.days,[t]:(r.days[t]||0)+xp},srs,sk,seen}]);S.quiet=false;scrollTo(0,0)}

