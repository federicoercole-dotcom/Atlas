/* ===================== HOME: LA SFERA =====================
   In quest'ordine: la sfera con il prossimo impegno, il punto a parole, saldo, prossimi tre impegni, scadenze.
   Tutto il resto (cose da decidere, attività, aree, «Tengo d'occhio») sta un tocco più in là, nella scheda «Il punto» (150).
   Toccare la sfera accende il microfono; la tastiera in alto a destra apre la stessa barra senza microfono. */
const nextEvents=n=>{const t=todayStr(),hm=nowHM(),out=[];for(let i=0;i<14&&out.length<n;i++){const d=addDays(t,i);for(const e of dayEvents(d))if(i||!e.time||evEnd(e)>hm)out.push({e,d})}return out.slice(0,n)};
/* scadenze e bollette aperte nei prossimi 30 giorni, le scadute per prime */
function nextDue(){const lim=addDays(todayStr(),30),out=[];
  for(const x of S.settings.deadlines||[])if(x.date<=lim)out.push({k:'dl',id:x.id,d:x.date,t:x.name,a:x.amount||0});
  for(const b of billsOpen())if(b.due<=lim)out.push({k:'bill',id:b.id,d:b.due,t:(b.pay==='rid'?'Addebito ':'Bolletta ')+billName(b),a:b.amount});
  return out.sort((a,b)=>a.d.localeCompare(b.d))}
const minsTo=(d,time)=>Math.max(1,Math.round((new Date(d+'T'+time+':00')-new Date())/6e4));
const durBreve=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60:'');
const durVoce=m=>{const h=Math.floor(m/60),r=m%60;return !h?(r===1?'un minuto':r+' minuti'):(h===1?"un'ora":h+' ore')+(r?r===1?' e un minuto':` e ${r} minuti`:'')};
/* la frase della Home; ** ** segna le parole in evidenza */
function homeSay(){const t=todayStr(),hm=nowHM(),name=userName(),g=greetNow()+(name?' '+name:''),ev=dayEvents(t).filter(e=>e.time),cur=ev.find(e=>e.time<=hm&&evEnd(e)>hm),nx=nextEvent(),oggi=nx&&nx.d===t,left=ev.filter(e=>e.time>hm).length,fr=freeNow();
  if(cur)return `${g}. Adesso **${cur.title}**, fino alle ${evEnd(cur)}.`+(oggi?` Poi ${nx.e.title} alle ${nx.e.time}.`:'');
  if(oggi){const m=minsTo(t,nx.e.time),dopo=ev.length>left;
    if(m<=45)return `${g}. ${m===1?'Manca':'Mancano'} **${durVoce(m)}**: è ora di prepararti.`;
    return (left===1?`${g}, oggi ${dopo?'ti resta':'hai'} un solo impegno, fra **${durVoce(m)}**.`:`${g}, oggi ti ${dopo?'restano':'aspettano'} **${left} impegni**. Il ${dopo?'prossimo':'primo'} è fra **${durVoce(m)}**.`)+(fr?` Intanto: «${fr.title.length>40?cut(fr.title,39)+'…':fr.title}».`:'')}
  const sera=dayPhase()==='sera',fine=sera||ev.length?'per oggi hai finito':'oggi niente orari';
  return nx?`${g}, ${fine}. ${nx.d===addDays(t,1)?`Domani si comincia alle **${nx.e.time}**.`:`Il prossimo impegno è **${new Date(nx.d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})}** alle ${nx.e.time}.`}`:`${g}, ${fine}. Niente in vista.`}
const homeLine=()=>homeSay().replace(/\*\*/g,'');
const homeLineHtml=()=>esc(homeSay()).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function cuoreHtml(){const n=nextEvent();if(!n)return `<small>Oggi</small><b class="num">${nowHM()}</b><span>Niente in vista</span>`;
  const g=daysTo(n.d);return `<small>${g===0?'Fra '+durBreve(minsTo(n.d,n.e.time)):g===1?'Domani':cap(shortDate(n.d))}</small><b class="num">${n.e.time}</b><span class="l2">${esc(n.e.title)}</span>`}
