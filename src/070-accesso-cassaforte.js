/* ================= accesso e 2FA ================= */
async function route(){
  if(!sb){S.phase='error';S.auth.err='Libreria di accesso non caricata. Ricarica la pagina.';draw();return}
  const {data:{session}}=await sb.auth.getSession();
  if(!session){S.phase='login';S.uid=null;draw();return}
  S.uid=session.user.id;S.email=session.user.email;
  const {data:aal,error}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if(error){if(isNetErr(error)&&S.phase!=='app'&&!Vault.ready()){const k=localKeys();if(k){S.keys=k;S.phase='unlock';draw();return}}if(S.phase!=='app'){S.phase='login';draw()}return}
  if(aal.currentLevel==='aal2'&&S.recovery){S.phase='recovery';draw();return}
  if(aal.currentLevel==='aal2'){if(!Vault.ready()){await vaultGate();return}if(S.phase!=='app'&&S.phase!=='loading'){await afterUnlock();return}draw();return}
  if(aal.nextLevel==='aal2'){S.phase='mfa';draw();setTimeout(()=>document.getElementById('code')?.focus(),60);return}
  S.phase='enroll';draw();startEnroll()}
async function startEnroll(){S.enroll=null;draw();
  const {data:f}=await sb.auth.mfa.listFactors();
  for(const x of (f?.all||[]))if(x.status!=='verified')await sb.auth.mfa.unenroll({factorId:x.id});
  const {data,error}=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Telefono '+todayStr()+' '+nid().slice(-4)});
  if(error){S.auth.err=error.message;draw();return}
  S.enroll={id:data.id,qr:data.totp.qr_code,secret:data.totp.secret,uri:data.totp.uri};draw()}
/* ================= cassaforte: frase segreta ================= */
const pickKeys=k=>({v:k.v,salt:k.salt,iter:k.iter,wrapped:k.wrapped,rsalt:k.rsalt,riter:k.riter,rwrapped:k.rwrapped});
async function fetchKeys(){const {data,error}=await sb.from('vault_keys').select('v,salt,iter,wrapped,rsalt,riter,rwrapped').eq('user_id',S.uid).maybeSingle();if(error)throw error;return data}
const localKeys=()=>{try{const j=JSON.parse(localStorage.getItem(KEYS)||'null');return j&&j.uid===S.uid?j.keys:null}catch(e){return null}};
const storeKeys=k=>{try{localStorage.setItem(KEYS,JSON.stringify({uid:S.uid,keys:pickKeys(k)}))}catch(e){}};
async function vaultGate(){ /* chiamata con sessione aal2 e cassaforte chiusa */
  if(!(window.crypto&&crypto.subtle)){S.phase='error';S.auth.err='Questo browser non permette la cifratura (serve https e un browser aggiornato).';draw();return}
  if(['vaultcode','unlock','vaultsetup','vaultrec'].includes(S.phase)&&S.keys!==undefined){draw();return}
  try{const k=await fetchKeys();if(k){S.keys=k;storeKeys(k);S.phase='unlock'}else{S.keys=null;S.phase='vaultsetup'}}
  catch(e){if(isNetErr(e)){const k=localKeys();if(k){S.keys=k;S.phase='unlock'}else{S.phase='login';S.auth.err='Nessuna connessione e nessun dato su questo dispositivo.'}}
    else if(missingTable(e)){S.phase='error';S.auth.err='Serve un aggiornamento del database: esegui lo script supabase/01-vault.sql nel pannello di Supabase (SQL Editor), poi riapri l\'app.'}
    else{S.phase='error';S.auth.err='Impossibile leggere le chiavi: '+(e.message||'errore')}}
  draw();setTimeout(()=>document.getElementById('vpass')?.focus(),60)}
