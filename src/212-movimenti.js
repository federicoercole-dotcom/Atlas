/* ---------- Movimenti (V13): una lista unica con filtri ----------
   Ogni segnalazione di Atlas apre questa scheda già filtrata con openMov({...}); il filtro resta visibile con «Togli».
   In cima, solo senza filtri: Da controllare, tetti, confronto col mese scorso, uscite in arrivo. */
const MF0=()=>({per:'month',from:null,to:null,cat:null,acc:null,type:'all',q:'',avoid:false,review:false,label:''});
const MPER=[['month','Mese'],['d7','7 giorni'],['d30','30 giorni'],['d90','90 giorni'],['year','Anno']];
const MTYPE=[['all','Tutto'],['exp','Uscite'],['inc','Entrate'],['giro','Giroconti'],['730','730']];
const mf=()=>S.mf||(S.mf=MF0());
/* attributi di collegamento: x.mov apre Movimenti filtrati, x.go una scheda */
const lnkA=x=>x&&x.mov?` data-act="movlink" data-v="${esc(JSON.stringify(x.mov))}" role="link" tabindex="0"`:x&&x.go?` data-go="${x.go}" role="link" tabindex="0"`:'';
function openMov(f){const k=['per','from','to','cat','acc','type','q','avoid','review','label'],o=MF0();for(const x of k)if(f&&f[x]!==undefined)o[x]=f[x];
  if(f&&f.ym){S.ym=f.ym;o.per='month'}else if(o.per==='month')S.ym=curYm();S.mf=o;S.mday=null;S.mpick=null;S.mvcat=null;if(S.view==='movimenti'){draw();window.scrollTo(0,0)}else go('movimenti')}
function mRange(){const f=mf(),t=todayStr();
  if(f.per==='d7')return [addDays(t,-6),t];if(f.per==='d30')return [addDays(t,-29),t];if(f.per==='d90')return [addDays(t,-89),t];
  if(f.per==='year')return [t.slice(0,4)+'-01-01',t];if(f.per==='custom')return [f.from||t,f.to||t];
  return [S.ym+'-01',S.ym+'-'+pad(dim(S.ym))]}
const mFiltered=()=>{const f=mf();return !!(f.cat||f.acc||f.type!=='all'||f.q.trim()||f.avoid||f.review||f.per!=='month'||S.mday)};
const mTypeOk=(t,ty,dset)=>ty==='all'||ty==='exp'&&t.type==='exp'&&!isGiro(t)||ty==='inc'&&t.type==='inc'&&!isGiro(t)||ty==='giro'&&isGiro(t)||ty==='730'&&dset.has(t.id);
const mQ=(t,q)=>!q||(t.note||'').toLowerCase().includes(q)||catById(t.cat).name.toLowerCase().includes(q)||accName(t.acc).toLowerCase().includes(q)||(t.amount/100).toFixed(2).replace('.',',').includes(q.replace('.',','));
function mList(){const f=mf(),[a,b]=mRange(),q=f.q.trim().toLowerCase(),dset=new Set(S.settings.detr||[]),R=f.review?reviewMap():null;
  return [...S.tx.values()].filter(t=>t.date>=a&&t.date<=b&&(!S.mday||t.date===S.mday)&&(!f.cat||t.cat===f.cat)&&(!f.acc||t.acc===f.acc)&&(!f.avoid||t.avoid)&&(!R||R.has(t.id))&&mTypeOk(t,f.type,dset)&&mQ(t,q)&&(f.acc||!isGiro(t)||shown(t)))
    .sort((x,y)=>y.date.localeCompare(x.date)||(y.ts||0)-(x.ts||0))}