/* la giornata sull'anello: 24 ore in senso orario, mezzanotte in basso, un punto per impegno */
const oreNow=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60};
function anelloHtml(vuoto){const ora=oreNow(),pt=(o,r)=>{const a=o/12*Math.PI+Math.PI/2;return [106+r*Math.cos(a),106+r*Math.sin(a)].map(v=>v.toFixed(1))};let s='';
  for(let i=0;i<96;i++){const o=i/4,g=i%24===0,m=i%4===0,[a,b]=pt(o,g?95:m?98:100),[c,d]=pt(o,103),su=o<=ora;s+=`<path d="M${a} ${b}L${c} ${d}" stroke="${su?'var(--luce)':'#fff'}" stroke-width="${g?1.8:1}" opacity="${su?(m?1:.7):(m?.6:.3)}"/>`}
  if(!vuoto)for(const e of dayEvents(todayStr()))if(e.time){const o=mm(e.time)/60,[x,y]=pt(o,99.5);s+=`<circle cx="${x}" cy="${y}" r="5.5" fill="${o<=ora?'var(--luce)':'#0c1222'}" stroke="#fff" stroke-width="1.8"/>`}
  const [x,y]=pt(ora,108),[u,w]=pt(ora,92);return `<svg viewBox="0 0 212 212" aria-hidden="true" stroke-linecap="round">${s}<path d="M${u} ${w}L${x} ${y}" stroke="var(--luce)" stroke-width="3.2"/></svg>`}
const SFERA_CHIEDI=['Quanto posso spendere?','Quali scadenze ho?','Cosa ho domani?'];
const TASTI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>';
function homeView(){const t=todayStr(),todo=todoList(),urg=todo.some(x=>x.p<=1),fare=openTasks().filter(x=>x.due&&x.due<=t).length,B=balances(),sp=spendToday(),cn=B.list.filter(x=>x.a.incl!==false),noti=cn.filter(x=>x.b!==null).length,sal=B.any?eur(B.total):'',ev=nextEvents(3),due=nextDue(),n=due.length;
  const pil=todo.length?todo.length+' da decidere':fare?fare+' da fare':'Tutto a posto';
  return `<div class="jar${S.chiedi?' chiedi':''}${S.scrivi?' scrive':''}" id="jar"><div class="jdentro">
  <header class="jtop"><button class="jpil${urg?' urg':''}" data-go="punto" data-vetro="22">${pil}</button><p class="hm-date">${S.offline?'<i class="off"></i>Offline':esc(new Date(t+'T12:00:00').toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short'}))}</p><button class="jtas" data-act="scrivi" data-vetro="22" aria-label="${S.chiedi?'Chiudi la barra':'Scrivi ad Atlas'}">${S.chiedi?'<span aria-hidden="true">×</span>':TASTI}</button></header>
  <button class="jsfera" data-act="mic" data-v="say2" data-vetro="sfera" aria-label="Parla con Atlas">${anelloHtml()}<span class="jcuore" id="jcuore">${cuoreHtml()}</span><span class="jcuore asc"><em>Ti ascolto</em></span><span class="jcuore chi"><em>Tocca e parla</em></span><span class="jcuore par"><em>Tocca per fermarmi</em></span></button>
  <p class="hm-line" id="hmline">${homeLineHtml()}</p><div class="hx-ans" id="hxans"${S.ans?'':' hidden'}>${ansHtml(S.ans)}</div>
  <div class="jchiedi"><label class="say hx-cmd" data-vetro="24"><input id="say2" placeholder="Scrivi qui" enterkeyhint="go" autocomplete="off" aria-label="Chiedi o comanda"><button class="clipb" data-act="clip" aria-label="Incolla da Apple Pay o Siri"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9.5 11h5M9.5 15h3"/></svg></button><button class="go" data-act="say2" aria-label="Esegui">→</button></label>
   ${SFERA_CHIEDI.map(q=>`<button class="jdom" data-act="askq" data-v="${q}" data-vetro="23">${q}</button>`).join('')}<button class="jdom" data-act="speak" data-vetro="23">Leggimi il punto</button></div>
  <div class="jlastre"><button class="jl jsal${sal.length>12?' lungo':''}" data-vetro="26" data-k="s" data-go="${noti&&noti===cn.length?'oggi':'xconti'}"><span><small>Saldo${B.any&&noti<cn.length?` · ${noti} ${plur(noti,'conto','conti')} su ${cn.length}`:''}</small>${B.any?`<b class="num">${sal}</b>`:'<b class="no">Imposta i saldi</b>'}</span>${sp!==null?`<span class="og"><small>Per oggi</small><b class="num">${eur0(sp)}</b></span>`:''}</button>
   <section class="jl" data-vetro="26" data-k="i" aria-label="Prossimi impegni">${ev.map(({e,d})=>{const g=daysTo(d),lab=g===0?'':g===1?'Domani':cap(new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'short',day:'numeric'}));return `<button class="jr${e.title.length>24?' giu':''}" data-act="form" data-k="ev" data-id="${e.id}" data-v="${d}"><span class="num">${e.time||'Tutto'}</span><span class="l2">${esc(e.title)}</span><small>${lab}</small></button>`}).join('')||'<button class="jr vuota" data-go="agenda"><span class="l2">Nessun impegno nei prossimi 14 giorni</span></button>'}</section>
   <section class="jl" data-vetro="26" data-k="c" aria-label="Scadenze">${due.slice(0,n===3?3:2).map(x=>{const a=x.a?eur(x.a):'';return `<button class="jr sd${a.length>9?' giu':''}" data-act="form" data-k="${x.k}" data-id="${x.id}"><span class="num${x.d<t?' tardi':''}">${x.d<t?'Scaduta':esc(cap(shortDate(x.d)))}</span><span class="l2">${esc(x.t)}</span><small class="num">${a}</small></button>`}).join('')}${n>3?`<button class="jr vuota" data-go="piano" data-sec="pscad2"><span class="l2">Altre ${n-2} entro 30 giorni</span></button>`:n?'':'<button class="jr vuota" data-go="piano" data-sec="pscad2"><span class="l2">Nessuna scadenza nei prossimi 30 giorni</span></button>'}</section></div></div></div>`}