async function afterUnlock(){S.phase='loading';S.auth.msg='Decifro i tuoi dati…';draw();S.fails=0;
  const method=S.unlockMethod||'frase';S.unlockMethod=null;if(method!=='faceid')ls.set('atlas.lastPass',todayStr());
  const sn=await loadSnap();
  if(sn){await applySnapQ(sn);S.phase='app';lastHidden=0;S.syncing=true;draw();
    (async()=>{try{if(navigator.onLine===false)throw new TypeError('Failed to fetch');if(!ls.get('atlas.migrated')){await migratePlain();ls.set('atlas.migrated','1')}
        await syncDelta();S.offline=false;saveSnap();flushQueue();snapshotNetWorth();squadPull().catch(()=>{})}
      catch(e){if(isNetErr(e))S.offline=true;else console.warn(e)}
      finally{S.syncing=false;if(S.phase==='app')draw();if(S.phase==='app'){logEvent('sblocco',method);pushWake()}}})();return}
  try{
    if(navigator.onLine!==false&&!ls.get('atlas.migrated')){let n=0;try{S.auth.msg='Controllo i dati da proteggere…';draw();n=await migratePlain();ls.set('atlas.migrated','1')}catch(e){if(isNetErr(e))throw e;S.phase='error';S.auth.err='Migrazione non completata: '+(e.message||e)+' I tuoi dati non sono stati toccati: riprova.';S.auth.retry=true;draw();return}
      if(n)setTimeout(()=>toast('Dati cifrati: da ora sul server ci sono solo dati illeggibili'),400)}
    await loadAll();S.phase='app';lastHidden=0;if(!S.offline)logEvent('sblocco',method);pushWake()}
  catch(e){console.warn(e);S.phase='error';S.auth.err=isNetErr(e)?'Nessuna connessione e nessun dato salvato su questo dispositivo.':'Impossibile caricare i dati: '+(e.message||'errore');S.auth.retry=true}
  draw()}
/* ---------- registro di sicurezza (cifrato come il resto) ---------- */
const devName=()=>{const u=navigator.userAgent;const d=/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Mac/.test(u)?'Mac':/Windows/.test(u)?'Windows':'Dispositivo';return d+(matchMedia('(display-mode: standalone)').matches||navigator.standalone?' · app':' · browser')};
async function logEvent(t,d){try{if(!Vault.ready()||S.phase!=='app')return;const logs=itemsOf('log').sort((a,b)=>b.at.localeCompare(a.at));const old=logs.slice(59).map(x=>x.id);
  const rec={_k:'log',id:'log-'+Date.now().toString(36)+nid().slice(-3),t,d:d||'',dev:devName(),at:new Date().toISOString()};
  S.items.set(rec.id,rec);for(const id of old)S.items.delete(id);await writeRecs([rec],old);snapSoon()}catch(e){console.warn('log',e)}}
