/* ================= inserimento rapido ================= */
let E=null,F=null;
function usage(){const n={};for(const t of S.tx.values())n[t.cat]=(n[t.cat]||0)+1;return n}
function openEntry(t,preset){
  if(t&&isGiro(t)){const p=giroPair(t),o=p.find(x=>x.type==='exp'),i=p.find(x=>x.type==='inc');
    E={mode:'edit',id:gidOf(t)||t.id,type:'giro',buf:toIn(t.amount).replace(/,00$/,''),cat:null,acc:o?.acc||S.settings.accounts[0]?.id,to:i?.acc||S.settings.accounts[1]?.id,date:t.date,note:t.note||'',avoid:false,ts:t.ts,prevRows:p,more:false,pad:false}}
  else if(t)E={mode:'edit',id:t.id,type:t.type,buf:toIn(t.amount).replace(/,00$/,''),cat:t.cat,acc:t.acc,date:t.date,note:t.note||'',avoid:!!t.avoid,detr:(S.settings.detr||[]).includes(t.id),rec:t.rec,ts:t.ts,prev:t,prevRows:[t],more:false,pad:false};
  else{const lastAcc=ls.get('lastAcc');E={mode:'new',type:'exp',buf:'',cat:null,acc:S.settings.accounts.some(a=>a.id===lastAcc)?lastAcc:S.settings.accounts[0]?.id,date:S.ym===curYm()?todayStr():S.ym+'-01',note:'',avoid:false,more:false,pad:true,prevRows:[]};E.to=S.settings.accounts.find(a=>a.id!==E.acc)?.id;if(preset){Object.assign(E,preset);if(E.buf&&preset.pad===undefined)E.pad=false}}
  F=null;drawEntry();ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open')}
function fmtBuf(b){if(!b)return '0';let [i,d]=b.split(',');i=grp(Number(i||0));return d!==undefined?i+','+d:i}
function drawEntry(){const u=usage();const list=cats(E.type).filter(c=>!isOppCatHidden(c)||c.id===E.cat).slice().sort((a,b)=>(u[b.id]||0)-(u[a.id]||0));const G=E.type==='giro';
  const accChips=(sel,ev)=>`<div class="chips">${S.settings.accounts.map(a=>`<button class="chip ${sel===a.id?'on':''}" data-e="${ev}" data-v="${a.id}">${esc(a.name)}</button>`).join('')}</div>`;
  const sumLine=G?`Giroconto · <b>${esc(accName(E.acc))}</b> → <b>${esc(accName(E.to))}</b> · ${esc(dLabel(E.date).toLowerCase())}`:`${E.type==='inc'?'Entrata':'Uscita'} · ${E.cat?`<b>${esc(catById(E.cat).name)}</b>`:'<i>scegli la categoria</i>'} · ${esc(accName(E.acc))} · ${esc(dLabel(E.date).toLowerCase())}${E.note?' · '+esc(E.note):''}`;
  {const om=sheet.querySelector('.e-mid');if(om&&sheet.classList.contains('entry'))E.midY=om.scrollTop;else E.midY=0;E.qx=document.getElementById('qaccs')?.scrollLeft||0}
  sheet.classList.add('entry');
  sheet.innerHTML=`<div class="e-top"><div class="shead"><div class="seg"><button class="${E.type==='exp'?'on':''}" data-e="type" data-v="exp">Uscita</button><button class="${E.type==='inc'?'on':''}" data-e="type" data-v="inc">Entrata</button><button class="${G?'on':''}" data-e="type" data-v="giro">Giroconto</button></div>
    <button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
  <button class="amount num ${E.buf?'':'ph'}${E.pad?'':' tap'}" id="amt" data-e="pad" aria-live="polite" aria-label="Importo${E.pad?'':': tocca per modificarlo'}">€ ${fmtBuf(E.buf)}</button><p class="e-sum">${sumLine}${E.pad?'':' · <span class="mut">tocca l\'importo per cambiarlo</span>'}</p></div>
  <div class="e-mid">${E.mode==='new'&&E.type==='exp'&&!E.cat?quickHtml():''}
  ${G?`<p class="note" style="margin:0">Da</p>${accChips(E.acc,'acc')}<p class="note" style="margin:0">A</p>${accChips(E.to,'to')}<p class="note" style="margin:0">Es. prelievo al bancomat (Conto → Contanti), ricarica della prepagata, versamento sul conto risparmio. Non conta come spesa.</p>`:`<div class="chips">${list.map(c=>`<button class="chip ${E.cat===c.id?'on':''}" data-e="cat" data-v="${c.id}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</button>`).join('')}</div>`}
  <button class="more" data-e="more"><span>${G?'':esc(accName(E.acc))+' · '}${dLabel(E.date)}${E.note?' · '+esc(E.note):''}${E.avoid?' · evitabile':''}</span><span>${E.more?'▴':'▾'}</span></button>
  <div class="extra ${E.more?'open':''}">${G?'':accChips(E.acc,'acc')}
   <div class="grid2"><label class="field">Data<input type="date" id="edate" value="${E.date}" max="${todayStr()}"></label><label class="field">Nota<input id="enote" maxlength="60" value="${esc(E.note)}" placeholder="es. Esselunga"></label></div>
   ${E.type==='exp'?`<label class="check"><input type="checkbox" id="eavoid" ${E.avoid?'checked':''}>Spesa evitabile (potevo farne a meno)</label><label class="check"><input type="checkbox" id="edetr" ${E.detr?'checked':''}>Detraibile (730): mediche, sportive dei figli, veterinarie…</label>`:''}</div>
  ${balHint()}</div>
  <div class="e-bot">${E.pad?`<div class="pad">${['1','2','3','4','5','6','7','8','9',',','0','⌫'].map(k=>`<button data-k="${k}" aria-label="${k==='⌫'?'Cancella':k}">${k}</button>`).join('')}</div>`:''}
  <div class="e-act">${E.mode==='edit'?'<button class="btn del" data-e="del">Elimina</button>':''}<button class="save" data-e="save">${E.mode==='edit'?'Salva modifiche':'Registra'}</button></div></div>`;
  const mid=sheet.querySelector('.e-mid');if(mid&&E.midY)mid.scrollTop=E.midY;const qa=document.getElementById('qaccs');if(qa&&E.qx)qa.scrollLeft=E.qx}
function balHint(){if(!E)return '';const G=E.type==='giro',amt=parseEur(E.buf)||0,ts=E.mode==='edit'?(E.ts||0):Date.now()+1;
  const legs=G?[[E.acc,-1],[E.to,1]]:[[E.acc,E.type==='inc'?1:-1]];const out=[];
  for(const [id,sg] of legs){const a=accById(id);if(!a||!a.since)continue;
    const prev=(E.prevRows||[]).filter(p=>p.acc===id&&counts(a,p.date,p.ts,p.id)).reduce((x,p)=>x+(p.type==='inc'?p.amount:-p.amount),0);
    if(!counts(a,E.date,ts,G?null:E.prev&&E.prev.id)){out.push(`<b>${esc(a.name)}</b>: il saldo non cambia${prev?' (e perde il movimento precedente)':''}. La data è precedente all'allineamento ${esc(alDay(a))}, che lo include già.`);continue}
    const b=balanceOf(a);if(b===null)continue;out.push(`<b>${esc(a.name)}</b>: ${eur(b)} → <b>${eur(b-prev+sg*amt)}</b>`)}
  return out.length?`<p class="note balhint" id="balhint" style="margin:0">${out.join('<br>')}</p>`:''}
function key(k){let b=E.buf;if(k==='⌫')b=b.slice(0,-1);else if(k===','){if(!b.includes(','))b=(b||'0')+','}
  else{const [i,d]=b.split(',');if(d!==undefined){if(d.length>=2)return}else if((i||'').length>=7)return;b=b==='0'?k:b+k}
  E.buf=b;const el=document.getElementById('amt');el.textContent='€ '+fmtBuf(b);el.classList.toggle('ph',!b);refreshHint()}
function refreshHint(){const h=document.getElementById('balhint'),n=balHint();if(h)h.outerHTML=n||'';else if(n)document.querySelector('#sheet .e-mid')?.insertAdjacentHTML('beforeend',n)}
function keepExtra(){const ne=document.getElementById('enote'),de=document.getElementById('edate'),ae=document.getElementById('eavoid'),dt=document.getElementById('edetr');if(ne)E.note=ne.value;if(de&&de.value)E.date=de.value;if(ae)E.avoid=ae.checked;if(dt)E.detr=dt.checked}
/* scorciatoie: spese ripetute negli ultimi 90 giorni. Ognuna porta il conto su cui verrà registrata:
   quello scelto (acc) oppure quello abituale. Un conto cancellato non si propone: si usa l'ultimo conto usato. */
function quickList(acc){const since=addDays(todayStr(),-90),m={};
  for(const t of S.tx.values()){if(t.type!=='exp'||isGiro(t)||t.rec||t.date<since||catById(t.cat).fund||catById(t.cat).debt)continue;
    const a=acc||(accById(t.acc)?t.acc:E_defaultAcc()),k=[t.cat,a,t.amount,quickName(t).toLowerCase()].join('|');(m[k]=m[k]||{t,acc:a,n:0}).n++}
  return Object.values(m).filter(x=>x.n>=2).sort((a,b)=>b.n-a.n||b.t.ts-a.t.ts).slice(0,3)}
const quickName=t=>(t.note||'').trim()||catById(t.cat).name;
function quickHtml(){const q=E.ql=quickList(E.accSel?E.acc:null),A=S.settings.accounts;if(!q.length)return '';
  const acc=(id,l)=>`<button class="chip ${(E.accSel?E.acc:'')===id?'on':''}" data-e="qacc" data-v="${id}" aria-pressed="${(E.accSel?E.acc:'')===id}">${esc(l)}</button>`;
  return `<div class="quick"><span class="note" style="margin:0">Un tocco e registri${A.length>1?', pagando con:':':'}</span>${A.length>1?`<div class="chips scroll" id="qaccs">${acc('','Abituale')}${A.map(a=>acc(a.id,a.name)).join('')}</div>`:''}
   ${q.map((x,i)=>`<button class="qk" data-e="quick" data-v="${i}"><span class="dot" style="background:${catById(x.t.cat).color}"></span><span class="qt"><span>${esc(quickName(x.t))}</span><small>${esc(accName(x.acc))}</small></span><b class="num">${eur(x.t.amount)}</b></button>`).join('')}</div>`}
function quickSave(x){if(!x)return;const q=x.t,t={id:nid(),date:todayStr(),amount:q.amount,type:'exp',cat:q.cat,acc:x.acc,note:q.note||'',avoid:!!q.avoid,rec:null,ts:Date.now()};closeSheet();saveRows([t],[]).then(ok=>{if(ok)toast('Registrata: '+eur(t.amount)+' · '+quickName(t)+' · '+accName(t.acc),()=>saveRows([],[t]))})}
/* un foglio chiuso non resta nella pagina: può contenere importi, frasi o codici */
function closeSheet(){sheet.innerHTML='';S.bioPending=null;S.newToken=null;sheet.classList.remove('entry');ov.classList.remove('open');document.body.style.overflow='';document.body.classList.remove('sheet-open');E=null;F=null}
async function saveRows(rows,prevRows){const keep=new Set(rows.map(r=>r.id));const stale=(prevRows||[]).filter(p=>!keep.has(p.id));
  for(const p of prevRows||[])S.tx.delete(p.id);for(const r of rows)S.tx.set(r.id,r);reindex();draw();
  const undo=()=>{for(const r of rows)S.tx.delete(r.id);for(const p of prevRows||[])S.tx.set(p.id,p);reindex();draw()};
  try{const r=await writeRecs(rows.map(recOf),stale.map(p=>p.id));if(r==='queued')offlineNote()}
  catch(error){undo();dbFail(error,'movimento');return false}
  return true}
function offlineNote(){S.offline=true;draw();clearTimeout(noteT);noteT=setTimeout(()=>toast('Salvato sul telefono: lo invio appena torna la connessione'),50)}
function saveEntry(){keepExtra();const amount=parseEur(E.buf);
  if(!amount){toast('Inserisci un importo');return}
  if(E.date>todayStr()){toast('La data non può essere nel futuro');return}
  const prevRows=E.prevRows||[],mode=E.mode;
  if(E.type==='giro'){if(!E.acc||!E.to||E.acc===E.to){toast('Scegli due conti diversi');return}
    const gid=mode==='edit'&&prevRows.length&&gidOf(prevRows[0])?gidOf(prevRows[0]):nid(),ts=mode==='edit'?(E.ts||Date.now()):Date.now(),note=E.note.trim();
    const rows=[{id:'g-'+gid+'-o',date:E.date,amount,type:'exp',cat:GIRO,acc:E.acc,note,avoid:false,rec:null,ts},{id:'g-'+gid+'-i',date:E.date,amount,type:'inc',cat:GIRO,acc:E.to,note,avoid:false,rec:null,ts}];
    const msg='Giroconto '+eur(amount)+': '+accName(E.acc)+' → '+accName(E.to);closeSheet();saveRows(rows,prevRows).then(ok=>{if(ok)toast(msg)});return}
  if(!E.cat){toast('Scegli una categoria');return}
  const prev=E.prev&&!isGiro(E.prev)?E.prev:null;
  const t={id:prev?prev.id:nid(),date:E.date,amount,type:E.type,cat:E.cat,acc:E.acc,note:E.note.trim(),avoid:E.type==='exp'&&E.avoid,rec:E.rec||null,ts:mode==='edit'?(E.ts||Date.now()):Date.now()};
  if(prev&&prev.chk&&prev.amount===t.amount&&prev.date===t.date&&prev.acc===t.acc)t.chk=prev.chk; // la verifica resta solo se il movimento non cambia
  if(t.type==='exp'&&t.note&&!t.rec)learnCat(t.note,t.cat);
  const E_detr=E.detr,E_dl=E.type==='exp'&&mode!=='edit'?E.dl:null;ls.set('lastAcc',E.acc);closeSheet();
  const c=catById(t.cat),ym=t.date.slice(0,7);let msg=(mode==='edit'?'Modificata: ':'Registrata: ')+eur(amount)+' · '+c.name;
  if(t.type==='exp'&&c.budget&&!c.fund&&!c.debt&&ym===curYm()){const sp=(stats(ym).byCat[c.id]||0)-(prev&&prev.cat===c.id&&prev.date.slice(0,7)===ym?prev.amount:0)+amount;if(sp>=c.budget)msg+=' — tetto superato';else if(sp>=c.budget*.8)msg+=' — '+pct(sp,c.budget)+'% del tetto'}
  {const ac=accById(t.acc);if(ac&&ac.since&&!counts(ac,t.date,t.ts,t.id))msg+=' · saldo di '+ac.name+' invariato: data precedente all\'allineamento'}
  const wasDetr=(S.settings.detr||[]).includes(t.id),wantDetr=t.type==='exp'&&!!E_detr;
  saveRows([t],prevRows).then(ok=>{if(!ok)return;if(E_dl){const nx=dlClose(E_dl);msg+=nx?' · prossima scadenza '+shortDate(nx):' · scadenza chiusa'}toast(msg);if(S.payQ&&S.payQ.length&&mode!=='edit')setTimeout(()=>openPay(S.payQ.shift()),700);if(wasDetr!==wantDetr)mutateSettings(st=>{st.detr=(st.detr||[]).filter(x=>x!==t.id);if(wantDetr)st.detr.push(t.id)})})}
function delEntry(){const rows=E.prevRows||[];closeSheet();if(!rows.length)return;
  const same=rows.filter(t=>{const a=accById(t.acc);return a&&a.since&&!counts(a,t.date,t.ts,t.id)}).map(t=>accName(t.acc));
  saveRows([],rows).then(ok=>{if(ok)toast((rows.length>1?'Giroconto eliminato':'Movimento eliminato')+(same.length?' · il saldo di '+same.join(' e ')+' non cambia: era già incluso nell\'allineamento':''),()=>saveRows(rows,[]))})}

