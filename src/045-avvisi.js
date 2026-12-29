/* ===================== AVVISI AD APP CHIUSA =====================
   Il telefono scrive l'avviso, lo cifra per se stesso (RFC 8291) e firma il permesso di spedirlo (VAPID).
   Gli avvisi dei prossimi giorni aspettano su Supabase in buste chiuse (04-avvisi.sql); all'ora giusta la funzione «avvisi»
   li consegna ad Apple e basta: non ha chiavi, non può leggerli né scriverne altri.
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
/* un solo dispositivo riceve gli avvisi (k.sub), ma li prepara qualunque Atlas aperto: un impegno scritto sul computer avvisa il telefono.
   k.sub: undefined = mai scelto, null = spento */
const pushDev=()=>{let d=ls.get('pushdev');if(!d)ls.set('pushdev',d=nid());return d};
const pushTarget=s=>{const j=s.toJSON();return {endpoint:s.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,dev:pushDev(),name:devName().split(' ')[0]}};
const pushSaveK=o=>saveItems([{...pushKeys(),...o}]);
async function pushCheck(){let on=false;const k=pushKeys();
  try{const s=await pushSub(),mine=pushMine(s,k);if(k&&mine&&(k.sub===undefined||k.sub&&k.sub.dev===pushDev()&&k.sub.endpoint!==s.endpoint))await pushSaveK({sub:pushTarget(s)});
    on=mine&&pushKeys()?.sub?.endpoint===s.endpoint}catch(e){console.warn('avvisi',e)}
  if(!S.push||S.push.on!==on){S.push={...S.push,on};if(S.view==='xprom')draw()}}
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
    if(!/^https:\/\/[a-z0-9.-]+\.push\.apple\.com\//.test(s.endpoint)){await s.unsubscribe();pushSay('Gli avvisi funzionano solo sui dispositivi Apple, con Safari o con Atlas nella schermata Home.',true);return}
    if(!(await pushSaveK({sub:pushTarget(s)}))){pushSay('Non sono riuscito a salvare: riprova.',true);return}
    S.push={on:true};pushSay('Attivi su questo dispositivo. Ora manda la prova.');pushPlan(true)}
  catch(e){console.warn('avvisi',e);pushSay('Attivazione non riuscita: '+(e.message||'errore')+'.',true)}}
async function pushClear(){const {error}=await sb.rpc('avvisi_programma',{p:[]});if(error&&!pushNoSql(error))throw error}
async function pushOff(){try{if(S.offline||navigator.onLine===false){pushSay('Serve la connessione per disattivarli.',true);return}
  await pushClear();if(!(await pushSaveK({sub:null}))){pushSay('Non riuscito: riprova.',true);return}const s=await pushSub();if(s)await s.unsubscribe();S.push={on:false};pushSay('Avvisi disattivati.')}catch(e){pushSay('Non riuscito: '+(e.message||'errore')+'.',true)}}
/* uscita voluta dall'account sul dispositivo che riceve: gli avvisi preparati si cancellano. L'uscita automatica per inattività non li tocca */
async function pushQuit(){if(S.push?.on)try{await Promise.race([pushClear(),new Promise(ok=>setTimeout(ok,3000))])}catch(e){console.warn('avvisi',e)}}

/* ---------- avvisi veri: quali e quando ----------
   Si preparano 14 giorni alla volta e si rifanno a ogni modifica: finché Atlas resta chiuso, i dati non cambiano e gli avvisi restano giusti. */
const PUSH_DAYS=14,PUSH_MAX=60;
const pushPref=()=>({ev:true,am:'08:00',pm:'20:30',names:false,...(pushKeys()?.pref||{})});
const atMs=(d,hm)=>new Date(d+'T'+hm+':00').getTime();
/* ciò che scade: solo il nome, mai l'importo */
function pushDues(){const out=[];for(const x of S.settings.deadlines||[])out.push({d:x.date,n:x.name});for(const b of billsOpen())out.push({d:b.due,n:billName(b)});
  for(const m of itemsOf('maint'))if(m.last&&!maintTask(m.id))out.push({d:maintNext(m),n:m.name});return out}
