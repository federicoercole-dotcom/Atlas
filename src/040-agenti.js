/* ================= squadra di agenti (Opportunità) =================
   Gli agenti non leggono Atlas. Cifrano le proposte con la chiave pubblica ECDH di Atlas; un'automazione di GitHub
   le deposita nella cassetta "inbox" con un gettone che permette solo di depositare e di leggere le decisioni. Qui le apriamo, le salviamo nella
   cassaforte e svuotiamo la cassetta. Le tue decisioni (titolo + esito + motivo) tornano agli agenti per imparare. */
const te8=s=>new TextEncoder().encode(s);
const hexOf=buf=>[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
const agentKeys=()=>itemsOf('agentkeys')[0]||null;
const squadLearns=()=>{const k=agentKeys();return !!k&&k.tok!==false&&k.feedback!==false}; /* le decisioni partono solo con gettone attivo e feedback acceso */
const PROP_T={prodotto:'Prodotto digitale',social:'Pubblico social',contenuti:'Contenuti e affiliazioni',altro:'Altro'};
async function openSealed(priv,p){if(!p||p.v!==1)throw new Error('formato');const epk=await crypto.subtle.importKey('raw',Vault.unb64(p.epk),{name:'ECDH',namedCurve:'P-256'},false,[]);
  const bits=await crypto.subtle.deriveBits({name:'ECDH',public:epk},priv,256),hk=await crypto.subtle.importKey('raw',bits,'HKDF',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:te8('atlas-inbox-v1')},hk,{name:'AES-GCM',length:256},false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:Vault.unb64(p.iv),additionalData:te8('atlas-inbox-v1')},key,Vault.unb64(p.ct))))}
