/* ================= CSV ================= */
async function exportCsv(){toast('Preparo il file…');const all=[...S.tx.values()];
  all.sort((a,b)=>a.date.localeCompare(b.date));
  const safe=x=>/^[=+\-@\t\r]/.test(x)?"'"+x:x;
  const dset=new Set(S.settings.detr||[]);const rows=[['Data','Tipo','Categoria','Conto','Importo','Nota','Evitabile','Ricorrente','Detraibile']];
  for(const t of all)rows.push([t.date,isGiro(t)?(t.type==='inc'?'Giroconto entrata':'Giroconto uscita'):t.type==='inc'?'Entrata':'Uscita',safe(catById(t.cat).name),safe(accName(t.acc)),(t.type==='inc'?'':'-')+(t.amount/100).toFixed(2).replace('.',','),safe(t.note||''),t.avoid?'sì':'',t.rec?'sì':'',dset.has(t.id)?'sì':'']);
  const csv='\ufeff'+rows.map(r=>r.map(x=>/[";\n\r]/.test(x)?'"'+String(x).replace(/"/g,'""')+'"':x).join(';')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='budget-'+todayStr()+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
  ls.set('lastExport',todayStr());toast(plur(all.length,'Esportato 1 movimento','Esportati '+all.length+' movimenti'))}
function parseCsv(text){text=text.replace(/^﻿/,'');const out=[];let row=[],f='',q=false;
  for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
    else if(ch==='"')q=true;else if(ch===';'){row.push(f);f=''}else if(ch==='\n'){row.push(f.replace(/\r$/,''));out.push(row);row=[];f=''}else f+=ch}
  if(f||row.length){row.push(f);out.push(row)}return out}
async function importCsv(file){const rows=parseCsv(await file.text());if(rows.length<2){toast('File vuoto o non riconosciuto');return}
  const h=rows[0].map(x=>x.trim().toLowerCase());const ix=n=>h.indexOf(n);if(ix('data')<0||ix('importo')<0){toast('Intestazioni non riconosciute');return}
  const byName={};for(const c of S.settings.cats)byName[c.name.toLowerCase()+'|'+c.type]=c.id;const accBy={};for(const a of S.settings.accounts)accBy[a.name.toLowerCase()]=a.id;
  const newCats=[],newAcc=[],list=[],seen={};
  for(const r of rows.slice(1)){if(!r[ix('data')])continue;const date=r[ix('data')].trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
    const type=/entrata/i.test(r[ix('tipo')]||'')?'inc':'exp';const amount=Math.abs(parseEur((r[ix('importo')]||'').replace('-','')));if(!amount)continue;
    const cn=(r[ix('categoria')]||'Altro').trim();let cat=/^giroconto/i.test(r[ix('tipo')]||'')||cn.toLowerCase()==='giroconto'?GIRO:byName[cn.toLowerCase()+'|'+type];
    if(!cat){cat=nid();byName[cn.toLowerCase()+'|'+type]=cat;newCats.push({id:cat,name:cn.slice(0,24),type,budget:0,need:false,color:COLORS[(S.settings.cats.length+newCats.length)%12]})}
    const an=(r[ix('conto')]||'Conto').trim();let acc=accBy[an.toLowerCase()];if(!acc){acc=nid();accBy[an.toLowerCase()]=acc;newAcc.push({id:acc,name:an.slice(0,24)})}
    const note=(r[ix('nota')]||'').replace(/^'(?=[=+\-@])/,'').slice(0,200);const id='imp-'+date+'-'+amount+'-'+type+'-'+cat.slice(0,8)+'-'+note.slice(0,10).replace(/[^a-z0-9]/gi,'');
    const k=seen[id]=(seen[id]||0)+1;list.push({id:(id.slice(0,74)+'-'+k),date,amount,type,cat,acc,note,avoid:/s[iì]/i.test(r[ix('evitabile')]||''),rec:null,ts:Date.now()})}
  if(!list.length){toast('Nessun movimento valido');return}
  if(newCats.length||newAcc.length)await mutateSettings(s=>{s.cats.push(...newCats);s.accounts.push(...newAcc)});
  try{await writeRecs(list.map(recOf),[])}catch(error){dbFail(error,'import');return}
  for(const t of list)S.tx.set(t.id,t);const mn=list.reduce((m,t)=>t.date<m?t.date:m,'9999');if(mn.slice(0,7)<(S.firstYm||'9999'))S.firstYm=mn.slice(0,7);if(S.loadedFrom&&mn.slice(0,7)<S.loadedFrom)S.loadedFrom=mn.slice(0,7);reindex();draw();toast(plur(list.length,'Importato 1 movimento','Importati '+list.length+' movimenti'))}

/* ================= toast ================= */
let tt=0;function toast(msg,undo,label){const el=document.getElementById('toast'),b=document.getElementById('tact');document.getElementById('tmsg').textContent=msg;
  b.textContent=label||'Annulla';b.hidden=!undo;b.onclick=undo?()=>{undo();el.classList.remove('open')}:null;el.classList.add('open');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('open'),undo?6000:3200)}