/* il server tiene solo gli avvisi ancora futuri per il suo orologio: quelli dell'ultimo minuto si rimandano, così rifare la coda all'ultimo istante non ne perde */
function pushList(now=Date.now()){const P=pushPref(),t=todayStr(),out=[],dues=pushDues(),ot=openTasks(),sm=calRec().m||{};
  /* un impegno già passato al calendario dell'iPhone suona da lì: niente doppione */
  const inCal=new Set(calEntries().filter(e=>e.kind==='ev'&&sm[e.uid]===e.sig).map(e=>e.uid));
  const names=l=>P.names&&l.length?': '+l.slice(0,3).map(x=>cut(x,40)).join(', ')+(l.length>3?'…':''):'';
  const add=(at,ttl,title,body)=>{if(at>now-6e4)out.push({at,ttl,t:cut(title,70),b:cut(body,230)})};
  for(let i=0;i<=PUSH_DAYS+1;i++){const d=addDays(t,i),ev=dayEvents(d);
    if(P.ev)for(const e of ev){if(!e.time||e.alert==='no'||inCal.has('ev-'+e.id))continue;const t0=atMs(d,e.time),born=e.upd||e.created||0;let lead=Number(e.alert)||30;
      /* scritto quando il suo avviso era già passato: si ripiega sul primo momento utile, invece di tacere */
      if(born>=t0-lead*6e4)lead=[30,10,0].find(m=>m<lead&&t0-m*6e4>born+6e4)??lead;
      const at=t0-lead*6e4;if(at>=now+PUSH_DAYS*864e5)continue;
      const w=lead>=1440?'Domani':lead===60?'Tra un\'ora':lead?`Tra ${lead} minuti`:'Adesso';
      add(at,Math.max(10,Math.min(lead,60))*60,P.names?e.title:w+' hai un impegno',P.names?`${w}, alle ${e.time}${e.place?' · '+e.place:''}`:`Alle ${e.time}. Apri Atlas per vedere quale.`)}
    if(i>=PUSH_DAYS)continue;
    if(P.am){const tk=ot.filter(x=>x.due===d),late=ot.filter(x=>x.due&&x.due<d),td=dues.filter(x=>x.d===d),so=dues.filter(x=>x.d===addDays(d,3)),l=[];
      if(ev.length)l.push(plur(ev.length,'1 impegno',ev.length+' impegni')+names(ev.map(e=>(e.time?e.time+' ':'')+e.title)));
      if(tk.length)l.push(plur(tk.length,'1 attività',tk.length+' attività')+names(tk.map(x=>x.title)));
      if(td.length)l.push(plur(td.length,'1 scadenza oggi',td.length+' scadenze oggi')+names(td.map(x=>x.n)));
      if(so.length)l.push(plur(so.length,'1 scadenza tra 3 giorni',so.length+' scadenze tra 3 giorni')+names(so.map(x=>x.n)));
      /* un'attività in ritardo si ricorda il giorno dopo, poi solo insieme ad altro: non ogni mattina */
      if(late.length&&(l.length||late.some(x=>x.due===addDays(d,-1))))l.push(plur(late.length,'1 attività in ritardo',late.length+' attività in ritardo'));
      const wt=waitsOpen().filter(x=>x.due===addDays(d,-1));if(wt.length)l.push(plur(wt.length,'1 cosa che aspetti non è arrivata',wt.length+' cose che aspetti non sono arrivate')+names(wt.map(x=>x.title)));
      if(l.length)add(atMs(d,P.am),14400,'La tua giornata',l.join(P.names?'\n':', ')+(P.names?'':'.'))}
    if(P.pm){const tm=addDays(d,1),e2=dayEvents(tm),td=dues.filter(x=>x.d===tm),op=ot.filter(x=>x.due===d),f=e2.find(e=>e.time),l=[];
      if(e2.length)l.push(`Domani ${plur(e2.length,'1 impegno',e2.length+' impegni')}${f?(e2.length>1?', il primo':'')+' alle '+f.time:''}${names(e2.map(e=>e.title))}.`);
      if(td.length)l.push(`${plur(td.length,'1 scadenza','Ci sono '+td.length+' scadenze')} domani${names(td.map(x=>x.n))}.`);
      if(op.length)l.push(plur(op.length,'1 attività di oggi è ancora aperta',op.length+' attività di oggi sono ancora aperte')+names(op.map(x=>x.title))+'.');
      if(l.length)add(atMs(d,P.pm),10800,'Prepara domani',l.join(P.names?'\n':' '))}}
  out.sort((a,b)=>a.at-b.at);const cutOff=out.length>PUSH_MAX,l=out.slice(0,PUSH_MAX);
  /* l'ultimo avviso dice che sono finiti: meglio saperlo che credere di essere coperti */
  if(P.ev||P.am||P.pm)l.push({at:cutOff?l[l.length-1].at+6e4:atMs(addDays(t,PUSH_DAYS),P.am||P.pm||'09:00'),ttl:14400,t:'Apri Atlas',b:'Gli avvisi preparati finiscono qui: aprilo e preparo i prossimi.',end:true});
  return l}