/* barra aperta o chiusa, senza ridisegnare: su iPhone la tastiera si apre solo dentro il tocco */
/* con la tastiera aperta restano barra e suggerimenti, in alto: così l'iPhone non ha motivo di spostare la pagina */
const jarScrive=on=>{S.scrivi=on;document.getElementById('jar')?.classList.toggle('scrive',on)};
const jarMuto=on=>{const e=document.querySelector('.jcuore.chi em');if(e)e.textContent=on?'Non ti ho sentito. Riprova':'Tocca e parla'};
function jarChiedi(on,scrivi){S.chiedi=on;const j=document.getElementById('jar');if(!j)return;jarScrive(!!(on&&scrivi));jarMuto(false);j.classList.toggle('chiedi',on);const b=j.querySelector('.jtas');b.setAttribute('aria-label',on?'Chiudi la barra':'Scrivi ad Atlas');b.innerHTML=on?'<span aria-hidden="true">×</span>':TASTI;
  if(on){cmdEnd();jarFuoco('');j.scrollTop=0;if(scrivi)document.getElementById('say2').focus()}else micStop();Jar.sveglia()}
/* la lastra di cui parla la risposta viene avanti, le altre arretrano */
const jarTema=q=>{const t=nrm(q||'');return /(spend|speso|spes|saldo|budget|resta|conti)/.test(t)?'s':/(scad|bollett|pagare)/.test(t)?'c':/(oggi|domani|agenda|impegn|giornata|libero|appuntament|settimana|lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica)/.test(t)?'i':''};
function jarFuoco(k){document.querySelectorAll('.jl').forEach(l=>{l.classList.toggle('ind',!!k&&l.dataset.k!==k);l.style.order=k&&l.dataset.k===k?-1:0})}
function jarRisposta(q){if(!document.getElementById('jar'))return;S.chiedi=false;const j=document.getElementById('jar');jarChiudi(j);j.scrollTop=0;jarFuoco(jarTema(q));Jar.sveglia()}
function jarChiudi(j){jarScrive(false);j.classList.remove('chiedi');const b=j.querySelector('.jtas');b.innerHTML=TASTI;b.setAttribute('aria-label','Scrivi ad Atlas')}
/* ogni mezzo minuto: testi che dipendono dall'ora */
function jarOra(){const c=document.getElementById('jcuore');if(!c)return;const h=cuoreHtml();if(c.innerHTML!==h)c.innerHTML=h;const s=c.parentElement.querySelector('svg');if(s)s.outerHTML=anelloHtml();Jar.sveglia()}