const LOGL={squadra:'Squadra AI',sblocco:'Sblocco',frase:'Frase cambiata',codice:'Nuovo codice di recupero',faceid_on:'Face ID attivato',faceid_off:'Face ID disattivato',backup:'Backup scaricato',ripristino:'Backup ripristinato',recupero:'Recupero con codice'};
/* ---------- Face ID (passkey con estensione PRF) ---------- */
const BIO='atlas.bio.v1';
const bioGet=()=>{try{const j=JSON.parse(localStorage.getItem(BIO)||'null');return j&&j.uid===S.uid?j:null}catch(e){return null}};
const bioPassDue=()=>{const l=ls.get('atlas.lastPass');return !l||l<addDays(todayStr(),-14)};
function prfOf(cred){const x=cred&&cred.getClientExtensionResults&&cred.getClientExtensionResults();const f=x&&x.prf&&x.prf.results&&x.prf.results.first;return f?new Uint8Array(f):null}
async function bioAssert(id,salt){const a=await navigator.credentials.get({publicKey:{challenge:Vault.rnd(32),rpId:location.hostname,allowCredentials:[{type:'public-key',id}],userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:salt}}}}});return prfOf(a)}
async function bioEnable(pass){const salt=Vault.rnd(32);
  try{await Vault.bioWrap(S.keys,pass,Vault.rnd(32))}catch(e){throw new Error('Frase non corretta.')}
  const cred=await navigator.credentials.create({publicKey:{rp:{name:'Atlas',id:location.hostname},user:{id:Vault.rnd(16),name:'Atlas · '+(S.email||''),displayName:'Atlas'},challenge:Vault.rnd(32),
    pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',userVerification:'required'},timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
  let prf=prfOf(cred);const ext=cred.getClientExtensionResults?cred.getClientExtensionResults():{};
  if(!prf&&ext.prf&&ext.prf.enabled===false)throw new Error('Questo dispositivo non supporta lo sblocco biometrico per le web app (serve iOS 18 o successivo).');
  if(!prf){S.bioPending={id:new Uint8Array(cred.rawId),salt,pass};return 'confirm'}
  await bioFinish(new Uint8Array(cred.rawId),salt,pass,prf);return 'ok'}
async function bioFinish(id,salt,pass,prf){const w=await Vault.bioWrap(S.keys,pass,prf);
  localStorage.setItem(BIO,JSON.stringify({uid:S.uid,id:Vault.b64(id),salt:Vault.b64(salt),w,at:todayStr()}));S.bioPending=null;logEvent('faceid_on')}
async function bioUnlock(){const b=bioGet();if(!b)return;const btn=document.getElementById('bioBtn');if(btn)btn.disabled=true;S.auth.err='';
  try{const prf=await bioAssert(Vault.unb64(b.id),Vault.unb64(b.salt));if(!prf)throw new Error('nessun segreto');await Vault.unlockWithPrf(b.w,prf);S.unlockMethod='faceid';await afterUnlock()}
  catch(e){console.warn(e);S.auth.err=e&&e.name==='NotAllowedError'?'Face ID annullato: riprova o usa la frase.':'Face ID non riuscito: usa la frase.';if(btn)btn.disabled=false;draw()}}
/* blocco e uscita: via i dati in chiaro dalla memoria e dalla pagina, compreso ciò che si mostra una volta sola.
   Al blocco restano le cose a metà (allenamento, esercizio, pagamenti ancora da registrare); all'uscita (all) spariscono anche quelle */
function wipePlain(all){closeSheet();const T=document.getElementById('toast'),B=document.getElementById('tact');T.classList.remove('open');document.getElementById('tmsg').textContent='';B.hidden=true;B.onclick=null;
  clearTimeout(snapT);Vault.lock();S.tx=new Map();S.items=new Map();S.settings=null;S.byM={};S.memo={};S.rowMap=null;S.newCode=null;S.liveSig=null;S.held=0;S.pushSig='';S.cmd=null;S.chiedi=false;S.chiesto='';if(S.ans?.cmd)S.ans=null;if(S.push)S.push={on:S.push.on};
  if(all)for(const k of ['ans','payQ','wk','duo','duoEnd','ana','les','teo','chk','mf','drill','prac','enroll','push'])S[k]=null}
function lockNow(msg){if(!Vault.ready()&&S.phase!=='app')return;wipePlain();S.phase='unlock';S.auth.err=msg||'';S.auth.mode='pass';draw();setTimeout(()=>document.getElementById('vpass')?.focus(),60)}
let lastHidden=0;
const lockMin=()=>{const v=Number(ls.get('lockMin'));return [0,1,5,15].includes(v)?v:5};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){lastHidden=Date.now();document.body.classList.add('cloak');if(S.phase==='app')saveSnap()}
  else document.body.classList.remove('cloak');
  if(document.visibilityState==='hidden')return;
  else if(S.phase==='app'&&lastHidden&&Date.now()-lastHidden>=lockMin()*60e3)lockNow()});
setInterval(()=>{if(S.phase!=='app'||document.visibilityState!=='visible')return;const last=Number(ls.get('lastActive'))||Date.now();if(Date.now()-last>Math.max(15,lockMin())*60e3)lockNow('Bloccata dopo 15 minuti senza attività.')},30000);
/* tutte le schermate prima dell'app: stesso paesaggio e stessa sfera della Home (148), nessun dato.
   cuore: cosa c'è nella sfera; bio: la sfera diventa il pulsante di Face ID */
const AI={lucchetto:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',volto:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1.5M15 9v1.5M12 9v4.5h-1M9.5 16a4 4 0 0 0 5 0"/>',chiave:'<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3M13.5 9.5l2 2"/>'};
const aIco=k=>`<svg class="jico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AI[k]}</svg>`;
function authPage({cuore,tit,sub='',corpo='',piede='',bio=false}){const c=`${anelloHtml(true)}<span class="jcuore">${cuore}</span>`;
  return `<div class="jar jauth" id="jar"><div class="jdentro auth"><div class="jmarca">Atlas</div>
  ${bio?`<button class="jsfera" id="bioBtn" data-auth="bio" data-vetro="sfera" aria-label="Sblocca con Face ID">${c}</button>`:`<div class="jsfera" data-vetro="sfera">${c}</div>`}
  <div class="jtit"><h1>${tit}</h1>${sub?`<p>${sub}</p>`:''}</div>${corpo?`<section class="jmod" data-vetro="26">${corpo}</section>`:''}${piede?`<div class="jpiede">${piede}</div>`:''}</div></div>`}
