/* ---------- briefing generale ---------- */
function homeBrief(){return memo('hb',homeBrief_)}
function homeBrief_(){const out=[],t=todayStr(),hm=nowHM();
  for(const x of briefing())out.push({...x,area:'fin',p:x.p+(x.p<=1?0:1)});
  for(const e of dayEvents(t)){if(!e.time||e.time<hm)continue;const [h,m]=e.time.split(':').map(Number),mins=h*60+m-(new Date().getHours()*60+new Date().getMinutes());
    if(mins<=180){out.push({area:'ag',p:0,tone:'info',ic:'cal',t:`Tra ${mins<60?mins+' min':Math.floor(mins/60)+' h'+(mins%60?' '+(mins%60)+' min':'')}: ${esc(e.title)}`,s:`Alle ${e.time}${e.place?' · '+esc(e.place):''}.`,go:'agenda'});break}}
  const today=dayEvents(t);if(today.length)out.push({area:'ag',p:3,tone:'info',ic:'cal',t:today.length===1?'1 impegno oggi':today.length+' impegni oggi',s:today.slice(0,3).map(e=>(e.time?e.time+' ':'')+esc(e.title)).join(' · '),go:'agenda'});
  const ot=openTasks(),late=ot.filter(x=>x.due&&x.due<t),due=ot.filter(x=>x.due===t);
  if(late.length)out.push({area:'ag',p:1,tone:'bad',ic:'check',t:late.length===1?'1 attività in ritardo':late.length+' attività in ritardo',s:late.slice(0,2).map(x=>esc(x.title)).join(' · '),go:'agtodo'});
  if(due.length)out.push({area:'ag',p:2,tone:'warn',ic:'check',t:due.length===1?'1 attività per oggi':due.length+' attività per oggi',s:due.slice(0,2).map(x=>esc(x.title)).join(' · '),go:'agtodo'});
  {const np=itemsOf('prop').filter(p=>p.kind==='proposal'&&p.status==='nuova').length;if(np)out.push({area:'fin',p:3,tone:'info',ic:'alert',t:np===1?'1 proposta dalla squadra AI':np+' proposte dalla squadra AI',s:'Approva o scarta in Opportunità.',go:'opportunita'})}
  for(const m of itemsOf('maint')){if(!m.last)continue;const st=maintState(m);if(st.n>7)continue;
    out.push({area:'casa',p:st.n<0?2:4,tone:st.n<0?'bad':'warn',ic:'alert',t:`${esc(m.name)}`,s:st.n<0?`Da fare ${inDays(st.n)}.`:`Da fare ${inDays(st.n)}.`,btn:['mdone',m.id,'Fatto']})}
  for(const b of billsOpen()){const n=daysTo(b.due);if(n>5)continue;const rid=b.pay==='rid';
    out.push({area:'casa',p:n<0?1:n<=3?2:4,tone:n<0?'bad':n<=3?'warn':'info',ic:'coin',t:`${rid?'Addebito':'Bolletta'} ${esc(billName(b))}: ${eur(b.amount)}`,s:rid?(n>0?`Addebito automatico ${inDays(n)}: tieni i soldi sul conto.`:`Addebito previsto ${n===0?'oggi':inDays(n)}: confermi che è passato?`):(n<0?`Scaduta ${inDays(n)}: pagala per evitare more.`:`Da pagare ${inDays(n)}.`),...(rid&&n>0?{go:'cute'}:{btn:['billpay',b.id,rid?'Addebitata':'Pagata']})})}
  for(const x of S.settings.deadlines||[]){if(x.area!=='casa'||!x.amount)continue;const n=daysTo(x.date);if(n>5)continue;out.push({area:'casa',p:n<0?1:n<=3?2:4,tone:n<0?'bad':n<=3?'warn':'info',ic:'coin',t:`${esc(x.name)}: ${eur(x.amount)}`,s:n<0?`Scaduta ${inDays(n)}.`:`Da pagare ${inDays(n)}.`,btn:['dlpaid',x.id,'Pagata']})}
  for(const d of itemsOf('dev')){const b=devBatNext(d);if(b&&daysTo(b)<=7)out.push({area:'casa',p:4,tone:'warn',ic:'alert',t:`Batterie: ${esc(d.name)}`,s:`Da cambiare ${inDays(daysTo(b))}.`,btn:['batdone',d.id,'Cambiate']})}
  for(const i of itemsOf('inv')){const w=warrantyEnd(i);if(!w)continue;const n=daysTo(w);if(n>=0&&n<=30)out.push({area:'casa',p:5,tone:'info',ic:'alert',t:`Garanzia in scadenza: ${esc(i.name)}`,s:`Finisce ${inDays(n)}: se qualcosa non va, fallo controllare ora.`,go:'cinv'})}
  for(const u of itemsOf('util')){if(!UTIL_KINDS[u.kind]?.[2])continue;const l=(u.readings||[]).slice().sort((a,b)=>b.d.localeCompare(a.d))[0];if(!l||daysTo(l.d)<-35)out.push({area:'casa',p:6,tone:'info',ic:'bolt',t:`Lettura ${esc(u.name)}`,s:l?`L'ultima è del ${shortDate(l.d)}: bastano 10 secondi.`:'Registra la prima lettura del contatore.',btn:['reading',u.id,'Registra']})}
  return out.sort((a,b)=>a.p-b.p)}
const AREA_LBL={fin:'Finanze',ag:'Agenda',casa:'Casa',set:'Sicurezza',cre:'Crescita'};
function briefCards(list){return list.map((x,i)=>`<div class="bcard ${x.tone} rise" style="--i:${i}"${x.go?` data-go="${x.go}" role="link" tabindex="0"`:''}><span class="bic a-${x.area}" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[x.ic]||NI[x.ic]||''}</svg></span><div class="btx"><em class="ap a-${x.area}">${AREA_LBL[x.area]||''}</em><b>${x.t}</b><span>${x.s}</span></div>${x.btn?`<div class="bbtn">${x.btn2?`<button class="btn sm" data-act="${x.btn2[0]}">${x.btn2[2]}</button>`:''}<button class="btn sm" data-act="${x.btn[0]}" data-v="${esc(x.btn[1])}">${x.btn[2]}</button></div>`:''}</div>`).join('')}

/* ---------- Home ---------- */
/* ---------- Home ATLAS (HUD) ---------- */
function hudArc(r,frac,cls,delay){const C=2*Math.PI*r,f=Math.max(0.002,Math.min(1,frac||0));return `<circle class="trk" cx="110" cy="110" r="${r}"/><circle class="arc ${cls}" cx="110" cy="110" r="${r}" style="--c:${C.toFixed(1)};--o:${(C*(1-f)).toFixed(1)};animation-delay:${delay}ms" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*(1-f)).toFixed(1)}"/>`}