/* ---------- l'ora vera: dove sono sole e luna a Roma, e quale scena ne viene ---------- */
/* momento: [scena, luce, tinta del vetro, direzione della luce, stelle, foschia, luminosità] */
const SCENE={notte:['notte',[1,.72,.44],[.022,.036,.075],[-.5,.86],1,.10,1],aurora:['aurora',[1,.70,.56],[.03,.05,.13],[-.6,.8],.35,.35,1],alba:['alba',[1,.66,.52],[.085,.06,.13],[-.93,.36],0,.5,1],mattina:['mattina',[1,.86,.70],[.03,.055,.085],[-.8,.6],0,.3,1.4],mezzogiorno:['mezzogiorno',[1,.93,.80],[.03,.06,.075],[-.35,.94],0,.06,1.3],pomeriggio:['pomeriggio',[1,.82,.58],[.035,.055,.07],[.75,.66],0,.1,1.4],tramonto:['tramonto',[1,.62,.42],[.05,.05,.115],[.94,.34],0,.2,1.12],crepuscolo:['crepuscolo',[1,.68,.5],[.028,.042,.11],[.6,.8],.4,.2,1]};
function soleRoma(now){const G=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5),b=2*Math.PI*(G-81)/364,dec=-.4091*Math.cos(2*Math.PI*(G+10)/365),eq=(9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b))/60,LAT=.7313;
  const noon=12-now.getTimezoneOffset()/60-12.5/15-eq,half=Math.acos((Math.sin(-.0145)-Math.sin(LAT)*Math.sin(dec))/(Math.cos(LAT)*Math.cos(dec)))*12/Math.PI;return {noon,alba:noon-half,tram:noon+half}}
const faseLuna=now=>((+now/864e5-10962.76)/29.530588%1+1)%1*2*Math.PI; /* 0 nuova, π piena */
function jarMomento(now){const {noon,alba,tram}=soleRoma(now),ora=now.getHours()+now.getMinutes()/60,Q=[[alba-1.7,'notte'],[alba-.55,'aurora'],[alba+.3,'alba'],[alba+1.9,'mattina'],[noon,'mezzogiorno'],[tram-1.5,'pomeriggio'],[tram-.1,'tramonto'],[tram+.7,'crepuscolo'],[tram+1.8,'notte']];
  const t=ora<Q[0][0]?ora+24:ora;let i=Q.length-1;while(i>0&&t<Q[i][0])i--;const A=SCENE[Q[i][1]],B=SCENE[(Q[i+1]||Q[0])[1]],k=i===Q.length-1?0:Math.min(1,(t-Q[i][0])/(Q[i+1][0]-Q[i][0])),n=(a,b)=>a+(b-a)*k,v=j=>A[j].map((x,z)=>n(x,B[j][z])),L=v(3),m=Math.hypot(...L);
  const nott=((ora<12?ora+24:ora)-(tram+.3))/(alba+24-tram-.6),st=n(A[4],B[4]);
  return {a:A[0],b:B[0],M:k,luce:v(1),tinta:v(2),L:[L[0]/m,L[1]/m],stelle:st,foschia:n(A[5],B[5]),gua:n(A[6],B[6]),fase:faseLuna(now),velo:[.42,.46,.6],luna:[.935-.045*nott,.27-.10*Math.sin(Math.PI*nott),nott>0&&nott<1?Math.min(1,st*1.6):0]}}

/* ---------- il motore: disegna solo quando serve ----------
   Movimento o voce: ogni fotogramma. Home ferma: circa 30 al secondo, e dopo 40 secondi senza tocchi si ferma del tutto.
   Non gira mai con un foglio aperto, in un'altra scheda, con l'app in secondo piano, con «Riduci movimento» o con la scena «ferma».
   Se il telefono non ce la fa abbassa la risoluzione; senza WebGL restano immagine fissa e vetro CSS (classe `jfisso`). */
