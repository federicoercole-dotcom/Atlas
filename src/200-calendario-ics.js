/* ===== calendario del telefono: tutto ciò che ha una data, con avvisi, in un tocco =====
   Atlas non può scrivere da sola nel calendario dell'iPhone: prepara un file .ics e ricorda cosa ci hai già messo. */
const calSig=a=>{const s=JSON.stringify(a);let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return (h>>>0).toString(36)};
const calRec=()=>itemsOf('calsync')[0]||{_k:'calsync',id:'calsync',m:{}};
function calEntries(){const t=todayStr(),out=[];
  for(const e of itemsOf('ev')){if(!(e.date>=t||(e.rep&&e.rep!=='none')))continue;out.push({...evToIcs(e),kind:'ev',d:e.date,sig:calSig([e.date,e.time,e.end,e.title,e.place,e.rep,e.alert,...(e.until||(e.skip||[]).length?[e.until||'',e.skip||[]]:[])])})}
  for(const k of openTasks()){if(!k.due||k.due<t)continue;out.push({uid:'task-'+k.id,kind:'task',d:k.due,title:'Atlas · '+k.title,desc:'Attività da completare.',lines:['DTSTART:'+icsDate(k.due)+'T090000','DURATION:PT15M'],triggers:['-PT15H','PT0M'],sig:calSig([k.due,k.title])})}
  for(const m of itemsOf('maint')){if(!m.last)continue;const nd=maintNext(m);if(nd<t)continue;out.push({uid:'maint-'+m.id+'-'+nd,kind:'maint',d:nd,title:'Casa · '+m.name,desc:'Manutenzione da Atlas. Segnala "Fatto" nell\'app.',lines:['DTSTART:'+icsDate(nd)+'T090000','DURATION:PT15M'],triggers:['-P2DT15H','PT0M'],sig:calSig([nd,m.name])})}
  for(const x of S.settings.deadlines||[]){if(x.date<t)continue;out.push({uid:'dl-'+x.id+'-'+x.date,kind:'dl',d:x.date,title:'Scadenza · '+x.name+(x.amount?' · '+eur0(x.amount):''),desc:'Scadenza da Atlas.',lines:['DTSTART;VALUE=DATE:'+icsDate(x.date),'DTEND;VALUE=DATE:'+icsDate(addDays(x.date,1))],triggers:['-P3DT15H','PT8H'],sig:calSig([x.date,x.name,x.amount])})}
  for(const b of billsOpen()){if(b.due<t)continue;const nm=billName(b);out.push({uid:'bill-'+b.id,kind:'bill',d:b.due,title:(b.pay==='rid'?'Addebito · ':'Bolletta · ')+nm+' · '+eur(b.amount),desc:b.pay==='rid'?'Addebito automatico: tieni i soldi sul conto. Confermalo in Atlas.':'Da pagare. Segnala «Pagata» in Atlas.',lines:['DTSTART;VALUE=DATE:'+icsDate(b.due),'DTEND;VALUE=DATE:'+icsDate(addDays(b.due,1))],triggers:['-P2DT15H','PT9H'],sig:calSig([b.due,nm,b.amount,b.pay])})}
  return out.sort((a,b)=>a.d.localeCompare(b.d))}
function calPending(){return memo('cp',calPending_)}
function calPending_(){const m=calRec().m||{};return calEntries().filter(e=>m[e.uid]!==e.sig).map(e=>({...e,changed:!!m[e.uid]}))}
async function calAdd(uids,force){const list=(force?calEntries():calPending()).filter(e=>!uids||uids.includes(e.uid));if(!list.length){toast('Il calendario è già aggiornato');return}
  icsDownload(list.length===1?'atlas-'+list[0].kind+'.ics':'atlas-calendario.ics',list,true);
  const r=calRec(),before={...(r.m||{})},m={...before};for(const e of list)m[e.uid]=e.sig;
  for(const k of Object.keys(m))if(!k.startsWith('ev-')&&!k.startsWith('task-')&&!calEntries().some(e=>e.uid===k))delete m[k];
  await saveItems([{...r,m}]);
  toast(list.length===1?'Tocca «Aggiungi al calendario» nel file':'Tocca «Aggiungi tutti» nel file ('+list.length+')',async()=>{await saveItems([{...calRec(),m:before}]);draw()},'Non l\'ho aggiunto');if(S.view==='home')draw()}
