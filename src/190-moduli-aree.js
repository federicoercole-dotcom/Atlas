/* ---------- moduli delle aree ---------- */
const sel=(id,opts,val)=>`<select id="${id}">${opts.map(([k,l])=>`<option value="${esc(k)}" ${String(val)===String(k)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const getItem=id=>id?S.items.get(id):null;
const AF={
 ev:{title:x=>x.id?'Modifica impegno':'Nuovo impegno',html:x=>fld('f1','Titolo',`value="${esc(x.title||'')}" maxlength="80" placeholder="es. Dentista"`)
   +`<div class="grid2">${fld('f2','Data',`type="date" value="${x.date||todayStr()}"`)}<label class="field">Categoria${sel('f8',Object.entries(EVCAT).map(([k,v])=>[k,v[0]]),x.cat||'personale')}</label></div>`
   +`<div class="grid2">${fld('f3','Inizio',`type="time" value="${x.time||''}"`)}${fld('f4','Fine',`type="time" value="${x.end||''}"`)}</div><p class="note" style="margin:-4px 0 10px">Senza ora di inizio l'impegno dura tutto il giorno.</p>`
   +fld('f5','Luogo',`value="${esc(x.place||'')}" maxlength="80"`)
   +`<div class="grid2"><label class="field">Si ripete${sel('f6',[['none','No'],['daily','Ogni giorno'],['weekly','Ogni settimana'],['monthly','Ogni mese'],['yearly','Ogni anno']],x.rep||'none')}</label><label class="field">Avviso${sel('f7',[['','30 min prima'],['no','Nessuno'],['10','10 min prima'],['60','1 ora prima'],['1440','1 giorno prima']],x.alert==='30'?'':x.alert||'')}</label></div>`
   +fld('f9','Note',`value="${esc(x.note||'')}" maxlength="200"`)+(x.id?`<div class="btns" style="margin:4px 0 8px"><button class="btn sm" data-act="evics" data-v="${x.id}">Aggiungi al calendario del telefono</button>${x.rep&&x.rep!=='none'&&F.pre&&F.pre.date&&occursOn(x,F.pre.date)?`<button class="btn sm" data-act="evskip" data-v="${x.id}|${F.pre.date}">Salta solo ${esc(dayName(F.pre.date))}</button>`:''}</div>`:''),
   pre:p=>({title:p.title||'',date:p.date||S.agDay||todayStr(),time:p.time||''}),
   async save(F){const title=v('f1').trim(),date=v('f2');if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(date)){toast('Servono titolo e data');return}
     const o={...(getItem(F.id)||{_k:'ev',id:nid(),created:Date.now()}),title,date,time:v('f3'),end:v('f4')&&v('f3')?v('f4'):'',place:v('f5').trim(),rep:v('f6'),alert:v('f7'),cat:v('f8'),note:v('f9').trim(),upd:Date.now()};
     closeSheet();if(await saveItems([o]))calOffer('ev-'+o.id,(F.id?'Impegno aggiornato':'Impegno aggiunto · '+shortDate(date)+(o.time?' alle '+o.time:'')))}},
 task:{title:x=>x.id?'Modifica attività':'Nuova attività',html:x=>fld('f1','Cosa fare',`value="${esc(x.title||'')}" maxlength="100"`)
   +`<div class="grid2">${fld('f2','Entro il (facoltativo)',`type="date" value="${x.due||''}"`)}<label class="field">Priorità${sel('f3',[['0','Normale'],['1','Alta']],x.prio||0)}</label></div>`
   +`<label class="field">Area${sel('f4',[['ag','Agenda'],['casa','Casa'],['fin','Finanze']],x.area||'ag')}</label>`+fld('f5','Note',`value="${esc(x.note||'')}" maxlength="200"`),
   pre:p=>({title:p.title||'',due:p.due||'',area:p.area||'ag'}),
   async save(F){const title=v('f1').trim();if(!title){toast('Scrivi cosa fare');return}
     const o={...(getItem(F.id)||{_k:'task',id:nid(),done:false,created:Date.now()}),title,due:v('f2'),prio:Number(v('f3'))||0,area:v('f4'),note:v('f5').trim()};
     closeSheet();if(await saveItems([o])){if(o.due)calOffer('task-'+o.id,F.id?'Attività aggiornata':'Attività aggiunta · entro '+shortDate(o.due));else toast(F.id?'Attività aggiornata':'Attività aggiunta')}}},
 wait:{title:x=>x.id?'Cosa che aspetti':'Tengo d\'occhio',html:x=>fld('f1','Cosa aspetti',`value="${esc(x.title||'')}" maxlength="80" placeholder="es. Rimborso del biglietto"`)
   +`<div class="grid2">${fld('f2','Da chi (facoltativo)',`value="${esc(x.who||'')}" maxlength="40"`)}${fld('f3','Entro il',`type="date" value="${x.due||addDays(todayStr(),7)}"`)}</div>`
   +'<p class="note" style="margin:-4px 0 10px">Se quel giorno passa e non è arrivato, te ne riparlo la mattina dopo.</p>'+fld('f4','Note',`value="${esc(x.note||'')}" maxlength="200"`),
   pre:p=>({title:p.title||'',due:p.due||''}),
   async save(F){const title=v('f1').trim(),due=v('f3');if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(due)){toast('Servono cosa aspetti e una data');return}
     const o={...(getItem(F.id)||{_k:'wait',id:nid(),since:todayStr(),done:false,created:Date.now()}),title,who:v('f2').trim(),due,note:v('f4').trim()};
     closeSheet();if(await saveItems([o]))toast(o.done?'Salvata':'Lo tengo d\'occhio fino a '+dayName(due))}},
 maint:{title:x=>x.id?'Manutenzione':'Nuova manutenzione',html:x=>fld('f1','Cosa',`value="${esc(x.name||'')}" maxlength="60"`)
   +`<div class="grid2">${fld('f2','Ogni quanti mesi',`inputmode="numeric" value="${x.every||12}"`)}${fld('f3','Ultima volta',`type="date" value="${x.last||''}" max="${todayStr()}"`)}</div>`
   +fld('f4','Note (ditta, telefono, costo indicativo…)',`value="${esc(x.note||'')}" maxlength="200"`)+(x.tip?`<p class="note">${esc(x.tip)}</p>`:'')
   +((x.hist||[]).length?`<p class="note" style="margin:10px 0 4px">Storico</p><ul class="hist">${x.hist.slice(-8).reverse().map(h=>`<li>${esc(shortDate(h.d))}${h.n?' · '+esc(h.n):''}</li>`).join('')}</ul>`:''),
   async save(F){const name=v('f1').trim(),every=Math.round(Number(v('f2')));if(!name||!every||every<1||every>120){toast('Servono nome e frequenza (1-120 mesi)');return}
     const old=getItem(F.id),last=v('f3');const o={...(old||{_k:'maint',id:nid(),hist:[]}),name,every,last,note:v('f4').trim()};if(last&&(!old||old.last!==last))o.hist=[...(o.hist||[]).filter(h=>h.d!==last),{d:last}];
     closeSheet();if(await saveItems([o]))toast('Salvata')}},
 util:{title:x=>x.id?'Utenza':'Nuova utenza',html:x=>`<label class="field">Tipo${sel('f1',Object.entries(UTIL_KINDS).map(([k,v2])=>[k,v2[0]]),x.kind||'luce')}</label>`
   +`<div class="grid2">${fld('f2','Nome',`value="${esc(x.name||'')}" maxlength="30" placeholder="es. Luce"`)}${fld('f3','Fornitore',`value="${esc(x.provider||'')}" maxlength="30"`)}</div>`
   +`<div class="grid2">${fld('f4','Unità del contatore',`value="${esc(x.unit||'')}" maxlength="8" placeholder="kWh, Smc, m³"`)}${fld('f5','Fine offerta (facoltativa)',`type="date" value="${x.contractEnd||''}"`)}</div>`
   +`<div class="grid2"><label class="field">Bolletta ogni${sel('f7',[['1','mese'],['2','2 mesi'],['3','3 mesi'],['6','6 mesi'],['12','anno']],x.cycle||UTIL_CYCLE[x.kind||'luce']||1)}</label><label class="field">Pagamento${sel('f8',[['man','Da pagare io'],['rid','Addebito automatico']],x.pay||'man')}</label></div>`
   +`<div class="grid2"><label class="field">Categoria in Finanze${sel('f6',[['','Nessuna'],...cats('exp').filter(c=>!c.debt&&!c.fund).map(c=>[c.id,c.name])],x.cat||'casa')}</label><label class="field">Conto di pagamento${sel('f9',(S.settings.accounts||[]).map(a=>[a.id,a.name]),x.acc||defAcc())}</label></div><p class="note">Niente codici POD/PDR o numeri cliente: non servono.</p>`,
   async save(F){const kind=v('f1'),k=UTIL_KINDS[kind]||UTIL_KINDS.altro,name=v('f2').trim()||k[0];
     const o={...(getItem(F.id)||{_k:'util',id:nid(),readings:[]}),kind,name,provider:v('f3').trim(),unit:v('f4').trim()||k[2],contractEnd:v('f5'),cat:v('f6'),cycle:Number(v('f7'))||UTIL_CYCLE[kind]||1,pay:v('f8'),acc:v('f9')||defAcc()};closeSheet();if(await saveItems([o]))toast('Utenza salvata')}},
 reading:{title:()=>'Nuova lettura',html:x=>{const u=getItem(x.uid),k=UTIL_KINDS[u?.kind]||UTIL_KINDS.altro,l=(u?.readings||[]).slice().sort((a,b)=>b.d.localeCompare(a.d))[0];
     return `<p style="margin:0 0 10px;font-size:15px"><b>${esc(u?.name||'')}</b>${l?` · ultima: ${fmtQ(l.v,1)} ${esc(u.unit||k[2])} (${esc(shortDate(l.d))})`:''}</p><div class="grid2">${fld('f1','Valore sul contatore',`inputmode="decimal" placeholder="${l?fmtQ(l.v,0):'es. 12345'}"`)}${fld('f2','Data',`type="date" value="${todayStr()}" max="${todayStr()}"`)}</div>`},
   pre:p=>({uid:p.uid}),noDel:true,
   async save(F){const u=getItem(F.pre.uid);const val=Number(String(v('f1')).replace(/\./g,'').replace(',','.')),d=v('f2');if(!u||!isFinite(val)||!d){toast('Valore non valido');return}
     const prev=(u.readings||[]).filter(r=>r.d<d).sort((a,b)=>b.d.localeCompare(a.d))[0];if(prev&&val<prev.v){toast('Il valore è più basso della lettura precedente: controlla');return}
     const o={...u,readings:[...(u.readings||[]).filter(r=>r.d!==d),{d,v:val}].sort((a,b)=>a.d.localeCompare(b.d)).slice(-60)};closeSheet();if(await saveItems([o]))toast('Lettura registrata')}},
 readings:{title:()=>'Storico letture',html:x=>`<ul class="hist">${(x.readings||[]).slice().reverse().map(r=>`<li>${esc(shortDate(r.d))} · <b>${fmtQ(r.v,1)}</b> <button class="lnk" data-act="rdel" data-v="${x.id}|${r.d}">elimina</button></li>`).join('')}</ul>`,noDel:true,async save(){closeSheet()}},
 bill:{title:x=>x.id?(x.paid?'Bolletta pagata':'Bolletta'):'Nuova bolletta',html:x=>{const us=itemsOf('util'),u=x.uid&&getItem(x.uid);
     return `${x.id?'':`<details class="cue" ${x.paste?'open':''}><summary>Incolla il testo della bolletta</summary><textarea id="fbt" rows="4" class="qf" placeholder="Copia qui l'email o il testo del PDF: leggo io importo, scadenza, periodo e consumi"></textarea><button class="btn sm" data-act="billread" style="margin-top:6px">Leggi</button></details>`}
     <div class="grid2"><label class="field">Utenza${sel('f1',[...us.map(u=>[u.id,u.name]),['','Altro (condominio, TARI…)']],x.uid||'')}</label>${fld('f2','Nome (se Altro)',`value="${esc(x.name||'')}" maxlength="30" placeholder="es. Condominio"`)}</div>
     <div class="grid2">${fld('f3','Importo (€)',`inputmode="decimal" value="${x.amount?toIn(x.amount):''}" placeholder="0,00"`)}${fld('f4','Scadenza',`type="date" value="${x.due||''}"`)}</div>
     <div class="grid2">${fld('f5','Periodo dal',`type="date" value="${x.from||''}"`)}${fld('f6','al',`type="date" value="${x.to||''}"`)}</div>
     <div class="grid2">${fld('f7','Consumo fatturato'+(u&&u.unit?' ('+esc(u.unit)+')':''),`inputmode="decimal" value="${x.qty?String(x.qty).replace('.',','):''}" placeholder="facoltativo"`)}<label class="field">Pagamento${sel('f8',[['man','Da pagare io'],['rid','Addebito automatico']],x.pay||(u&&u.pay)||'man')}</label></div>
     <label class="check"><input type="checkbox" id="f9" ${x.est?'checked':''}>Consumi stimati dal fornitore (non letture reali)</label>
     ${x.paid?`<p class="note">Pagata il ${esc(shortDate(x.paid))}${x.txId?', registrata in Finanze':''}. <button class="lnk" data-act="billunpay" data-v="${x.id}">Segna come non pagata</button></p>`:''}
     <p class="note">Il periodo serve per il costo al mese preciso; il consumo fatturato per il costo per ${u&&u.unit?esc(u.unit):'unità'}. Bollette con consumi stimati: fai una lettura e comunicala al fornitore.</p>`},
   pre:p=>{const u=p.uid&&getItem(p.uid),lb=u?billsOf(u.id).pop():null,from=lb&&lb.to?addDays(lb.to,1):'';return {uid:p.uid||'',due:addDays(todayStr(),14),pay:(u&&u.pay)||'man',from,to:from&&u?addDays(addMonths(from,utilCycle(u)),-1):'',paste:p.paste,...(p.parsed||{})}},
   async save(F){const uid=v('f1'),name=v('f2').trim(),amount=parseEur(v('f3')),due=v('f4'),from=v('f5'),to=v('f6'),qty=parseFloat(String(v('f7')).replace(/\./g,'').replace(',','.'))||null;
     if(!amount||amount<=0){toast('Inserisci l\'importo');return}if(!/^\d{4}-\d\d-\d\d$/.test(due)){toast('Inserisci la scadenza');return}if(!uid&&!name){toast('Scegli l\'utenza o scrivi il nome');return}if(from&&to&&to<from){toast('Il periodo finisce prima di iniziare');return}
     const old=getItem(F.id),o={...(old||{_k:'bill',id:nid(),created:Date.now()}),uid,name:uid?'':name,amount,due,from,to,qty,pay:v('f8'),est:!!document.getElementById('f9')?.checked,cat:uid?(getItem(uid)?.cat||'casa'):(old&&old.cat)||'casa'};
     closeSheet();if(old&&old.paid&&old.txOwn&&old.amount!==amount){const tx=S.tx.get(old.txId);if(tx)await saveRows([{...tx,amount}],[tx])}
     if(await saveItems([o])){const n=daysTo(due);if(!o.paid)calOffer('bill-'+o.id,`Bolletta salvata: ${eur(amount)} ${n<0?'scaduta':'entro '+shortDate(due)}`);else toast('Salvata')}}},
 mfatto:{title:()=>'Manutenzione fatta',noDel:true,html:x=>{const m=getItem(x.mid);return `<p style="margin:0 0 10px;font-size:15px"><b>${esc(m?.name||'')}</b></p>
     <div class="grid2">${fld('f1','Quando',`type="date" value="${todayStr()}" max="${todayStr()}"`)}${fld('f2','Costo (facoltativo)',`inputmode="decimal" placeholder="0,00"`)}</div>
     ${fld('f3','Chi l\'ha fatta (facoltativo)',`maxlength="60" placeholder="es. Termoidraulica Rossi" value="${esc(((m?.hist||[]).filter(h=>h.n).pop()||{}).n||'')}"`)}
     <p class="note">Se indichi il costo lo registro anche in Finanze, categoria Casa. La prossima data si calcola da questa.</p>`},
   pre:p=>({mid:p.mid}),
   async save(F){const m=getItem(F.pre.mid),d=v('f1'),c=parseEur(v('f2'))||0,n=v('f3').trim();if(!m||!/^\d{4}-\d\d-\d\d$/.test(d)){toast('Data non valida');return}
     const o={...m,last:!m.last||d>=m.last?d:m.last,hist:[...(m.hist||[]).filter(h=>h.d!==d),{d,...(c?{c}:{}),...(n?{n}:{})}].sort((a,b)=>a.d.localeCompare(b.d)).slice(-30)};closeSheet();
     if(c>0){const tx={id:nid(),date:d,amount:c,type:'exp',cat:'casa',acc:defAcc(),note:'Manutenzione: '+m.name+(n?' ('+n+')':''),avoid:false,rec:null,ts:Date.now()};if(!(await saveRows([tx],[])))return}
     if(await saveItems([o]))toast('Fatto. Prossima: '+shortDate(maintNext(o))+(c?' · '+eur(c)+' in Finanze':''),()=>saveItems([m]))}},
 inv:{title:x=>x.id?'Oggetto':'Nuovo oggetto',html:x=>fld('f1','Cosa',`value="${esc(x.name||'')}" maxlength="50" placeholder="es. Lavatrice"`)
   +`<div class="grid2">${fld('f2','Stanza',`value="${esc(x.room||'')}" maxlength="24" list="rooms" placeholder="es. Cucina"`)}${fld('f3','Marca e modello',`value="${esc(x.brand||'')}" maxlength="50"`)}</div>`
   +`<div class="grid2">${fld('f4','Data d\'acquisto',`type="date" value="${x.bought||''}" max="${todayStr()}"`)}${fld('f5','Garanzia (mesi)',`inputmode="numeric" value="${x.warrantyM||24}"`)}</div>`
   +fld('f6','Note (negozio, dove sta lo scontrino…)',`value="${esc(x.note||'')}" maxlength="200"`)+roomsList(),
   async save(F){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const wm=Math.round(Number(v('f5'))||24);
     const o={...(getItem(F.id)||{_k:'inv',id:nid()}),name,room:v('f2').trim(),brand:v('f3').trim(),bought:v('f4'),warrantyM:Math.max(0,Math.min(120,wm)),note:v('f6').trim()};closeSheet();if(await saveItems([o]))toast('Salvato')}},
 dev:{title:x=>x.id?'Dispositivo':'Nuovo dispositivo',html:x=>fld('f1','Nome',`value="${esc(x.name||'')}" maxlength="40" placeholder="es. Luce soggiorno"`)
   +`<div class="grid2">${fld('f2','Stanza',`value="${esc(x.room||'')}" maxlength="24" list="rooms"`)}<label class="field">Tipo${sel('f3',Object.entries(DEV_TYPES).map(([k,v2])=>[k,v2[0]]),x.type||'luce')}</label></div>`
   +`<label class="check"><input type="checkbox" id="f4" ${x.battery?'checked':''}>Funziona a batterie</label><div class="grid2">${fld('f5','Batterie cambiate il',`type="date" value="${x.batLast||''}" max="${todayStr()}"`)}${fld('f6','Durata (mesi)',`inputmode="numeric" value="${x.batEvery||12}"`)}</div>`
   +fld('f7','Note',`value="${esc(x.note||'')}" maxlength="200"`)+roomsList(),
   async save(F){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const bat=!!document.getElementById('f4')?.checked;
     const o={...(getItem(F.id)||{_k:'dev',id:nid()}),name,room:v('f2').trim(),type:v('f3'),battery:bat,batLast:bat?v('f5'):'',batEvery:Math.max(1,Math.min(60,Math.round(Number(v('f6'))||12))),note:v('f7').trim()};closeSheet();if(await saveItems([o]))toast('Salvato')}},
 rout:{title:x=>x.id?'Routine':'Nuova routine',html:x=>fld('f1','Nome',`value="${esc(x.name||'')}" maxlength="30" placeholder="es. Buonanotte"`)
   +fld('f2','Cosa dire ad Alexa',`value="${esc(x.phrase||'')}" maxlength="80" placeholder="es. Alexa, buonanotte"`)
   +fld('f3','Nome del Comando rapido (facoltativo)',`value="${esc(x.shortcut||'')}" maxlength="60" placeholder="es. Buonanotte"`)+'<p class="note">Con il comando rapido il tasto avvia la routine. Vedi "Come far partire Alexa da qui".</p>',
   async save(F){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const o={...(getItem(F.id)||{_k:'rout',id:nid(),order:Date.now()}),name,phrase:v('f2').trim(),shortcut:v('f3').trim()};closeSheet();if(await saveItems([o]))toast('Routine salvata')}},
 casasetup:{title:()=>'Configura la casa',noDel:true,html:()=>{const have=new Set(itemsOf('maint').map(m=>m.preset)),hu=new Set(itemsOf('util').map(u=>u.kind));
     return `<p class="note" style="margin-top:0">Spunta quello che c'è in casa tua. Le frequenze sono quelle consigliate: puoi cambiarle dopo.</p><p class="grp-l">Manutenzioni</p>${MAINT_PRESETS.map(([k,n,,e])=>`<label class="check"><input type="checkbox" data-mp="${k}" ${have.has(k)?'checked disabled':['caldaia','clima-filtri','fumo','salvavita','lavatrice','lavastoviglie','cappa'].includes(k)?'checked':''}>${esc(n)} <small>· ogni ${e} ${e===1?'mese':'mesi'}</small></label>`).join('')}
      <p class="grp-l">Utenze</p>${['luce','gas','acqua','internet'].map(k=>`<label class="check"><input type="checkbox" data-uk="${k}" ${hu.has(k)?'checked disabled':'checked'}>${UTIL_KINDS[k][0]}</label>`).join('')}`},
   async save(){const mk=[...document.querySelectorAll('#sheet [data-mp]:checked:not(:disabled)')].map(x=>x.dataset.mp),uk=[...document.querySelectorAll('#sheet [data-uk]:checked:not(:disabled)')].map(x=>x.dataset.uk);
     const add=[...mk.map(k=>{const p=MAINT_PRESETS.find(x=>x[0]===k);return {_k:'maint',id:nid(),preset:k,name:p[1],every:p[3],tip:p[4],last:'',hist:[]}}),...uk.map(k=>({_k:'util',id:nid(),kind:k,name:UTIL_KINDS[k][0],unit:UTIL_KINDS[k][2],cat:'casa',readings:[]}))];
     closeSheet();if(add.length&&!(await saveItems(add)))return;if(!(S.settings.home&&S.settings.home.setup))mutateSettings(st=>{st.home={...(st.home||{}),setup:true,type:'proprieta'}});toast(add.length?plur(add.length,'Aggiunta 1 voce','Aggiunte '+add.length+' voci')+': ora indica quando le hai fatte l\'ultima volta':'Fatto')}}};