const aLnk=(k,t)=>`<button class="jdom" data-auth="${k}" data-vetro="22">${t}</button>`;
const puntiHtml=n=>`<i class="jpunti" id="jpunti">${Array.from({length:6},(_,i)=>`<u${i<n?' class="on"':''}></u>`).join('')}</i>`;
const codInput='<input id="code" class="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required aria-label="Codice a 6 cifre" placeholder="000000">';
document.addEventListener('input',e=>{if(e.target.id!=='code')return;const n=e.target.value.replace(/\D/g,'').length;document.querySelectorAll('#jpunti u').forEach((u,i)=>u.classList.toggle('on',i<n))});
function vaultView(){const a=S.auth,err=`<p class="err">${esc(a.err)}</p>`;
  if(S.phase==='vaultsetup')return authPage({cuore:aIco('chiave'),tit:'Proteggi i tuoi dati',sub:'Scegli una <b>frase segreta</b>: cifra tutto sul telefono prima di inviarlo.',
    corpo:`<ul class="steps"><li>Almeno 14 caratteri. Meglio 4-5 parole a caso: <i>gatto lampada ottobre fiume</i>.</li><li>Non è la password dell'account e <b>non si può recuperare</b>: scrivila su carta.</li><li>Ti verrà chiesta a ogni apertura dell'app.</li><li>Sul server resta solo testo illeggibile, per chiunque.</li></ul>
    <form id="fSetup"><label class="field">Frase segreta<input id="vpass" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>
    <label class="field">Ripeti la frase<input id="vpass2" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>
    <label class="check"><input type="checkbox" id="vpaper" required>L'ho scritta su carta, in un posto sicuro</label>
    ${err}<button class="btn pri full">Crea la cassaforte</button></form>`,piede:aLnk('logout','Esci')});
  if(S.phase==='vaultcode')return authPage({cuore:aIco('chiave'),tit:'Codice di recupero',sub:'Se dimentichi la frase, è l\'<b>unico</b> modo per rientrare.',
    corpo:`<p>Scrivilo su carta insieme alla frase. Non lo mostrerò più.</p><div class="secret big">${esc(S.newCode||'')}</div>
    <form id="fCode"><label class="check"><input type="checkbox" required>Ho scritto il codice su carta</label><button class="btn pri full">Continua</button></form>`});
  if(S.phase==='vaultrec')return authPage({cuore:aIco('chiave'),tit:'Usa il codice di recupero',sub:'Inserisci il codice di 24 caratteri e scegli una nuova frase segreta.',
    corpo:`<form id="fRec"><label class="field">Codice di recupero<input id="vcode" autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="XXXX-XXXX-XXXX-…"></label>
    <label class="field">Nuova frase segreta<input id="vpass" type="password" autocomplete="off" required></label><label class="field">Ripeti la frase<input id="vpass2" type="password" autocomplete="off" required></label>
    ${err}<button class="btn pri full">Imposta e sblocca</button></form>`,piede:aLnk('vunlock','Torna alla frase')});
  const b=bioGet(),due=b&&bioPassDue(),bio=!!b&&!due;
  return authPage({bio,cuore:bio?aIco('volto')+'<span>Tocca per sbloccare</span>':aIco('lucchetto'),tit:'Bentornato',
    sub:bio?'Tocca la sfera per usare Face ID, oppure scrivi la frase.':due?'Ogni 14 giorni ti chiedo la frase, così resta nella memoria. Poi torna Face ID.':'Inserisci la frase segreta per decifrare i dati su questo dispositivo.',
    corpo:`<form id="fUnlock"><label class="field">Frase segreta<input id="vpass" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>
    ${err}<button class="btn pri full">Sblocca</button></form>`,piede:aLnk('vrec','Ho perso la frase')+aLnk('logout',"Esci dall'account")})}
