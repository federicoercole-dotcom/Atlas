/* ---------- Agenda ---------- */
const EVCAT={personale:['Personale','var(--a-ag)'],lavoro:['Lavoro','#7A6A9A'],famiglia:['Famiglia','var(--a-casa)'],salute:['Salute','#3F8A7A'],crescita:['Crescita','#B58BD6'],altro:['Altro','var(--muted)']};
function occursOn(e,d){if(d<e.date)return false;if(e.until&&d>e.until)return false;if((e.skip||[]).includes(d))return false;if(d===e.date)return true;const r=e.rep||'none';
  if(r==='daily')return true;if(r==='weekly')return Math.round((new Date(d+'T12:00:00')-new Date(e.date+'T12:00:00'))/864e5)%7===0;
  if(r==='monthly'){const dd=Number(e.date.slice(8));return Number(d.slice(8))===Math.min(dd,dim(d.slice(0,7)))}
  if(r==='yearly')return d.slice(5)===e.date.slice(5)||(e.date.slice(5)==='02-29'&&d.slice(5)==='02-28'&&dim(d.slice(0,7))===28);return false}
const dayEvents=d=>itemsOf('ev').filter(e=>occursOn(e,d)).sort((a,b)=>(a.time||'00:00').localeCompare(b.time||'00:00'));
const openTasks=()=>itemsOf('task').filter(t=>!t.done);
/* un'attività nata da una manutenzione («Metti per sabato») la chiude quando la spunti: restituisce le voci da salvare */
function taskClose(t){const m=!t.done&&t.mref&&getItem(t.mref),d=todayStr();
  return [{...t,done:!t.done,doneAt:t.done?'':d},...(m?[{...m,last:d,hist:[...(m.hist||[]).filter(h=>h.d!==d),{d}].slice(-30)}]:[])]}
const maintTask=id=>openTasks().some(x=>x.mref===id);
const taskRank=t=>(t.due?(t.due<todayStr()?0:t.due===todayStr()?1:2):3)*10-(t.prio||0);
const nowHM=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
function taskRow(t){const od=t.due&&t.due<todayStr()&&!t.done,
    sub=[t.done?(t.doneAt?'Fatta '+shortDate(t.doneAt):''):od?'Scaduta '+shortDate(t.due):t.due&&t.due>todayStr()?'Entro '+shortDate(t.due):'',t.area==='casa'?'Casa':t.area==='fin'?'Finanze':''].filter(Boolean).join(' · ');
  return `<div class="task${t.done?' done':''}${od?' late':''}"><button class="tchk" data-act="tdone" data-v="${t.id}" aria-label="${t.done?'Segna da fare':'Segna fatta'}" aria-pressed="${!!t.done}">${ico('check')}</button>
   <button class="ttx" data-act="form" data-k="task" data-id="${t.id}"><b>${t.prio?'<span class="prio">!</span> ':''}${esc(t.title)}</b>${sub?`<span>${sub}</span>`:''}</button></div>`}
function agDayNav(d){return `<header class="top"><button class="ib" data-act="agday" data-v="${addDays(d,-1)}" aria-label="Giorno precedente">‹</button><h1><span class="kick">Agenda</span>${d===todayStr()?'Oggi':d===addDays(todayStr(),1)?'Domani':cap(new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric'}))}</h1><button class="ib" data-act="agday" data-v="${addDays(d,1)}" aria-label="Giorno successivo">›</button></header>`}
function upcomingDue(days){const out=[];
  for(const x of S.settings.deadlines||[]){const n=daysTo(x.date);if(n<=days)out.push({d:x.date,t:x.name+(x.amount?' · '+eur0(x.amount):''),a:x.area==='casa'?'casa':'fin',go:x.area==='casa'?'casa':'piano'})}
  for(const m of itemsOf('maint')){const nd=maintNext(m),n=daysTo(nd);if(n<=days)out.push({d:nd,t:m.name,a:'casa',go:'cman'})}
  for(const b of itemsOf('bill')){if(b.paid||daysTo(b.due)>days)continue;out.push({d:b.due,t:'Bolletta '+billName(b)+' · '+eur(b.amount),a:'casa',go:'cute'})}
  return out.sort((a,b)=>a.d.localeCompare(b.d))}

