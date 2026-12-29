/* ---------- viste Agenda ----------
   Giornata = oggi e la settimana che arriva; Calendario = il mese; Attività = tutto l'elenco.
   L'impegno si aggiunge con il «+» in basso, che usa il giorno mostrato. */
const agTools=d=>`<span class="btns">${d===todayStr()?'':`<button class="btn sm" data-act="agday" data-v="${todayStr()}">Oggi</button>`}<button class="btn sm" data-act="form" data-k="task" data-v="${d}">+ Attività</button></span>`;
/* i 7 giorni dopo oggi in un solo elenco: impegni, attività, scadenze, bollette, manutenzioni. Ciò che si ripete compare una volta */
function agNext(){const t=todayStr(),seen=new Set(),all=[];for(let i=1;i<=7;i++){const d=addDays(t,i);for(const x of dayPlan(d)){if(seen.has(x.id))continue;seen.add(x.id);all.push({x,d})}}
  if(!all.length)return '';const rest=all.length-6;
  return `<section class="panel rise ag-next" style="--i:2"><h2>Prossimi 7 giorni</h2><div class="pl">${all.slice(0,6).map(({x,d},i)=>planRow(x,i,d,true)).join('')}</div>${rest>0?`<button class="lnk" data-go="agcal">${rest===1?'Un\'altra voce':'Altre '+rest+' voci'} nel Calendario</button>`:''}</section>`}
const AGV={
agenda(){const t=todayStr(),d=S.agDay||t,isT=d===t,free=isT?openTasks().filter(x=>!x.due).sort((a,b)=>(b.prio||0)-(a.prio||0)):[],pn=isT?calPending().length:0;
  return agDayNav(d)+(isT?agHub(d):'')+`<section class="panel rise ag-day" style="--i:1"><h2>${isT?`La giornata <button class="hx-spk" data-act="hubspeak" aria-label="Ascolta il brief">${ico('vol')}</button>`:'Programma'} ${agTools(d)}</h2>${planHtml(d,isT?dayPlan(d):null)}</section>
   ${free.length?`<button class="hm-more ag-free" data-go="agtodo"><b>${free.length} senza data</b><span>${esc(free.map(x=>x.title).join(' · '))}</span></button>`:''}
   ${isT?agNext()+fold('agics',`Calendario dell'iPhone <small>${pn?pn+' da aggiungere':'in pari'}</small>`,`<p class="note" style="margin-top:0">Atlas prepara un file con impegni, attività, manutenzioni e scadenze, avvisi compresi: tu lo confermi sul telefono.</p>
     <div class="btns">${pn?`<button class="btn pri" data-act="calsync">Aggiungi le voci mancanti</button>`:''}<label class="btn">Importa .ics<input type="file" id="icsimp" accept=".ics,text/calendar" hidden></label><button class="btn" data-act="evicsall">Riesporta tutto</button></div>`):''}`},
agcal(){const t=todayStr(),ym=S.agYm||(S.agDay||t).slice(0,7),D=dim(ym),first=(new Date(ym+'-01T12:00:00').getDay()+6)%7,sel=S.agDay||t;let cells='';
  for(let i=0;i<first;i++)cells+='<span aria-hidden="true"></span>';
  for(let d=1;d<=D;d++){const ds=ym+'-'+pad(d),pl=dayPlan(ds),ev=pl.filter(x=>x.k==='ev'),n=pl.length-ev.length;
    cells+=`<button class="agd${ds===t?' td':''}${ds===sel?' sel':''}" data-act="agpick" data-v="${ds}" aria-label="${d}, ${ev.length} ${plur(ev.length,'impegno','impegni')}${n?', '+n+' da fare':''}"><b>${d}</b><span class="dots">${ev.slice(0,3).map(e=>`<i style="background:${e.col}"></i>`).join('')}${n?'<i class="tk"></i>':''}</span></button>`}
  return `<header class="top"><button class="ib" data-act="agym" data-v="${addM(ym,-1)}" aria-label="Mese precedente">‹</button><h1><span class="kick">Calendario</span>${mLabel(ym)}</h1><button class="ib" data-act="agym" data-v="${addM(ym,1)}" aria-label="Mese successivo">›</button></header>
   <section class="panel rise" style="--i:0"><div class="agcal"><div class="wk">${['L','M','M','G','V','S','D'].map(x=>`<span>${x}</span>`).join('')}</div><div class="grid">${cells}</div></div></section>
   <section class="panel rise ag-day" style="--i:1"><h2>${planDay(sel)} ${agTools(sel)}</h2>${planHtml(sel)}</section>`},
agtodo(){const t=todayStr(),all=itemsOf('task'),done=S.agDone,list=all.filter(x=>!!x.done===!!done);
  const g=done?[['Completate',list.sort((a,b)=>(b.doneAt||'').localeCompare(a.doneAt||'')).slice(0,60)]]:[['In ritardo',list.filter(x=>x.due&&x.due<t)],['Oggi',list.filter(x=>x.due===t)],['Prossime',list.filter(x=>x.due&&x.due>t)],['Senza data',list.filter(x=>!x.due)]].map(([n,l])=>[n,l.sort((a,b)=>taskRank(a)-taskRank(b)||(a.due||'').localeCompare(b.due||''))]);
  const full=g.filter(([,l])=>l.length);
  return `<form id="fTask" class="say rise ag-new" style="--i:0">${ico('check')}<input id="tnew" placeholder="«idraulico venerdì»" aria-label="Nuova attività" autocomplete="off" enterkeyhint="done"><button class="go" aria-label="Aggiungi">+</button></form><p class="hx-ans" id="hxans"${S.ans?'':' hidden'}>${ansHtml(S.ans)}</p>
   <div class="seg3 rise" style="--i:1"><button class="${done?'':'on'}" data-act="agdone" data-v="">Da fare · ${all.filter(x=>!x.done).length}</button><button class="${done?'on':''}" data-act="agdone" data-v="1">Completate</button></div>
   ${full.length?`<section class="panel rise ag-todo" style="--i:2">${full.map(([n,l])=>`<h2>${n} <small>${l.length}</small></h2>${l.map(taskRow).join('')}`).join('')}</section>`:`<p class="empty">${done?'Ancora nessuna attività completata.':'Niente da fare. Goditela.'}</p>`}${waitPanel(done)}`}};