/* da controllare (ultimi 60 giorni): in «Altro», possibili doppioni, importi insoliti, conto inesistente. Spariscono quando li verifichi. */
function reviewMap(){const t0=addDays(todayStr(),-59),L=[...S.tx.values()].filter(t=>t.date>=t0&&!t.chk&&!isGiro(t)),M=new Map(),why=(t,w)=>{if(!M.has(t.id))M.set(t.id,w)};
  for(const t of L)if(!accById(t.acc))why(t,'conto inesistente');
  for(const t of L)if(t.type==='exp'&&t.cat==='altro')why(t,'in «Altro»: scegli la categoria');
  for(const x of L)for(const y of L)if(x.id<y.id&&x.acc===y.acc&&x.type===y.type&&x.amount===y.amount&&Math.abs((Date.parse(x.date)-Date.parse(y.date))/864e5)<=3){why(x,'possibile doppione');why(y,'possibile doppione')}
  const by={},h0=addDays(todayStr(),-179);for(const t of S.tx.values())if(t.type==='exp'&&!isGiro(t)&&t.date>=h0)(by[t.cat]=by[t.cat]||[]).push(t.amount);
  for(const t of L){if(t.type!=='exp')continue;const v=(by[t.cat]||[]).slice().sort((a,b)=>a-b);if(v.length<6)continue;const med=v[Math.floor(v.length/2)];if(t.amount>=Math.max(2000,med*3))why(t,'importo insolito per '+catById(t.cat).name)}
  return M}

function mvRow(t,why,ctx){const c=catById(t.cat),inc=t.type==='inc',G=isGiro(t),key=(ctx||'l')+':'+t.id,op=S.mvcat===key;
  const sub=G?(()=>{const p=giroPair(t),o=p.find(x=>x.type==='exp'),i=p.find(x=>x.type==='inc');return o&&i?esc(accName(o.acc))+' → '+esc(accName(i.acc)):esc(accName(t.acc))})():esc(c.name)+' · '+esc(accName(t.acc));
  return `<div class="mvr${t.chk?' ok':''}${op?' open':''}"><button class="mvc" ${G?'disabled':`data-act="mvcat" data-v="${esc(key)}" aria-expanded="${op}"`} aria-label="${G?'Giroconto':'Categoria '+esc(c.name)+': tocca per cambiarla'}" style="background:${c.color}">${G?'⇄':initials(c.name)}</button>
   <button class="mvm" data-act="edit" data-id="${esc(t.id)}"><span class="t1">${esc(t.note||(G?'Giroconto':c.name))}${t.rec?' <i class="tag">auto</i>':''}</span><span class="t2">${why?`<em class="why">${esc(why)}</em> · `:''}${sub}</span><span class="am num ${inc&&!G?'inc':''}">${G?'⇄ ':inc?'+':'−'}${eur(t.amount)}</span></button>
   <button class="mvk" data-act="mvchk" data-v="${esc(t.id)}" aria-pressed="${!!t.chk}" aria-label="${t.chk?'Verificato con la banca il '+esc(shortDate(t.chk))+': tocca per togliere':'Segna come verificato con la banca'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button></div>
   ${op?`<div class="mvpick chips">${S.settings.cats.filter(x=>x.type===t.type&&x.id!==GIRO).map(x=>`<button class="chip ${x.id===t.cat?'on':''}" data-act="mvsetcat" data-v="${esc(t.id)}|${x.id}"><span class="dot" style="background:${x.color}"></span>${esc(x.name)}</button>`).join('')}</div>`:''}`}

