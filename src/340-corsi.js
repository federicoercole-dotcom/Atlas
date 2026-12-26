/* ---------- studio: i corsi con i maestri ---------- */
const EDU_DEF={piano:[[1,'21:15'],[4,'21:15']],chitarra:[[2,'21:15'],[0,'10:30']],inglese:[[3,'21:15'],[5,'21:15'],[0,'17:00']]};
const NOTE_IT={C:'Do',D:'Re',E:'Mi',F:'Fa',G:'Sol',A:'La',B:'Si'};
const noteIdx=n=>Number(n.slice(-1))*7+'CDEFGAB'.indexOf(n[0]);
const noteName=n=>NOTE_IT[n[0]];
function eduRec(k){const r=itemsOf('edu').find(x=>x.id==='edu-'+k);const base={_k:'edu',id:'edu-'+k,m:0,done:{},checks:{},tests:{},ex:{},om:{},drill:{},lis:{},sched:EDU_DEF[k].map(([wd,time])=>({wd,time})),evIds:[],start:todayStr()};
  return r?{...base,...r,m:r.m??0,done:r.done||{},checks:r.checks||{},tests:r.tests||{},ex:r.ex||{},om:r.om||{},drill:r.drill||{},lis:r.lis||{}}:base}
function eduState(k){const C=GR.edu[k],r=eduRec(k),m=Math.min(r.m||0,C.modules.length-1),mod=C.modules[m],ls=mod.lessons||[];
  const next=ls.find(l=>!r.done[l.id]),est=C.modules.reduce((a,x)=>a+(x.lessons?x.lessons.length:C.perWeek*4),0),doneN=C.modules.reduce((a,x)=>a+(x.lessons||[]).filter(l=>r.done[l.id]).length,0);
  return {C,r,m,mod,ls,next,locked:!mod.lessons,testReady:!!mod.lessons&&!next,pct:Math.round(doneN/est*100),doneN,modDone:ls.filter(l=>r.done[l.id]).length}}
/* una lezione di qualunque modulo già aperto: quelle dei moduli superati restano rileggibili */
function eduFind(k,lid){const ms=GR.edu[k].modules;for(let mi=0;mi<ms.length;mi++){const idx=(ms[mi].lessons||[]).findIndex(l=>l.id===lid);if(idx>=0)return {mi,idx,ls:ms[mi].lessons,L:ms[mi].lessons[idx]}}return null}
function eduNextAppt(k){const r=eduRec(k);let best=null;for(const s of r.sched||[]){for(let i=0;i<8;i++){const d=addDays(todayStr(),i);if(new Date(d+'T12:00:00').getDay()!==Number(s.wd))continue;if(i===0&&s.time<=nowHM())continue;const x={d,time:s.time};if(!best||x.d+x.time<best.d+best.time)best=x;break}}return best}
function eduSay(k){const s=eduState(k),a=eduNextAppt(k);if(s.locked)return `${s.C.teacher.name}: hai finito i moduli scritti finora, il prossimo è in preparazione.`;
  return `Modulo ${s.m+1}, «${s.mod.t}»: ${s.modDone} ${plur(s.modDone,'lezione','lezioni')} su ${s.ls.length}. ${s.testReady?'È il momento della verifica del modulo.':'Prossima: '+s.next.t+'.'}${a?' Appuntamento '+dayName(a.d)+' alle '+a.time+'.':''}`}
function teacherSays(k,s){const T=s.C.teacher,last=Object.values(s.r.done).sort().pop(),gap=last?-daysTo(last):null;
  if(!s.doneN)return T.hello;
  if(s.locked)return `Bravo: hai completato tutto quello che ho preparato finora. Sto scrivendo il modulo ${s.m+1}, «${s.mod.t}».`;
  if(s.testReady)return `Hai finito tutte le lezioni del modulo ${s.m+1}. Ripassa quello che ti sembra più debole e, quando ti senti pronto, fai la verifica: è lì che vedo davvero i tuoi progressi.`;
  if(gap!==null&&gap>=7)return `Non ci vediamo da ${gap} giorni. Nessun problema: ripassa due minuti la lezione precedente e poi riprendiamo con «${s.next.t}».`;
  if(!s.modDone)return `Si comincia il modulo ${s.m+1}, «${s.mod.t}». La prima lezione è «${s.next.t}»: con calma, come sempre.`;
  return `Ottimo ritmo: ${s.modDone} ${plur(s.modDone,'lezione','lezioni')} su ${s.ls.length} in questo modulo. Oggi ti aspetta «${s.next.t}».`}
/* ---------- disegni ---------- */
function svgKb(from,to,marks){const W='CDEFGAB',a=noteIdx(from),b=noteIdx(to),keys=[];for(let i=a;i<=b;i++)keys.push(W[i%7]+Math.floor(i/7));
  const kw=24,kh=96,w=keys.length*kw;let wh='',bl='';keys.forEach((n,i)=>{const mk=marks&&marks[n];wh+=`<rect x="${i*kw+.5}" y=".5" width="${kw-1}" height="${kh}" rx="3" class="kw${mk?' on':''}"/>${mk?`<text x="${i*kw+kw/2}" y="${kh-10}" class="kl">${esc(mk)}</text>`:''}`;
    if(n[0]==='C'&&n!==from)wh+='';if('CDFGA'.includes(n[0])&&i<keys.length-1)bl+=`<rect x="${i*kw+kw-7}" y=".5" width="14" height="${kh*.6}" rx="2" class="kb"/>`});
  keys.forEach((n,i)=>{if(n[0]==='C')wh+=`<text x="${i*kw+kw/2}" y="${kh+14}" class="kc">Do${n.slice(-1)}</text>`});
  return `<svg class="dkb" viewBox="0 0 ${w+1} ${kh+18}" role="img" aria-label="Tastiera">${wh}${bl}</svg>`}
