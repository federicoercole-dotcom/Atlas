/* ---------- panoramiche d'area stile Atlas (Finanze, Agenda, Casa) ----------
   Stesso disegno della Crescita: un nucleo con un arco per indicatore, un nodo per arco che porta alla scheda,
   il brief dell'area (toccando l'altoparlante lo legge). Ogni arco è «più pieno = meglio». */
const HUB_R=[98,86,74,62,50];
function hubHtml(o){const nodes=o.nodes.filter(Boolean);
  return `<section class="crehero hub rise" style="--i:0" data-hub="${o.area}"><div class="crecore"><div class="hx-glow"></div><div class="hx-ring r1"></div><div class="hx-ring r2"></div><div class="hx-ring r3"></div>
    <svg class="hx-arcs" viewBox="0 0 220 220" aria-hidden="true"><circle class="ticks" cx="110" cy="110" r="108"/>${nodes.map((n,i)=>creArc(HUB_R[i],n.frac,n.col,150+i*140)).join('')}</svg>
    <div class="crec${String(o.big).length>5?' long':''}"><b class="num">${o.big}${o.small?`<small>${o.small}</small>`:''}</b><span>${esc(o.label)}</span></div></div>
   <div class="crenodes">${nodes.map((n,i)=>`<button class="cnode" data-go="${n.go}" style="--cc:${n.col};--d:${400+i*90}ms" aria-label="${esc(n.label+': '+n.val+(n.aria?', '+n.aria:''))}"><i>${ico(n.ic)}</i><span>${esc(n.label)}</span><em class="num">${esc(n.val)}</em></button>`).join('')}</div>
   ${o.say?`<div class="hubsay"><p class="cresay">${esc(o.say)}</p><button class="ib sm" data-act="hubspeak" aria-label="Ascolta il brief">${ico('vol')}</button></div>`:''}</section>`}
const clamp01=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));

/* Finanze: quanto puoi spendere oggi al centro */
function finHub(st,tb,TAok,day,D){const left=tb-st.budExp,A=analyze(),em=A.emMonths,sp=spendToday();
  return hubHtml({area:'fin',big:sp!==null?eur0(sp):'—',label:sp!==null?'puoi spendere oggi':'da configurare',say:AREA_SAY.oggi(),nodes:[
    tb?{go:'piano',label:'Budget',ic:'gauge',col:'#7FCF9F',frac:clamp01(left/tb),val:Math.round(clamp01(left/tb)*100)+'%',aria:'del budget ancora libero'}:{go:'piano',label:'Budget',ic:'gauge',col:'#7FCF9F',frac:0,val:'imposta'},
    {go:'movimenti',label:'Mese',ic:'list',col:'#A7DDB9',frac:clamp01(1-day/D),val:(D-day)+' gg',aria:'giorni rimasti nel mese'},
    {go:'xconti',label:'Fondo',ic:'coin',col:'#D9B77C',frac:clamp01((em||0)/6),val:em==null?'—':fmt1(Math.min(em,99))+' mesi',aria:'mesi di spese essenziali coperti, obiettivo 6'},
    {go:'consulente',label:'Salute conti',ic:'bars',col:'#8FC7B5',frac:clamp01(A.score/100),val:A.score+'/100'}]})}

/* Agenda di oggi: quello che resta della giornata al centro */
function agHub(d){const t=todayStr(),plan=dayPlan(d),evs=dayEvents(d),timed=evs.filter(e=>e.time),past=plan.filter(x=>x.k==='ev'&&x.past).length,
    left=plan.filter(x=>!x.past).length,tdone=itemsOf('task').filter(x=>x.done&&x.doneAt===t).length,tdue=openTasks().filter(x=>x.due&&x.due<=t).length,
    cal=calEntries().length,pend=calPending().length;
  let free=0;for(let i=1;i<=7;i++)if(!dayEvents(addDays(t,i)).some(e=>e.time&&e.time>='18:00'))free++;
  return hubHtml({area:'ag',big:String(left),small:plan.length?'/'+plan.length:'',label:left?'ancora oggi':plan.length?'giornata chiusa':'giornata libera',say:AREA_SAY.agenda(),nodes:[
    {go:'agcal',label:'Impegni',ic:'cal',col:'#8FADDE',frac:timed.length?past/timed.length:1,val:timed.length?past+'/'+timed.length:'nessuno',aria:'impegni di oggi già passati'},
    {go:'agtodo',label:'Attività',ic:'check',col:'#B4C8EC',frac:tdone+tdue?tdone/(tdone+tdue):1,val:tdone+tdue?tdone+'/'+(tdone+tdue):'ok',aria:'attività di oggi completate'},
    {go:'agcal',label:'Sere libere',ic:'sun',col:'#E8A065',frac:free/7,val:free+'/7',aria:'sere senza impegni nei prossimi 7 giorni'},
    cal?{go:'agcal',label:'iPhone',ic:'spark',col:'#9FD0E0',frac:1-pend/cal,val:pend?pend+' da agg.':'in pari',aria:'voci sincronizzate con il calendario del telefono'}:null]})}

/* Casa: le cose che richiedono attenzione al centro */
function casaHub(n,lbl){const cm=itemsOf('maint').filter(m=>m.last),mok=cm.filter(m=>maintState(m).n>=0).length,open=billsOpen(),late=open.filter(b=>daysTo(b.due)<0).length,
    ut=itemsOf('util'),rd=ut.filter(u=>{const r=(u.readings||[]).map(x=>x.d).sort().pop();return r&&-daysTo(r)<=utilCycle(u)*31}).length,
    inv=itemsOf('inv').filter(i=>warrantyEnd(i)),wok=inv.filter(i=>daysTo(warrantyEnd(i))>=0).length;
  return hubHtml({area:'casa',big:String(n),label:lbl,say:AREA_SAY.casa(),nodes:[
    {go:'cman',label:'Interventi',ic:'wrench',col:'#E8A065',frac:cm.length?mok/cm.length:1,val:cm.length?mok+'/'+cm.length:'—',aria:'manutenzioni in regola'},
    {go:'cute',label:'Bollette',ic:'coin',col:'#E58A9A',frac:open.length?1-late/open.length:1,val:open.length?(late?late+' scad.':open.length+' aperte'):'pagate',aria:'bollette aperte non scadute'},
    ut.length?{go:'cute',label:'Letture',ic:'bolt',col:'#D9B77C',frac:rd/ut.length,val:rd+'/'+ut.length,aria:'contatori letti nel ciclo in corso'}:{go:'cute',label:'Letture',ic:'bolt',col:'#D9B77C',frac:0,val:'aggiungi',aria:'nessuna utenza: aggiungine una'},
    inv.length?{go:'cinv',label:'Garanzie',ic:'check',col:'#7FBF95',frac:wok/inv.length,val:wok+'/'+inv.length,aria:'elettrodomestici ancora in garanzia'}:null]})}
