/* ===================== AVVISI AD APP CHIUSA (prova) =====================
   Il telefono scrive l'avviso, lo cifra per se stesso (RFC 8291) e firma il permesso di spedirlo (VAPID).
   La funzione «avvisi» su Supabase lo consegna ad Apple e basta: non ha chiavi, non può leggerlo né scriverne altri.
   La firma si può preparare in anticipo: Apple guarda solo che scada entro un giorno dal momento della spedizione. */
const b64u=u=>Vault.b64(u).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');return Vault.unb64(s+'==='.slice((s.length+3)%4))};
const joinU8=(...l)=>{const o=new Uint8Array(l.reduce((n,x)=>n+x.length,0));let i=0;for(const x of l){o.set(x,i);i+=x.length}return o};
async function hkdf(ikm,salt,info,n){const k=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,n*8))}
/* ua, auth: chiave e segreto dell'iscrizione. Il testo è allungato a `size` byte, così la lunghezza non dice nulla. fix serve solo ai test */
async function pushSeal(text,ua,auth,size=512,fix){const pt=te8(text),EC={name:'ECDH',namedCurve:'P-256'};if(pt.length>3000)throw new Error('avviso troppo lungo');
  const kp=fix?fix.kp:await crypto.subtle.generateKey(EC,true,['deriveBits']),salt=fix?fix.salt:crypto.getRandomValues(new Uint8Array(16)),as=new Uint8Array(await crypto.subtle.exportKey('raw',kp.publicKey));
  const secret=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:await crypto.subtle.importKey('raw',ua,EC,false,[])},kp.privateKey,256));
  const ikm=await hkdf(secret,auth,joinU8(te8('WebPush: info\0'),ua,as),32),cek=await hkdf(ikm,salt,te8('Content-Encoding: aes128gcm\0'),16),iv=await hkdf(ikm,salt,te8('Content-Encoding: nonce\0'),12);
  const key=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']),pad=new Uint8Array(Math.max(0,size-pt.length));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,joinU8(pt,new Uint8Array([2]),pad)));
  return joinU8(salt,new Uint8Array([0,0,16,0,as.length]),as,ct)}
/* firma valida per spedire intorno a `at` (millisecondi) */
async function pushAuth(endpoint,at,k){const priv=await crypto.subtle.importKey('jwk',k.priv,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const part=o=>b64u(te8(JSON.stringify(o))),txt=part({typ:'JWT',alg:'ES256'})+'.'+part({aud:new URL(endpoint).origin,exp:Math.floor(at/1000)+12*3600,sub:location.origin+location.pathname});
  return `vapid t=${txt}.${b64u(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},priv,te8(txt)))}, k=${k.pub}`}
const pushMsg=(title,body)=>JSON.stringify({web_push:8030,notification:{title,body,lang:'it',navigate:location.origin+location.pathname+'#home'}});
const pushKeys=()=>itemsOf('pushkeys')[0]||null;
const pushOk=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
async function pushSub(){const r=pushOk()&&await navigator.serviceWorker.getRegistration();return r?r.pushManager.getSubscription():null}
/* un'iscrizione vale solo con la chiave con cui è nata */
const pushMine=(s,k)=>!!(s&&k&&s.options&&s.options.applicationServerKey&&b64u(s.options.applicationServerKey)===k.pub);
async function pushCheck(){let on=false;try{on=pushMine(await pushSub(),pushKeys())}catch(e){console.warn('avvisi',e)}if(!S.push||S.push.on!==on){S.push={...S.push,on};if(S.view==='xprom')draw()}}
const pushSay=(msg,bad)=>{S.push={...S.push,msg,bad:!!bad,busy:false};if(S.view==='xprom')draw()};
async function pushOn(){if(!pushOk()||S.push?.busy)return;
  try{if(await Notification.requestPermission()!=='granted'){draw();return} /* la richiesta deve partire subito dal tocco */
    S.push={...S.push,busy:true,msg:''};draw();let k=pushKeys();
    if(!k){const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']);
      k={_k:'pushkeys',id:'pushkeys',priv:await crypto.subtle.exportKey('jwk',kp.privateKey),pub:b64u(await crypto.subtle.exportKey('raw',kp.publicKey))};
      if(!(await saveItems([k]))){pushSay('Non sono riuscito a salvare la chiave: riprova.',true);return}}
    const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('chiudi e riapri Atlas, poi riprova')),8000))]);
    let s=await reg.pushManager.getSubscription();if(s&&!pushMine(s,k)){await s.unsubscribe();s=null}
    if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:unb64u(k.pub)});
    S.push={on:true};pushSay('Attivi su questo telefono. Ora manda la prova.')}
  catch(e){console.warn('avvisi',e);pushSay('Attivazione non riuscita: '+(e.message||'errore')+'.',true)}}