function mFilterBar(){const f=mf(),p=S.mpick,A=S.settings.accounts,c=f.cat&&catById(f.cat),a=f.acc&&accById(f.acc);
  const perL=f.per==='custom'?(f.from===f.to?dLabel(f.from):shortDate(f.from)+' – '+shortDate(f.to)):f.per==='month'?mLabel(S.ym):MPER.find(x=>x[0]===f.per)[1];
  const chip=(k,l,on)=>`<button class="chip ${on?'on':''} ${p===k?'open':''}" data-act="mpick" data-v="${k}" aria-expanded="${p===k}">${esc(l)} ▾</button>`;
  let pick='';
  if(p==='per')pick=MPER.map(([k,l])=>`<button class="chip ${f.per===k?'on':''}" data-act="mset" data-v="per|${k}">${l}</button>`).join('')+`<div class="mrange"><label class="field">Dal<input type="date" id="mfrom" value="${esc(f.per==='custom'?f.from:mRange()[0])}" max="${todayStr()}"></label><label class="field">Al<input type="date" id="mto" value="${esc(f.per==='custom'?f.to:[mRange()[1],todayStr()].sort()[0])}" max="${todayStr()}"></label></div>`;
  if(p==='cat')pick=`<button class="chip ${!f.cat?'on':''}" data-act="mset" data-v="cat|">Tutte</button>`+S.settings.cats.filter(x=>x.id!==GIRO).map(x=>`<button class="chip ${f.cat===x.id?'on':''}" data-act="mset" data-v="cat|${x.id}"><span class="dot" style="background:${x.color}"></span>${esc(x.name)}</button>`).join('');
  if(p==='acc')pick=`<button class="chip ${!f.acc?'on':''}" data-act="mset" data-v="acc|">Tutti</button>`+A.map(x=>`<button class="chip ${f.acc===x.id?'on':''}" data-act="mset" data-v="acc|${x.id}">${esc(x.name)}</button>`).join('');
  if(p==='type')pick=MTYPE.map(([k,l])=>`<button class="chip ${f.type===k?'on':''}" data-act="mset" data-v="type|${k}">${l}</button>`).join('')+`<button class="chip ${f.avoid?'on':''}" data-act="mset" data-v="avoid|${f.avoid?'':'1'}">Evitabili</button>`;
  return `<div class="mfbar"><div class="chips scroll">${chip('per',perL,f.per!=='month')}${chip('cat',c?c.name:'Categoria',!!c)}${chip('acc',a?a.name:'Conto',!!a)}${chip('type',f.type!=='all'?MTYPE.find(x=>x[0]===f.type)[1]:f.avoid?'Evitabili':'Tipo',f.type!=='all'||f.avoid)}</div>
    <button class="ib sm" data-act="mpick" data-v="q" aria-label="Cerca" aria-expanded="${p==='q'}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button></div>
   ${p&&p!=='q'?`<div class="chips mpicker">${pick}</div>`:''}
   ${p==='q'||f.q?`<div class="search"><input id="q" type="search" placeholder="Cerca negozio, nota, importo" value="${esc(f.q)}" autocomplete="off" aria-label="Cerca nei movimenti"></div>`:''}`}

function mTopHtml(){if(mFiltered())return '';const cur=S.ym===curYm(),R=reviewMap(),rl=[...R.keys()].map(id=>S.tx.get(id)).filter(Boolean).sort((x,y)=>y.date.localeCompare(x.date));let h='';
  h+=rl.length?`<section class="panel mtop warn"><h2>Da controllare <span class="cnt">${rl.length}</span></h2><p class="note" style="margin:0 0 6px">Sistema la categoria o tocca ✓ quando l'hai verificato con la banca: sparisce da qui.</p>${rl.slice(0,3).map(t=>mvRow(t,R.get(t.id),'top')).join('')}${rl.length>3?`<button class="lnk" data-act="mset" data-v="review|1">Vedi tutti (${rl.length})</button>`:''}</section>`
    :`<section class="panel mtop okk"><p class="note" style="margin:0">✓ Niente da controllare negli ultimi 60 giorni.</p></section>`;
  if(cur){const st=stats(S.ym),day=Number(todayStr().slice(8));
    const tet=budCats().filter(c=>c.budget&&(st.byCat[c.id]||0)>=c.budget*.8).map(c=>({c,sp:st.byCat[c.id]||0})).sort((a,b)=>b.sp/b.c.budget-a.sp/a.c.budget);
    if(tet.length)h+=`<details class="panel mtop fold" open><summary><h2>Tetti al limite <span class="cnt">${tet.length}</span></h2></summary><div class="fb">${tet.map(({c,sp})=>`<button class="mbud" data-act="mset" data-v="cat|${c.id}"><span class="nm"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</span><span class="num">${eur0(sp)} / ${eur0(c.budget)}</span><span class="bar"><span class="${barCls(sp,c.budget)}" style="width:${Math.min(100,sp/c.budget*100).toFixed(1)}%"></span></span></button>`).join('')}</div></details>`;
    const pv=addM(S.ym,-1),pd=Math.min(day,dim(pv)),lim=pv+'-'+pad(pd),prev={};let pt=0,ct=st.exp;
    for(const t of S.byM[pv]||[])if(t.type==='exp'&&!isGiro(t)&&t.date<=lim){prev[t.cat]=(prev[t.cat]||0)+t.amount;pt+=t.amount}
    if(pt){const ks=new Set([...Object.keys(prev),...Object.keys(st.byCat)]),dl=[...ks].map(k=>({c:catById(k),d:(st.byCat[k]||0)-(prev[k]||0)})).filter(x=>Math.abs(x.d)>=500).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,4),dd=ct-pt;
      h+=`<details class="panel mtop fold"><summary><h2>Rispetto a ${MONTHS[Number(pv.slice(5))-1].toLowerCase()} <span class="num ${dd>0?'neg':'pos'}">${dd>0?'+':'−'}${eur0(Math.abs(dd))}</span></h2></summary><div class="fb"><p class="note" style="margin:0 0 6px">Uscite fino al giorno ${day}: ${eur0(ct)} contro ${eur0(pt)} nello stesso periodo del mese scorso.</p>${dl.map(x=>`<button class="mcmp" data-act="mset" data-v="cat|${x.c.id}"><span class="nm"><span class="dot" style="background:${x.c.color}"></span>${esc(x.c.name)}</span><b class="num ${x.d>0?'neg':'pos'}">${x.d>0?'+':'−'}${eur0(Math.abs(x.d))}</b></button>`).join('')}</div></details>`}}
  const up=mUpcoming(10);if(up.length)h+=`<details class="panel mtop fold"><summary><h2>In arrivo · 10 giorni <span class="num">−${eur0(up.reduce((s,x)=>s+x.amount,0))}</span></h2></summary><div class="fb">${up.map(x=>`<button class="mcmp"${lnkA(x)}><span class="nm"><span class="dd">${esc(shortDate(x.d))}</span>${esc(x.t)}</span><b class="num">−${eur(x.amount)}</b></button>`).join('')}</div></details>`;
  return h}