function roomsList(){const r=new Set([...itemsOf('inv'),...itemsOf('dev')].map(x=>x.room).filter(Boolean));['Cucina','Soggiorno','Camera','Bagno','Ingresso','Studio','Balcone','Garage'].forEach(x=>r.add(x));return `<datalist id="rooms">${[...r].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`}
function openAF(k,id,pre){const def=AF[k],x=id?(getItem(id)||{}):(def.pre?def.pre(pre):{...pre});F={k,id,pre};E=null;
  sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">${def.title(x)}</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>${def.html(x)}
   <div class="btns" style="justify-content:space-between">${id&&!def.noDel?'<button class="btn del" data-e="fdel">Elimina</button>':'<span></span>'}<button class="btn pri" data-e="fsave">${k==='readings'?'Chiudi':'Salva'}</button></div>`;
  ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open');setTimeout(()=>{const f=document.getElementById('f1');if(f&&!id&&f.tagName==='INPUT'&&!f.value)f.focus()},80)}
async function delAF(F){const it=getItem(F.id);if(!it){closeSheet();return}closeSheet();const inCal=(it._k==='ev'||it._k==='task')&&(calRec().m||{})[it._k+'-'+it.id];if(await saveItems([],[it.id]))toast(inCal?'Eliminato qui: toglilo anche dal calendario dell\'iPhone':'Eliminato',()=>saveItems([it],[]))}

/* azioni delle aree (chiamate dal gestore dei click) */
const AREA_ACTS=new Set(['cmdgo','cmdno','cmdpick','cmdto','cmdopen','wdone','waitall','vpick','vtest','askq','addtask','brain','brainall','planpast','speak','mic','scrivi','scena','calsync','sqsetup','sqpull','sqtok','sqrev','sqfb','propok','propno','updcheck','clip','cliptest','bkexp','agday','agpick','agym','agdone','tdone','mdone','batdone','reading','rdel','rrun','growth','crego','crespeak','hubspeak','accver','hkrun','casadl','billpay','dlpaid','billread','billpaste','billunpay','mfatto','evics','evicsall','evskip','say2','arealook','areago','agopen','pushon','pushoff','pushtest']);
function quickTask(){const el=document.getElementById('tnew');const raw=(el?.value||'').trim();if(!raw)return;const cm=parseCmd(raw);if(cm&&cmdFind(cm).list.length){el.value='';el.blur();cmdSay(raw);return}if(parseWait(raw)){el.value='';el.blur();routeText(raw);return}const w=parseWhen(raw);el.value='';el.blur();if(w.time){openForm('ev',null,{title:w.title,date:w.date||todayStr(),time:w.time});return} /* un orario appartiene a un impegno */
  saveItems([{_k:'task',id:nid(),title:w.title||cap(raw),due:w.date||'',prio:0,area:'ag',done:false,created:Date.now()}]).then(ok=>{if(ok){toast('Aggiunta'+(w.date?' · entro '+shortDate(w.date):''));setTimeout(()=>document.getElementById('tnew')?.focus(),50)}})}
async function areaAct(act,val,el){
  /* agDay nullo = oggi: così a mezzanotte la giornata avanza da sola */
  if(act==='agday'){S.agDay=val===todayStr()?null:val;S.agYm=null;draw();return true}
  if(act==='agpick'){S.agDay=val===todayStr()?null:val;draw();return true}
  if(act==='agym'){S.agYm=val;S.agDay=val===curYm()?null:val+'-01';draw();return true}
  if(act==='agdone'){S.agDone=!!val;draw();return true}
  if(act==='tdone'){const t=getItem(val);if(!t)return true;const l=taskClose(t),old=[t,...l.slice(1).map(x=>getItem(x.id))];el?.closest('.task')?.classList.add('flash');setTimeout(()=>saveItems(l).then(ok=>{if(ok&&l[0].done)toast('Fatta: '+t.title+(l[1]?' · prossima '+shortDate(maintNext(l[1])):''),()=>saveItems(old))}),l[0].done?260:0);return true}
  if(/^cmd/.test(act)){cmdAct(act,val);return true}
  if(act==='wdone'){await waitToggle(val);return true}
  if(act==='waitall'){S.waitOpen=!S.waitOpen;draw();return true}
  if(act==='mdone'){const m=getItem(val);if(!m)return true;const o={...m,last:todayStr(),hist:[...(m.hist||[]).filter(h=>h.d!==todayStr()),{d:todayStr()}].slice(-30)};if(await saveItems([o]))toast('Fatto. Prossima: '+shortDate(maintNext(o)),()=>saveItems([m]));return true}
  if(act==='batdone'){const d=getItem(val);if(!d)return true;const o={...d,batLast:todayStr()};if(await saveItems([o]))toast('Prossimo cambio: '+shortDate(devBatNext(o)),()=>saveItems([d]));return true}
  if(act==='reading'){openForm('reading',null,{uid:val});return true}
  if(act==='growth'){const i=val.indexOf('|'),g=val.slice(0,i),v2=val.slice(i+1);await growthAct(g,v2);if((g==='wkstart'||g==='rtopen')&&S.view!=='coach')go('coach');if(/^duo(start|rev)$/.test(g)&&S.duo&&S.view!=='inglese'){S.engTab='duo';go('inglese')}if(g==='hkpaste'&&S.hkManual&&S.view!=='salute')go('salute');return true}
  if(act==='crego'){const [v1,tab,sec]=val.split('|');if(tab)S.coachTab=tab;go(v1,sec?{sec}:null);return true}
  if(act==='crespeak'){if(document.body.classList.contains('speaking')){speechSynthesis.cancel();document.body.classList.remove('speaking')}else speak(creBrief());return true}
  if(act==='accver'){S.verAcc=val;go('xver');return true}
  if(act==='hubspeak'){if(document.body.classList.contains('speaking')){speechSynthesis.cancel();document.body.classList.remove('speaking')}else{const f=AREA_SAY[S.view];if(f)speak(f())}return true}
  if(act==='hkrun'){await growthAct('hkrun');return true}
  if(act==='billpay'){await casaPay('bill',val);return true}
  if(act==='dlpaid'){await casaPay('dl',val);return true}
  if(act==='mfatto'){openForm('mfatto',null,{mid:val});return true}
  if(act==='billpaste'){let txt='';try{txt=await navigator.clipboard.readText()}catch(e){}const p=txt?parseBill(txt):{};
    if(!p.amount&&!p.due){openForm('bill',null,{paste:true});if(txt)toast('Non ho trovato importo e scadenza: incolla il testo qui');return true}
    const u=itemsOf('util').find(u=>new RegExp('\\b('+[u.name,UTIL_KINDS[u.kind]?.[0],u.provider].filter(Boolean).map(x=>x.replace(/[^\wà-ù ]/g,'')).join('|')+')\\b','i').test(txt));
    openForm('bill',null,{uid:u?u.id:'',parsed:p});toast('Letta: controlla i campi e salva');return true}
  if(act==='billread'){const p=parseBill(document.getElementById('fbt')?.value||'');if(!p.amount&&!p.due){toast('Non trovo importo e scadenza in questo testo');return true}
    const set=(id,v2)=>{const el=document.getElementById(id);if(el&&v2!=null&&v2!=='')el.value=v2};set('f3',p.amount?toIn(p.amount):'');set('f4',p.due);set('f5',p.from);set('f6',p.to);set('f7',p.qty?String(p.qty).replace('.',','):'');if(p.pay)set('f8',p.pay);if(p.est){const c=document.getElementById('f9');if(c)c.checked=true}
    toast('Ho compilato '+['importo','scadenza','periodo','consumo'].filter((k,i)=>[p.amount,p.due,p.from,p.qty][i]).join(', ')+': controlla e salva');return true}
  if(act==='billunpay'){const b=getItem(val);if(!b)return true;closeSheet();const tx=b.txOwn&&S.tx.get(b.txId);if(tx&&!(await saveRows([],[tx])))return true;const o={...b,paid:'',txId:null,txOwn:false};if(await saveItems([o]))toast(tx?'Non pagata: tolto anche il movimento da Finanze':'Segnata come non pagata');return true}
  if(act==='rdel'){const [id,d]=val.split('|');const u=getItem(id);if(!u)return true;const o={...u,readings:(u.readings||[]).filter(r=>r.d!==d)};closeSheet();if(await saveItems([o]))toast('Lettura eliminata',()=>saveItems([u]));return true}
  if(act==='rrun'){const r=getItem(val);if(!r)return true;if(r.shortcut){location.href='shortcuts://run-shortcut?name='+encodeURIComponent(r.shortcut);return true}
    const p=r.phrase||('Alexa, '+r.name.toLowerCase());try{await navigator.clipboard.writeText(p)}catch(e){}toast('Di\' ad Alexa: «'+p+'»');return true}
  if(act==='casadl'){const [n,rp]=val.split('|');openForm('dl',null,{name:n,repeat:rp,area:'casa',date:n==='IMU'?(todayStr()<=todayStr().slice(0,4)+'-06-16'?todayStr().slice(0,4)+'-06-16':todayStr()<=todayStr().slice(0,4)+'-12-16'?todayStr().slice(0,4)+'-12-16':(Number(todayStr().slice(0,4))+1)+'-06-16'):addDays(todayStr(),30)});return true}
  if(act==='evics'){calAdd(['ev-'+val],true);return true}
  if(act==='evicsall'){calAdd(null,true);return true}
  if(act==='evskip'){const [id,d]=val.split('|');const e=getItem(id);if(!e)return true;const o={...e,skip:[...(e.skip||[]),d]};closeSheet();if(await saveItems([o]))toast('Saltato '+dayName(d),()=>saveItems([e]));return true}
  if(act==='say2'){say2Go();return true}
  if(act==='bkexp'){backupExport();return true}
  if(act==='clip'){clipImport();return true}
  if(act==='cliptest'){ls.set('atlas.clip','');navigator.clipboard.writeText(CLIP_TEST).then(()=>toast('Copiata: ora tocca Incolla'),()=>toast('Tieni premuto sulla riga e scegli Copia'));return true}
  if(act==='sqsetup'||act==='sqtok'){squadSetup();return true}
  if(act==='sqrev'){await squadRevoke();return true}
  if(act==='sqpull'){const n=await squadPull();if(!n)toast('Nessuna proposta nuova');return true}
  if(act==='sqfb'){const k=agentKeys();if(k){await saveItems([{...k,feedback:k.feedback===false}]);toast(k.feedback===false?'Feedback attivo':'Feedback disattivato: gli agenti non vedranno le tue decisioni')}return true}
  if(act==='propok'){propDecide(val,'ok');return true}
  if(act==='propno'){propDecide(val,'no');return true}
  if(act==='calsync'){calAdd();return true}
  if(act==='brain'){brainDo(val,Number(el?.dataset.n||0));return true}
  if(act==='pushon'){pushOn();return true}
  if(act==='pushoff'){pushOff();return true}
  if(act==='pushtest'){pushTest();return true}
  if(act==='arealook'){areaSheet(val);return true}
  if(act==='areago'){closeSheet();go(val);return true}
  if(act==='agopen'){go('agenda',{day:val});return true}
  if(act==='planpast'){S.planPast=!S.planPast;draw();return true}
  if(act==='brainall'){S.brainAll=S.brainAll===S.view?null:S.view;draw();return true}
  if(act==='speak'){if(document.body.classList.contains('speaking')){speechSynthesis.cancel();document.body.classList.remove('speaking')}else speak(hudLine(homeBrief(),userName(),greetNow()));return true}
  if(act==='mic'){if(voceStop())return true;if(!S.chiedi)jarChiedi(true);micStart(val||'say2');return true}
  if(act==='scrivi'){jarChiedi(!S.chiedi,true);return true}
  if(act==='scena'){ls.set('scena',ls.get('scena')==='ferma'?'viva':'ferma');draw();return true}
  if(act==='askq'){handleSay(val);return true}
  if(act==='vpick'){ls.set('voice',val);pickVoice();speak('Ciao, sono Atlas. Questa è la mia voce.');draw();return true}
  if(act==='vtest'){speak(hudLine(homeBrief(),userName(),greetNow()));return true}
  if(act==='addtask'){S.ans=null;document.getElementById('hxans')?.setAttribute('hidden','');openForm('task',null,{title:cap(parseWhen(val).title||val)});return true}
  if(act==='updcheck'){if(S.newV)doUpdate();else manualUpdate();return true}
  return false}
function evToIcs(e){const lines=[];const dd=icsDate(e.date);
  if(e.time){lines.push('DTSTART:'+dd+'T'+e.time.replace(':','')+'00');const end=e.end&&e.end>e.time?e.end:(()=>{const [h,m]=e.time.split(':').map(Number),x=Math.min(23*60+59,h*60+m+60);return pad(Math.floor(x/60))+':'+pad(x%60)})();lines.push('DTEND:'+dd+'T'+end.replace(':','')+'00')}
  else{lines.push('DTSTART;VALUE=DATE:'+dd,'DTEND;VALUE=DATE:'+icsDate(addDays(e.date,1)))}
  if(e.rep&&e.rep!=='none'){lines.push('RRULE:FREQ='+{daily:'DAILY',weekly:'WEEKLY',monthly:'MONTHLY',yearly:'YEARLY'}[e.rep]+(e.until?';UNTIL='+icsDate(e.until)+(e.time?'T235959':''):''));
    for(const d of e.skip||[])lines.push(e.time?'EXDATE:'+icsDate(d)+'T'+e.time.replace(':','')+'00':'EXDATE;VALUE=DATE:'+icsDate(d))}
  if(e.place)lines.push('LOCATION:'+icsEsc(e.place));
  return {uid:'ev-'+e.id,title:e.title,desc:e.note||'',lines,triggers:e.alert==='no'?[]:e.time?[...new Set([e.alert?'-PT'+e.alert+'M':'-PT30M','PT0M'])]:['-PT15H','PT8H']}}