async function pushOff(){try{const s=await pushSub();if(s)await s.unsubscribe();S.push={on:false};pushSay('Avvisi disattivati su questo telefono.')}catch(e){pushSay('Non riuscito: '+(e.message||'errore')+'.',true)}}
/* due avvisi: uno subito, che dice se la catena funziona, e uno dopo 30 secondi, da ricevere con Atlas chiuso */
async function pushTest(){if(S.push?.busy)return;S.push={...S.push,busy:true,msg:''};draw();
  try{const k=pushKeys(),s=await pushSub();if(!pushMine(s,k)){S.push={on:false};pushSay('L\'iscrizione è scaduta: attiva di nuovo gli avvisi.',true);return}
    const j=s.toJSON(),ua=unb64u(j.keys.p256dh),au=unb64u(j.keys.auth),auth=await pushAuth(s.endpoint,Date.now(),k);
    const mk=async(after,t,b)=>({after,auth,body:Vault.b64(await pushSeal(pushMsg(t,b),ua,au))});
    const items=[await mk(0,'Primo avviso arrivato','Ora chiudi Atlas: il secondo arriva tra 30 secondi.'),await mk(30,'Avviso ad app chiusa','Funziona: Atlas può avvisarti anche quando è chiuso.')];
    const {data:{session}}=await sb.auth.getSession();if(!session){pushSay('Accesso scaduto: blocca e riapri Atlas.',true);return}
    let r;try{r=await fetch(window.BUDGET_CONFIG.url+'/functions/v1/avvisi',{method:'POST',headers:{'Content-Type':'application/json',apikey:window.BUDGET_CONFIG.key,Authorization:'Bearer '+session.access_token},body:JSON.stringify({endpoint:s.endpoint,items})})}
    catch(e){pushSay(navigator.onLine===false?'Sei senza connessione.':'Non raggiungo la funzione «avvisi»: controlla che su Supabase esista con questo nome.',true);return}
    const d=await r.json().catch(()=>({}));
    if(r.status===404)pushSay('Su Supabase manca ancora la funzione «avvisi».',true);
    else if(!r.ok)pushSay(`La funzione ha risposto ${r.status}${d.errore?': '+d.errore:''}.`,true);
    else if(d.stato!==201)pushSay(`Apple ha rifiutato l'avviso: ${d.stato}${d.motivo?' '+d.motivo:''}.`,true);
    else pushSay('Apple ha accettato il primo avviso. Chiudi Atlas adesso: il secondo arriva tra 30 secondi.')}
  catch(e){console.warn('avvisi',e);pushSay('Prova non riuscita: '+(e.message||'errore')+'.',true)}}
function pushPanel(){const P=S.push||{},ok=pushOk(),perm=ok?Notification.permission:'';if(ok&&P.on===undefined)pushCheck();
  const on=P.on&&perm==='granted',msg=P.msg?`<p class="note pmsg${P.bad?' bad':''}" role="status">${esc(P.msg)}</p>`:'';
  const b=(act,l,c)=>`<button class="btn${c||''}" data-act="${act}"${P.busy?' disabled':''}>${l}</button>`;
  return `<section class="panel"><h2>Avvisi di Atlas <small>in prova</small></h2>`+(
   !ok?'<p class="note" style="margin:0">Qui non sono disponibili. Apri Atlas dall\'icona nella schermata Home dell\'iPhone, non da Safari.</p>'
   :perm==='denied'?'<p class="note" style="margin:0">Sono bloccati dall\'iPhone. Apri <b>Impostazioni, Notifiche, Atlas</b> e attiva «Consenti notifiche», poi riapri Atlas.</p>'
   :`<p class="note" style="margin:0 0 12px">${on?'La prova manda due avvisi: uno subito e uno dopo 30 secondi, da ricevere con Atlas chiuso.':'Arrivano anche ad app chiusa. Il testo parte già cifrato dal telefono: il server lo spedisce senza poterlo leggere.'}</p><div class="btns">${on?b('pushtest',P.busy?'Invio…':'Manda la prova',' pri')+b('pushoff','Disattiva'):b('pushon',P.busy?'Attivo…':'Attiva gli avvisi',' pri')}</div>${msg}`)+'</section>'}
