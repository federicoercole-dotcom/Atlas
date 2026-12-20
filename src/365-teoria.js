/* ===================== TEORIA MUSICALE (V14) =====================
   Corso unico per pianoforte e chitarra: 12 unità con spiegazione (courses.js → teoria) ed esercizi generati qui,
   sempre diversi: lettura delle note, alterazioni, durate e battute, ritmo all'ascolto, intervalli, scale, accordi, orecchio.
   Progressi nel record cifrato 'teoria'. Una sessione = lezione breve + 20 domande (10-15 minuti). */
const T_IT=['Do','Re','Mi','Fa','Sol','La','Si'],T_NAT=[0,2,4,5,7,9,11],TQ=20;
const TEO=()=>GR.edu.teoria||{units:[]};
const tRnd=n=>Math.floor(Math.random()*n),tPick=a=>a[tRnd(a.length)];
/* nota = {d: gradino assoluto (ottava*7 + lettera), a: alterazione -1/0/+1} */
const tN=(d,a)=>({d,a:a||0});
const tS=n=>((n.d%7)+7)%7,tO=n=>Math.floor(n.d/7);
const tMidi=n=>12*(tO(n)+1)+T_NAT[tS(n)]+n.a;
const tName=n=>T_IT[tS(n)]+(n.a>0?'♯':n.a<0?'♭':'');
const tD=s=>{const m=/^([A-G])(\d)$/.exec(s);return 'CDEFGAB'.indexOf(m[1])+7*Number(m[2])};
/* nota a una certa distanza (num = 2…8) e semitoni, con il nome giusto */
function tUp(n,steps,semis){const d=n.d+steps,nat=12*(Math.floor(d/7)+1)+T_NAT[((d%7)+7)%7];return tN(d,tMidi(n)+semis-nat)}
const tIvName=(num,q)=>num+'ª '+q;
const T_IVQ={2:[[1,'minore'],[2,'maggiore']],3:[[3,'minore'],[4,'maggiore']],4:[[5,'giusta']],5:[[7,'giusta']],6:[[8,'minore'],[9,'maggiore']],7:[[10,'minore'],[11,'maggiore']],8:[[12,'giusta']]};
/* tonalità maggiori usate (tonica): Do Sol Re La Mi Fa Si♭ */
const T_KEYS=[tN(tD('C4')),tN(tD('G4')),tN(tD('D4')),tN(tD('A4')),tN(tD('E4')),tN(tD('F4')),tN(tD('B3'),-1)];
const T_MAJ=[0,2,4,5,7,9,11];
const tScale=t=>T_MAJ.map((st,i)=>tUp(t,i,st));
const T_TRI={maggiore:[4,7],minore:[3,7],diminuito:[3,6]};
const tTriad=(r,k)=>[r,tUp(r,2,T_TRI[k][0]),tUp(r,4,T_TRI[k][1])];
const T_SEV={maj7:[4,7,11],'7':[4,7,10],m7:[3,7,10]};
const tSev=(r,k)=>[r,tUp(r,2,T_SEV[k][0]),tUp(r,4,T_SEV[k][1]),tUp(r,6,T_SEV[k][2])];
const tOk=ns=>ns.every(n=>Math.abs(n.a)<=1);
const tList=ns=>ns.map(tName).join(' – ');
function tOpts(right,pool,n){const o=[right];for(const x of shuffle(pool))if(o.length<n&&!o.includes(x))o.push(x);return shuffle(o)}