function svgStaff(clef,notes,names,hl,cols){const ref=clef==='bass'?noteIdx('G2'):noteIdx('E4'),n=notes.length,x0=58,dx=40,w=x0+(cols||n)*dx+10,B=78,H=5;let s='';
  for(let i=0;i<5;i++)s+=`<line x1="6" x2="${w-4}" y1="${B-i*10}" y2="${B-i*10}" class="sl"/>`;
  s+=clef==='bass'?`<circle cx="22" cy="${B-30}" r="9" class="cl"/><text x="22" y="${B-26.5}" class="clt">Fa</text><circle cx="36" cy="${B-34}" r="2" class="cld"/><circle cx="36" cy="${B-26}" r="2" class="cld"/>`:`<circle cx="22" cy="${B-10}" r="9" class="cl"/><text x="22" y="${B-6.5}" class="clt">Sol</text>`;
  notes.forEach((nt,i)=>{const d=noteIdx(nt)-ref,x=x0+i*dx+dx/2,y=B-d*H;for(let k=-2;k>=d;k-=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;for(let k=10;k<=d;k+=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;
    s+=`<ellipse cx="${x}" cy="${y}" rx="6.5" ry="4.8" transform="rotate(-20 ${x} ${y})" class="nh${hl?' hl':''}"/>`;if(names)s+=`<text x="${x}" y="${B+30}" class="nn">${noteName(nt)}</text>`});
  return `<svg class="dst" viewBox="0 0 ${w} ${B+(names?40:22)}" role="img" aria-label="Pentagramma">${s}</svg>`}
/* spartito a una o due mani: le note che suonano insieme sono incolonnate. Formato delle note: vedi SC in courses.js */
const scParse=s=>s.split('|').map(bar=>bar.trim().split(/\s+/).map(tok=>{const m=/^([A-G]\d(?:\+[A-G]\d)*)(?:_(\d))?(?::(\d))?$/.exec(tok);return {n:m[1].split('+'),d:Number(m[2]||1),f:m[3]||''}}));
function svgScore(ts,rh,lh){const beats=Number(ts.split('/')[0]),R=rh&&scParse(rh),L=lh&&scParse(lh),N=(R||L).length,dx=beats===3?38:33,x0=62,gap=12,bw=beats*dx+gap,H=5,out=[];
  const staves=[R&&{bars:R,clef:'treble',B:70},L&&{bars:L,clef:'bass',B:R?164:70}].filter(Boolean),last=staves[staves.length-1],h=last.B+(L?40:24),top=staves[0].B-40;
  for(let r=0;r<N;r+=2){const w=x0+2*bw+8,nb=Math.min(2,N-r),xe=x0+nb*bw;let s='';
    for(const st of staves){const B=st.B,bass=st.clef==='bass',ref=noteIdx(bass?'G2':'E4');
      for(let i=0;i<5;i++)s+=`<line x1="6" x2="${xe}" y1="${B-i*10}" y2="${B-i*10}" class="sl"/>`;
      s+=bass?`<circle cx="22" cy="${B-30}" r="9" class="cl"/><text x="22" y="${B-26.5}" class="clt">Fa</text><circle cx="35" cy="${B-34}" r="2" class="cld"/><circle cx="35" cy="${B-26}" r="2" class="cld"/>`:`<circle cx="22" cy="${B-10}" r="9" class="cl"/><text x="22" y="${B-6.5}" class="clt">Sol</text>`;
      if(!r)s+=ts.split('/').map((t,i)=>`<text x="48" y="${B-22+i*20}" class="tsn">${t}</text>`).join('');
      for(let j=0;j<nb;j++){let t=0;for(const e of st.bars[r+j]){const x=x0+j*bw+14+t*dx,ds=e.n.map(n=>noteIdx(n)-ref),ys=ds.map(d=>B-d*H),hi=Math.min(...ys),lo=Math.max(...ys),up=(hi+lo)/2>B-20;
          for(let k=-2;k>=Math.min(...ds);k-=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;for(let k=10;k<=Math.max(...ds);k+=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;
          ys.forEach((y,i)=>{s+=`<ellipse cx="${x}" cy="${y}" rx="6.2" ry="4.6" transform="rotate(-20 ${x} ${y})" class="nh${e.d>1?' open':''}"/>`;if(e.d===3)s+=`<circle cx="${x+12}" cy="${ds[i]%2?y:y-5}" r="2" class="nd"/>`});
          if(e.d<4)s+=up?`<path class="stem" d="M${x+5.7} ${lo-1}V${hi-30}"/>`:`<path class="stem" d="M${x-5.7} ${hi+1}V${lo+30}"/>`;
          if(e.f)s+=`<text x="${x}" y="${bass?B+34:B-54}" class="nn">${e.f}</text>`;t+=e.d}}}
    s+=`<line x1="6" x2="6" y1="${top}" y2="${last.B}" class="sl"/>`;for(let j=1;j<=nb;j++)s+=`<line x1="${x0+j*bw}" x2="${x0+j*bw}" y1="${top}" y2="${last.B}" class="sl"/>`;
    if(r+nb===N)s+=`<line x1="${xe-4}" x2="${xe-4}" y1="${top}" y2="${last.B}" class="sl"/>`;
    out.push(`<svg class="dst dsc" viewBox="0 0 ${w} ${h}" role="img" aria-label="Spartito, battute ${r+1}-${r+nb}">${s}</svg>`)}
  return out.join('')}
/* ascolto dello spartito: stesso sintetizzatore della teoria; si ferma cambiando lezione o quando Atlas ascolta */
const SCP={key:null,out:null,t:null};
const scBtn=()=>{const b=SCP.key&&main.querySelector(`[data-g=scplay][data-v="${CSS.escape(SCP.key)}"]`);if(b){b.classList.remove('on');b.querySelector('b').textContent='Ascolta'}};
function scStop(){clearTimeout(SCP.t);scBtn();if(SCP.out)SCP.out.disconnect();SCP.key=null;SCP.out=null}
function scPlay(key,btn){const same=SCP.key===key;scStop();if(same)return;const [k,lid,bi]=key.split('|'),f=eduFind(k,lid),b=f&&f.L.blocks[bi],ctx=b&&tAC();if(!ctx)return;metroStop();lisStop(true);
  const out=ctx.createGain();out.connect(ctx.destination);const via={createGain:()=>ctx.createGain(),createOscillator:()=>ctx.createOscillator(),destination:out},beat=60/b.bpm,t0=ctx.currentTime+.1;let end=0;
  for(const [h,vol] of [[b.rh,.32],[b.lh,.17]]){if(!h)continue;let t=0;for(const e of scParse(h).flat()){for(const n of e.n)tTone(via,midiOfNote(n),t0+t*beat,e.d*beat*.98,vol);t+=e.d}end=Math.max(end,t)}
  SCP.key=key;SCP.out=out;btn.classList.add('on');btn.querySelector('b').textContent='Stop';SCP.t=setTimeout(scStop,(end*beat+.4)*1000)}
function svgChord(name,frets,fingers){const x=i=>18+i*17,y=f=>34+f*24;let s=`<text x="60.5" y="14" class="cn">${esc(name)}</text><line x1="${x(0)}" x2="${x(5)}" y1="${y(0)}" y2="${y(0)}" class="nut"/>`;
  for(let f=1;f<=4;f++)s+=`<line x1="${x(0)}" x2="${x(5)}" y1="${y(f)}" y2="${y(f)}" class="fr"/>`;for(let i=0;i<6;i++)s+=`<line x1="${x(i)}" x2="${x(i)}" y1="${y(0)}" y2="${y(4)}" class="gs"/>`;
  frets.forEach((f,i)=>{if(f<0)s+=`<text x="${x(i)}" y="${y(0)-6}" class="xo">×</text>`;else if(f===0)s+=`<circle cx="${x(i)}" cy="${y(0)-9}" r="4" class="op"/>`;else s+=`<circle cx="${x(i)}" cy="${(y(f-1)+y(f))/2}" r="7" class="dot"/>${fingers&&fingers[i]?`<text x="${x(i)}" y="${(y(f-1)+y(f))/2+3.5}" class="fn">${fingers[i]}</text>`:''}`});
  s+=['Mi','La','Re','Sol','Si','Mi'].map((n,i)=>`<text x="${x(i)}" y="${y(4)+14}" class="sn">${n}</text>`).join('');
  return `<svg class="dch" viewBox="0 0 121 150" role="img" aria-label="Accordo ${esc(name)}">${s}</svg>`}
const mdl=x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
/* ---------- voce inglese, metronomo, timer ---------- */
function speakEn(txt){if(!('speechSynthesis' in window))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt),vs=speechSynthesis.getVoices().filter(v=>/^en[-_](GB|US)/i.test(v.lang)).sort((a,b)=>vScore(b)-vScore(a));u.lang=vs[0]?vs[0].lang:'en-GB';if(vs[0])u.voice=vs[0];u.rate=0.9;speechSynthesis.speak(u)}
let AC=null;const metro={on:false,bpm:60,t:null,n:0,btn:null};
function click(acc){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=acc?1500:1000;g.gain.setValueAtTime(.0001,AC.currentTime);g.gain.exponentialRampToValueAtTime(.6,AC.currentTime+.002);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+.06);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+.07)}catch(e){}}
function metroStop(){clearInterval(metro.t);metro.on=false;if(metro.btn){metro.btn.classList.remove('on');metro.btn.querySelector('b').textContent='Metronomo'}metro.btn=null}
function metroToggle(btn){const bpm=Number(btn.dataset.bpm)||60,beats=Number(btn.dataset.beats)||4;if(metro.on&&metro.btn===btn){metroStop();return}metroStop();metro.on=true;metro.btn=btn;metro.n=0;btn.classList.add('on');btn.querySelector('b').textContent='Stop';
  const tick=()=>{click(metro.n%beats===0);btn.classList.toggle('beat',metro.n%2===0);metro.n++};tick();metro.t=setInterval(tick,60000/bpm)}