const pushNoSql=e=>e&&(e.code==='PGRST202'||e.code==='42883'||e.code==='PGRST205'||e.code==='42P01');
/* dopo lo sblocco e al ritorno nell'app: chi riceve, che cosa manca, com'è andata */
function pushWake(){S.pushSig='';if(S.push)S.push.last=undefined;if(pushKeys())pushCheck().then(pushSoon)}
let pushT=0,pushRun=null,pushAgain=false;
function pushSoon(){if(!pushKeys()?.sub)return;clearTimeout(pushT);pushT=setTimeout(()=>pushPlan(),1500)}
/* prepara, cifra e manda al server gli avvisi futuri, al posto di quelli di prima. Uno alla volta; se intanto cambia qualcosa, si rifà */
function pushPlan(force){clearTimeout(pushT);pushT=0;if(force)S.pushSig='';if(pushRun){pushAgain=true;return pushRun}
  pushRun=pushPlan_().catch(e=>{console.warn('avvisi',e);pushState({err:isNetErr(e)?'Senza connessione: li aggiorno appena torna.':'Non sono riuscito ad aggiornarli: '+(e.message||'errore')+'.'})}).finally(()=>{pushRun=null;if(pushAgain){pushAgain=false;pushSoon()}});return pushRun}
const pushState=o=>{S.push={...S.push,...o};if(S.view==='xprom'&&!main.contains(document.activeElement))draw()};
async function pushPlan_(){const k=pushKeys(),T=k&&k.sub;if(!T||S.phase!=='app'||S.syncing||S.offline||navigator.onLine===false)return;
  const L=pushList(),sig=JSON.stringify([T.endpoint,L]);if(sig===S.pushSig)return;
  const ua=unb64u(T.p256dh),au=unb64u(T.auth),p=[];
  for(const x of L)p.push({at:new Date(x.at).toISOString(),ttl:x.ttl,endpoint:T.endpoint,auth:await pushAuth(T.endpoint,x.at,k),body:Vault.b64(await pushSeal(pushMsg(x.t,x.b),ua,au,1100))});
  const {error}=await sb.rpc('avvisi_programma',{p});
  if(error){if(!pushNoSql(error))throw error;pushState({err:'Su Supabase manca ancora lo script 04-avvisi.sql.'});return}
  S.pushSig=sig;pushState({err:'',list:L.filter(x=>!x.end)})}
/* com'è andato l'ultimo avviso: Apple l'ha preso, l'ha rifiutato o non è mai partito */
async function pushLast(){S.push={...S.push,last:S.push?.last||null,lastAt:Date.now()};try{const {data,error}=await sb.from('avvisi_coda').select('at,stato,motivo').lt('at',new Date(Date.now()-18e4).toISOString()).order('at',{ascending:false}).limit(1);
  if(!error&&data&&data[0])pushState({last:data[0]})}catch(e){console.warn('avvisi',e)}}
