/* ================= V4.1 · Atlas: macroaree ================= */
const AREAS={
  fin:{name:'Finanze',tabs:[['oggi','Riepilogo','sun'],['movimenti','Movimenti','list'],['piano','Piano','gauge'],['consulente','Consulente','bars']]},
  ag:{name:'Agenda',tabs:[['agenda','Giornata','sun'],['agcal','Calendario','cal'],['agtodo','Attività','check']]},
  casa:{name:'Casa',tabs:[['casa','Stato','house'],['cman','Interventi','wrench'],['cute','Utenze','bolt'],['cdom','Domotica','spark']]},
  cre:{name:'Crescita',tabs:[['crescita','Oggi','orbit'],['coach','Coach','fit'],['salute','Salute','heart'],['pianoforte','Piano','music'],['chitarra','Chitarra','music'],['inglese','Inglese','book']]}};
const NI={heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',fit:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',music:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',book:'<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v16H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M4 20.5A1.5 1.5 0 0 0 5.5 22H20v-3"/>',vol:'<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',orbit:'<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"/>',coin:'<circle cx="12" cy="12" r="9"/><path d="M15 9.2A3.6 3.6 0 0 0 9 12a3.6 3.6 0 0 0 6 2.8M7.5 11h5M7.5 13.2h5"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  check:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',house:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3.5 17.3a1.8 1.8 0 0 0 2.5 2.5l5.8-5.8a4 4 0 0 0 5.2-5.4l-2.4 2.4-2.2-.6-.6-2.2z"/>',bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  spark:'<path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  list:'<path d="M4 6h16M4 12h16M4 18h10"/>',gauge:'<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>',bars:'<path d="M5 20V11M12 20V5M19 20v-6"/>',
  dots:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',box:'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',plug:'<path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5"/>',
  thermo:'<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',cam:'<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 11l5-3v8l-5-3"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  speaker:'<rect x="6" y="3" width="12" height="18" rx="3"/><circle cx="12" cy="14" r="3"/><circle cx="12" cy="7.5" r="1"/>',sensor:'<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
  drop:'<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/>',flame:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.5 3 2.5 3-1-3 0-6 0-8z"/>',
  wifi:'<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  play:'<path d="M7 4.5v15l13-7.5z"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'};
const ico=(k,cls)=>`<svg class="${cls||''}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${NI[k]||''}</svg>`;
function areaOf(v){for(const [k,a] of Object.entries(AREAS))if(a.tabs.some(t=>t[0]===v))return k;if(v==='cinv')return 'casa';return 'home'}
const SET_VIEWS=['altro','xauto','opportunita','xconti','xric','xcat','xdati','xsic','xprom','xvoce'];
function navHtml(){const ar=areaOf(S.view),cur=SET_VIEWS.includes(S.view)?'set':S.view==='home'?'home':ar;S.lastTab=S.lastTab||{};if(AREAS[ar]&&S.view!=='home')S.lastTab[ar]=S.view;
  const it=[['home','home','Home','orbit'],['fin',S.lastTab.fin||'oggi','Finanze','coin'],['ag',S.lastTab.ag||'agenda','Agenda','cal'],null,['casa',S.lastTab.casa||'casa','Casa','house'],['cre',S.lastTab.cre||'crescita','Crescita','fit'],['set','altro','Altro','dots']];
  return it.map(x=>x?`<button data-go="${x[1]}" class="${x[0]===cur?'on':''}"${x[0]===cur?' aria-current="page"':''}>${ico(x[3])}${x[2]}</button>`:`<button class="navplus" id="fab" data-plus="1" aria-label="${plusLabel()}"><span>+</span></button>`).join('')}
function plusLabel(){const ar=areaOf(S.view);if(ar==='cre')return S.view==='coach'||S.view==='crescita'?'Inizia allenamento':S.view==='salute'?'Aggiorna da Apple Watch':'Apri la prossima lezione';return ar==='ag'?(S.view==='agtodo'?'Nuova attività':'Nuovo impegno'):ar==='casa'?'Aggiungi alla casa':ar==='fin'?'Nuovo movimento':'Aggiungi'}
/* linguette dell'area, in alto */
function subtabsHtml(){const ar=areaOf(S.view);if(!AREAS[ar]||S.view==='cinv')return '';const nm=userName();return `<div class="subtabs" role="navigation" aria-label="${AREAS[ar].name}"><span class="st-in${AREAS[ar].tabs.length>5?' many':''}">${AREAS[ar].tabs.map(([v,l])=>`<button data-go="${v}" class="${v===S.view?'on':''}"${v===S.view?' aria-current="page"':''}>${l}</button>`).join('')}</span><button class="st-av" data-go="altro" aria-label="Altro e impostazioni">${esc((nm||'A')[0].toUpperCase())}</button></div>`}
const daysTo=d=>Math.round((new Date(d+'T12:00:00')-new Date(todayStr()+'T12:00:00'))/864e5);
const inDays=n=>n<0?(n===-1?'da ieri':'da '+(-n)+' giorni'):n===0?'oggi':n===1?'domani':'tra '+n+' giorni';
const itemsOf=k=>[...S.items.values()].filter(i=>i._k===k);
const addMonths=(d,n)=>{const [y,m,dd]=d.split('-').map(Number);const ym=addM(y+'-'+pad(m),n);return ym+'-'+pad(Math.min(dd,dim(ym)))};
const shortDate=d=>{if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d/.test(d))return '';const n=daysTo(d);if(n===0)return 'oggi';if(n===1)return 'domani';if(n===-1)return 'ieri';return new Date(d+'T12:00:00').toLocaleDateString('it-IT',d.slice(0,4)===todayStr().slice(0,4)?{day:'numeric',month:'short'}:{day:'numeric',month:'short',year:'numeric'})};
const longDay=d=>cap(new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'}));