function calOffer(uid,msg){setTimeout(()=>{if(calPending().some(e=>e.uid===uid))toast(msg,()=>calAdd([uid]),'Al calendario');else toast(msg)},60)}
/* importazione .ics: tutto in locale, nessun invio */
function parseIcs(txt){const raw=txt.replace(/\r\n[ \t]/g,'').replace(/\n[ \t]/g,'').split(/\r?\n/);const out=[];let cur=null;
  const un=s=>s.replace(/\\n/gi,' ').replace(/\\([,;\\])/g,'$1');
  const dt=(k,v)=>{const m=v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);if(!m)return null;if(m[4]&&m[7]){const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]));return {date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),time:pad(d.getHours())+':'+pad(d.getMinutes())}}return {date:m[1]+'-'+m[2]+'-'+m[3],time:m[4]?m[4]+':'+m[5]:''}};
  for(const line of raw){if(line==='BEGIN:VEVENT'){cur={};continue}if(line==='END:VEVENT'){if(cur&&cur.date&&cur.title)out.push(cur);cur=null;continue}if(!cur)continue;
    const i=line.indexOf(':');if(i<0)continue;const key=line.slice(0,i).split(';')[0].toUpperCase(),val=line.slice(i+1);
    if(key==='SUMMARY')cur.title=un(val).slice(0,80);else if(key==='LOCATION')cur.place=un(val).slice(0,80);else if(key==='UID')cur.uid=val.slice(0,120);
    else if(key==='DTSTART'){const d=dt(key,val);if(d){cur.date=d.date;cur.time=d.time}}else if(key==='DTEND'){const d=dt(key,val);if(d&&d.time)cur.end=d.time}
    else if(key==='RRULE'){const f=(val.match(/FREQ=(\w+)/)||[])[1];cur.rep={DAILY:'daily',WEEKLY:'weekly',MONTHLY:'monthly',YEARLY:'yearly'}[f]||'none';const u=val.match(/UNTIL=(\d{4})(\d{2})(\d{2})/);if(u)cur.until=u[1]+'-'+u[2]+'-'+u[3]}
    else if(key==='EXDATE')for(const x of val.split(',')){const d=dt(key,x);if(d)(cur.skip=cur.skip||[]).push(d.date)}}
  return out}
async function importIcs(file){const list=parseIcs(await file.text()),from=addDays(todayStr(),-30);
  const keep=list.filter(e=>e.date>=from||(e.rep&&e.rep!=='none'&&(!e.until||e.until>=from))).slice(0,500);if(!keep.length){toast('Nessun impegno recente nel file');return}
  const ids=new Set(itemsOf('ev').map(e=>e.id));const items=[];for(const e of keep){let h=0;const s=(e.uid||'')+e.date+e.title;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;const id='ics-'+(h>>>0).toString(36);
    items.push({...(getItem(id)||{}),_k:'ev',id,title:e.title,date:e.date,time:e.time||'',end:e.end||'',place:e.place||'',rep:e.rep||'none',...(e.until?{until:e.until}:{}),...(e.skip?{skip:e.skip}:{}),cat:'personale',imported:true})}
  const nw=items.filter(i=>!ids.has(i.id)).length;if(await saveItems(items))toast(plur(items.length,'Importato 1 impegno','Importati '+items.length+' impegni')+' ('+nw+' '+plur(nw,'nuovo','nuovi')+')')}

