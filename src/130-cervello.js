/* ===================== CERVELLO A REGOLE =====================
   Tutto sul telefono, nessuna IA esterna. Ogni regola osserva i dati e, se serve, propone UNA azione concreta:
   tu approvi o ignori. Ciò che ignori resta silenzioso per un periodo (record cifrato 'brain'). */
const brainRec=()=>itemsOf('brain')[0]||{_k:'brain',id:'brain',d:{}};
const nextSat=from=>{let d=addDays(from||todayStr(),1);while(new Date(d+'T12:00:00').getDay()!==6)d=addDays(d,1);return d};
const dayLoad=d=>dayEvents(d).filter(e=>e.time).length+openTasks().filter(x=>x.due===d).length;
function freeDay(from,maxLoad){for(let i=1;i<=10;i++){const d=addDays(from||todayStr(),i);if(dayLoad(d)<=(maxLoad??1))return d}return addDays(from||todayStr(),1)}
const dayName=d=>{const n=daysTo(d);return n===0?'oggi':n===1?'domani':n===2?'dopodomani':new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric'})};
function brainRules(){const t=todayStr(),out=[],hm=nowHM(),H=new Date().getHours(),ot=openTasks();
  /* 1. impegni sovrapposti nei prossimi 7 giorni */
  for(let i=0;i<7;i++){const d=addDays(t,i),ev=dayEvents(d).filter(e=>e.time);for(let a=0;a<ev.length;a++)for(let b=a+1;b<ev.length;b++){const A=ev[a],B=ev[b];
    if(A.time<evEnd(B)&&B.time<evEnd(A)&&!(i===0&&evEnd(B)<=hm))out.push({key:'ov:'+d+':'+A.id+':'+B.id,area:'ag',ic:'cal',tone:'warn',p:1,
      t:`«${A.title.length>18?cut(A.title,17)+'…':A.title}» e «${B.title.length>18?cut(B.title,17)+'…':B.title}» si sovrappongono ${dayName(d)}`,s:`«${A.title}» ${A.time}–${evEnd(A)} e «${B.title}» ${B.time}–${evEnd(B)}.`,
      acts:[['Sposta «'+(B.title.length>16?cut(B.title,15)+'…':B.title)+'»',{do:'openev',id:B.id}],['Va bene così',{do:'mute',days:60}]]})}}
  /* 2. attività in ritardo: le ripianifico nel primo giorno leggero */
  for(const k of ot.filter(x=>x.due&&x.due<t).sort((a,b)=>(b.prio||0)-(a.prio||0)||a.due.localeCompare(b.due)).slice(0,3)){const nd=freeDay(t,1),late=-daysTo(k.due);
    out.push({key:'late:'+k.id+':'+k.due,area:'ag',ic:'check',tone:'bad',p:1,t:`«${k.title}» è in ritardo di ${late} ${late===1?'giorno':'giorni'}`,s:`${cap(dayName(nd))} hai poco in agenda: la sposto lì?`,
      acts:[['Sposta a '+dayName(nd),{do:'due',id:k.id,date:nd}],['Fatta',{do:'tdone',id:k.id}],['Ignora',{do:'mute',days:3}]]})}
  /* 16. cose attese dagli altri e non arrivate in tempo */
  for(const w of waitsOpen().filter(w=>w.due<t).slice(0,3))out.push({key:'wait:'+w.id+':'+w.due,area:'ag',ic:'eye',tone:'warn',p:1,t:`Aspetti ancora «${w.title}»`,s:`${w.who?w.who+', ':''}${waitDays(w)}. Doveva arrivare entro ${shortDate(w.due)}.`,
    acts:[['Arrivato',{do:'wdone',id:w.id}],['Sollecita oggi',{do:'wnudge',id:w.id}],['Altri 7 giorni',{do:'wmore',id:w.id,days:7}]]});
  /* 3. manutenzioni in ritardo: le metto in agenda per sabato */
  for(const m of itemsOf('maint')){if(!m.last)continue;const st=maintState(m);if(st.n>=0)continue;if(maintTask(m.id))continue;const sat=nextSat(addDays(t,-1));
    out.push({key:'maint:'+m.id+':'+maintNext(m),area:'casa',ic:'wrench',tone:'warn',p:2,t:`${m.name}: in ritardo di ${-st.n} ${-st.n===1?'giorno':'giorni'}`,s:`La metto tra le attività per ${dayName(sat)}${dayLoad(sat)<=1?', che sei libero':''}?`,
      acts:[['Metti per '+dayName(sat),{do:'maintask',id:m.id,date:sat}],['Già fatta',{do:'mdone',id:m.id}],['Ignora',{do:'mute',days:14}]]})}
  /* 4. domani è pieno: alleggerisco */
  {const tm=addDays(t,1),ev=dayEvents(tm).filter(e=>e.time),mins=ev.reduce((a,e)=>{const [h1,m1]=e.time.split(':').map(Number),[h2,m2]=evEnd(e).split(':').map(Number);return a+(h2*60+m2-h1*60-m1)},0),tk=ot.filter(x=>x.due===tm);
    if(ev.length>=4||mins>=360){const mv=tk.sort((a,b)=>(a.prio||0)-(b.prio||0))[0],nd=freeDay(tm,1);
      out.push({key:'busy:'+tm,area:'ag',ic:'cal',tone:'info',p:3,t:`Domani giornata piena: ${ev.length} impegni, ${Math.round(mins/60)} ore`,s:mv?`Sposto «${mv.title}» a ${dayName(nd)}?`:'Ti conviene preparare stasera quello che serve.',
        acts:mv?[['Sposta a '+dayName(nd),{do:'due',id:mv.id,date:nd}],['Lascia',{do:'mute',days:1}]]:[['Vedi domani',{do:'agday',date:tm}],['Ok',{do:'mute',days:1}]]})}}
  /* 5. stasera libera: chiudo un'attività senza data */
  if(H>=12&&H<20){const eve=dayEvents(t).some(e=>e.time&&e.time>='18:00');const nd=ot.filter(x=>!x.due).sort((a,b)=>(b.prio||0)-(a.prio||0)||(a.created||0)-(b.created||0))[0];
    if(!eve&&nd)out.push({key:'eve:'+t+':'+nd.id,area:'ag',ic:'check',tone:'info',p:4,t:'Stasera sei libero',s:`Chiudiamo «${nd.title}»? La metto per oggi.`,acts:[['Mettila per oggi',{do:'due',id:nd.id,date:t}],['Non stasera',{do:'mute',days:1}]]})}
  /* 15. sera: ciò che oggi è rimasto aperto passa a domani (o al primo giorno leggero, se domani è pieno) */
  if(dayPhase()==='sera'){const tm=addDays(t,1),nd=dayLoad(tm)<=4?tm:freeDay(tm,1);for(const k of ot.filter(x=>x.due===t).sort((a,b)=>(b.prio||0)-(a.prio||0)).slice(0,3))
    out.push({key:'eod:'+k.id+':'+t,area:'ag',ic:'check',tone:'info',p:1,t:`«${k.title}» è ancora aperta`,s:`La passo a ${dayName(nd)}?`,acts:[['Sposta a '+dayName(nd),{do:'due',id:k.id,date:nd}],['Fatta',{do:'tdone',id:k.id}],['Lascia',{do:'mute',days:0}]]})}
  /* 6. attività senza data ferme da 3 settimane */
  for(const k of ot.filter(x=>!x.due&&x.created&&Date.now()-x.created>21*864e5).slice(0,2)){const sat=nextSat(t);
    out.push({key:'old:'+k.id,area:'ag',ic:'check',tone:'info',p:5,t:`«${k.title}» aspetta da ${Math.floor((Date.now()-k.created)/864e5/7)} settimane`,s:'Le do una data o la chiudiamo?',acts:[['Entro '+dayName(sat),{do:'due',id:k.id,date:sat}],['Chiudila',{do:'tdone',id:k.id}],['Più avanti',{do:'mute',days:14}]]})}
  /* 7. spesa anomala: ultimi 7 giorni contro la media delle 8 settimane prima */
  {const from=addDays(t,-6),pf=addDays(t,-62),pt=addDays(t,-7),cur={},prev={};for(const x of S.tx.values()){if(x.type!=='exp'||isGiro(x))continue;if(x.date>=from&&x.date<=t)cur[x.cat]=(cur[x.cat]||0)+x.amount;else if(x.date>=pf&&x.date<=pt)prev[x.cat]=(prev[x.cat]||0)+x.amount}
    for(const [c,v] of Object.entries(cur)){const avg=(prev[c]||0)/8;if(avg<500||v<avg*1.8||v-avg<3000)continue;const cn=catById(c).name;
      out.push({key:'spend:'+c+':'+t.slice(0,8)+Math.floor(Number(t.slice(8))/7),area:'fin',ic:'coin',tone:'warn',p:2,t:`${cn}: ${eur0(v)} in 7 giorni`,s:`È ${(Math.round(v/avg*10)/10).toLocaleString('it-IT')} volte una settimana normale (${eur0(avg)}).`,acts:[['Vedi i movimenti',{do:'mov',cat:c,per:'d7',type:'exp',label:cn+' · ultimi 7 giorni'}],['Era previsto',{do:'mute',days:7}]]})}}
  /* 8. scadenza con importo entro 5 giorni: quanto hai sui conti */
  {const TA=trueAvailable();for(const x of S.settings.deadlines||[]){if(!x.amount)continue;const n=daysTo(x.date);if(n<0||n>5)continue;
    const ok=TA&&!TA.incomplete?TA.value>=x.amount:null;out.push({key:'dlm:'+x.id+':'+x.date,area:'fin',ic:'coin',tone:ok===false?'bad':'info',p:ok===false?0:3,t:`${x.name}: ${eur0(x.amount)} ${dayName(x.date)}`,s:ok===null?'Controlla che sul conto ci siano i soldi.':ok?'Ci sono abbastanza soldi liberi sui conti.':'Non hai abbastanza soldi liberi: sposta qualcosa o rimanda spese.',acts:[['Ok',{do:'mute',days:30}]]})}}
  /* 10. coach: allenamenti indietro nella settimana */
  {const p=fitP();if(p&&anaOf(p)){const wd=(new Date(t+'T12:00:00').getDay()+6)%7,done=fitWeekDone(),pl=fitPlannedThisWeek().length,tg=fitFreq(p);
    if(wd>=2&&done+pl<tg){const sl=fitSuggestSlots(1)[0];if(sl)out.push({key:'fit:'+weekStartOf(t)+':'+(done+pl),area:'cre',ic:'fit',tone:'info',p:2,t:`Allenamenti: ${done} su ${tg} questa settimana`,s:`${cap(dayName(sl.d))} alle ${sl.time} sei libero: lo metto in agenda?`,acts:[['Sì, '+dayName(sl.d)+' '+sl.time,{do:'growth',g:'wkplan',v:sl.d+'|'+sl.time}],['Non questa settimana',{do:'mute',days:7-wd}]]})}}}
  /* 12. coach: recupero basso e allenamento in agenda oggi */
  {const p=fitP(),rd=p&&anaOf(p)?readiness():null;if(rd&&rd.lvl==='low'&&dayEvents(t).some(e=>/^Allenamento/i.test(e.title)))out.push({key:'rdy:'+t,area:'cre',ic:'fit',tone:'warn',p:1,t:'Recupero basso: seduta leggera oggi',s:`${cap(rd.why.join(', '))}. Il coach ha già alleggerito la seduta.`,acts:[['Apri il coach',{do:'go',view:'coach'}],['Va bene',{do:'mute',days:1}]]})}
  /* 13. coach: fine ciclo, ritest */
  {const p=fitP();if(p&&anaOf(p)&&fitCycle(p).over)out.push({key:'rt:'+fitCycle(p).n,area:'cre',ic:'fit',tone:'info',p:2,t:`Fine del ciclo ${fitCycle(p).n}: ripeti i test`,s:'Quattro prove da 5 minuti: il coach confronta i risultati e prepara il ciclo successivo.',acts:[['Apri i test',{do:'go',view:'coach'}],['Più tardi',{do:'mute',days:2}]]})}
  /* 14. salute: dati dell'orologio fermi */
  {const w=itemsOf('daylog').filter(x=>x.src==='watch').sort((a,b)=>a.date.localeCompare(b.date)).pop();if(w&&-daysTo(w.date)>=3&&-daysTo(w.date)<=30)out.push({key:'hk:'+w.date,area:'cre',ic:'heart',tone:'info',p:3,t:'Aggiorna i dati dell\'Apple Watch',s:`L'ultimo import è di ${dayName(w.date)}. Un tocco su «Aggiorna da Apple Watch».`,acts:[['Apri Salute',{do:'go',view:'salute'}],['Non ora',{do:'mute',days:3}]]})}
  /* 11. inglese: non perdere la serie */
  if(GR.edu.inglese&&GR.edu.inglese.duo){const r=duoRec(),st=duoStreak(r),H=new Date().getHours();if(H>=17&&!(r.days[t]>0)&&(st>0||Object.keys(r.days).length))
    out.push({key:'duo:'+t,area:'cre',ic:'book',tone:'info',p:2,t:st?`Inglese: non perdere la serie di ${st} ${plur(st,'giorno','giorni')}`:'Inglese: 5 minuti oggi?',s:'Una sessione da 5 minuti basta per tenere viva la serie.',acts:[['Inizia',{do:'go',view:'inglese'}],['Oggi no',{do:'mute',days:1}]]})}
  /* 9. backup mensile: la difesa contro cancellazioni o perdita del telefono */
  {const lb=ls.get('lastBackup'),n=lb?-daysTo(lb):null;if(S.items.size+S.tx.size>0&&(n===null||n>=30))
    out.push({key:'backup:'+(lb||'mai')+':'+t.slice(0,7),area:'set',ic:'box',tone:n===null||n>=45?'warn':'info',p:n===null||n>=45?1:3,t:n===null?'Non hai ancora un backup':`L'ultimo backup è di ${n} giorni fa`,
      s:'Un file cifrato con tutti i tuoi dati: ti protegge se qualcuno cancella i dati o perdi il telefono. Salvalo in File o iCloud.',acts:[['Scarica il backup ora',{do:'backup'}],['Tra una settimana',{do:'mute',days:7}]]})}
  return out}
function brainList(){return memo('bl',brainList_)}
function brainList_(){const d=brainRec().d||{},t=todayStr();return brainRules().filter(x=>!(d[x.key]&&d[x.key]>=t)).sort((a,b)=>a.p-b.p)}
async function brainDo(key,i){const x=brainRules().find(y=>y.key===key);if(!x)return;const a=x.acts[i][1];
  const mute=async(days)=>{const r=brainRec(),d={...(r.d||{})};const t=todayStr();for(const k of Object.keys(d))if(d[k]<t)delete d[k];d[key]=addDays(t,days);await saveItems([{...r,d}])};
  if(a.do==='mov'){openMov(a);return}
  if(a.do==='mute'){await mute(a.days);toast('Ok, non te lo ripropongo per un po\'');return}
  if(a.do==='due'){const k=getItem(a.id);if(k&&await saveItems([{...k,due:a.date}]))calOffer('task-'+k.id,'Spostata a '+dayName(a.date));return}
  if(a.do==='tdone'){const k=getItem(a.id);if(k)await saveItems(taskClose(k));toast('Fatta');return}
  if(a.do==='mdone'){const m=getItem(a.id);if(m)await saveItems([{...m,last:todayStr(),hist:[...(m.hist||[]).filter(h=>h.d!==todayStr()),{d:todayStr()}].slice(-30)}]);toast('Segnata come fatta');return}
  if(a.do==='maintask'){const m=getItem(a.id);if(!m)return;const o={_k:'task',id:nid(),title:m.name,due:a.date,prio:0,area:'casa',mref:m.id,done:false,created:Date.now()};if(await saveItems([o]))calOffer('task-'+o.id,'In agenda per '+dayName(a.date));return}
  if(a.do==='wdone'){await waitToggle(a.id);return}
  if(a.do==='wnudge'){await waitNudge(a.id);return}
  if(a.do==='wmore'){await waitMore(a.id,a.days);return}
  if(a.do==='openev'){openForm('ev',a.id);return}
  if(a.do==='agday'){go('agenda',{day:a.date});return}
  if(a.do==='go'){go(a.view);return}
  if(a.do==='backup'){await backupExport();return}
  if(a.do==='growth'){await growthAct(a.g,a.v);return}}
function brainCards(list){return list.map((x,i)=>`<div class="bcard br ${x.tone} rise" style="--i:${i}"><span class="bic a-${x.area}" aria-hidden="true">${ico(x.ic)}</span><div class="btx"><em class="ap a-${x.area}">${AREA_LBL[x.area]||''}</em><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div>
  <div class="bbtn">${x.acts.map((a,j)=>`<button class="btn sm${j===0?' pri':''}" data-act="brain" data-v="${esc(x.key)}" data-n="${j}">${esc(a[0])}</button>`).join('')}</div></div>`).join('')}