/* uscite previste: ricorrenti non ancora registrate, bollette aperte, scadenze con importo */
function mUpcoming(days){const t=todayStr(),end=addDays(t,days),out=[];
  for(const r of S.settings.recurring||[]){if(r.type==='inc')continue;for(const ym of [curYm(),addM(curYm(),1)]){if((r.start||'0000-00')>ym)continue;const d=ym+'-'+pad(Math.min(r.day,dim(ym)));if(d<t||d>end)continue;if((S.byM[ym]||[]).some(x=>x.rec===r.id))continue;out.push({d,t:r.desc,amount:r.amount,go:'xric'})}}
  for(const b of itemsOf('bill'))if(!b.paid&&b.due<=end)out.push({d:b.due,t:'Bolletta '+billName(b),amount:b.amount,go:'cute'});
  for(const x of S.settings.deadlines||[])if(x.amount&&x.date<=end&&x.date>=addDays(t,-30))out.push({d:x.date,t:x.name,amount:x.amount,go:x.area==='casa'?'casa':'piano'});
  return out.sort((a,b)=>a.d.localeCompare(b.d))}

function mListHtml(){const l=mList();if(!l.length)return `<p class="empty">${mFiltered()?'Nessun movimento con questi filtri.':'Nessun movimento in '+mLabel(S.ym).toLowerCase()+'.'}</p>`;
  const R=mf().review?reviewMap():null,g={};for(const t of l)(g[t.date]=g[t.date]||[]).push(t);
  return `<section class="panel daylist">`+Object.keys(g).map(d=>{const net=g[d].reduce((s,t)=>s+(isGiro(t)?0:t.type==='inc'?t.amount:-t.amount),0);
    return `<div class="dh"><span>${dLabel(d)}</span><span class="num">${eurS(net)}</span></div>${g[d].map(t=>mvRow(t,R&&R.get(t.id))).join('')}`}).join('')+`</section>`}