/* ---------- disegni: pentagramma con alterazioni, tastiera, ritmo ---------- */
function tStaff(clef,notes,chord){const ref=clef==='bass'?tD('G2'):tD('E4'),B=78,H=5,x0=chord?64:54,dx=chord?0:44,n=notes.length,w=x0+(chord?1:n)*(dx||44)+14;let s='';
  for(let i=0;i<5;i++)s+=`<line x1="6" x2="${w-4}" y1="${B-i*10}" y2="${B-i*10}" class="sl"/>`;
  s+=clef==='bass'?`<circle cx="22" cy="${B-30}" r="9" class="cl"/><text x="22" y="${B-26.5}" class="clt">Fa</text><circle cx="36" cy="${B-34}" r="2" class="cld"/><circle cx="36" cy="${B-26}" r="2" class="cld"/>`:`<circle cx="22" cy="${B-10}" r="9" class="cl"/><text x="22" y="${B-6.5}" class="clt">Sol</text>`;
  let na=0;notes.forEach((nt,i)=>{const d=nt.d-ref,x=x0+(chord?0:i*dx)+22,y=B-d*H,sh=chord&&nt.a?(na++%2)*10:0; /* negli accordi le alterazioni si sfalsano */
    for(let k=-2;k>=d;k-=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;for(let k=10;k<=d;k+=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${B-k*H}" y2="${B-k*H}" class="sl"/>`;
    if(nt.a>0){const ax=x-17-sh;s+=`<path class="acc" d="M${ax-2} ${y-8}v16M${ax+2} ${y-9}v16M${ax-5} ${y-1}l10 -3M${ax-5} ${y+4}l10 -3"/>`}
    if(nt.a<0){const ax=x-16-sh;s+=`<path class="acc" d="M${ax-3} ${y-13}v15c5 -1 8 -5 4 -7c-2 -1 -4 0 -4 1"/>`}
    s+=`<ellipse cx="${x}" cy="${y}" rx="6.5" ry="4.8" transform="rotate(-20 ${x} ${y})" class="nh"/>`});
  return `<svg class="dst teo-st" viewBox="0 0 ${w} ${B+24}" role="img" aria-label="Pentagramma">${s}</svg>`}
function tKb(mark){const W=['C','D','E','F','G','A','B','C'],kw=30,kh=110;let wh='',bl='';const mm=((mark%12)+12)%12;
  W.forEach((l,i)=>{const on=i<7&&T_NAT['CDEFGAB'.indexOf(l)]===mm;wh+=`<rect x="${i*kw+.5}" y=".5" width="${kw-1}" height="${kh}" rx="3" class="kw${on?' on':''}"/>`});
  [0,1,3,4,5].forEach(i=>{const st=T_NAT[i]+1,on=st===mm;bl+=`<rect x="${i*kw+kw-8}" y=".5" width="16" height="${kh*.6}" rx="2" class="kb${on?' on':''}"/>`});
  return `<svg class="dkb teo-kb" viewBox="0 0 ${W.length*kw+1} ${kh+2}" role="img" aria-label="Tastiera con un tasto evidenziato">${wh}${bl}</svg>`}
/* ritmo su una riga: durate in movimenti (4, 3, 2, 1.5, 1, 0.5); '?' = casella da completare */
function tRhy(durs,ts){const B=44;let x=ts?40:12,s=ts?`<text x="18" y="34" class="tsn">${ts[0]}</text><text x="18" y="56" class="tsn">${ts[1]}</text>`:'';
  s+=`<line x1="4" x2="100%" y1="${B}" y2="${B}" class="sl"/>`;let i=0;
  while(i<durs.length){const d=durs[i];
    if(d==='?'){s+=`<rect x="${x-2}" y="${B-22}" width="26" height="30" rx="6" class="tq"/><text x="${x+11}" y="${B-1}" class="tqm">?</text>`;x+=40;i++;continue}
    if(d===.5&&durs[i+1]===.5){const x2=x+24;s+=`<ellipse cx="${x}" cy="${B}" rx="6" ry="4.5" transform="rotate(-20 ${x} ${B})" class="nh"/><ellipse cx="${x2}" cy="${B}" rx="6" ry="4.5" transform="rotate(-20 ${x2} ${B})" class="nh"/><path class="stem" d="M${x+5.5} ${B-1}V${B-30}M${x2+5.5} ${B-1}V${B-30}"/><path class="beam" d="M${x+5} ${B-30}H${x2+6}"/>`;x+=58;i+=2;continue}
    const open=d>=2,stem=d<4,flag=d===.5,dot=d===3||d===1.5;
    s+=`<ellipse cx="${x}" cy="${B}" rx="6" ry="4.5" transform="rotate(-20 ${x} ${B})" class="nh${open?' open':''}"/>`;
    if(stem)s+=`<path class="stem" d="M${x+5.5} ${B-1}V${B-30}"/>`;if(flag)s+=`<path class="stem" d="M${x+5.5} ${B-30}q8 6 6 16"/>`;if(dot)s+=`<circle cx="${x+12}" cy="${B-3}" r="2" class="nd"/>`;
    x+=d>=4?52:d>=2?40:30;i++}
  s+=`<line x1="${x}" x2="${x}" y1="${B-10}" y2="${B+10}" class="bl"/>`;
  return `<svg class="teo-rh" viewBox="0 0 ${x+8} 64" role="img" aria-label="Ritmo">${s}</svg>`}

/* ---------- suono: note, accordi e ritmi con un piccolo sintetizzatore ---------- */
let TAC=null;const tAC=()=>{try{TAC=TAC||new (window.AudioContext||window.webkitAudioContext)();if(TAC.state==='suspended')TAC.resume()}catch(e){TAC=null}return TAC};
function tTone(ctx,midi,t,dur,vol){const f=440*Math.pow(2,(midi-69)/12),g=ctx.createGain(),o1=ctx.createOscillator(),o2=ctx.createOscillator(),g2=ctx.createGain();
  o1.type='triangle';o1.frequency.value=f;o2.type='sine';o2.frequency.value=f*2;g2.gain.value=.25;o1.connect(g);o2.connect(g2);g2.connect(g);g.connect(ctx.destination);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(vol*.35,t+.25);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o1.start(t);o2.start(t);o1.stop(t+dur+.05);o2.stop(t+dur+.05)}
function tClick(ctx,t,acc){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=acc?1600:1100;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.06)}
function tPlay(p){const ctx=tAC();if(!ctx||!p)return;const t0=ctx.currentTime+.05;
  if(p.rhythm){const beat=60/(p.bpm||80);for(let i=0;i<4;i++)tClick(ctx,t0+i*beat,i===0);let t=t0+4*beat;for(let i=0;i<4;i++)tClick(ctx,t+i*beat,i===0);for(const d of p.rhythm){tTone(ctx,72,t,Math.max(.12,d*beat*.85),.3);t+=d*beat}return}
  if(p.harm){p.notes.forEach(m=>tTone(ctx,m,t0,1.6,.22/Math.sqrt(p.notes.length)*1.4));if(p.arp)p.notes.forEach((m,i)=>tTone(ctx,m,t0+1.9+i*.45,.6,.25));return}
  p.notes.forEach((m,i)=>tTone(ctx,m,t0+i*.75,.7,.3))}

/* ---------- generatori di domande ---------- */
const tLinePos=(n,clef)=>{const d=n.d-(clef==='bass'?tD('G2'):tD('E4'));if(d<0||d>8)return 'su un taglio addizionale';return d%2===0?`sulla ${d/2+1}ª linea`:`nel ${(d-1)/2+1}° spazio`};
/* lettura: una nota, tre note di fila, oppure trovare dove sta una nota */
function tRead(clef,lo,extra){const rn=()=>tN(tRnd(10)<8?lo+tRnd(9):tPick(extra)),k=tRnd(10),cl=clef==='bass'?' (chiave di basso)':'';
  if(k<5){const n=rn();return {q:'Che nota è?'+cl,fig:tStaff(clef,[n]),o:tOpts(tName(n),T_IT,4),ans:tName(n),why:`È ${tName(n)}: si trova ${tLinePos(n,clef)}.`}}
  if(k<8){const ns=[rn(),rn(),rn()],r=tList(ns),alts=[0,1,2].map(i=>tList(ns.map((n,j)=>j===i?tN(n.d+(tRnd(2)?1:-1)):n))).concat(tList(ns.map(n=>tN(n.d+1))));
    return {q:'Leggi le tre note, da sinistra'+cl,fig:tStaff(clef,ns),o:tOpts(r,alts,4),ans:r,why:`Sono ${r}.`}}
  const n=rn(),ds=[n.d];while(ds.length<3){const d=n.d+tPick([-3,-2,-1,1,2,3]);if(!ds.includes(d))ds.push(d)}const o=shuffle(ds.map(String));
  return {q:`Dove si trova il ${tName(n)}?`+cl,html:true,optHtml:v=>tStaff(clef,[tN(Number(v))]),o,ans:String(n.d),ansTxt:tName(n),why:`Il ${tName(n)} sta ${tLinePos(n,clef)}.`}}
const TGEN={
  nt(){return tRead('treble',tD('E4'),[tD('C4'),tD('D4'),tD('G5'),tD('A5')])},
  nb(){return tRead('bass',tD('G2'),[tD('E2'),tD('F2'),tD('B3'),tD('C4')])},
  eh(){const a=tN(tD('C4')+tRnd(8)),b=tN(a.d+(tRnd(2)?1:-1)*(1+tRnd(4))),up=tMidi(b)>tMidi(a);
    return {q:'Ascolta: la seconda nota è più alta o più bassa della prima?',play:{notes:[tMidi(a),tMidi(b)]},o:['Più alta','Più bassa'],ans:up?'Più alta':'Più bassa',why:`Erano ${tName(a)} e poi ${tName(b)}: la seconda è ${up?'più acuta':'più grave'}.`}},
  kb(){const m=60+tRnd(12),blk=[1,3,6,8,10].includes(m%12),nm=blk?{1:'Do♯ / Re♭',3:'Re♯ / Mi♭',6:'Fa♯ / Sol♭',8:'Sol♯ / La♭',10:'La♯ / Si♭'}[m%12]:T_IT[T_NAT.indexOf(m%12)];
    const pool=['Do','Re','Mi','Fa','Sol','La','Si','Do♯ / Re♭','Re♯ / Mi♭','Fa♯ / Sol♭','Sol♯ / La♭','La♯ / Si♭'];
    return {q:'Come si chiama il tasto evidenziato?',fig:tKb(m),o:tOpts(nm,pool,4),ans:nm,why:blk?`Un tasto nero ha due nomi: ${nm}.`:`È il ${nm}: ${nm==='Do'?'il tasto bianco subito a sinistra dei due neri':nm==='Fa'?'il tasto bianco subito a sinistra dei tre neri':'contalo partendo dal Do, a sinistra dei due tasti neri'}.`}},
  st(){let a,b,st;do{a=tN(tD('C4')+tRnd(7),tRnd(5)?0:tPick([1,-1]));b=tN(a.d+1,tRnd(5)?0:tPick([1,-1]));st=tMidi(b)-tMidi(a)}while(st<1||st>3);
    const r=['un semitono','un tono','un tono e mezzo'][st-1];return {q:`Tra ${tName(a)} e ${tName(b)} (salendo) c'è…`,o:['un semitono','un tono','un tono e mezzo'],ans:r,why:`${tName(a)} → ${tName(b)}: ${st} ${st===1?'semitono':'semitoni'}.`}},
  acc(){const a=tN(tD('C4')+tRnd(7)),k=tRnd(3);let r,q;
    if(k===0){q=`Un semitono sopra ${tName(a)} è…`;r=[2,6].includes(tS(a))?tN(a.d+1):tN(a.d,1)}
    else if(k===1){q=`Un semitono sotto ${tName(a)} è…`;r=[0,3].includes(tS(a))?tN(a.d-1):tN(a.d,-1)}
    else{q=`Un tono sopra ${tName(a)} è…`;r=tUp(a,1,2)}
    const pool=[tN(a.d+1),tN(a.d,1),tN(a.d,-1),tN(a.d-1),tN(a.d+1,1),tN(a.d+1,-1),tN(a.d+2)].map(tName);
    return {q,o:tOpts(tName(r),pool,4),ans:tName(r),why:`La risposta è ${tName(r)}${k<2?'':' (due semitoni)'}. Ricorda: tra Mi–Fa e Si–Do c'è già un semitono.`}},
  dur(){const F=[[4,'la semibreve'],[2,'la minima'],[1,'la semiminima'],[3,'la minima col punto'],[.5,'la croma'],[1.5,'la semiminima col punto']],x=tPick(F),fmt=v=>v===.5?'½':v===1.5?'1 e ½':String(v);
    if(tRnd(3)===0){const A=tPick([[4,1],[2,.5],[4,.5],[2,1]]),n=A[0]/A[1],nm={4:'una semibreve',2:'una minima'}[A[0]],sm={1:'semiminime',.5:'crome'}[A[1]];
      return {q:`Quante ${sm} valgono quanto ${nm}?`,o:tOpts(String(n),['2','4','8','3','6'],4),ans:String(n),why:`${nm[0].toUpperCase()+nm.slice(1)} vale ${A[0]} movimenti, ogni ${sm==='crome'?'croma':'semiminima'} ${A[1]===1?'1':'½'}: ${n}.`}}
    return {q:'Quanti movimenti vale questa figura (in 4/4)?',fig:tRhy([x[0]]),o:tOpts(fmt(x[0]),['4','3','2','1','½','1 e ½'],4),ans:fmt(x[0]),why:`È ${x[1]}: vale ${fmt(x[0])} ${x[0]===1?'movimento':'movimenti'}.`}},
  bar(){const ts=tPick([[4,4],[3,4],[2,4]]),N=ts[0],FIG=[[2,'Minima (2)'],[1,'Semiminima (1)'],[3,'Minima col punto (3)'],[4,'Semibreve (4)']];let parts,miss;
    for(let k=0;k<50;k++){const m=tPick(FIG.filter(f=>f[0]<N||(N===4&&f[0]<4))),rest=N-m[0];if(rest<0)continue;const p=[];let left=rest;while(left>0){const v=tPick([1,1,2,.5].filter(v=>v<=left));if(v===.5){if(left>=1){p.push(.5,.5);left-=1}continue}p.push(v);left-=v}
      parts=p;miss=m;break}
    const pos=tRnd(parts.length+1),durs=[...parts.slice(0,pos),'?',...parts.slice(pos)],names=FIG.map(f=>f[1]);
    return {q:`In ${N}/4: quale figura completa la battuta?`,fig:tRhy(durs,ts),o:tOpts(miss[1],names.filter(n=>n!==miss[1]),3),ans:miss[1],why:`In ${N}/4 servono ${N} movimenti: le altre figure ne fanno ${N-miss[0]}, ne manca ${miss[0]}.`}},
  rh(){const CELLS=[[1],[2],[.5,.5],[1],[.5,.5]],mk=()=>{let left=4,r=[];while(left>0){const c=tPick(CELLS.filter(c=>c.reduce((a,b)=>a+b,0)<=left));r.push(...c);left-=c.reduce((a,b)=>a+b,0)}return r};
    const a=mk(),set=[a];for(let k=0;k<40&&set.length<3;k++){const b=mk();if(!set.some(x=>x.join()===b.join()))set.push(b)}
    const o=shuffle(set.map(x=>x.join(',')));
    return {q:'Ascolta (4 click di attacco, poi la battuta) e scegli il ritmo che hai sentito.',play:{rhythm:a,bpm:76},html:true,o,ans:a.join(','),optHtml:v=>tRhy(v.split(',').map(Number)),why:'Conta «uno, due, tre, quattro» insieme ai click: le note lunghe lasciano spazi senza suono.'}},
  inum(u){const a=tN(tD('C4')+tRnd(6)),num=2+tRnd(7),b=tN(a.d+num-1);
    return {q:'Che intervallo è? (conta i nomi delle note)',fig:tStaff('treble',[a,b]),o:tOpts(num+'ª',['2ª','3ª','4ª','5ª','6ª','7ª','8ª'],4),ans:num+'ª',why:`${tName(a)} → ${tName(b)}: ${num} note contando la prima e l'ultima.`}},
  iq(){let a,b,num,q;for(let k=0;k<60;k++){a=tN(tD('C4')+tRnd(7),tRnd(6)?0:tPick([1,-1]));num=2+tRnd(7);const opt=tPick(T_IVQ[num]);q=opt[1];b=tUp(a,num-1,opt[0]);if(tOk([a,b]))break}
    const right=tIvName(num,q),pool=[...(T_IVQ[num].map(x=>tIvName(num,x[1]))),...(T_IVQ[num-1]||[]).map(x=>tIvName(num-1,x[1])),...(T_IVQ[num+1]||[]).map(x=>tIvName(num+1,x[1])),tIvName(num,'eccedente')];
    const st=tMidi(b)-tMidi(a);return {q:`${tName(a)} – ${tName(b)}: che intervallo è?`,fig:tStaff('treble',[a,b]),o:tOpts(right,pool,4),ans:right,why:`${num} note di distanza e ${st} semitoni: ${right}.`}},
  ie(u){const L=u&&u.id==='t8'?[[4,'3ª maggiore'],[3,'3ª minore'],[7,'5ª giusta'],[5,'4ª giusta']]:[[2,'2ª'],[4,'3ª'],[7,'5ª'],[12,'8ª']],x=tPick(L),lo=55+tRnd(10);
    return {q:'Ascolta le due note: che intervallo è?',play:{notes:[lo,lo+x[0]]},o:shuffle(L.map(y=>y[1])),ans:x[1],why:`Erano ${x[0]} semitoni: ${x[1]}.${x[0]===12?' L\'ottava suona come la stessa nota più alta.':x[0]===7?' La quinta è «vuota» e stabile.':''}`}},
  sc(){const t=tPick(T_KEYS),sc=tScale(t),k=tRnd(3),key=tName(t)+' maggiore';
    if(k===0){const g=1+tRnd(6),r=sc[g];return {q:`Qual è il ${['I','II','III','IV','V','VI','VII'][g]} grado di ${key}?`,o:tOpts(tName(r),[tName(tN(r.d,r.a?0:1)),tName(tN(r.d,r.a?0:-1)),tName(sc[(g+1)%7]),tName(sc[g-1]),tName(tN(r.d+1))],4),ans:tName(r),why:`${key}: ${sc.map(tName).join(' ')}.`}}
    if(k===1){const g=1+tRnd(6),show=sc.map((n,i)=>i===g?'_':tName(n)).join(' '),r=sc[g];return {q:`Quale nota manca in ${key}? ${show}`,o:tOpts(tName(r),[tName(tN(r.d,r.a?0:1)),tName(tN(r.d,r.a?0:-1)),tName(tN(r.d+1)),tName(tN(r.d-1))],4),ans:tName(r),why:`Lo schema T T S T T T S dà ${tName(r)} al ${g+1}° posto.`}}
    const acc=sc.filter(n=>n.a).map(tName),r=acc.length?acc.join(' e '):'nessuna',pool=['nessuna','Fa♯','Fa♯ e Do♯','Si♭','Fa♯ e Do♯ e Sol♯','Si♭ e Mi♭','Do♯','Sol♯'];
    return {q:`Quali alterazioni ha la scala di ${key}?`,o:tOpts(r,pool,4),ans:r,why:`${key}: ${sc.map(tName).join(' ')}.`}},
  tr(){let r,k,n;for(let i=0;i<60;i++){r=tN(tD('C4')+tRnd(7),tRnd(6)?0:tPick([1,-1]));k=tPick(['maggiore','minore','maggiore','minore','diminuito']);n=tTriad(r,k);if(tOk(n))break}
    const name=tName(r)+' '+k;
    if(tRnd(2)){const alts=[tTriad(r,k==='maggiore'?'minore':'maggiore'),tTriad(tN(r.d+1),k),[r,tUp(r,2,T_TRI[k][0]),tUp(r,3,5)]].filter(tOk).map(tList);
      return {q:`Quali note formano l'accordo di ${name}?`,o:tOpts(tList(n),alts,4),ans:tList(n),why:`Fondamentale, terza ${k==='maggiore'?'maggiore (4 semitoni)':'minore (3 semitoni)'} e quinta ${k==='diminuito'?'diminuita':'giusta'}.`}}
    return {q:`${tList(n)}: che accordo è?`,fig:tStaff('treble',n,true),o:['maggiore','minore','diminuito'].map(x=>tName(r)+' '+x),ans:name,why:`Da ${tName(n[0])} a ${tName(n[1])} ci sono ${tMidi(n[1])-tMidi(n[0])} semitoni: terza ${tMidi(n[1])-tMidi(n[0])===4?'maggiore':'minore'}${k==='diminuito'?', e la quinta è diminuita':''}.`}},
  te(){const k=tRnd(2)?'maggiore':'minore',root=55+tRnd(8),n=[root,root+(k==='maggiore'?4:3),root+7];
    return {q:'Ascolta l\'accordo (poi le sue note una alla volta): è maggiore o minore?',play:{notes:n,harm:true,arp:true},o:['Maggiore','Minore'],ans:k==='maggiore'?'Maggiore':'Minore',why:k==='maggiore'?'Suono luminoso: la terza è maggiore (4 semitoni).':'Suono più scuro: la terza è minore (3 semitoni).'}},
  deg(){const t=tPick(T_KEYS),sc=tScale(t),K=['maggiore','minore','minore','maggiore','maggiore','minore','diminuito'],key=tName(t)+' maggiore';
    if(tRnd(3)===0){const r=[0,3,4].map(i=>tName(sc[i])).join(' – ');const pool=[[0,3,5],[0,4,5],[1,3,4],[0,2,4]].map(a=>a.map(i=>tName(sc[i])).join(' – '));
      return {q:`Quali sono gli accordi del I, IV e V grado in ${key}?`,o:tOpts(r,pool,4),ans:r,why:`I = ${tName(sc[0])}, IV = ${tName(sc[3])}, V = ${tName(sc[4])}: tutti maggiori.`}}
    const g=tRnd(7),r=tName(sc[g])+' '+K[g],pool=['maggiore','minore','diminuito'].map(x=>tName(sc[g])+' '+x).concat([tName(sc[(g+1)%7])+' '+K[(g+1)%7]]);
    return {q:`In ${key}, qual è l'accordo del ${['I','II','III','IV','V','VI','VII'][g]} grado?`,o:tOpts(r,pool,4),ans:r,why:`Schema della scala maggiore: I magg., II min., III min., IV magg., V magg., VI min., VII dim.`}},
  sev(){let r,k,n;for(let i=0;i<60;i++){r=tN(tD('C4')+tRnd(7),tRnd(6)?0:tPick([1,-1]));k=tPick(['maj7','7','m7']);n=tSev(r,k);if(tOk(n))break}
    const sym=x=>tName(r)+({maj7:'maj7','7':'7',m7:'m7'}[x]),right=sym(k);
    if(tRnd(2))return {q:`${tList(n)}: che accordo è?`,fig:tStaff('treble',n,true),o:shuffle(['maj7','7','m7'].map(sym).concat(tName(r))),ans:right,why:{maj7:'Triade maggiore + settima maggiore (11 semitoni dalla fondamentale).','7':'Triade maggiore + settima minore: settima di dominante.',m7:'Triade minore + settima minore.'}[k]};
    const alts=['maj7','7','m7'].filter(x=>x!==k).map(x=>tList(tSev(r,x))).filter((x,i,a)=>a.indexOf(x)===i);
    return {q:`Quali note formano ${right}?`,o:tOpts(tList(n),alts.concat(tList(tTriad(r,'maggiore'))),4),ans:tList(n),why:{maj7:'Triade maggiore + settima maggiore.','7':'Triade maggiore + settima minore.',m7:'Triade minore + settima minore.'}[k]}}
};
/* 20 domande: tre quarti dall'unità, un quarto di ripasso dalle unità già completate (allenamento: tutte quelle completate) */
function teoQuestions(ui){const U=TEO().units,r=teoRec(),done=U.filter(u=>(r.u[u.id]||{}).done),out=[];
  const own=ui>=0?U[ui]:null,rev=done.filter(u=>!own||u.id!==own.id);
  for(let i=0;i<TQ;i++){const u=own&&(!rev.length||i%4!==3)?own:tPick(rev.length?rev:[own||U[0]]),g=tPick(u.gen);
    let q;for(let k=0;k<6;k++){q=TGEN[g](u);if(!out.some(x=>x.q===q.q&&x.ans===q.ans&&(x.fig||'')===(q.fig||'')&&JSON.stringify(x.play||0)===JSON.stringify(q.play||0)))break}out.push({...q,u:u.id,g})}
  return out}

/* ---------- dati ---------- */
const teoRec=()=>{const r=itemsOf('teoria')[0];return {_k:'teoria',id:'teoria',u:{},days:{},...(r||{})}};
const teoOpen=(r,i)=>i===0||!!(r.u[TEO().units[i-1].id]||{}).done;
function teoNext(){const U=TEO().units,r=teoRec();const i=U.findIndex((u,k)=>teoOpen(r,k)&&!(r.u[u.id]||{}).done);return i<0?null:{i,u:U[i]}}

/* ---------- viste ---------- */
function teoHead(){return `<header class="top"><button class="ib" data-act="teoback" aria-label="Indietro">‹</button><h1><span class="kick">Crescita</span>Teoria</h1><span style="width:44px"></span></header>`}
function teoBlock(b){switch(b.k){
  case 'p':return `<div class="blk">${b.h?`<h3>${esc(b.h)}</h3>`:''}<p>${mdl(b.x)}</p></div>`;
  case 'tip':return `<div class="blk tipb"><span class="tav">T</span><p>${mdl(b.x)}</p></div>`;
  case 'table':return `<div class="blk">${b.h?`<h3>${esc(b.h)}</h3>`:''}<div class="tabw"><table class="ltab">${b.rows.map((row,i)=>`<tr>${row.map(c=>i?`<td>${mdl(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div></div>`;
  case 'kb':return `<figure class="blk fig">${svgKb(b.from,b.to,b.marks)}${b.cap?`<figcaption>${esc(b.cap)}</figcaption>`:''}</figure>`;
  case 'staff':return `<figure class="blk fig">${svgStaff(b.clef,b.notes,b.names)}${b.cap?`<figcaption>${esc(b.cap)}</figcaption>`:''}</figure>`;
  default:return ''}}
function teoPath(){const U=TEO().units,r=teoRec(),nx=teoNext(),nd=U.filter(u=>(r.u[u.id]||{}).done).length;
  return `<section class="panel rise" style="--i:0"><div class="tbub in"><span class="tav big">T</span><div><em>Teoria per pianoforte e chitarra</em><p>${nx?`Prossima: <b>unità ${nx.i+1} · ${esc(nx.u.t)}</b>. Leggi la spiegazione (5 minuti), poi 20 domande sempre diverse. Con 16 giuste su 20 l'unità è completata.`:'Hai completato tutte le unità: usa l\'allenamento misto per tenerle fresche.'}</p></div></div>
    <div class="btns">${nx?`<button class="btn pri" data-act="teounit" data-v="${nx.i}">Continua</button>`:''}${nd?`<button class="btn" data-act="teomix">Allenamento misto · 20 domande</button>`:''}</div></section>
   <section class="panel"><h2>Unità <span class="mut num" style="font-size:14px">${nd}/${U.length}</span></h2>${U.map((u,i)=>{const s=r.u[u.id]||{},open=teoOpen(r,i);
     return `<button class="teo-u${s.done?' done':''}${open?'':' lock'}" ${open?`data-act="teounit" data-v="${i}"`:'disabled'}><span class="n">${s.done?ico('check'):open?i+1:ico('lock')}</span><span class="tx"><b>${esc(u.t)}</b><em>${s.best!==undefined?'migliore: '+s.best+'/20':open?'da fare':'si sblocca con l\'unità '+i}</em></span></button>`}).join('')}</section>
   <p class="note" style="text-align:center">Vuoi altri esercizi? Su <b>Musicca</b> (sito gratuito) trovi esercitazioni sugli stessi argomenti.</p>`}
function teoLesson(i){const u=TEO().units[i];
  return `<section class="panel les rise" style="--i:0"><p class="kick">Unità ${i+1} · ${u.min} minuti</p><h2>${esc(u.t)}</h2><p class="lede">${esc(u.intro)}</p>${u.blocks.map(teoBlock).join('')}
   <div class="btns" style="margin-top:14px"><button class="btn pri full" data-act="teostart" data-v="${i}">Esercizi · 20 domande</button></div></section>`}
function teoEx(){const T=S.teo,e=T.qs[T.i],U=TEO().units,u=U.find(x=>x.id===e.u),ans=T.sel!==null;
  const opt=(o,k)=>{const cls=ans?(o===e.ans?' ok':T.sel===k?' ko':''):'';return `<button class="teo-o${cls}${e.html?' wide':''}" data-act="teoans" data-v="${k}"${ans?' disabled':''}>${e.html?e.optHtml(o):esc(o)}</button>`};
  return `<section class="panel teo-q"><div class="teo-bar" aria-hidden="true"><span style="width:${(T.i/T.qs.length*100).toFixed(1)}%"></span></div>
   <p class="kick">Domanda ${T.i+1} di ${T.qs.length} · ${T.ui>=0&&u?'unità '+(TEO().units.indexOf(u)+1):'ripasso'}${T.ui>=0&&u&&u.id!==TEO().units[T.ui].id?' (ripasso)':''}</p><h2 class="teo-qt">${esc(e.q)}</h2>
   ${e.fig?`<div class="teo-fig">${e.fig}</div>`:''}${e.play?`<button class="btn teo-play" data-act="teoplay">${ico('vol')} Ascolta${T.played?' di nuovo':''}</button>`:''}
   <div class="teo-os${e.html||e.o.some(o=>o.length>11)?' col':''}">${e.o.map(opt).join('')}</div>
   ${ans?`<div class="teo-fb ${e.o[T.sel]===e.ans?'ok':'ko'}"><b>${e.o[T.sel]===e.ans?'Giusto.':'Non proprio.'}</b> ${esc(e.why)}</div><button class="btn pri full" data-act="teonext">${T.i+1<T.qs.length?'Continua':'Vedi il risultato'}</button>`:''}</section>`}
function teoEnd(){const T=S.teo,U=TEO().units,u=T.ui>=0?U[T.ui]:null,ok=T.ok,pass=ok>=16;
  return `<section class="panel teo-end rise" style="--i:0"><p class="kick">${u?'Unità '+(T.ui+1):'Allenamento misto'}</p><h2>${ok} su ${T.qs.length}</h2>
   <p>${u?(pass?`Unità completata${T.ui+1<U.length?': si sblocca «'+esc(U[T.ui+1].t)+'».':'.'}`:'Per completare l\'unità servono 16 risposte giuste: rileggi la spiegazione e riprova, le domande saranno diverse.'):'Ottimo ripasso.'}</p>
   ${T.wrong.length?`<h3>Da rivedere</h3><ul class="teo-wr">${T.wrong.slice(0,5).map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
   <div class="btns"><button class="btn pri" data-act="teoclose">Fatto</button>${u&&!pass?`<button class="btn" data-act="teostart" data-v="${T.ui}">Riprova</button>`:''}</div></section>`}
function teoView(){return teoHead()+(S.teo?(S.teo.end?teoEnd():teoEx()):S.teoU!=null?teoLesson(S.teoU):teoPath())}
V.teoria=teoView;
/* scheda nei corsi di pianoforte e chitarra */
function teoCard(){const nx=teoNext(),r=teoRec(),U=TEO().units,nd=U.filter(u=>(r.u[u.id]||{}).done).length;
  return `<section class="panel teo-card rise" style="--i:1"><button class="cont" data-act="teogo"><span>${ico('music')}</span><div><em>Teoria musicale · ${nd}/${U.length}</em><b>${nx?'Unità '+(nx.i+1)+': '+esc(nx.u.t):'Allenamento misto'}</b><i>Spiegazione e 20 domande, 10-15 minuti</i></div></button></section>`}
for(const v of ['pianoforte','chitarra']){const f=V[v];V[v]=()=>{const h=f();if(S.les||!TEO().units.length)return h;const i=h.indexOf('</section>');return i<0?h+teoCard():h.slice(0,i+10)+teoCard()+h.slice(i+10)}}

/* ---------- azioni ---------- */
const TEO_ACTS=new Set(['teogo','teoback','teounit','teostart','teomix','teoans','teonext','teoplay','teoclose']);
async function teoAct(act,el){const v=el.dataset.v;
  if(act==='teogo'){S.teoFrom=S.view;S.teo=null;S.teoU=null;go('teoria');return}
  if(act==='teoback'){if(S.teo&&!S.teo.end){S.teo=null}else if(S.teo){S.teo=null;S.teoU=null}else if(S.teoU!=null)S.teoU=null;else{go(S.teoFrom||'crescita');return}draw();scrollTo(0,0);return}
  if(act==='teounit'){S.teoU=Number(v);S.teo=null;draw();scrollTo(0,0);return}
  if(act==='teostart'||act==='teomix'){const ui=act==='teomix'?-1:Number(v);S.teo={ui,qs:teoQuestions(ui),i:0,sel:null,ok:0,wrong:[],t0:Date.now(),played:false};draw();scrollTo(0,0);teoAuto();return}
  if(act==='teoplay'){tPlay(S.teo.qs[S.teo.i].play);if(!S.teo.played){S.teo.played=true;draw()}return}
  if(act==='teoans'){const T=S.teo;if(T.sel!==null)return;T.sel=Number(v);const e=T.qs[T.i];if(e.o[T.sel]===e.ans)T.ok++;else T.wrong.push(e.q.replace(/\?$/,'')+' → '+(e.ansTxt||(e.html?'ascolta di nuovo il ritmo':e.ans)));draw();return}
  if(act==='teonext'){const T=S.teo;if(T.i+1<T.qs.length){T.i++;T.sel=null;T.played=false;draw();teoAuto()}else await teoFinish();scrollTo(0,0);return}
  if(act==='teoclose'){S.teo=null;S.teoU=null;draw();scrollTo(0,0);return}}
/* le domande d'ascolto partono da sole quando l'audio è già stato sbloccato da un tocco */
function teoAuto(){const e=S.teo&&S.teo.qs[S.teo.i];if(e&&e.play&&TAC&&TAC.state==='running')setTimeout(()=>tPlay(e.play),250)}
async function teoFinish(){const T=S.teo,U=TEO().units,r=teoRec(),t=todayStr(),min=Math.max(1,Math.round((Date.now()-T.t0)/60000));T.end=true;const u={...r.u};
  if(T.ui>=0){const id=U[T.ui].id,o=u[id]||{};u[id]={...o,best:Math.max(o.best||0,T.ok),n:(o.n||0)+1,done:!!o.done||T.ok>=16,last:t}}
  S.quiet=true;await saveItems([{...r,u,days:{...r.days,[t]:(r.days[t]||0)+min}}]);S.quiet=false;draw()}