const Jar=(()=>{let V=null,box,gl,ve,cn,C=null,W=0,H=0,sc=1,qual=2,lenti=0,T=0,ult=0,raf=0,toccoT=0,voce=0,persi=false,pronto=false,minuto='';const til=[0,0],mira=[0,0],op=new WeakMap();
  const ferma=()=>ls.get('scena')==='ferma'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const attiva=()=>(S.phase!=='app'||S.view==='home')&&document.visibilityState==='visible'&&!ov.classList.contains('open')&&!!document.getElementById('jar');
  const fisso=()=>{document.body.classList.toggle('jfisso',!pronto);if(C)box.style.backgroundImage=`url(scena/${C.M<.5?C.a:C.b}.webp)`};
  function crea(){box=document.createElement('div');box.id='jscena';box.setAttribute('aria-hidden','true');document.body.prepend(box);cn=document.createElement('canvas');cn.id='jnav';cn.setAttribute('aria-hidden','true');document.body.append(cn);ve=document.createElement('canvas');ve.className='jvetri';ve.setAttribute('aria-hidden','true');motore()}
  function motore(){V=null;pronto=false;W=0;if(gl)gl.remove();gl=document.createElement('canvas');box.append(gl);
    gl.addEventListener('webglcontextlost',e=>{e.preventDefault();V=null;pronto=false;persi=true;fisso();if(document.visibilityState==='visible')setTimeout(ripara,300)});
    try{V=new Vetro(gl)}catch(e){gl.remove();gl=null}}
  function ripara(){if(persi&&attiva()){persi=false;motore();momento(true);sveglia()}}
  function momento(forza){const n=new Date(),k=n.getHours()*60+n.getMinutes();if(!forza&&k===minuto)return;minuto=k;C=jarMomento(n);const r=document.body.style,l=C.luce.map(x=>Math.round((x+(1-x)*.16)*255)).join(' ');r.setProperty('--luce',`rgb(${l})`);if(V){for(const x of Object.keys(V.t))if(x!=='z'&&x!==C.a&&x!==C.b){V.g.deleteTexture(V.t[x].t);delete V.t[x]}V.immagine('z','scena/profondita.png').then(sveglia);for(const x of [C.a,C.b])V.immagine(x,`scena/${x}.webp`).then(sveglia)}fisso()}
  function monta(){if(!box)crea();document.body.classList.add('jhome');const j=document.getElementById('jar');j.prepend(ve);j.onscroll=sveglia;momento();ripara();sveglia()}
  function smonta(){if(!box)return;document.body.classList.remove('jhome');cancelAnimationFrame(raf);raf=0}
  function sveglia(){toccoT=performance.now();if(!raf&&attiva())raf=requestAnimationFrame(giro)}
  function giro(t){raf=0;if(!attiva())return;if(t<ult||t<toccoT-1000)ult=toccoT=t;const dt=t-ult,quieto=t-toccoT,f=ferma(),parla=document.body.classList.contains('speaking')||document.body.classList.contains('listening');
    if(f&&quieto>120||!f&&quieto>40000&&!parla)return;
    raf=requestAnimationFrame(giro);if(dt<(quieto<1500||voce>.03||parla?15:31))return;
    if(dt<300&&quieto<1500){lenti=Math.max(0,lenti+(dt>34?1:-1));if(lenti>40&&qual>1){qual-=.5;lenti=0}}
    if(!f)T+=Math.min(dt,60)/1000;ult=t;momento();quadro(t,f)}
  function quadro(t,f=ferma()){const j=document.getElementById('jar');if(!V||!C||!j||!V.t.z?.ok||!V.t[C.a]?.ok||!V.t[C.b]?.ok)return;const w=box.clientWidth,h=box.clientHeight;if(!w||!h||h>innerHeight*1.5)return; /* senza foglio di stile il riquadro crescerebbe a ogni fotogramma */
    const s=Math.min(qual,devicePixelRatio||1,Math.sqrt(1.9e6/(w*h))),O=j.getBoundingClientRect(),nr=document.getElementById('nav').getBoundingClientRect(),nav={left:nr.left-O.left,top:nr.top-O.top,width:nr.width,height:nr.height},nh=nr.width?Math.ceil(h-nav.top+40):1;
    if(w!==W||h!==H||s!==sc||!ve.width){W=w;H=h;sc=s;V.misura(w,h,s);gl.style.cssText=`width:${w}px;height:${2*h}px`;ve.style.width=w+'px';ve.style.height=h+'px';ve.width=gl.width;ve.height=V.ph;cn.style.width=w+'px'}
    if(cn.width!==gl.width||cn.style.height!==nh+'px'){cn.width=gl.width;cn.height=Math.round(nh*V.ph/h);cn.style.height=nh+'px'}
    const b=document.body.classList,vv=f?0:b.contains('speaking')?.55+.35*Math.sin(T*9)*Math.sin(T*3.7):b.contains('listening')?.35+.15*Math.sin(T*5):0;voce+=(vv-voce)*.14;
    for(let i=0;i<2;i++)til[i]+=((f?0:mira[i]+(i?Math.cos(T*.12)*.25:Math.sin(T*.16)*.42))-til[i])*.07;
    const y=j.scrollTop,la=[];for(const e of j.querySelectorAll('[data-vetro]')){const r=e.getBoundingClientRect(),rx=r.left-O.left,ry=r.top-O.top;if(!r.width||ry>h||ry+r.height<0)continue;const sf=e.dataset.vetro==='sfera',m=sf?16:0,a=e.classList.contains('ind')?.85:1,x=(op.get(e)??a);op.set(e,f?a:x+(a-x)*.12);la.push({x:rx+m,y:ry+m,w:r.width-2*m,h:r.height-2*m,r:Number(e.dataset.vetro)||0,sfera:sf,voce,f:op.get(e)})}
    const q=[...j.querySelectorAll('#hxans,#hmline,.jtit')].map(e=>e.getBoundingClientRect()).find(r=>r.height)||{top:-h,height:1},g=til[0]*.5,L=C.L,par={...C,T,tilt:[til[0],til[1]+y*.0016],L:[L[0]*Math.cos(g)+L[1]*Math.sin(g),L[1]*Math.cos(g)-L[0]*Math.sin(g)],dice:[(q.top-O.top+q.height/2)/h,q.height/2/h*.85]};
    V.scena(par);V.lastre(par,la);const c=ve.getContext('2d');ve.style.transform=`translate3d(0,${y}px,0)`;c.clearRect(0,0,ve.width,ve.height);c.drawImage(gl,0,V.ph,gl.width,V.ph,0,0,ve.width,ve.height);
    if(nr.width)V.lastre(par,[{x:nav.left,y:nav.top,w:nav.width,h:nav.height,r:32}]);else V.lastre(par,[]);const d=cn.getContext('2d');d.clearRect(0,0,cn.width,cn.height);d.drawImage(gl,0,2*V.ph-cn.height,gl.width,cn.height,0,0,cn.width,cn.height);if(!pronto){pronto=true;fisso()}}
  addEventListener('pointermove',e=>{if(!raf&&!attiva()||e.pointerType!=='mouse'&&!e.isPrimary)return;mira[0]=(e.clientX/innerWidth-.5)*2;mira[1]=(e.clientY/innerHeight-.5)*1.4;sveglia()},{passive:true});
  addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')mira[0]=mira[1]=0},{passive:true});
  /* con la tastiera l'iPhone fa scorrere tutta la pagina, anche gli elementi fissi: le misure sopra sono perciò relative a `jar`,
     e qui la pagina torna al suo posto. --kb è lo spazio coperto, così si può scorrere fino in fondo */
  const vv=window.visualViewport;if(vv){const t=()=>{const k=Math.max(0,Math.round(innerHeight-vv.height));document.body.classList.toggle('kb',k>120);document.body.style.setProperty('--kb',(k>120?k:0)+'px');if(k>120&&document.body.classList.contains('jhome')&&vv.scale<1.05&&(scrollY||vv.offsetTop))window.scrollTo(0,0);sveglia()};vv.addEventListener('resize',t);vv.addEventListener('scroll',t)}
  addEventListener('focusin',e=>{if(e.target.id==='say2')jarScrive(true)});
  for(const k of ['pointerdown','resize'])addEventListener(k,()=>sveglia(),{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){ripara();sveglia()}});
  new MutationObserver(sveglia).observe(document.body,{attributes:true,attributeFilter:['class']});
  return {monta,smonta,sveglia,ferma}})();