async function onVaultSubmit(id){const a=S.auth;a.err='';const btn=main.querySelector('form button');if(btn){btn.disabled=true;btn.textContent='Un attimo…'}
  try{
    if(id==='fUnlock'){const p=document.getElementById('vpass').value;
      try{await Vault.unlock(S.keys,p)}catch(e){S.fails=(S.fails||0)+1;if(S.fails>=5){await logout('local','Troppi tentativi: accedi di nuovo.');return}throw new Error('Frase non corretta.')}
      await afterUnlock();return}
    if(id==='fSetup'||id==='fRec'){const p=document.getElementById('vpass').value,p2=document.getElementById('vpass2').value;
      if(!Vault.passOk(p))throw new Error('Troppo debole: almeno 14 caratteri vari, meglio 4-5 parole a caso.');if(p.trim()!==p2.trim())throw new Error('Le due frasi non coincidono.');
      if(id==='fSetup'){const {keys,code}=await Vault.create(p);const {error}=await sb.from('vault_keys').insert({user_id:S.uid,...keys});
        if(error){Vault.lock();if(error.code==='23505'){S.keys=await fetchKeys();S.phase='unlock';throw new Error('La cassaforte esiste già (creata da un altro dispositivo): usa quella frase.')}throw error}
        S.keys=keys;storeKeys(keys);S.newCode=code;S.phase='vaultcode';draw();return}
      const code=document.getElementById('vcode').value;let nk;try{nk=await Vault.rewrap(S.keys,'code',code,p)}catch(e){throw new Error('Codice di recupero non corretto.')}
      const {error}=await sb.from('vault_keys').update({salt:nk.salt,iter:nk.iter,wrapped:nk.wrapped,updated_at:new Date().toISOString()}).eq('user_id',S.uid);if(error)throw error;
      S.keys=nk;storeKeys(nk);await Vault.unlock(nk,p);S.unlockMethod='codice di recupero';await afterUnlock();setTimeout(()=>logEvent('recupero'),1500);return}
    if(id==='fCode'){S.newCode=null;await afterUnlock();return}
  }catch(e){a.err=e.message||String(e)}
  draw()}
function authView(){const a=S.auth,err=`<p class="err">${esc(a.err)}</p>`;if(['vaultsetup','vaultcode','unlock','vaultrec'].includes(S.phase))return vaultView();
  if(S.phase==='boot'||S.phase==='loading')return authPage({cuore:'<em class="jatt">Un attimo</em>',tit:S.phase==='loading'?esc(a.msg||'Carico i tuoi dati…'):'Avvio…'});
  if(S.phase==='error')return authPage({cuore:aIco('lucchetto'),tit:'Qualcosa non va',sub:esc(a.err),corpo:a.retry?'<button class="btn pri full" data-auth="retry">Riprova</button>':'',piede:aLnk('logout','Esci')});
  if(S.phase==='recovery')return authPage({cuore:aIco('chiave'),tit:'Nuova password',sub:'Scegli una password di almeno 12 caratteri.',
    corpo:`<form id="fRecover"><label class="field">Nuova password<input id="pw" type="password" autocomplete="new-password" minlength="12" required></label>${err}<button class="btn pri full">Salva password</button></form>`});
  if(S.phase==='mfa')return authPage({cuore:`<small>Codice</small>${puntiHtml(0)}<span>6 cifre</span>`,tit:'Codice di verifica',sub:"Apri l'app di autenticazione e inserisci il codice a 6 cifre.",
    corpo:`<form id="fMfa">${codInput}${err}<button class="btn pri full">Verifica</button></form>`,piede:aLnk('logout','Esci e usa un altro account')});
  if(S.phase==='enroll'){const e=S.enroll;return authPage({cuore:`<small>Codice</small>${puntiHtml(0)}<span>6 cifre</span>`,tit:'Attiva il secondo fattore',
    corpo:`<ol class="steps"><li>Installa un'app di autenticazione (Google Authenticator, Microsoft Authenticator, 1Password…).</li><li>Aggiungi un account scansionando il codice QR, oppure copia la chiave.</li><li>Inserisci qui il codice a 6 cifre che compare.</li></ol>
    ${e?`<img class="qr" src="${esc(e.qr)}" alt="Codice QR per l'app di autenticazione"><p>Chiave manuale:</p><div class="secret">${esc(e.secret)}</div>
    <div class="btns"><button class="btn sm" data-auth="copysecret">Copia chiave</button><a class="btn sm" href="${esc(e.uri)}">Apri nell'app</a></div>
    <form id="fEnroll">${codInput}${err}<button class="btn pri full">Attiva e accedi</button></form>`:'<p>Preparo il codice…</p>'}`,piede:aLnk('logout','Esci')})}
  const reg=a.mode==='signup',fg=a.mode==='forgot';
  return authPage({cuore:aIco('lucchetto'),tit:reg?'Crea il tuo account':fg?'Recupera la password':'Bentornato',
   sub:reg?'Un solo account: dopo la creazione le registrazioni si chiudono. Servirà anche un codice dal telefono.':fg?'Ti mandiamo un link per scegliere una nuova password.':'Accedi con email, password e codice dal telefono.',
   corpo:`<form id="fLogin"><label class="field">Email<input id="em" type="email" autocomplete="username" required value="${esc(a.email||'')}"></label>
   ${fg?'':`<label class="field">Password<input id="pw" type="password" autocomplete="${reg?'new-password':'current-password'}" ${reg?'minlength="12"':''} required></label>`}
   ${a.msg?`<p class="ok">${esc(a.msg)}</p>`:''}${err}
   <button class="btn pri full">${reg?'Crea account':fg?'Invia il link':'Accedi'}</button></form>`,
   piede:a.mode==='login'?aLnk('forgot','Password dimenticata?')+aLnk('signup',"Primo accesso? Crea l'account"):aLnk('login',"Torna all'accesso")})}