const pushWhen=ms=>{const d=new Date(ms),n=daysTo(d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()));return (n===0?'oggi':n===1?'domani':n===-1?'ieri':d.toLocaleDateString('it-IT',{weekday:'long',day:'numeric'}))+' alle '+pad(d.getHours())+':'+pad(d.getMinutes())};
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
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&pushT)pushPlan()});
window.addEventListener('online',()=>pushSoon());
async function pushSet(k,v){const p={...pushPref(),[k]:v};if(JSON.stringify(p)===JSON.stringify(pushPref()))return;await pushSaveK({pref:p})}
function pushPanel(){const P=S.push||{},ok=pushOk(),perm=ok?Notification.permission:'',k=pushKeys(),T=k&&k.sub;if(P.on===undefined&&ok)pushCheck();if(T&&(P.last===undefined||Date.now()-(P.lastAt||0)>6e4))pushLast();
  const on=!!T&&P.on&&perm==='granted',away=!!T&&!P.on&&T.dev!==pushDev(),msg=P.msg?`<p class="note pmsg pout${P.bad?' bad':''}" role="status">${esc(P.msg)}</p>`:'';
  const b=(act,l,c)=>`<button class="btn${c||''}" data-act="${act}"${P.busy?' disabled':''}>${l}</button>`,head=s=>`<section class="panel"><h2>Avvisi di Atlas <small>${s}</small></h2>`;
  if(!on&&!away)return head('spenti')+(
   !ok?'<p class="note" style="margin:0">Qui non sono disponibili. Apri Atlas dall\'icona nella schermata Home dell\'iPhone, non da Safari.</p>'
   :perm==='denied'?'<p class="note" style="margin:0">Sono bloccati dall\'iPhone. Apri <b>Impostazioni, Notifiche, Atlas</b> e attiva «Consenti notifiche», poi riapri Atlas.</p>'
   :`<p class="note" style="margin:0 0 12px">Arrivano anche ad app chiusa. Il testo parte già cifrato dal telefono: il server lo spedisce senza poterlo leggere.</p><div class="btns">${b('pushon',P.busy?'Attivo…':'Attiva gli avvisi',' pri')}</div>`)+msg+'</section>';
  const R=pushPref(),l=(P.list||[]).filter(x=>x.at>Date.now()),chk=(n,v,t,s)=>`<label class="check"><input type="checkbox" data-push="${n}"${v?' checked':''}><span>${t}<small>${s}</small></span></label>`;
  const day=(n,v,d,t,s)=>chk(n,v,t,s)+(v?`<input type="time" class="ptime" data-push="${n}" value="${esc(v)}" aria-label="Orario: ${t}">`:'');
  const L=P.last,bad=P.err||(L&&L.stato!==201?(L.stato?`L'ultimo avviso è stato rifiutato da Apple (${L.stato}${L.motivo?' '+L.motivo:''}).${L.stato===410||L.stato===404?' Disattiva e riattiva gli avvisi.':''}`:`L'avviso di ${pushWhen(Date.parse(L.at))} non è partito: controlla la funzione «avvisi» su Supabase.`):'');
  return head(away?'attivi su '+esc(T.name||'un altro dispositivo'):'attivi')+`<div class="pset">
   <div class="pr">${chk('ev',R.ev,'Prima di ogni impegno','30 minuti prima, o quanto hai scelto nell\'impegno')}</div>
   <div class="pr">${day('am',R.am,'08:00','La mattina','Impegni, attività e scadenze del giorno')}</div>
   <div class="pr">${day('pm',R.pm,'20:30','La sera','Domani, e ciò che oggi è rimasto aperto')}</div>
   <div class="pr">${chk('names',R.names,'Mostra i nomi','Spento, l\'avviso dice solo quanti e a che ora')}</div></div>
   ${bad?`<p class="note pmsg pnext bad" role="status">${esc(bad)}</p>`:P.list?`<p class="note pmsg pnext">${l.length?`Prossimo: <b>${esc(pushWhen(l[0].at))}</b>. ${l.length} ${plur(l.length,'preparato','preparati')} per ${PUSH_DAYS} giorni.`:`Niente da ricordarti nei prossimi ${PUSH_DAYS} giorni.`}</p>`:''}
   <div class="btns" style="margin-top:12px">${on?b('pushtest',P.busy?'Invio…':'Manda la prova'):ok&&perm!=='denied'?b('pushon','Ricevili qui'):''}${b('pushoff','Disattiva')}</div>${msg}
   <p class="note" style="margin-bottom:0">Un impegno già aggiunto al calendario dell'iPhone suona da lì, non due volte.</p></section>`}
