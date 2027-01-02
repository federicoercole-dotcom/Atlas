/* ================= blocco automatico ================= */
function lockH(){const v=Number(ls.get('lockH'));return [1,8,24,168].includes(v)?v:24}
function touch(){ls.set('lastActive',String(Date.now()))}
async function logout(scope,msg){try{await sb.auth.signOut({scope})}catch(e){}wipePlain(true);S.keys=undefined;clearSnap();S.phase='login';S.auth.err=msg||'';S.auth.msg='';draw()}
async function idleCheck(){const last=Number(ls.get('lastActive'))||0;
  if(last&&Date.now()-last>lockH()*3600e3){const {data:{session}}=await sb.auth.getSession();if(session){await logout('local','Sessione chiusa per inattività: accedi di nuovo.');return true}}
  touch();return false}
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(S.phase==='app')touch()},{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&S.phase==='app')touch()});

/* ================= aggiornamenti ================= */
const APP_V='2027.01.02-3';
async function fetchV(){const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('http '+r.status);return (await r.json()).v}
function showUpd(){let el=document.getElementById('upd');if(!S.newV){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='upd';el.className='upd';el.setAttribute('role','status');document.body.appendChild(el)}
  el.innerHTML='<span>Nuova versione di Atlas</span><button type="button" id="updgo">Aggiorna</button>';document.getElementById('updgo').onclick=doUpdate}
async function checkUpdate(){try{const v=await fetchV();if(v&&v!==APP_V){S.newV=v;showUpd()}return v}catch(e){return null}}
async function doUpdate(){const b=document.getElementById('updgo');if(b){b.disabled=true;b.textContent='Aggiorno…'}
  try{const r=await navigator.serviceWorker?.getRegistration();if(r){await r.update();if(r.waiting)r.waiting.postMessage('skip')}}catch(e){}
  setTimeout(()=>location.replace(location.pathname+'?u='+Date.now()+location.hash),500)}
async function manualUpdate(){toast('Controllo…');const v=await checkUpdate();if(v===null){toast('Nessuna connessione: riprova');return}if(v===APP_V){toast('Hai già l\'ultima versione ('+APP_V+')');return}doUpdate()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdate()});
setTimeout(checkUpdate,2500);setInterval(checkUpdate,30*60e3);

/* ================= avvio ================= */
if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{}); /* a ogni apertura si cerca subito la versione nuova */
  navigator.serviceWorker.getRegistrations?.().then(rs=>{const here=new URL('./',location.href).href;for(const r of rs)if(r.scope!==here)r.unregister()}).catch(()=>{})}
if(sb){sb.auth.onAuthStateChange((ev)=>{
  if(ev==='PASSWORD_RECOVERY'){S.recovery=true;touch();S.phase='boot';route()}
  else if(ev==='SIGNED_OUT'){wipePlain(true);S.keys=undefined;clearSnap();S.phase='login';draw()}});}