const redirect=()=>location.origin+location.pathname;
async function onAuthSubmit(id){const a=S.auth;a.err='';a.msg='';const btn=main.querySelector('form button');if(btn)btn.disabled=true;
  try{
  if(id==='fLogin'){const email=document.getElementById('em').value.trim();a.email=email;
    if(a.mode==='forgot'){const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:redirect()});if(error)throw error;a.msg='Se l\'email è corretta, riceverai un link a breve.'}
    else if(a.mode==='signup'){const pw=document.getElementById('pw').value;if(pw.length<12)throw new Error('La password deve avere almeno 12 caratteri.');
      const {data,error}=await sb.auth.signUp({email,password:pw,options:{emailRedirectTo:redirect()}});if(error)throw error;
      if(data.session){await route();return}a.mode='login';a.msg='Ti ho inviato una email di conferma: aprila, poi torna qui e accedi.'}
    else{const pw=document.getElementById('pw').value;const {error}=await sb.auth.signInWithPassword({email,password:pw});if(error)throw error;touch();await route();return}}
  else if(id==='fMfa'||id==='fEnroll'){const code=document.getElementById('code').value.replace(/\D/g,'');
    if(code.length!==6)throw new Error('Il codice ha 6 cifre.');
    let ids;if(id==='fEnroll')ids=[S.enroll.id];else{const {data}=await sb.auth.mfa.listFactors();ids=(data?.totp||[]).filter(f=>f.status==='verified').map(f=>f.id)}
    if(!ids.length)throw new Error('Nessun dispositivo configurato.');
    /* con più dispositivi 2FA il codice può appartenere a uno qualsiasi: li provo tutti */
    let last=null;for(const factorId of ids){const {error}=await sb.auth.mfa.challengeAndVerify({factorId,code});if(!error){S.enroll=null;await route();return}last=error;if(/rate limit|too many/i.test(error.message||''))break}
    throw last}
  else if(id==='fRecover'){const pw=document.getElementById('pw').value;if(pw.length<12)throw new Error('Almeno 12 caratteri.');const {error}=await sb.auth.updateUser({password:pw});if(error)throw error;S.recovery=false;toast('Password aggiornata');S.phase='boot';await route();return}
  }catch(e){a.err=authErr(e)}
  draw()}
function authErr(e){const m=(e&&e.message)||'';
  if(/Invalid login/i.test(m))return 'Email o password non corretti.';
  if(/Email not confirmed/i.test(m))return 'Conferma prima l\'email dal link che ti è arrivato.';
  if(/Registrazioni chiuse|Database error saving new user/i.test(m))return 'Registrazioni chiuse: esiste già un account.';
  if(/Invalid TOTP|invalid.*code|expired/i.test(m))return 'Codice non valido o scaduto: riprova con quello nuovo.';
  if(/rate limit|too many/i.test(m))return 'Troppi tentativi: attendi qualche minuto.';
  return m||'Errore imprevisto.'}

