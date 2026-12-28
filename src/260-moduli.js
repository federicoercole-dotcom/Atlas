/* ================= moduli ================= */
const fld=(id,label,attrs)=>`<label class="field">${label}<input id="${id}" ${attrs}></label>`;
const v=id=>document.getElementById(id)?.value??'';
function openForm(k,id,pre){if(AF[k])return openAF(k,id,pre||{});const s=S.settings;F={k,id,pre:pre||{}};E=null;let h='',title='',canDel=!!id;
  if(k==='opp'){const o=oppById(id)||{name:'',why:'',target:0,review:'',steps:[]};title=id?'Modifica opportunità':'Nuova opportunità';
    h=fld('f1','Nome',`value="${esc(o.name)}" maxlength="50" placeholder="es. Gestionale per piccole associazioni"`)+fld('f2','In breve: cosa e perché',`value="${esc(o.why||'')}" maxlength="140"`)
     +`<div class="grid2">${fld('f3','Obiettivo netto al mese (€)',`inputmode="decimal" value="${toIn(o.target)}" placeholder="es. 400,00"`)}${fld('f4','Rivaluta entro il',`type="date" value="${o.review||''}"`)}</div>`
     +fld('f6','Tasse e contributi stimati (% sugli incassi)',`inputmode="decimal" value="${o.tax||''}" placeholder="es. 25"`)+'<p class="note" style="margin:-4px 0 0">Con il regime forfettario i costi non si deducono: imposta e contributi si calcolano sugli incassi. Spesso il totale va dal 20% al 35%. [Stima: verifica con il commercialista]</p>'
     +`<label class="field">Passi (uno per riga)<textarea id="f5" rows="5" style="border-radius:14px;border:1px solid var(--line);background:var(--soft);padding:10px 14px;font:inherit;color:var(--ink);width:100%">${esc((o.steps||[]).map(x=>x.t).join('\n'))}</textarea></label>`
     +'<p class="note" style="margin:-4px 0 0">Consiglio: la prima scadenza a 30–60 giorni, per decidere presto se continuare.</p>'}
  else if(k==='opph'){const o=oppById(id);title='Ore su "'+esc(o.name)+'"';canDel=false;
    h=`<div class="grid2">${fld('f1','Ore (es. 1,5 o 1:30)','inputmode="decimal" placeholder="1,5"')}${fld('f2','Data',`type="date" value="${todayStr()}" max="${todayStr()}"`)}</div>`+fld('f3','Cosa hai fatto (facoltativo)','maxlength="80"')
     +`${(o.hours||[]).length?`<p class="note" style="margin:4px 0 0">Ultime registrazioni</p>${o.hours.slice(-5).reverse().map((x,i)=>`<div class="row"><div class="nm"><span>${esc(dLabel(x.d))}${x.n?' · '+esc(x.n):''}</span></div><div class="vl"><span class="num">${fmtH(x.m)}</span> <button class="btn sm del" style="min-height:30px;padding:2px 8px" data-e="delh" data-v="${o.hours.length-1-i}">×</button></div></div>`).join('')}`:''}`}
  else if(k==='vpass'){title='Cambia frase segreta';canDel=false;h=fld('f1','Frase attuale','type="password" autocomplete="off"')+fld('f2','Nuova frase (almeno 14 caratteri)','type="password" autocomplete="off"')+fld('f3','Ripeti la nuova frase','type="password" autocomplete="off"')+'<p class="note">I dati non vengono ricifrati: cambia solo la chiave che li protegge. Scrivi la nuova frase su carta.</p>'}
  else if(k==='bio'){title='Attiva Face ID';canDel=false;h=fld('f1','Frase segreta','type="password" autocomplete="off"')+'<p class="note">Dopo aver confermato, iPhone ti chiederà Face ID per creare una chiave d\'accesso "Atlas". Serve iOS 18 o successivo.</p><div id="bioconf"></div>'}
  else if(k==='vcode'){title='Nuovo codice di recupero';canDel=false;h=fld('f1','Frase segreta','type="password" autocomplete="off"')+'<div id="vcodeout"></div><p class="note">Il vecchio codice smetterà di funzionare.</p>'}
  else if(k==='opprate'){title='Il valore del tuo tempo';canDel=false;h=fld('f1','Euro per ora',`inputmode="decimal" value="${toIn(s.oppRate)}"`)}
  const accOpts=(sel,emptyLabel)=>`<option value="">${emptyLabel}</option>`+s.accounts.map(a=>`<option value="${a.id}" ${sel===a.id?'selected':''}>${esc(a.name)} · ${esc(KINDS[kindOf(a)])}</option>`).join('');
  if(k==='dl'){const x=(s.deadlines||[]).find(y=>y.id===id)||{name:F.pre.name||'',date:F.pre.date||addDays(todayStr(),30),amount:F.pre.amount||0,repeat:F.pre.repeat||'none',cat:F.pre.cat||''};title=id?'Modifica scadenza':'Nuova scadenza';
    h=fld('f1','Cosa scade',`value="${esc(x.name)}" maxlength="40" placeholder="es. Bollo auto"`)+`<div class="grid2">${fld('f2','Data',`type="date" value="${x.date}"`)}${fld('f3','Importo (€, facoltativo)',`inputmode="decimal" value="${toIn(x.amount)}"`)}</div>`
     +`<div class="grid2"><label class="field">Si ripete<select id="f4">${[['none','No'],['monthly','Ogni mese'],['yearly','Ogni anno']].map(([k2,l])=>`<option value="${k2}" ${x.repeat===k2?'selected':''}>${l}</option>`).join('')}</select></label><label class="field">Categoria del pagamento<select id="f5"><option value="">Scegli dopo</option>${cats('exp').filter(c=>!c.debt).map(c=>`<option value="${c.id}" ${x.cat===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label></div>`
     +'<p class="note" style="margin:-4px 0 0">Il briefing te la ricorda 7 giorni prima. Con "Aggiungi al calendario" arriva anche la notifica il giorno prima.</p>'}
  if(k==='fund'){const f=s.funds.find(x=>x.id===id)||{name:'',annual:0,due:Number(curYm().slice(5)),initial:0};title=id?'Modifica accantonamento':'Nuovo accantonamento';
    h=fld('f1','Per cosa',`value="${esc(f.name)}" maxlength="30" placeholder="es. Assicurazione auto"`)+`<div class="grid2">${fld('f2','Costo annuale (€)',`inputmode="decimal" value="${toIn(f.annual)}"`)}<label class="field">Mese di pagamento<select id="f3">${MONTHS.map((m,i)=>`<option value="${i+1}" ${f.due===i+1?'selected':''}>${cap(m)}</option>`).join('')}</select></label></div>`
     +fld('f4','Già messo da parte oggi (€)',`inputmode="decimal" value="${id?'':toIn(f.initial)}" placeholder="${id?'lascia vuoto per non cambiare':'0,00'}"`)
     +'<p class="note" style="margin:-4px 0 0">Ogni mese l\'app riserva 1/12 del costo. Quando paghi, usa "Registra il pagamento": la spesa esce dall\'accantonamento e non dal budget del mese.</p>'}
  else if(k==='debt'){const d=s.debts.find(x=>x.id===id)||{name:'',balance:0,rate:0,payment:0};const cur=id?debtState(d).bal:null;title=id?'Modifica debito':'Nuovo debito';
    h=fld('f1','Nome',`value="${esc(d.name)}" maxlength="30" placeholder="es. Finanziamento auto"`)+`<div class="grid2">${fld('f2','Debito residuo oggi (€)',`inputmode="decimal" value="${cur!==null?toIn(cur):''}"`)}${fld('f3','Tasso annuo (TAEG %)',`inputmode="decimal" value="${d.rate?(d.rate/100).toString().replace('.',','):''}" placeholder="es. 7,5"`)}</div>`
     +fld('f4','Rata mensile (€)',`inputmode="decimal" value="${toIn(d.payment)}"`)+'<p class="note" style="margin:-4px 0 0">Trovi residuo e TAEG nell\'app della banca o nel piano di ammortamento. Registra le rate con "+ Rata" (o come voce ricorrente nella categoria del debito).</p>'}
  else if(k==='emer'){title='Fondo emergenza';canDel=false;
    h=`<label class="field">Collega a un conto<select id="f2">${accOpts(s.emergencyAcc||'','Nessuno: inserisco l\'importo a mano')}</select></label>`+fld('f1','Importo a mano (€)',`inputmode="decimal" value="${toIn(s.emergency)}"`)+'<p class="note" style="margin:-4px 0 0">Con un conto collegato (meglio di tipo "Conto risparmio") il fondo segue il saldo da solo.</p>'}
  if(k==='goal'){const g=s.goals.find(x=>x.id===id)||{name:'',target:0,saved:0,deadline:'',acc:''};title=id?'Modifica obiettivo':'Nuovo obiettivo';
    h=fld('f1','Nome',`value="${esc(g.name)}" maxlength="40" placeholder="es. Vacanza estate"`)+`<div class="grid2">${fld('f2','Cifra da raggiungere (€)',`inputmode="decimal" value="${toIn(g.target)}"`)}${fld('f3','Già da parte (€, se non collegato)',`inputmode="decimal" value="${toIn(g.saved)}"`)}</div>`+fld('f4','Entro (mese)',`type="month" value="${g.deadline}" min="${curYm()}"`)
     +`<label class="field">Collega a un conto<select id="f5">${accOpts(g.acc||'','Nessuno: aggiorno a mano')}</select></label><p class="note" style="margin:-4px 0 0">Collegato, l'obiettivo segue il saldo del conto e "+ Versa" diventa un giroconto.</p>`}
  else if(k==='contrib'){const g=s.goals.find(x=>x.id===id);title='Versa su "'+esc(g.name)+'"';canDel=false;h=fld('f1','Importo (€)','inputmode="decimal" placeholder="0,00"')+'<p class="note">Registra i soldi che sposti davvero sul conto risparmio.</p>'}
  else if(k==='rec'){const r=s.recurring.find(x=>x.id===id)||{desc:'',amount:0,cat:'',acc:s.accounts[0]?.id,day:1};title=id?'Modifica voce ricorrente':'Nuova voce ricorrente';
    const opt=t=>cats(t).map(c=>`<option value="${c.id}" ${r.cat===c.id?'selected':''}>${esc(c.name)}</option>`).join('');
    h=fld('f1','Descrizione',`value="${esc(r.desc)}" maxlength="40" placeholder="es. Affitto, Netflix, Stipendio"`)+`<div class="grid2">${fld('f2','Importo mensile (€)',`inputmode="decimal" value="${toIn(r.amount)}"`)}${fld('f3','Giorno del mese',`type="number" min="1" max="31" inputmode="numeric" value="${r.day}"`)}</div>
     <div class="grid2"><label class="field">Categoria<select id="f4"><optgroup label="Uscite">${opt('exp')}</optgroup><optgroup label="Entrate">${opt('inc')}</optgroup></select></label><label class="field">Conto<select id="f5">${s.accounts.map(a=>`<option value="${a.id}" ${r.acc===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label></div>`
     +(id?'':'<label class="check"><input type="checkbox" id="f6" checked>Registra già questo mese, se il giorno è passato</label>')}
  else if(k==='acc'){const a=s.accounts.find(x=>x.id===id)||{name:'',kind:'conto',incl:true};const b=balanceOf(a);title=id?'Conto: '+esc(a.name):'Nuovo conto';
    h=fld('f1','Nome',`value="${esc(a.name)}" maxlength="24" placeholder="es. Conto principale"`)
     +`<label class="field">Tipo<select id="f2">${Object.entries(KINDS).map(([k2,l])=>`<option value="${k2}" ${kindOf(a)===k2?'selected':''}>${l}</option>`).join('')}</select></label>`
     +fld('f3','Saldo reale adesso (€)',`inputmode="text" autocomplete="off" placeholder="${b===null?'es. 1.250,40':toIn(Math.abs(b))}" value="${b===null?'':(b<0?'-':'')+toIn(Math.abs(b))}"`)
     +`<p class="note" style="margin:-4px 0 0">${b===null?'Copialo dall\'app della banca. Per la carta di credito usa un valore negativo (es. -320,00) se hai speso.':'Modificalo solo se non coincide con la banca: l\'app riparte da questo valore e conta solo i movimenti successivi.'}</p>`
     +accPendHtml(a)
     +`<label class="check"><input type="checkbox" id="f4" ${a.incl!==false?'checked':''}>Includi nel totale dei saldi</label>`
     +`<div id="ccbox" ${kindOf(a)==='credito'?'':'hidden'}><p class="grp-l">Carta di credito</p>
        <label class="field">Addebitata sul conto<select id="f5"><option value="">Scegli…</option>${s.accounts.filter(x=>x.id!==a.id&&kindOf(x)!=='credito').map(x=>`<option value="${x.id}" ${a.payFrom===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
        <div class="grid2">${fld('f6','Giorno di addebito',`inputmode="numeric" value="${a.payDay||15}"`)}${fld('f7','Chiusura (0 = fine mese)',`inputmode="numeric" value="${a.closeDay||0}"`)}</div>
        ${fld('f8','Plafond mensile (€, facoltativo)',`inputmode="decimal" value="${a.limit?toIn(a.limit):''}"`)}
        <p class="note" style="margin:0">Le spese con la carta contano nel budget del mese in cui le fai. Il giorno dell'addebito Atlas registra da solo un giroconto dal conto collegato per tutto il dovuto alla chiusura, quindi il conto scende solo quel giorno.</p></div>`}
  else if(k==='cat'){const c=s.cats.find(x=>x.id===id)||{name:'',type:'exp',need:false};title=id?'Modifica categoria':'Nuova categoria';
    h=fld('f1','Nome',`value="${esc(c.name)}" maxlength="24"`)+(id?'':'<label class="field">Tipo<select id="f2"><option value="exp">Uscita</option><option value="inc">Entrata</option></select></label>')
     +(c.type==='exp'?`<label class="check"><input type="checkbox" id="f3" ${c.need?'checked':''}>Spesa essenziale (non rinunciabile: casa, cibo, salute…)</label>`:'')}
  sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">${title}</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>${h}
   <div class="btns" style="justify-content:space-between">${canDel?'<button class="btn del" data-e="fdel">Elimina</button>':'<span></span>'}<button class="btn pri" data-e="fsave">Salva</button></div>`;
  ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open')}
async function saveForm(){if(AF[F.k])return AF[F.k].save(F);const {k,id}=F;
  if(k==='opp'){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const why=v('f2').trim(),target=parseEur(v('f3'))||0,review=v('f4');
    const lines=v('f5').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,20);const txIn=Number(String(v('f6')).replace(',','.')),taxVal=isFinite(txIn)&&txIn>0&&txIn<90?Math.round(txIn*10)/10:0;
    mutateSettings(st=>{let o=st.opps.find(x=>x.id===id);
      if(!o){const nidv=nid();o={id:nidv,status:'proposta',hours:[],steps:[],created:todayStr(),incCat:'opp-'+nidv,expCat:'oppc-'+nidv};st.opps.push(o);
        st.cats.push({id:o.incCat,name:name.slice(0,24),type:'inc',budget:0,color:COLORS[st.cats.length%12],opp:o.id},{id:o.expCat,name:(name.slice(0,16)+' · costi'),type:'exp',budget:0,need:false,color:COLORS[(st.cats.length+1)%12],opp:o.id})}
      o.name=name;o.why=why;o.target=isNaN(target)?0:target;o.review=review;o.tax=taxVal;
      o.steps=lines.map(t=>{const old=(o.steps||[]).find(x=>x.t===t);return old||{id:nid(),t,done:false}});
      const ci=st.cats.find(c=>c.id===o.incCat);if(ci)ci.name=name.slice(0,24);const ce=st.cats.find(c=>c.id===o.expCat);if(ce)ce.name=name.slice(0,16)+' · costi'});
    closeSheet();return}
  if(k==='opph'){const m=parseHours(v('f1'));if(isNaN(m)||m>24*60){toast('Ore non valide: usa es. 1,5 o 1:30');return}const d=v('f2')||todayStr(),n=v('f3').trim();
    mutateSettings(st=>{const o=st.opps.find(x=>x.id===id);(o.hours=o.hours||[]).push({d,m,n})});closeSheet();toast('Registrate '+fmtH(m));return}
  if(k==='vpass'){const o=v('f1'),n1=v('f2'),n2=v('f3');if(!Vault.passOk(n1)){toast('Troppo debole: meglio 4-5 parole a caso');return}if(n1.trim()!==n2.trim()){toast('Le due frasi non coincidono');return}
    let nk;try{nk=await Vault.rewrap(S.keys,'pass',o,n1)}catch(e){toast('Frase attuale non corretta');return}
    const {error}=await sb.from('vault_keys').update({salt:nk.salt,iter:nk.iter,wrapped:nk.wrapped,updated_at:new Date().toISOString()}).eq('user_id',S.uid);if(error){dbFail(error,'frase');return}
    S.keys=nk;storeKeys(nk);closeSheet();ls.set('atlas.lastPass',todayStr());logEvent('frase');toast('Frase segreta cambiata');return}
  if(k==='bio'){const sv=document.querySelector('#sheet [data-e=fsave]');
    if(S.bioPending){try{const prf=await bioAssert(S.bioPending.id,S.bioPending.salt);if(!prf)throw new Error('Questo dispositivo non restituisce il segreto biometrico: Face ID non è disponibile per le web app.');await bioFinish(S.bioPending.id,S.bioPending.salt,S.bioPending.pass,prf);closeSheet();draw();toast('Face ID attivo')}catch(e){S.bioPending=null;toast(e.message&&e.name!=='NotAllowedError'?e.message:'Face ID annullato')}return}
    if(sv)sv.disabled=true;try{const r=await bioEnable(v('f1'));if(r==='confirm'){document.getElementById('bioconf').innerHTML='<p class="note"><b>Ultimo passo:</b> tocca "Conferma" per verificare Face ID una seconda volta.</p>';if(sv){sv.disabled=false;sv.textContent='Conferma'}return}
      closeSheet();draw();toast('Face ID attivo')}catch(e){if(sv)sv.disabled=false;toast(e.name==='NotAllowedError'?'Face ID annullato':e.name==='InvalidStateError'?'Esiste già una chiave Atlas: riprova':(e.message||'Face ID non disponibile'))}return}
  if(k==='vcode'){const out=document.getElementById('vcodeout');if(out&&out.dataset.done){closeSheet();return}let r;try{r=await Vault.newCode(S.keys,v('f1'))}catch(e){toast('Frase non corretta');return}
    if(!out.isConnected)return; /* foglio chiuso nel frattempo: il codice nuovo non si potrebbe leggere, resta valido il vecchio */
    const {error}=await sb.from('vault_keys').update({rsalt:r.keys.rsalt,riter:r.keys.riter,rwrapped:r.keys.rwrapped,updated_at:new Date().toISOString()}).eq('user_id',S.uid);if(error){dbFail(error,'codice');return}
    S.keys=r.keys;storeKeys(r.keys);out.dataset.done='1';logEvent('codice');if(!out.isConnected){toast('Foglio chiuso prima di mostrare il codice: generane un altro');return}out.innerHTML='<p class="note">Nuovo codice, scrivilo su carta:</p><div class="secret big">'+esc(r.code)+'</div>';const sv=document.querySelector('#sheet [data-e=fsave]');if(sv)sv.textContent='Fatto, l\'ho scritto';return}
  if(k==='opprate'){const r=parseEur(v('f1'));if(!r||isNaN(r)){toast('Valore non valido');return}mutateSettings(st=>{st.oppRate=r});closeSheet();return}
  if(k==='dl'){const name=v('f1').trim(),date=v('f2'),amount=parseEur(v('f3'))||0,repeat=v('f4')||'none',cat=v('f5')||null;
    if(!name||!/^\d{4}-\d{2}-\d{2}$/.test(date)){toast('Servono nome e data');return}const did=id||nid();
    mutateSettings(st=>{st.deadlines=st.deadlines||[];let x=st.deadlines.find(y=>y.id===did);if(!x){x={id:did};st.deadlines.push(x)}Object.assign(x,{name,date,amount:isNaN(amount)?0:amount,repeat,cat,area:F.pre.area||x.area||null})});closeSheet();return}
  if(k==='fund'){const name=v('f1').trim(),annual=parseEur(v('f2')),due=Number(v('f3'))||1,rawI=v('f4').trim(),init=parseEur(rawI);
    if(!name||!annual||isNaN(annual)){toast('Servono nome e costo annuale');return}if(rawI&&isNaN(init)){toast('Importo non valido');return}
    const gid=id||nid();
    mutateSettings(st=>{let f=st.funds.find(x=>x.id===gid);
      if(!f){f={id:gid,start:curYm(),initial:init||0,cat:'fund-'+gid};st.funds.push(f);st.cats.push({id:f.cat,name:('Accant. '+name).slice(0,24),type:'exp',budget:0,need:true,color:COLORS[st.cats.length%12],fund:gid})}
      f.name=name;f.annual=annual;f.due=due;if(id&&rawI)f.initial=init-(fundBal(f)-f.initial);const c=st.cats.find(x=>x.id===f.cat);if(c)c.name=('Accant. '+name).slice(0,24)});
    closeSheet();return}
  if(k==='debt'){const name=v('f1').trim(),bal=parseEur(v('f2')),rIn=Number(String(v('f3')).replace(',','.')),pay=parseEur(v('f4'));
    if(!name||isNaN(bal)||isNaN(pay)){toast('Servono nome, residuo e rata');return}if(!isFinite(rIn)||rIn<0||rIn>100){toast('Tasso non valido');return}
    const did=id||nid(),rate=Math.round(rIn*100);
    mutateSettings(st=>{let d=st.debts.find(x=>x.id===did);
      if(!d){d={id:did,cat:'debt-'+did};st.debts.push(d);st.cats.push({id:d.cat,name:('Rata '+name).slice(0,24),type:'exp',budget:0,need:true,color:COLORS[st.cats.length%12],debt:did})}
      d.name=name;d.balance=bal;d.asOf=todayStr();d.rate=rate;d.payment=pay;const c=st.cats.find(x=>x.id===d.cat);if(c)c.name=('Rata '+name).slice(0,24)});
    closeSheet();return}
  if(k==='goal'){const name=v('f1').trim(),target=parseEur(v('f2')),saved=parseEur(v('f3'))||0,deadline=v('f4'),gacc=v('f5')||null;
    if(!name||!target||isNaN(target)){toast('Servono nome e cifra');return}
    mutateSettings(s=>{const g={id:id||nid(),name,target,saved:isNaN(saved)?0:saved,deadline,acc:gacc};const i=s.goals.findIndex(x=>x.id===g.id);if(i>=0)s.goals[i]=g;else s.goals.push(g)})}
  else if(k==='contrib'){const a=parseEur(v('f1'));if(!a||isNaN(a)){toast('Inserisci un importo');return}mutateSettings(s=>{const g=s.goals.find(x=>x.id===id);if(g)g.saved+=a});toast('Versati '+eur(a))}
  else if(k==='emer'){const a=parseEur(v('f1')),acc=v('f2')||null;if(isNaN(a)){toast('Importo non valido');return}mutateSettings(s=>{s.emergency=a;s.emergencyAcc=acc})}
  else if(k==='rec'){const desc=v('f1').trim(),amount=parseEur(v('f2')),day=Math.min(31,Math.max(1,parseInt(v('f3'))||1)),cat=v('f4'),acc=v('f5');
    if(!desc||!amount||isNaN(amount)){toast('Servono descrizione e importo');return}
    const type=catById(cat).type,now=!id&&document.getElementById('f6')?.checked;
    closeSheet();await mutateSettings(s=>{const old=s.recurring.find(x=>x.id===id);const r={id:id||nid(),desc,amount,day,cat,acc,type,start:old?old.start:(now?curYm():addM(curYm(),1))};
      const i=s.recurring.findIndex(x=>x.id===r.id);if(i>=0)s.recurring[i]=r;else s.recurring.push(r)});
    runRecurring();return}
  else if(k==='acc'){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const kind=v('f2')||'conto',incl=!!document.getElementById('f4')?.checked,raw=v('f3').trim();
    let val=null;if(raw!==''){val=parseSigned(raw);if(isNaN(val)){toast('Saldo non valido: usa es. 1.250,40 o -320,00');return}}
    const cur=id?balanceOf(accById(id)):null,pendIds=[...document.querySelectorAll('[data-pend]')].filter(x=>!x.checked).map(x=>x.dataset.pend);
    let cc=null;if(kind==='credito'){const pd=Math.round(Number(v('f6'))),cd=Math.round(Number(v('f7'))||0),lim=v('f8').trim()?parseEur(v('f8')):0;
      if(!(pd>=1&&pd<=28)){toast('Giorno di addebito tra 1 e 28');return}if(!(cd>=0&&cd<=28)){toast('Chiusura tra 0 (fine mese) e 28');return}if(cd>0&&pd>cd){toast('Con una chiusura il '+cd+', l\'addebito deve cadere entro il '+cd+' del mese dopo');return}if(isNaN(lim)){toast('Plafond non valido');return}
      cc={payFrom:v('f5')||null,payDay:pd,closeDay:cd,limit:lim||0}}
    mutateSettings(s=>{let a=id?s.accounts.find(x=>x.id===id):null;if(!a){a={id:nid()};s.accounts.push(a)}a.name=name;a.kind=kind;a.incl=incl;if(cc)Object.assign(a,cc);
      if(val!==null&&val!==cur){a.log=(a.log||[]).concat({d:todayStr(),ts:Date.now(),from:cur,to:val}).slice(-24);a.initial=val;a.since=todayStr();a.sinceTs=Date.now();a.pend=pendIds}});
    if(val!==null&&val!==cur){const after=balanceOf(accById(id)||{});toast('Saldo di '+name+' impostato a '+eur(val)+(pendIds.length&&after!==null?' · con '+pendIds.length+' in attesa: '+eur(after):''))}}
  else if(k==='cat'){const name=v('f1').trim();if(!name){toast('Serve un nome');return}const need=!!document.getElementById('f3')?.checked;
    mutateSettings(s=>{if(id){const c=s.cats.find(x=>x.id===id);c.name=name;if(c.type==='exp')c.need=need}else{const type=v('f2')||'exp';s.cats.push({id:nid(),name,type,budget:0,need:type==='exp'&&need,color:COLORS[s.cats.length%COLORS.length]})}})}
  closeSheet()}
function delForm(){if(AF[F.k])return delAF(F);const {k,id}=F;const s=S.settings;
  if(k==='opp'){const o=oppById(id);const used=[...S.tx.values()].some(t=>t.cat===o.incCat||t.cat===o.expCat);
    if(used){mutateSettings(st=>{st.opps.find(x=>x.id===id).status='archiviata'});closeSheet();toast('Ha già movimenti registrati: l\'ho archiviata invece di eliminarla');return}
    const before=clone(s);mutateSettings(st=>{st.opps=st.opps.filter(x=>x.id!==id);st.cats=st.cats.filter(c=>c.opp!==id)});closeSheet();
    toast('Opportunità eliminata',()=>mutateSettings(st=>{st.opps=before.opps;st.cats=before.cats}));return}
  if(k==='acc'&&s.accounts.length<2){toast('Serve almeno un conto');return}
  if(k==='cat'){const c=s.cats.find(x=>x.id===id);if(cats(c.type).length<2){toast('Serve almeno una categoria di questo tipo');return}}
  if(k==='dl'){const before=clone(s.deadlines||[]);mutateSettings(st=>{st.deadlines=(st.deadlines||[]).filter(x=>x.id!==id)});closeSheet();toast('Scadenza eliminata',()=>mutateSettings(st=>{st.deadlines=before}));return}
  if(k==='fund'||k==='debt'){const coll=k==='fund'?'funds':'debts',it=s[coll].find(x=>x.id===id);const used=[...S.tx.values()].some(t=>t.cat===it.cat);const before=clone(s);
    mutateSettings(st=>{st[coll]=st[coll].filter(x=>x.id!==id);if(!used)st.cats=st.cats.filter(c=>c.id!==it.cat)});closeSheet();
    toast(k==='fund'?'Accantonamento eliminato':'Debito eliminato',()=>mutateSettings(st=>{st[coll]=before[coll];st.cats=before.cats}));return}
  const key={goal:'goals',rec:'recurring',acc:'accounts',cat:'cats'}[k];const item=clone(s[key].find(x=>x.id===id));const idx=s[key].findIndex(x=>x.id===id);
  mutateSettings(st=>{st[key]=st[key].filter(x=>x.id!==id)});closeSheet();
  toast('Eliminato',()=>mutateSettings(st=>{if(!st[key].some(x=>x.id===id))st[key].splice(idx,0,item)}))}
async function openFactors(){E=null;F={k:'factors'};sheet.classList.remove('entry');sheet.innerHTML='<p>Carico…</p>';ov.classList.add('open');
  const {data}=await sb.auth.mfa.listFactors();const fs=(data?.totp||[]).filter(f=>f.status==='verified');if(!F||F.k!=='factors')return;
  sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Dispositivi 2FA</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
   ${fs.map(f=>`<div class="row"><div class="nm"><span>${esc(f.friendly_name||'Dispositivo')}</span></div><div class="vl">${fs.length>1?`<button class="btn sm del" data-e="unenroll" data-v="${f.id}">Rimuovi</button>`:'<small>unico</small>'}</div></div>`).join('')}
   <div id="enr"></div><button class="btn pri" data-e="addfactor">+ Aggiungi dispositivo</button>`}
async function addFactor(){const box=document.getElementById('enr');const {data,error}=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Dispositivo '+todayStr()+' '+nid().slice(-4)});
  if(error){toast(authErr(error));return}if(!F||!box.isConnected)return;F.enroll=data.id;
  box.innerHTML=`<img class="qr" src="${esc(data.totp.qr_code)}" alt="Codice QR"><div class="secret" style="margin:10px 0">${esc(data.totp.secret)}</div>${fld('fcode','Codice a 6 cifre dal nuovo dispositivo','inputmode="numeric" maxlength="6"')}<button class="btn pri" style="margin-top:10px" data-e="verifyfactor">Conferma</button>`}

