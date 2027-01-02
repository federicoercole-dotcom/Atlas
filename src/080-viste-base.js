/* ================= viste ================= */
/* memo: i calcoli pesanti si fanno una volta per disegno (e per ciclo di aggiornamento) */
const memo=(k,f)=>{const M=S.memo||(S.memo={});return k in M?M[k]:(M[k]=f())};
function draw(){S.memo={};if(LIS.cur&&!(S.les&&S.view in EDU_VIEW))lisStop(true);
  const app=S.phase==='app';
  if(rec&&!(app&&S.view==='home'))micStop();
  document.getElementById('nav').hidden=!app;
  if(app&&S.view!=='home')Jar.smonta();if(!app||S.view!=='home')S.chiedi=S.scrivi=false
  if(!app){main.innerHTML=authView();Jar.monta();return}
  const a=document.activeElement;if(a&&main.contains(a)&&/INPUT|SELECT/.test(a.tagName)){if(!a.dataset.wait){a.dataset.wait='1';a.addEventListener('blur',()=>{delete a.dataset.wait;draw()},{once:true})}return}
  const ar0=areaOf(S.view);document.body.dataset.area=S.view==='home'||S.view==='punto'?'home':ar0==='home'?'set':ar0;
  /* stessa schermata ridisegnata (una spunta, un salvataggio): si resta dove si era. Chi vuole l'inizio pagina chiama scrollTo dopo.
     I riquadri fuori schermo, appena ridisegnati, valgono 320 px finti: la pagina si accorcia e Safari risale. Per due fotogrammi si misurano davvero */
  const y=S.lastView===S.view?scrollY:0;
  if(S.lastView!==S.view){S.ans=null;document.body.classList.remove('fab-off');main.dataset.enter='1';clearTimeout(S.enterT);S.enterT=setTimeout(()=>{delete main.dataset.enter},1100);S.lastView=S.view;}
  if(main.dataset.enter==='1'){let n=0;for(const el of main.querySelectorAll('.rise')){if(n>=8){el.classList.remove('rise')}n++}}
  let html=V[S.view]();const say=!html.includes('data-hub=')&&areaOf(S.view)!=='cre'&&AREA_SAY[S.view]&&AREA_SAY[S.view]();if(say)html=html.replace('</header>',`</header><p class="asay rise" id="asay">${esc(say)}</p>`);if(y)main.classList.add('misura');const jy=document.getElementById('jar')?.scrollTop||0;main.innerHTML=subtabsHtml()+html;
  {const si=main.querySelector('.subtabs .st-in'),on=si&&si.querySelector('.on');if(on&&si.scrollWidth>si.clientWidth)si.scrollLeft=Math.max(0,on.offsetLeft-si.offsetLeft-(si.clientWidth-on.offsetWidth)/2)}
  document.getElementById('nav').innerHTML=navHtml();if(S.view==='home'){document.getElementById('jar').scrollTop=jy;Jar.monta()}
  if(y){if(Math.abs(scrollY-y)>1)window.scrollTo(0,y);const n=S.misN=(S.misN||0)+1;requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(n===S.misN)main.classList.remove('misura')})))}else main.classList.remove('misura');
  if(S.quiet)main.classList.add('quiet');else main.classList.remove('quiet');clearTimeout(S.sigT);S.sigT=setTimeout(()=>{try{S.liveSig=liveSig();S.liveView=S.view}catch(e){}},1200)
}
const monthNav=k=>`<header class="top"><button class="ib" data-act="prev" aria-label="Mese precedente">‹</button><h1><span class="kick">${k}</span>${mLabel(S.ym)}</h1><button class="ib" data-act="next" aria-label="Mese successivo" ${S.ym>=curYm()?'disabled':''}>›</button></header>`;
const initials=s=>esc((s||'?').trim().slice(0,2));
function txRow(t,signed){const c=catById(t.cat);const inc=t.type==='inc';
  if(isGiro(t)){const p=giroPair(t),o=p.find(x=>x.type==='exp'),i=p.find(x=>x.type==='inc');
    const route=o&&i?esc(accName(o.acc))+' → '+esc(accName(i.acc)):(inc?'verso ':'da ')+esc(accName(t.acc));
    return `<button class="tx" data-act="edit" data-id="${esc(t.id)}"><span class="ic" style="background:${c.color}">⇄</span>
    <span><span class="t1">${esc(t.note||'Giroconto')}</span><span class="t2">${route}</span></span>
    <span class="am num">${signed?(inc?'+':'−'):'⇄ '}${eur(t.amount)}</span></button>`}
  return `<button class="tx" data-act="edit" data-id="${esc(t.id)}"><span class="ic" style="background:${c.color}">${initials(c.name)}</span>
  <span><span class="t1">${esc(t.note||c.name)}</span><span class="t2">${esc(t.note?c.name+' · ':'')}${esc(accName(t.acc))}${t.rec?'<span class="tag">ricorrente</span>':''}${t.avoid?'<span class="tag">evitabile</span>':''}${(S.settings.detr||[]).includes(t.id)?'<span class="tag">730</span>':''}</span></span>
  <span class="am num ${inc?'inc':''}">${inc?'+':'−'}${eur(t.amount)}</span></button>`}