function movView(){const f=mf(),l=mList(),inc=l.filter(t=>t.type==='inc'&&!isGiro(t)).reduce((s,t)=>s+t.amount,0),exp=l.filter(t=>t.type==='exp'&&!isGiro(t)).reduce((s,t)=>s+t.amount,0),fil=mFiltered();
  const head=f.per==='month'?monthNav('Movimenti'):`<header class="top"><span style="width:44px"></span><h1><span class="kick">Movimenti</span>${esc(f.per==='custom'?'Date scelte':MPER.find(x=>x[0]===f.per)[1])}</h1><span style="width:44px"></span></header>`;
  const parts=[f.label,f.review&&'da controllare',f.avoid&&'evitabili',S.mday&&dLabel(S.mday).toLowerCase()].filter(Boolean);
  return head+offlineBanner()+mFilterBar()
   +(fil?`<div class="mfon"><span>${parts.length?'<b>'+esc(parts.join(' · '))+'</b> · ':''}${l.length} ${plur(l.length,'movimento','movimenti')}</span><button class="btn sm" data-act="mclear">Togli filtri</button></div>`:'')
   +`<section class="msum"><div><span>Uscite</span><b class="num">${eur0(exp)}</b></div><div><span>Entrate</span><b class="num">${eur0(inc)}</b></div><div><span>Saldo</span><b class="num ${inc-exp>=0?'pos':''}">${eurS(Math.round((inc-exp)/100)*100).replace(',00','')}</b></div></section>`
   +mTopHtml()
   +(!fil&&f.per==='month'?`<details class="panel fold mcal"><summary><h2>Calendario del mese</h2></summary><div class="fb">${calendarHtml(stats(S.ym))}</div></details>`:'')
   +`<div id="list">${mListHtml()}</div>`}
V.movimenti=movView;

/* azioni della scheda */
const MOV_ACTS=new Set(['movlink','mpick','mset','mclear','mvcat','mvsetcat','mvchk']);
async function movAct(act,el){const v=el.dataset.v||'',f=mf();
  if(act==='movlink'){let o={};try{o=JSON.parse(v)}catch(e){}openMov(o);return}
  if(act==='mpick'){S.mpick=S.mpick===v?null:v;draw();if(S.mpick==='q')setTimeout(()=>document.getElementById('q')?.focus(),30);return}
  if(act==='mclear'){S.mf=MF0();S.mday=null;S.mpick=null;draw();return}
  if(act==='mset'){const [k,x]=v.split('|');if(k==='per'){f.per=x;if(x==='month')S.ym=curYm()}else if(k==='avoid'||k==='review')f[k]=!!x;else f[k]=x||(k==='type'?'all':null);
    if(k!=='per'&&k!=='review')f.label='';S.mpick=null;S.mday=null;draw();window.scrollTo(0,0);return}
  if(act==='mvcat'){S.mvcat=S.mvcat===v?null:v;draw();return}
  if(act==='mvsetcat'){const [id,cat]=v.split('|'),t=S.tx.get(id);if(!t)return;S.mvcat=null;if(t.cat===cat){draw();return}
    const nt={...t,cat};if(await saveRows([nt],[t])){learnCat(t.note,cat);toast(catById(cat).name+(t.note?' · la prossima volta «'+cut(t.note,18)+'» va qui':''))}return}
  if(act==='mvchk'){const t=S.tx.get(v);if(!t)return;await saveRows([{...t,chk:t.chk?null:todayStr()}],[t]);return}}
function movInput(e){if(e.target.id==='q'){mf().q=e.target.value;document.getElementById('list').innerHTML=mListHtml();return true}
  if(e.target.id==='mfrom'||e.target.id==='mto'){const a=document.getElementById('mfrom').value,b=document.getElementById('mto').value;if(a&&b){const f=mf();f.per='custom';f.from=a<=b?a:b;f.to=a<=b?b:a;draw()}return true}return false}

/* categoria imparata dal nome del negozio: la scelta fatta una volta vale per le volte successive */
const catKey=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim().slice(0,28);
function learnCat(note,cat){const k=catKey(note);if(k.length<3||cat==='altro')return;if((S.settings.catLearn||{})[k]===cat)return;mutateSettings(s=>{s.catLearn={...(s.catLearn||{}),[k]:cat};const ks=Object.keys(s.catLearn);if(ks.length>400)delete s.catLearn[ks[0]]})}
function learnedCat(note){const k=catKey(note),m=S.settings.catLearn||{},c=m[k];return c&&catById(c)&&catById(c).id===c?c:null}