function timerRun(btn,sec,done){if(btn.dataset.run){clearInterval(Number(btn.dataset.run));delete btn.dataset.run;btn.querySelector('b').textContent=btn.dataset.lbl;return}
  let n=sec;btn.dataset.lbl=btn.dataset.lbl||btn.querySelector('b').textContent;const f=()=>{btn.querySelector('b').textContent=Math.floor(n/60)+':'+pad(n%60);if(n--<=0){clearInterval(id);delete btn.dataset.run;btn.querySelector('b').textContent='Tempo!';click(true);setTimeout(()=>click(true),180);try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}done&&done()}};const id=setInterval(f,1000);btn.dataset.run=id;f()}
/* ---------- rendering dei blocchi ---------- */
function drillHtml(k,lid,bi,b){const key=lid+':'+bi,D=(S.drill=S.drill||{})[key];(S.drillDef=S.drillDef||{})[key]=b;
  if(!D)return `<div class="blk drill"><h3>Lettura delle note <small>${b.n} note</small></h3><p>Atlas ti mostra una nota sul pentagramma: tocca il suo nome. Se vuoi, suonala prima sulla tastiera.</p><button class="btn pri" data-g="drgo" data-v="${key}">Inizia</button>${eduRec(k).drill[key]!=null?`<p class="note">Miglior risultato: ${eduRec(k).drill[key]}/${b.n}</p>`:''}</div>`;
  if(D.i>=b.n)return `<div class="blk drill"><h3>Lettura delle note</h3><p class="dres ${D.ok>=Math.ceil(b.n*.8)?'ok':'ko'}">${D.ok}/${b.n} giuste${D.ok>=Math.ceil(b.n*.8)?': ottimo!':': ripeti finché arrivi ad almeno '+Math.ceil(b.n*.8)+'.'}</p><button class="btn" data-g="drgo" data-v="${key}">Ripeti</button></div>`;
  const nt=D.q,clef=b.clef==='mix'?(noteIdx(nt)>=noteIdx('C4')?'treble':'bass'):b.clef,opts=[...new Set(b.pool.map(noteName))];
  return `<div class="blk drill"><h3>Lettura delle note <small>${D.i+1} di ${b.n} · ${D.ok} giuste</small></h3>${svgStaff(clef,[nt],false,true)}<div class="dopts">${opts.map(o=>`<button data-g="drans" data-v="${key}|${o}"${D.fb?' disabled':''} class="${D.fb&&o===noteName(nt)?'ok':D.fb&&D.fb===o?'ko':''}">${o}</button>`).join('')}</div></div>`}
