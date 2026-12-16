/* ================= backup cifrato ================= */
async function backupExport(){if(!Vault.ready()||S.offline){toast('Serve la connessione');return}toast('Preparo il backup…');
  try{const rows=(await fetchVault()).map(r=>({id:r.id,k:r.k,iv:r.iv,ct:r.ct}));const keys=pickKeys(S.keys);
    const body=JSON.stringify({app:'atlas',v:1,at:new Date().toISOString(),keys,rows});
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'application/json'}));a.download='atlas-'+todayStr()+'.atlas';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);
    ls.set('lastBackup',todayStr());logEvent('backup',rows.length+' righe');draw();toast('Backup pronto: '+rows.length+' righe cifrate')}catch(e){dbFail(e,'backup')}}
async function backupImport(file){let j;try{j=JSON.parse(await file.text())}catch(e){toast('File non valido');return}
  if(!j||j.app!=='atlas'||!Array.isArray(j.rows)){toast('Non è un backup di Atlas');return}
  const sid=await Vault.rid(SET_ID),srow=j.rows.find(r=>r.id===sid);
  try{if(!srow)throw 0;await Vault.open(srow.id,srow.iv,srow.ct)}catch(e){toast('Questo backup appartiene a un\'altra cassaforte: non si può ripristinare qui');return}
  const ok=[];for(const r of j.rows){if(!/^v[\w-]{20,40}$/.test(r.id)||!['s','r'].includes(r.k))continue;try{await Vault.open(r.id,r.iv,r.ct);ok.push(r)}catch(e){}}
  const have=new Set((await fetchVault()).map(r=>r.id)),add=ok.filter(r=>r.k==='r'&&!have.has(r.id)).map(r=>({user_id:S.uid,id:r.id,k:r.k,iv:r.iv,ct:r.ct,updated_at:new Date().toISOString()}));
  for(let i=0;i<add.length;i+=300){const {error}=await sb.from('vault').upsert(add.slice(i,i+300),{onConflict:'user_id,id'});if(error){dbFail(error,'ripristino');return}}
  await loadOnline();saveSnap();if(add.length)logEvent('ripristino',add.length+' elementi');draw();toast(add.length?'Ripristinati '+add.length+' elementi mancanti':'Nessun dato mancante: è già tutto sul server')}

/* ================= migrazione dai dati in chiaro (una sola volta) ================= */
const missingTable=e=>e&&(e.code==='42P01'||e.code==='PGRST205'||/does not exist|schema cache|Could not find the table/i.test(e.message||''));
async function migratePlain(){
  const r1=await sb.from('settings').select('data,updated_at').eq('user_id',S.uid).maybeSingle();
  if(r1.error&&!missingTable(r1.error))throw r1.error;const st=r1.error?null:r1.data;
  let txs=[];
  for(let from=0;;from+=1000){const {data,error}=await sb.from('transactions').select('*').eq('user_id',S.uid).order('id').range(from,from+999);
    if(error){if(missingTable(error))break;throw error}txs=txs.concat(data);if(data.length<1000)break}
  if(!st&&!txs.length)return 0;
  const m=new Map(txs.map(r=>[r.id,{id:r.id,date:r.date,amount:Number(r.amount_cents),type:r.type,cat:r.cat,acc:r.acc,note:r.note||'',avoid:!!r.avoid,rec:r.rec||null,ts:Date.parse(r.created_at)||0}]));
  /* modifiche fatte offline con la versione precedente e mai inviate */
  try{for(const op of JSON.parse(localStorage.getItem('budget.queue.v1')||'[]')){if(op.uid!==S.uid)continue;for(const id of op.del||[])m.delete(id);
    for(const r of op.up||[])m.set(r.id,{id:r.id,date:r.date,amount:Number(r.amount_cents),type:r.type,cat:r.cat,acc:r.acc,note:r.note||'',avoid:!!r.avoid,rec:r.rec||null,ts:op.at||Date.now()})}}catch(e){}
  if(st){const row=await sealRow(normSettings(st.data),'s');const {error}=await sb.from('vault').upsert(row,{onConflict:'user_id,id'});if(error)throw error}
  const recs=[...m.values()].map(recOf);
  for(let i=0;i<recs.length;i+=300){const rows=await Promise.all(recs.slice(i,i+300).map(r=>sealRow(r,'r')));const {error}=await sb.from('vault').upsert(rows,{onConflict:'user_id,id'});if(error)throw error}
  /* verifica prima di cancellare: tutte le righe devono essere sul server e decifrabili */
  const back=await fetchVault();const have=new Set();for(const r of back){if(r.k!=='r')continue;try{const o=await Vault.open(r.id,r.iv,r.ct);have.add(o.id)}catch(e){}}
  const missing=recs.filter(r=>!have.has(r.id));if(missing.length)throw new Error('Verifica non riuscita: '+missing.length+' movimenti non confermati. Nessun dato è stato cancellato.');
  if(txs.length){const {error}=await sb.from('transactions').delete().eq('user_id',S.uid);if(error)throw error}
  if(st){const {error}=await sb.from('settings').delete().eq('user_id',S.uid);if(error)throw error}
  try{localStorage.removeItem('budget.queue.v1');localStorage.removeItem('budget.snap.v1')}catch(e){}
  return recs.length||1}