function balancesBody(){const B=balances();const isCur=S.ym===curYm();
  if(!B.list.some(x=>x.b!==null))return `<p style="margin:0 0 12px;font-size:15px">Inserisci il saldo reale di ogni conto: da lì l'app lo aggiorna a ogni spesa, entrata o giroconto.</p><div class="btns">${B.list.map(({a})=>`<button class="btn sm" data-act="form" data-k="acc" data-id="${esc(a.id)}">${esc(a.name)}</button>`).join('')}</div>`;
  const fc=isCur?monthForecast(B.total):null;
  return `<p style="margin:0;font:600 30px/1.1 Fraunces,Georgia,serif;${B.total<0?'color:var(--bad)':''}" class="num">${eur(B.total)}</p>
   <p class="note" style="margin:2px 0 10px">Totale dei conti inclusi${fc?` · previsione a fine mese <b class="num" style="${fc.value<0?'color:var(--bad)':'color:var(--ink)'}">${eur(fc.value)}</b>`:''}</p>
   ${B.list.map(({a,b})=>`<button class="tx" data-act="acct" data-id="${esc(a.id)}"><span class="ic" style="background:var(--olive)">${initials(a.name)}</span><span><span class="t1">${esc(a.name)}</span><span class="t2">${esc(KINDS[kindOf(a)])}${a.incl===false?' · escluso dal totale':''}${ccLine(a)}</span></span><span class="am num" style="${b!==null&&b<0&&kindOf(a)!=='credito'?'color:var(--bad)':''}">${b===null?'<span class="tag">imposta saldo</span>':eur(b)}</span></button>${ccBar(a)}`).join('')}`}
function ccLine(a){const c=ccInfo(a);if(!c)return kindOf(a)==='credito'&&!a.payFrom?' · <b>collega il conto di addebito</b>':'';
  return (c.closed?` · <b>${eur(c.closed.amount)}</b> il ${esc(shortDate(c.closed.debit))}`:'')+(c.running?` · in corso ${eur(c.running)} (addebito ${esc(shortDate(c.runDebit))})`:'')}
function ccBar(a){const c=ccInfo(a);if(!c||!c.limit)return '';const p=Math.min(100,Math.round(c.used/c.limit*100));return `<div class="ccbar ${p>=90?'over':p>=75?'warn':''}" aria-label="Plafond usato ${p}%"><i style="width:${p}%"></i><span>Plafond ${eur0(c.used)} di ${eur0(c.limit)}</span></div>`}
const offlineBanner=()=>S.offline?`<div class="alert info"><span><b>Offline</b>: stai vedendo i dati salvati sul telefono${S.snapAt?' ('+new Date(S.snapAt).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+')':''}. Le spese che registri partono appena torna la connessione${getQ().length?' · in attesa: '+getQ().length:''}.</span></div>`:S.held?`<div class="alert"><span><b>${S.held===1?'1 modifica non è':S.held+' modifiche non sono'} ancora sul server</b>: ${S.held===1?'è salvata':'sono salvate'} su questo telefono. Atlas riprova da solo a ogni apertura.</span></div>`:'';
function barCls(sp,b){const p=b?sp/b:0;return b&&p>=1?'over':b&&p>=.8?'warn':''}
function donut(st){const parts=cats('exp').map(c=>({c,v:st.byCat[c.id]||0})).filter(x=>x.v).sort((a,b)=>b.v-a.v);
  if(!parts.length)return '<p class="empty">Nessuna uscita in questo mese.</p>';
  const R=60,C=2*Math.PI*R;let off=0;const segs=parts.map(({c,v})=>{const L=v/st.exp*C;const s=`<circle r="${R}" cx="75" cy="75" fill="none" stroke="${c.color}" stroke-width="20" stroke-dasharray="${Math.max(0,L-2).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"/>`;off+=L;return s}).join('');
  return `<div class="donutwrap"><div class="donut"><svg viewBox="0 0 150 150"><circle r="${R}" cx="75" cy="75" fill="none" stroke="var(--soft)" stroke-width="20"/>${segs}</svg><div class="c"><b class="num">${eur0(st.exp)}</b><span>uscite</span></div></div>
   <div class="leg"><span class="leg-h">Tocca una voce per vedere i movimenti</span></div></div>
   <div class="dcats">${parts.map(({c,v})=>{return `<button class="dcat" data-act="dcat" data-v="${c.id}"><span class="dot" style="background:${c.color}"></span><span class="dn">${esc(c.name)}</span><b class="num">${eur0(v)}</b><em class="num">${pct(v,st.exp)}%</em><i class="bar"><s style="width:${Math.max(2,pct(v,parts[0].v))}%;background:${c.color}"></s></i></button>`}).join('')}</div>`}

const fold=(key,title,body,def)=>{const open=(ls.get('fold.'+key)??(def?'1':'0'))==='1';return `<details class="panel fold" data-fold="${key}" ${open?'open':''}><summary><h2>${title}</h2></summary><div class="fb">${body}</div></details>`};
const linkUses=id=>{if(!id)return 0;let n=S.settings.emergencyAcc===id?1:0;for(const g of S.settings.goals)if(g.acc===id)n++;return n};
const dupNote=id=>linkUses(id)>1?` <b style="color:var(--warn)">· conto usato anche altrove: i soldi sono contati due volte</b>`:'';
const finBackNav=title=>backNav(S.finBack?AREAS[areaOf(S.finBack)].name:'Altro',title,S.finBack||'altro');
const backNav=(kick,title,to='altro')=>`<header class="top"><button class="ib" data-go="${to}" aria-label="${to==='altro'?'Torna ad Altro':'Indietro'}">‹</button><h1><span class="kick">${kick}</span>${title}</h1><span style="width:44px"></span></header>`;