const nmF=x=>String(x).replace(/\{name\}/g,userName()||'Alex');
function blockHtml(k,L,b,bi){const r=eduRec(k),exd=(r.ex[L.id]||{})[bi];if(b.k==='say')b={...b,en:nmF(b.en),it:nmF(b.it)};
  switch(b.k){
  case 'p':return `<div class="blk">${b.h?`<h3>${esc(b.h)}</h3>`:''}<p>${mdl(b.x)}</p></div>`;
  case 'tip':return `<div class="blk tipb"><span class="tav">${esc(GR.edu[k].teacher.name[0])}</span><p>${mdl(b.x)}</p></div>`;
  case 'table':return `<div class="blk">${b.h?`<h3>${esc(b.h)}</h3>`:''}<table class="ltab">${b.rows.map((row,i)=>`<tr>${row.map(c=>i?`<td>${mdl(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>`;
  case 'kb':return `<figure class="blk fig">${svgKb(b.from,b.to,b.marks)}${b.cap?`<figcaption>${esc(b.cap)}</figcaption>`:''}</figure>`;
  case 'staff':return `<figure class="blk fig">${svgStaff(b.clef,b.notes,b.names)}${b.cap?`<figcaption>${esc(b.cap)}</figcaption>`:''}</figure>`;
  case 'score':{const key=k+'|'+L.id+'|'+bi,on=SCP.key===key;return `<figure class="blk fig spart"><h3>${esc(b.t)}</h3><p>${mdl(b.x)}</p>${svgScore(b.ts,b.rh,b.lh)}<div class="exbtn"><button class="btn${on?' on':''}" data-g="scplay" data-v="${key}">${ico('vol')}<b>${on?'Stop':'Ascolta'}</b></button></div></figure>`}
  case 'chord':return `<figure class="blk fig ch">${svgChord(b.name,b.frets,b.fingers)}${b.cap?`<figcaption>${mdl(b.cap)}</figcaption>`:''}</figure>`;
  case 'chords':return `<div class="blk chgrid">${b.list.map(c=>`<figure class="fig ch">${svgChord(c[0],c[1],c[2])}</figure>`).join('')}</div>`;
  case 'say':return `<div class="blk say"><button class="spk" data-g="en" data-v="${esc(b.en)}" aria-label="Ascolta">${ico('vol')}</button><div><b lang="en">${esc(b.en)}</b><span>${esc(b.it)}</span></div></div>`;
  case 'vocab':return `<div class="blk vocab">${b.list.map(([en,it])=>`<button class="vw" data-g="en" data-v="${esc(en)}"><b lang="en">${esc(en)}</b><span>${esc(it)}</span>${ico('vol')}</button>`).join('')}</div>`;
  case 'drill':return drillHtml(k,L.id,bi,b);
  case 'listen':return lisHtml(k,lisKey(L.id,bi),b);
  case 'onemin':{const key=b.a+'-'+b.b,hist=r.om[key]||[],best=hist.length?Math.max(...hist.map(x=>x.n)):null;
    return `<div class="blk exb${exd?' done':''}"><h3>Cambi in un minuto: ${esc(b.a)} ↔ ${esc(b.b)}</h3><p>Avvia il timer e cambia accordo il più velocemente possibile, suonando ogni volta tutte le corde. Conta i cambi. Obiettivo: <b>${b.goal}</b> al minuto.</p>
      <div class="exc">${svgChord(b.a,(CHORDS[b.a]||[])[0]||[0,0,0,0,0,0],(CHORDS[b.a]||[])[1])}${svgChord(b.b,(CHORDS[b.b]||[])[0]||[0,0,0,0,0,0],(CHORDS[b.b]||[])[1])}</div>
      <div class="exbtn"><button class="btn tim" data-g="tim" data-v="60">${ico('play')}<b>Avvia 1 minuto</b></button><input type="number" inputmode="numeric" placeholder="cambi" data-om="${key}" class="omin"><button class="btn sm" data-g="omsave" data-v="${key}|${k}|${L.id}|${bi}">Salva</button></div>
      ${hist.length?`<p class="note">Ultimo: ${hist[hist.length-1].n} · migliore: ${best} · obiettivo ${b.goal}${best>=b.goal?' ✓':''}</p>`:''}</div>`}
  case 'ex':return `<div class="blk exb${exd?' done':''}"><h3>${esc(b.t)}${b.min?` <small>${b.min} min</small>`:''}</h3><p>${mdl(b.x)}</p><div class="exbtn">
      ${b.bpm?`<button class="btn met" data-g="met" data-bpm="${b.bpm}"${b.beats?` data-beats="${b.beats}"`:''}>${ico('music')}<b>Metronomo</b><em>${b.bpm} bpm</em></button>`:''}${b.min?`<button class="btn tim" data-g="tim" data-v="${b.min*60}">${ico('play')}<b>Timer ${b.min} min</b></button>`:''}
      <button class="btn sm exdone${exd?' on':''}" data-g="exdone" data-v="${k}|${L.id}|${bi}">${exd?'✓ Fatto':'Segna fatto'}</button></div></div>`;
  default:return ''}}
function checkHtml(k,L,list,key,title){const Q=(S.chk=S.chk||{})[key]||{a:{}};
  return `<section class="panel chk"><h2>${title}</h2>${list.map((q,i)=>{const done=Q.done,ok=done&&(q.o?Q.a[i]===q.a:fillOk(q,Q.a[i]));
    return `<div class="qq">${'<b>'+(i+1)+'. '+mdl(q.q)+'</b>'}${q.o?`<div class="qo">${q.o.map((o,j)=>`<button class="${Q.a[i]===j?'on':''}${done?(j===q.a?' ok':Q.a[i]===j?' ko':''):''}" data-g="ca" data-v="${key}|${i}|${j}"${done?' disabled':''}>${esc(o)}</button>`).join('')}</div>`
      :`<input class="qf${done?(ok?' ok':' ko'):''}" data-cf="${key}|${i}" value="${esc(Q.a[i]||'')}" ${done?'disabled':''} autocomplete="off" autocapitalize="off" spellcheck="false">${done&&!ok?`<span class="qsol">Risposta: ${esc(q.fill.split('|')[0])}</span>`:''}`}</div>`}).join('')}
    ${Q.done?`<p class="qres ${Q.pass?'ok':'ko'}">${Q.score}% · ${Q.pass?'Superato!':'Non ancora: rileggi la spiegazione e riprova.'}</p>`:''}
    <div class="btns">${Q.done?(Q.pass?'':`<button class="btn pri" data-g="cretry" data-v="${key}">Riprova</button>`):`<button class="btn pri" data-g="csend" data-v="${k}|${key}">Correggi</button>`}</div></section>`}
const fillOk=(q,a)=>!!a&&q.fill.split('|').some(x=>nrm(x)===nrm(a));
/* ---------- ascolto: esercizi in cui Atlas ti sente suonare ---------- */
const CH_CANDS=[['Mi',4,'maj'],['La',9,'maj'],['Re',2,'maj'],['Sol',7,'maj'],['Do',0,'maj'],['Fa',5,'maj'],['Mi-',4,'min'],['La-',9,'min'],['Re-',2,'min']].map(([n,root,kind])=>({n,root,kind}));
const CH_TIPS={'Re':'nel Re non suonare la 6ª e la 5ª corda: parti dalla corda di Re','Do':'nel Do la 6ª corda non si suona e l\'anulare deve stare sulla 5ª','Sol':'nel Sol controlla che il Si (2ª corda) suoni a vuoto, senza essere toccato','La':'nel La le tre dita stanno strette nel 2° tasto: l\'anulare spesso spegne la 1ª corda','Mi':'nel Mi suonano tutte e sei le corde: controlla che l\'indice non tocchi il Sol a vuoto','Mi-':'nel Mi- suonano tutte le corde: medio e anulare sul 2° tasto, punte delle dita','La-':'nel La- non suonare la 6ª corda; l\'indice al 1° tasto del Si','Re-':'nel Re- suonano solo le prime 4 corde','Fa':'nel Fa semplificato l\'indice deve premere bene Si e Mi cantino insieme, sul lato osseo'};
const CH_TIPS_P={'Do':'Do è Do-Mi-Sol','Fa':'Fa è Fa-La-Do','Sol':'Sol è Sol-Si-Re'};
const LIS={cur:null};
const midiOfNote=n=>12*(Number(n.slice(-1))+1)+[0,2,4,5,7,9,11]['CDEFGAB'.indexOf(n[0])];
function lisKey(lid,bi){return lid+':L'+bi}
function lisHtml(k,key,b,inTest){const r=eduRec(k),hist=((r.lis||{})[key])||[],last=hist[hist.length-1],best=hist.length?Math.max(...hist.map(x=>x.score)):null,T=GR.edu[k].teacher;(S.lisDef=S.lisDef||{})[key]={...b,k};
  const live=LIS.cur&&LIS.cur.key===key;
  const what=b.mode==='seq'?`${b.notes.length} note${b.bpm?' a '+b.bpm+' bpm':''}`:b.mode==='chords'?`${b.chords.length} accordi`:b.mode==='rhythm'?`${b.beats} ${b.sub===2?'ottavi':'battiti'} a ${b.bpm} bpm`:b.mode==='play'?`${b.n} note da suonare`:'';
  let fig='';if(b.mode==='seq'&&!b.hideStaff){const tre=b.notes.every(n=>midiOfNote(n)>=60),bas=!tre&&b.notes.every(n=>midiOfNote(n)<=60);if(tre||bas){const n=b.notes.length,per=n>8?Math.ceil(n/Math.ceil(n/8)):n,rows=[];for(let i=0;i<n;i+=per)rows.push(svgStaff(tre?'treble':'bass',b.notes.slice(i,i+per),true,false,per));fig=`<div data-seqfig="1">${rows.join('')}</div>`}}
  if(b.mode==='chords')fig=`<div class="lchs">${b.chords.map((c,i)=>`<span data-ci="${i}">${esc(c)}</span>`).join('')}</div>`;
  return `<div class="blk lis${live?' on':''}" data-lk="${esc(key)}"><h3>${b.mode==='tuner'?'Accordatore':'Atlas ti ascolta'} <small>${what}</small></h3>${b.t?`<p><b>${esc(b.t)}</b></p>`:''}${b.x?`<p>${mdl(b.x)}</p>`:''}
   ${fig?`<div class="lfig">${fig}</div>`:''}
   <div class="lstat" data-ls="1">${b.mode==='tuner'?'<div class="tun"><b data-tn="1">—</b><div class="tbar"><i data-tc="1"></i></div><span data-tt="1">Suona una corda a vuoto</span></div>':b.mode==='play'?'<div data-pf="1"></div>':''}<div class="lbeat" data-lb="1"></div><p class="lmsg" data-lm="1">${live?'In ascolto…':''}</p></div>
   <div class="exbtn"><button class="btn pri lgo" data-g="lgo" data-v="${esc(key)}">${ico('mic')}<b>${live?'Stop':b.mode==='tuner'?'Accorda':'Ascoltami'}</b></button>${best!=null&&b.mode!=='tuner'?`<span class="note">Migliore: ${best}% · ultimo: ${last.score}%</span>`:''}</div>
   ${last&&last.judge&&!live?`<div class="tipb lj"><span class="tav">${esc(T.name[0])}</span><p>${mdl(last.judge)}</p></div>`:''}${inTest&&S.lisRes&&S.lisRes[key]!=null?`<p class="lres ${S.lisRes[key]>=b.pass?'ok':'ko'}">${S.lisRes[key]}% · ${S.lisRes[key]>=b.pass?'superata':'serve almeno '+b.pass+'%'}</p>`:''}</div>`}
function lisEl(key,sel){const box=main.querySelector(`[data-lk="${CSS.escape(key)}"]`);return box?(sel?box.querySelector(sel):box):null}
async function lisStart(key){scStop();if(LIS.cur){const same=LIS.cur.key===key;lisStop(true);if(same)return}
  const b=S.lisDef[key];if(!b)return;const st={key,b,k:b.k,phase:'count',t0:0,played:[],errs:[],idx:0,on:[],hold:null,holdN:0,lastMidi:null,chroma:null,chN:0,waitCh:0,silentSince:0};LIS.cur=st;
  lisEl(key)?.classList.add('on');const btn=lisEl(key,'.lgo b');if(btn)btn.textContent='Stop';
  try{await Ear.start(f=>lisFrame(st,f))}catch(e){LIS.cur=null;lisEl(key)?.classList.remove('on');if(btn)btn.textContent='Ascoltami';toast(e&&e.name==='NotAllowedError'?'Permesso del microfono negato: abilitalo in Impostazioni › Safari › Microfono':'Microfono non disponibile: '+(e.message||e));return}
  const ctx=Ear.ctx,msg=t=>{const m=lisEl(key,'[data-lm]');if(m)m.textContent=t};
  if(b.mode==='tuner'||b.mode==='play'||!b.bpm){st.phase='listen';st.t0=ctx.currentTime;msg(b.mode==='tuner'?'Suona una corda alla volta':b.mode==='play'?'Suona la nota che vedi':'Suona quando vuoi: ti seguo');if(b.mode==='play')lisPlayNext(st);return}
  const beat=60/b.bpm,nc=b.mode==='seq'&&b.beats||4;msg(nc===3?'Conto: 1, 2, 3…':'Conto: 1, 2, 3, 4…');for(let i=0;i<nc;i++)setTimeout(()=>{if(LIS.cur!==st)return;click(i===0);lisPulse(st)},i*beat*1000);
  setTimeout(()=>{if(LIS.cur!==st)return;st.phase='listen';st.t0=Ear.ctx.currentTime;msg('Vai! Segui il lampeggio');st.pulse=setInterval(()=>lisPulse(st),beat*1000/(b.sub||1));lisPulse(st)},nc*beat*1000)}
function lisPulse(st){const el=lisEl(st.key,'[data-lb]');if(!el)return;el.classList.remove('p');void el.offsetWidth;el.classList.add('p')}
function lisStop(silent){const st=LIS.cur;if(!st)return;clearInterval(st.pulse);Ear.stop();LIS.cur=null;const box=lisEl(st.key);box&&box.classList.remove('on');const btn=lisEl(st.key,'.lgo b');if(btn)btn.textContent=st.b.mode==='tuner'?'Accorda':'Ascoltami';if(!silent&&st.b.mode!=='tuner')lisFinish(st)}
function lisPlayNext(st){const b=st.b;st.target=b.pool[Math.floor(Math.random()*b.pool.length)];const el=lisEl(st.key,'[data-pf]');if(el)el.innerHTML=svgStaff(midiOfNote(st.target)>=60?'treble':'bass',[st.target],false,true)+`<p class="note">${st.idx+1} di ${b.n}</p>`}
function lisFrame(st,f){const b=st.b,msg=t=>{const m=lisEl(st.key,'[data-lm]');if(m)m.textContent=t};
  if(b.mode==='tuner'){if(!f.midi||f.rms<0.015)return;const strings=[40,45,50,55,59,64],m=f.midi,tg=strings.reduce((a,x)=>Math.abs(x-m)<Math.abs(a-m)?x:a),c=Math.round((m-tg)*100);
    const n=lisEl(st.key,'[data-tn]'),bar=lisEl(st.key,'[data-tc]'),tt=lisEl(st.key,'[data-tt]');if(n)n.textContent=Ear.nameOf(tg).replace(/\d/,'');if(bar){bar.style.left=(50+Math.max(-50,Math.min(50,c)))+'%';bar.className=Math.abs(c)<=5?'ok':''}if(tt)tt.textContent=Math.abs(c)<=5?'Intonata ✓':c>0?`Troppo alta di ${c} cent: allenta`:`Troppo bassa di ${-c} cent: tira`;return}
  if(st.phase!=='listen')return;const t=f.t-st.t0;
  if(b.mode==='rhythm'){if(f.onset){st.on.push(t);const n=st.on.length;msg(`${n} di ${b.beats}`)}const dur=b.beats*60/b.bpm/(b.sub||1);if(t>dur+0.4)lisStop();return}
  if(b.mode==='chords'){if(f.onset&&!st.waitCh){st.waitCh=f.t+0.12;st.chroma=new Float32Array(12);st.chN=0}
    if(st.waitCh&&f.t>=st.waitCh){for(let i=0;i<12;i++)st.chroma[i]+=f.chroma[i];st.chN++;if(st.chN>=10){const bc=Ear.bestChord(st.chroma,CH_CANDS),exp=b.chords[st.idx],ok=bc.n===exp;st.played.push({exp,got:bc.n,ok,s:bc.s});
      const sp=lisEl(st.key,`[data-ci="${st.idx}"]`);if(sp)sp.className=ok?'ok':'ko';msg(ok?`${exp} ✓`:`Sentito ${bc.n} invece di ${exp}`);st.idx++;st.waitCh=0;if(st.idx>=b.chords.length)setTimeout(()=>lisStop(),300)}}
    if(t>b.chords.length*6+8)lisStop();return}
  // note singole: una nota è "suonata" quando l'altezza resta stabile per 3 fotogrammi
  if(f.midi==null||f.rms<0.02){if(f.rms<0.01)st.lastMidi=null;st.hold=null;st.holdN=0;return}
  const m=Math.round(f.midi);if(m===st.hold)st.holdN++;else{st.hold=m;st.holdN=1;st.holdT=t-0.02}
  const fresh=st.holdN===3&&(m!==st.lastMidi||f.onset||t-(st.lastT||0)>0.35);if(!fresh)return;st.lastMidi=m;st.lastT=t;
  if(b.mode==='play'){const want=midiOfNote(st.target),ok=Ear.pcOf(m)===Ear.pcOf(want);st.played.push({exp:st.target,got:m,ok,oct:ok&&m!==want});msg(ok?(m!==want?`${noteName(st.target)} ✓ (ottava diversa)`:`${noteName(st.target)} ✓`):`Hai suonato ${Ear.nameOf(m).replace(/-?\d+$/,'')}, era ${noteName(st.target)}`);
    st.idx++;st.lastMidi=null;if(st.idx>=b.n){setTimeout(()=>lisStop(),400);return}setTimeout(()=>{if(LIS.cur===st)lisPlayNext(st)},700);return}
  const exp=b.notes[st.idx],want=midiOfNote(exp),ok=Ear.pcOf(m)===Ear.pcOf(want);
  if(ok){st.played.push({i:st.idx,t:st.holdT??t,oct:m!==want});lisEl(st.key,'[data-seqfig]')?.querySelectorAll('ellipse')[st.idx]?.classList.add('okn');st.idx++;msg(`${st.idx} di ${b.notes.length}`);if(st.idx>=b.notes.length)setTimeout(()=>lisStop(),300)}
  else{st.errs.push({i:st.idx,exp,got:m});lisEl(st.key,'[data-seqfig]')?.querySelectorAll('ellipse')[st.idx]?.classList.add('kon');msg(`Nota ${st.idx+1}: hai suonato ${Ear.nameOf(m).replace(/-?\d+$/,'')}, serve ${noteName(exp)}`)}
  if(t>b.notes.length*(b.bpm?60/b.bpm:1.5)+10)lisStop()}
/* il giudizio del maestro: preciso, concreto, con il prossimo passo */
function lisJudge(st){const b=st.b;let score=0,j='';
  if(b.mode==='seq'){const n=b.notes.length,okN=st.played.length,er=st.errs.length;score=Math.round(okN/(n+er)*100);
    const parts=[];if(okN<n)parts.push(`Ti sei fermato alla nota ${okN+1} di ${n}: riprendi da lì, lentamente.`);
    if(er){const e=st.errs[0];parts.push(`${er===1?'Un errore':er+' errori'}: ${er===1?'':'il primo '}alla nota ${e.i+1}, hai suonato ${Ear.nameOf(e.got).replace(/-?\d+$/,'')} invece di ${noteName(e.exp)}.`);const same=st.errs.filter(x=>x.i===e.i).length;if(same>1)parts.push('È sempre lo stesso punto: isolalo e ripetilo dieci volte lentissimo, poi rimettilo nel brano.')}
    if(b.bpm&&st.played.length>3){const LAT=0.06,beat=60/b.bpm,dev=st.played.map(p=>{const tt=p.t-LAT;return (tt-Math.round(tt/beat)*beat)*1000}),bias=dev.reduce((a,x)=>a+x,0)/dev.length,spread=Math.sqrt(dev.reduce((a,x)=>a+(x-bias)**2,0)/dev.length);
      const timeScore=Math.max(0,100-Math.round(spread/2));score=Math.round(score*0.7+timeScore*0.3);
      if(spread>120)parts.push(`Il tempo è irregolare (scarto medio ${Math.round(spread)} ms): abbassa il metronomo a ${b.bpm-10} e conta ad alta voce.`);else if(bias>90)parts.push('Tendi a ritardare: anticipa l\'attacco di un soffio, pensa la nota prima del clic.');else if(bias<-90)parts.push('Tendi a correre: aspetta il clic, lascia respirare ogni nota.');else parts.push('Tempo regolare: ottimo.')}
    if(st.played.some(p=>p.oct))parts.push('Qualche nota è nell\'ottava sbagliata: controlla di essere sul Do giusto.');
    j=(score>=95?'Pulito. ':score>=80?'Buono. ':'Ci siamo quasi. ')+parts.join(' ')+(score>=95&&b.bpm?` La prossima volta prova a ${b.bpm+5} bpm.`:'')}
  else if(b.mode==='play'){const ok=st.played.filter(p=>p.ok).length;score=Math.round(ok/b.n*100);const wrong=st.played.filter(p=>!p.ok).map(p=>noteName(p.exp));
    j=score===100?'Tutte giuste: occhio e mani parlano la stessa lingua.':`${ok} su ${b.n}. ${wrong.length?'Ripassa '+[...new Set(wrong)].join(', ')+': ritrova le note àncora e conta da lì.':''}`}
  else if(b.mode==='chords'){const pf=st.k==='piano',tips=pf?CH_TIPS_P:CH_TIPS,ok=st.played.filter(p=>p.ok).length,n=b.chords.length;score=Math.round(ok/n*100);const bad=[...new Set(st.played.filter(p=>!p.ok).map(p=>p.exp))];
    j=score===100?'Tutti gli accordi riconosciuti. Ora lavora sulla velocità dei cambi.':`${ok} ${plur(ok,'accordo','accordi')} su ${n} ${plur(ok,'riconosciuto','riconosciuti')}.${st.played.length<n?(pf?' Alcuni non li ho sentiti: suona le tre note insieme, decise, e lasciale suonare.':' Alcuni non li ho sentiti: pennella deciso, una volta, e lascia suonare.'):''} ${bad.map(c=>tips[c]?cap(tips[c])+'.':'').join(' ')}${pf&&bad.length?' Controlla che ci sia un tasto bianco libero tra un dito e l\'altro.':''}`;
    j+=' Ricorda: io sento quali note suonano, non come le suoni. '+(pf?'Dita e postura le controlli tu.':'Il controllo corda per corda resta tuo.')}
  else if(b.mode==='rhythm'){const beat=60/b.bpm/(b.sub||1),dev=st.on.map(t0=>{const t=t0-0.06,g=Math.round(t/beat);return (t-g*beat)*1000}),good=dev.filter(d=>Math.abs(d)<=60).length,bias=dev.length?dev.reduce((a,x)=>a+x,0)/dev.length:0;
    score=Math.round(good/Math.max(b.beats,dev.length)*100);
    j=`${good} colpi su ${b.beats} a tempo (entro 60 ms).`+(dev.length<b.beats*0.8?' Ne ho sentiti pochi: pennella più deciso o avvicina il telefono.':'')+(bias>70?' Sei leggermente in ritardo sul battito.':bias<-70?' Tendi ad anticipare il battito.':'')+(score>=85?' Solido: prossima volta +5 bpm.':' Rallenta di 10 bpm finché non superi l\'85%.')}
  return {score:Math.max(0,Math.min(100,score)),judge:j}}
async function lisFinish(st){const {score,judge}=lisJudge(st),key=st.key;
  if(key.startsWith('T:')){(S.lisRes=S.lisRes||{})[key]=Math.max(score,(S.lisRes[key]||0))}
  const r=eduRec(st.k),lis={...(r.lis||{})};lis[key]=[...(lis[key]||[]),{d:todayStr(),score,judge}].slice(-20);S.quiet=true;await saveItems([{...r,lis}]);S.quiet=false;
  toast(`${score}% · ${GR.edu[st.k].teacher.name} ti ha lasciato un commento`)}