const cut=(x,n)=>String(x||'').slice(0,n);
const arr=(x,n,m)=>(Array.isArray(x)?x:[]).slice(0,n).map(y=>cut(y,m)).filter(Boolean);
function normProp(o,row){const num=x=>{const n=Number(x);return isFinite(n)?n:null};
  return {_k:'prop',id:'prop-'+row.id,kind:row.kind==='report'?'report':'proposal',at:row.created_at||new Date().toISOString(),status:'nuova',
    title:cut(o.title,120)||'Senza titolo',summary:cut(o.summary,900),type:PROP_T[o.type]?o.type:'altro',product:cut(o.product,400),audience:cut(o.audience,300),
    price:cut(o.price,80),revLow:num(o.revenue&&o.revenue.low),revHigh:num(o.revenue&&o.revenue.high),hours:num(o.hours),weeks:num(o.startWeeks),score:Math.max(0,Math.min(100,num(o.score)||0)),
    validation:cut(o.validation,500),risks:arr(o.risks,6,200),compliance:arr(o.compliance,6,200),steps:arr(o.firstSteps,8,160),
    sources:(Array.isArray(o.sources)?o.sources:[]).slice(0,8).map(s=>({t:cut(s&&s.t,100),u:/^https:\/\/[^\s"<>]+$/.test(s&&s.u||'')?cut(s.u,300):''})).filter(s=>s.t||s.u),agent:cut(o.agent,40)}}
async function squadPull(){const k=agentKeys();if(!k||S.offline||!Vault.ready())return 0;
  const {data,error}=await sb.from('inbox').select('id,kind,payload,created_at').eq('user_id',S.uid).order('created_at').limit(100);
  if(error){if(!missingTable(error))console.warn('inbox',error);return 0}if(!data||!data.length)return 0;
  const priv=await crypto.subtle.importKey('jwk',k.encPriv,{name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);const items=[],del=[];let bad=0;
  for(const r of data){try{items.push(normProp(await openSealed(priv,JSON.parse(r.payload)),r))}catch(e){bad++}del.push(r.id)}
  if(items.length&&!(await saveItems(items)))return 0;
  await sb.from('inbox').delete().eq('user_id',S.uid).in('id',del);if(bad)console.warn('proposte non leggibili',bad);
  if(items.length)toast(items.length===1?'1 nuova proposta dalla squadra':items.length+' nuove proposte dalla squadra');return items.length}
async function squadSetup(){const btn=document.querySelector('[data-act=sqsetup]');if(btn){btn.disabled=true;btn.textContent='Genero le chiavi…'}
  try{const old=agentKeys();let k=old;
    if(!k){const kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),sk=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
      k={_k:'agentkeys',id:'agentkeys',encPriv:await crypto.subtle.exportKey('jwk',kp.privateKey),encPub:Vault.b64(await crypto.subtle.exportKey('raw',kp.publicKey)),
        sigPriv:await crypto.subtle.exportKey('jwk',sk.privateKey),sigPub:await crypto.subtle.exportKey('jwk',sk.publicKey),at:todayStr(),feedback:true};
      if(!(await saveItems([k])))throw new Error('salvataggio chiavi')}
    const tok=Vault.b64(Vault.rnd(32)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),hash=hexOf(await crypto.subtle.digest('SHA-256',te8(tok)));
    let r=await sb.from('agent_pub').upsert({user_id:S.uid,enc_pub:k.encPub,sign_pub:JSON.stringify(k.sigPub),updated_at:new Date().toISOString()},{onConflict:'user_id'});if(r.error)throw r.error;
    r=await sb.from('agent_tokens').upsert({user_id:S.uid,token_hash:hash},{onConflict:'user_id'});if(r.error)throw r.error;
    if(k.tok===false)await saveItems([{...k,tok:true}]);
    logEvent('squadra',old?'nuovo gettone':'chiavi e gettone creati');S.newToken=tok;showToken()}
  catch(e){console.warn(e);toast(missingTable(e)?'Prima esegui lo script supabase/03-agents.sql su Supabase':'Non riuscito: '+(e.message||'errore'))}
  finally{draw()}}
/* annulla il gettone: da quel momento chi lo ha non deposita né legge più nulla; chiavi e proposte restano */
async function squadRevoke(){const k=agentKeys();if(!k)return;if(S.offline){toast('Serve la connessione per annullare il gettone');return}
  if(!confirm('Annullare il gettone? La consegna automatica si spegne finché non ne crei uno nuovo e lo incolli su GitHub.'))return;
  try{const {data:aal}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();if(aal?.currentLevel!=='aal2')throw new Error('rientra in Atlas con il codice'); /* senza secondo fattore il server non cancella e non lo dice */
    let r=await sb.from('agent_tokens').delete().eq('user_id',S.uid);if(r.error)throw r.error;
    r=await sb.from('agent_tokens').select('user_id').eq('user_id',S.uid);if(r.error)throw r.error;if(r.data&&r.data.length)throw new Error('il gettone è ancora attivo');
    const ok=await saveItems([{...k,tok:false}]);logEvent('squadra','gettone annullato');if(ok)toast('Gettone annullato: consegna spenta')}
  catch(e){console.warn(e);toast('Non riuscito: '+(e.message||'errore'))}finally{draw()}}
function showToken(){const t=S.newToken;if(!t)return;F={k:'sqtoken',id:null,pre:{}};E=null;
  sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Gettone della squadra</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
   <p style="margin:0 0 10px;font-size:15px">Copialo e incollalo su GitHub, nel repository <b>atlas-lab</b>: <b>Settings → Secrets and variables → Actions → New repository secret</b>, nome <code>AGENT_TOKEN</code>.</p>
   <div class="secret" style="word-break:break-all;user-select:all">${esc(t)}</div>
   <div class="btns" style="margin:12px 0"><button class="btn pri" data-e="copytok">Copia</button></div>
   <p class="note">Serve solo a depositare proposte cifrate e a leggere la chiave pubblica: con questo gettone nessuno può leggere i tuoi dati. Non lo mostrerò più; se lo perdi, ne generi uno nuovo.</p>`;
  ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open')}
async function propDecide(id,verdict){const p=getItem(id);if(!p)return;
  if(verdict==='no'){F={k:'propno',id,pre:{}};E=null;sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Perché la scarti?</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
     <p class="note" style="margin-top:0">${squadLearns()?'Il motivo insegna agli agenti cosa non riproporti.':'Il motivo resta solo in Atlas.'}</p><div class="chips">${['Richiede clienti','Troppo tempo','Mercato saturo','Guadagno troppo basso','Conflitto col lavoro','Non mi interessa'].map(r=>`<button class="chip" data-e="propwhy" data-v="${r}">${r}</button>`).join('')}</div>
     ${fld('f1','Oppure scrivi tu','maxlength="200"')}<div class="btns" style="justify-content:flex-end"><button class="btn pri" data-e="propnosave">Scarta</button></div>`;
    ov.classList.add('open');document.body.classList.add('sheet-open');return}
  if(!(await propFinish(id,'ok','')))return;openForm('opp',null);setTimeout(()=>{const set=(i,v)=>{const el=document.getElementById(i);if(el)el.value=v};set('f1',p.title.slice(0,40));set('f2',p.summary.slice(0,300));set('f5',(p.steps||[]).join('\n'))},60);
  setTimeout(()=>toast('Approvata: controlla e salva per seguirla tra le opportunità'),120)}
async function propFinish(id,verdict,reason){const p=getItem(id);if(!p)return false;
  if(!(await saveItems([{...p,status:verdict==='ok'?'approvata':'scartata',reason,decided:todayStr()}])))return false;
  if(squadLearns()&&!S.offline){const {error}=await sb.from('agent_feedback').insert({user_id:S.uid,title:p.title,verdict,reason:reason||null});if(error)console.warn(error)}return true}
function propCard(p){const rev=p.revLow!==null||p.revHigh!==null?`${p.revLow!==null?eur0(p.revLow*100):'?'}–${p.revHigh!==null?eur0(p.revHigh*100):'?'}/mese`:'';
  return `<details class="prop ${p.status}"><summary><span class="pscore" style="--s:${p.score}">${p.score}</span><span class="ptx"><b>${esc(p.title)}</b><span>${esc(PROP_T[p.type]||'')}${rev?' · '+rev:''}${p.hours!==null?' · '+p.hours+' h/sett':''}</span></span></summary>
   <div class="pbody"><p>${esc(p.summary)}</p>
   ${p.product?`<p><b>Cosa si vende.</b> ${esc(p.product)}</p>`:''}${p.audience?`<p><b>A chi.</b> ${esc(p.audience)}</p>`:''}${p.price?`<p><b>Prezzo.</b> ${esc(p.price)}</p>`:''}
   ${p.validation?`<p><b>Come validarla senza vendere.</b> ${esc(p.validation)}</p>`:''}
   ${p.risks.length?`<p class="grp-l">Rischi</p><ul>${p.risks.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
   ${p.compliance.length?`<p class="grp-l">Fisco e regole</p><ul>${p.compliance.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
   ${p.steps.length?`<p class="grp-l">Primi passi</p><ol>${p.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}
   ${p.sources.length?`<p class="grp-l">Fonti</p><ul class="src">${p.sources.map(s=>s.u?`<li><a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.t||s.u)}</a></li>`:`<li>${esc(s.t)}</li>`).join('')}</ul>`:''}
   ${p.status==='nuova'?`<div class="btns"><button class="btn" data-act="propno" data-v="${p.id}">Scarta</button><button class="btn pri" data-act="propok" data-v="${p.id}">Approva</button></div>`:`<p class="note">${p.status==='approvata'?'Approvata':'Scartata'} il ${esc(shortDate(p.decided||todayStr()))}${p.reason?' · '+esc(p.reason):''}</p>`}
   </div></details>`}
function squadHtml(){const k=agentKeys(),ps=itemsOf('prop').filter(p=>p.kind==='proposal').sort((a,b)=>(b.at||'').localeCompare(a.at||'')),nuove=ps.filter(p=>p.status==='nuova').sort((a,b)=>b.score-a.score),old=ps.filter(p=>p.status!=='nuova');
  const reps=itemsOf('prop').filter(p=>p.kind==='report').sort((a,b)=>(b.at||'').localeCompare(a.at||'')).slice(0,3);
  const come='Le ricerche si chiedono in chat a Claude e il rapporto arriva lì. Se un\'idea ti convince, la aggiungi con il pulsante +.';
  if(!k)return `<section class="panel squad"><h2>Squadra AI</h2><p class="empty-s">${come}</p>
    <details class="fold sub" data-fold="sqset"${ls.get('fold.sqset')==='1'?' open':''}><summary>Consegna automatica</summary><p class="note" style="margin-top:0">Serve solo per ricevere le proposte dentro Atlas: arrivano cifrate e solo questo telefono le apre. Gli agenti non leggono i tuoi dati.</p>
    <ol class="steps"><li>Esegui <code>supabase/03-agents.sql</code> su Supabase.</li><li>Tocca il pulsante qui sotto: genero le chiavi e il gettone.</li><li>Incolla il gettone su GitHub in atlas-lab.</li></ol><button class="btn" data-act="sqsetup">Attiva la consegna</button></details></section>`;
  const on=k.tok!==false;
  return `<section class="panel squad"><h2>Squadra AI</h2>
   ${nuove.length?nuove.map(propCard).join(''):`<p class="empty-s">${come}</p>`}
   ${reps.map(r=>`<details class="prop report"><summary><span class="ptx"><b>${esc(r.title)}</b><span>Rapporto · ${esc(shortDate(r.at.slice(0,10)))}</span></span></summary><div class="pbody"><p>${esc(r.summary)}</p></div></details>`).join('')}
   ${old.length?`<details class="fold sub"><summary>Già decise (${old.length})</summary>${old.slice(0,20).map(propCard).join('')}</details>`:''}
   <details class="fold sub" data-fold="sqset"${ls.get('fold.sqset')==='1'?' open':''}><summary>Consegna automatica: ${on?'accesa':'spenta'}</summary>
   ${on?`<div class="btns"><button class="btn sm" data-act="sqpull">Controlla ora</button><button class="btn sm" data-act="sqfb">${k.feedback!==false?'Feedback agli agenti: sì':'Feedback agli agenti: no'}</button><button class="btn sm" data-act="sqtok">Nuovo gettone</button><button class="btn sm del" data-act="sqrev">Annulla gettone</button></div>
   <p class="note">Il feedback manda agli agenti titolo, esito e motivo delle tue decisioni. Un nuovo gettone annulla il precedente e va incollato su GitHub.</p>`
   :`<div class="btns"><button class="btn sm" data-act="sqtok">Nuovo gettone</button></div>
   <p class="note">Gli agenti non possono consegnare né leggere le tue decisioni. Per riaccenderla crea un gettone e incollalo su GitHub.</p>`}</details></section>`}
