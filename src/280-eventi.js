/* ================= eventi ================= */
/* conti, ricorrenti e categorie stanno in Altro ma servono a Finanze: aperti da lì, «indietro» riporta lì */
Object.setPrototypeOf(V,null); /* #toString o #constructor nell'indirizzo non sono schede */
const FIN_SET=['xconti','xric','xcat'];
const secShow=k=>{const el=main.querySelector(`[data-fold="${k}"]`);if(el)window.scrollTo(0,Math.max(0,el.getBoundingClientRect().top+scrollY-80))};
/* entrando in Agenda (o uscendone) si riparte da oggi, salvo che si chieda un giorno preciso */
const agReset=(from,to,day)=>{if((from==='ag')!==(to==='ag')){S.agDay=day||null;S.agYm=null}};
function go(view,opt){if(view==='budget')view='piano';if(!V[view])return;if(portalBusy)return;const sec=opt&&opt.sec;if(sec)ls.set('fold.'+sec,'1');
  if(view===S.view){if(sec){draw();secShow(sec)}else{window.scrollTo({top:0,behavior:'smooth'});document.getElementById('jar')?.scrollTo({top:0,behavior:'smooth'})}return}
  const prev=S.view,from=areaOf(prev),to=areaOf(view);
  const run=()=>{S.view=view;agReset(from,to,opt&&opt.day);if(location.hash.slice(1)!==view)history.replaceState(null,'','#'+view);if(FIN_SET.includes(view)&&prev!=='xver')S.finBack=from==='fin'||from==='casa'?prev:null;draw();window.scrollTo(0,0);if(sec)secShow(sec)};
  if(S.phase!=='app'||matchMedia('(prefers-reduced-motion: reduce)').matches){run();return}
  if(opt&&opt.from&&from==='home'&&to!=='home'){portal(opt.from,to,run);return}
  run();if(from===to&&to!=='home'){const d=Math.sign(tabIdx(view)-tabIdx(prev))||1;animateMain('tab',d)}else animateMain(to==='home'?'out':'in')}
document.addEventListener('submit',e=>{e.preventDefault();if(!main.contains(e.target))return;if(e.target.id==='fTask'){quickTask();return}if(['fUnlock','fSetup','fRec','fCode'].includes(e.target.id))onVaultSubmit(e.target.id);else onAuthSubmit(e.target.id)});
document.addEventListener('click',e=>{
  const au=e.target.closest('[data-auth]');
  if(au){const k=au.dataset.auth;if(k==='logout'){pushQuit().then(()=>logout('local'));return}
    if(k==='bio'){bioUnlock();return}
    if(k==='vrec'){S.phase='vaultrec';S.auth.err='';draw();return}if(k==='vunlock'){S.phase='unlock';S.auth.err='';draw();return}
    if(k==='retry'){S.auth.retry=false;S.auth.err='';if(Vault.ready())afterUnlock();else{S.phase='boot';route()}return}
    if(k==='copysecret'){navigator.clipboard?.writeText(S.enroll.secret).then(()=>toast('Chiave copiata'),()=>{});return}
    S.auth.mode=k;S.auth.err='';S.auth.msg='';draw();return}
  const g=e.target.closest('[data-go]'),inner=e.target.closest('[data-act],[data-g]'); /* un pulsante dentro una scheda cliccabile vince sulla scheda */
  if(g&&!sheet.contains(g)&&!(inner&&inner!==g&&g.contains(inner))){go(g.dataset.go,{from:g.dataset.portal?g:null,sec:g.dataset.sec});return}
  const a=e.target.closest('[data-act]');
  if(a&&AREA_ACTS.has(a.dataset.act)&&(main.contains(a)||sheet.contains(a))){areaAct(a.dataset.act,a.dataset.v,a);return}
  if(a&&main.contains(a)){const act=a.dataset.act;
    if(act==='prev'){S.ym=addM(S.ym,-1);ensureMonth(addM(S.ym,-5));draw()}
    else if(act==='next'&&S.ym<curYm()){S.ym=addM(S.ym,1);draw()}
    else if(act==='edit'){const t=S.tx.get(a.dataset.id);if(t)openEntry(t)}
    else if(act==='useavg'){const id=a.dataset.cat,val=Number(a.dataset.v);mutateSettings(s=>{s.cats.find(c=>c.id===id).budget=Math.round(val/500)*500||val})}
    else if(act==='form'){const k=a.dataset.k,vv=a.dataset.v;openForm(k,a.dataset.id,vv?(k==='ev'?{date:vv}:k==='task'?{due:vv}:k==='dl'?{area:vv}:k==='bill'?{uid:vv}:{}):undefined)}
    else if(act==='acct'){const ac=accById(a.dataset.id);if(ac&&ac.since){openMov({acc:ac.id,label:ac.name})}else openForm('acc',a.dataset.id)}
    else if(act==='export')exportCsv();
    else if(act==='factors')openFactors();
    else if(act==='logout')pushQuit().then(()=>logout('local'));
    else if(act==='logoutall')pushQuit().then(()=>logout('global'));
    else if(act==='oppst'){const st=a.dataset.v,oid=a.dataset.id;mutateSettings(x=>{const o=x.opps.find(y=>y.id===oid);o.status=st;if(st==='attiva'&&!o.review){const d=new Date();d.setDate(d.getDate()+60);o.review=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}});
      toast(st==='attiva'?'Attiva: revisione tra 60 giorni (modificabile)':st==='pausa'?'In pausa':'Archiviata')}
    else if(act==='oppinc'||act==='oppcost'){const o=oppById(a.dataset.id);if(o)openEntry(null,act==='oppinc'?{type:'inc',cat:o.incCat,note:''}:{type:'exp',cat:o.expCat,note:''})}
    else if(act==='say')sayGo();
    else if(act==='newexp')openEntry();
    else if(act==='newinc')openEntry(null,{type:'inc'});
    else if(act==='newgiro')openEntry(null,{type:'giro'});
    else if(act==='quick0')quickSave(quickList()[0]);
    else if(act==='zero'){const d=a.dataset.v;mutateSettings(st=>{st.zeroDays=[...(st.zeroDays||[]).filter(x=>x>=addDays(todayStr(),-60)),d]});toast('Segnato: nessuna spesa il '+dLabel(d).toLowerCase())}
    else if(act==='mday'){const v=a.dataset.v;S.mday=S.mday===v||!v?null:v;draw()}
    else if(MOV_ACTS.has(act))movAct(act,a)
    else if(TEO_ACTS.has(act))teoAct(act,a)
    else if(act==='dldone'){const nx=dlClose(a.dataset.v);if(nx!==undefined)toast(nx?'Fatto: prossima il '+dLabel(nx).toLowerCase():'Scadenza completata')}
    else if(act==='dlpay'){const x=(S.settings.deadlines||[]).find(y=>y.id===a.dataset.v);if(x)openEntry(null,{type:'exp',cat:x.cat||null,note:x.name,buf:x.amount?toIn(x.amount).replace(/,00$/,''):'',more:false,dl:x.id})}
    else if(act==='dlics')calAdd(calEntries().filter(e=>e.kind==='dl').map(e=>e.uid),true);
    else if(act==='icsday'){const k=a.dataset.v,t=document.getElementById('t-'+k)?.value||(k==='sera'?'21:30':'08:00');ls.set('ics.'+k,t);icsDaily(k,t)}
    else if(act==='fundpay'){const f=S.settings.funds.find(x=>x.id===a.dataset.id);if(f)openEntry(null,{type:'exp',cat:f.cat,note:f.name,more:true})}
    else if(act==='debtpay'){const d=S.settings.debts.find(x=>x.id===a.dataset.id);if(d)openEntry(null,{type:'exp',cat:d.cat,note:'Rata '+d.name,buf:d.payment?toIn(d.payment).replace(/,00$/,''):''})}
    else if(act==='goalgiro'){const g=S.settings.goals.find(x=>x.id===a.dataset.id);if(g){const from=S.settings.accounts.find(x=>x.id!==g.acc&&kindOf(x)==='conto')||S.settings.accounts.find(x=>x.id!==g.acc);openEntry(null,{type:'giro',to:g.acc,acc:from?.id,note:g.name,buf:goalQuota(g)?toIn(goalQuota(g)).replace(/,00$/,''):''})}}
    else if(act==='dismiss'){const k=a.dataset.k,days=Number(a.dataset.v)||30;mutateSettings(st=>{st.dismiss=st.dismiss||{};st.dismiss[k]=addDays(todayStr(),days);for(const [kk,vv] of Object.entries(st.dismiss))if(vv<todayStr())delete st.dismiss[kk]});toast(days>30?'Nascosto per 90 giorni':'Segnato come fatto: se il problema resta, torna tra 30 giorni')}
    else if(act==='undismiss'){mutateSettings(st=>{st.dismiss={}})}
    else if(act==='dcat'){const c=catById(a.dataset.v);openMov({cat:a.dataset.v,type:'exp',label:c.name+' · '+mLabel(S.ym).toLowerCase(),ym:S.ym})}
    else if(act==='showdetr'){openMov({type:'730',per:'year',label:'spese detraibili'})}
    else if(act==='lockmin'){ls.set('lockMin',a.dataset.v);draw();toast('Impostazione salvata')}
    else if(act==='locknow'){lockNow()}
    else if(act==='biooff'){localStorage.removeItem(BIO);logEvent('faceid_off');draw();toast('Face ID disattivato su questo dispositivo. Puoi eliminare la chiave "Atlas" da Impostazioni → Password.')}
    else if(act==='lockset'){ls.set('lockH',a.dataset.v);draw();toast('Blocco automatico aggiornato')}
    return}
  if(sheet.contains(e.target)){const k=e.target.closest('.pad [data-k]');if(k&&E){key(k.dataset.k);return}
    const b=e.target.closest('[data-e]');if(!b)return;const ev=b.dataset.e;
    if(ev==='close'){if(F&&F.k==='sqtoken')S.newToken=null;closeSheet();return}
    if(ev==='fsave'){saveForm();return}if(ev==='fdel'){delForm();return}
    if(ev==='copytok'){navigator.clipboard.writeText(S.newToken||'').then(()=>toast('Gettone copiato'),()=>toast('Tieni premuto sul gettone e scegli Copia'));return}
    if(ev==='propwhy'){const f=document.getElementById('f1');if(f)f.value=b.dataset.v;return}
    if(ev==='propnosave'){const id=F&&F.id,r=(document.getElementById('f1')?.value||'').trim().slice(0,200);closeSheet();propFinish(id,'no',r).then(ok=>ok&&toast(squadLearns()?'Scartata: gli agenti ne terranno conto':'Scartata'));return}
    if(ev==='qexp'){closeSheet();openEntry();return}if(ev==='qinc'){closeSheet();openEntry(null,{type:'inc'});return}
    if(ev==='qev'){closeSheet();openForm('ev',null,{});return}if(ev==='qtask'){closeSheet();openForm('task',null,{});return}
    if(ev==='qread'){const us=itemsOf('util').filter(u=>(UTIL_KINDS[u.kind]||[])[2]||u.unit);closeSheet();if(!us.length){toast('Aggiungi prima un\'utenza in Casa');go('cute');return}if(us.length===1){openForm('reading',null,{uid:us[0].id});return}
      sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Quale contatore?</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div><div class="qgrid">${us.map(u=>`<button class="qbtn a-casa" data-e="qreadu" data-v="${u.id}">${ico((UTIL_KINDS[u.kind]||UTIL_KINDS.altro)[1])}<span>${esc(u.name)}</span></button>`).join('')}</div>`;ov.classList.add('open');document.body.classList.add('sheet-open');return}
    if(ev==='qreadu'){closeSheet();openForm('reading',null,{uid:b.dataset.v});return}
    if(ev==='qmaint'){closeSheet();go('cman');return}
    if(ev==='addfactor'){addFactor();return}
    if(ev==='quick'){quickSave(E&&E.ql&&E.ql[Number(b.dataset.v)]);return}
    if(ev==='delh'&&F&&F.k==='opph'){const idx=Number(b.dataset.v),oid=F.id;mutateSettings(st=>{const o=st.opps.find(x=>x.id===oid);o.hours.splice(idx,1)});openForm('opph',oid);return}
    if(ev==='verifyfactor'){sb.auth.mfa.challengeAndVerify({factorId:F.enroll,code:v('fcode').replace(/\D/g,'')}).then(({error})=>{if(error)toast(authErr(error));else{toast('Dispositivo aggiunto');openFactors()}});return}
    if(ev==='unenroll'){sb.auth.mfa.unenroll({factorId:b.dataset.v}).then(({error})=>{if(error)toast(authErr(error));else{toast('Dispositivo rimosso');openFactors()}});return}
    if(!E)return;
    if(ev==='type'){keepExtra();E.type=b.dataset.v;if(E.cat&&catById(E.cat).type!==E.type)E.cat=null;if(E.type==='giro'&&(!E.to||E.to===E.acc))E.to=S.settings.accounts.find(a=>a.id!==E.acc)?.id;drawEntry()}
    else if(ev==='cat'){keepExtra();E.cat=b.dataset.v;drawEntry()}
    else if(ev==='acc'){keepExtra();E.acc=b.dataset.v;E.accSel=true;drawEntry()}
    else if(ev==='qacc'){keepExtra();E.accSel=!!b.dataset.v;if(E.accSel)E.acc=b.dataset.v;drawEntry()}
    else if(ev==='to'){keepExtra();E.to=b.dataset.v;drawEntry()}
    else if(ev==='more'){keepExtra();E.more=!E.more;drawEntry()}
    else if(ev==='pad'){if(!E.pad){keepExtra();E.pad=true;drawEntry()}}
    else if(ev==='save')saveEntry();else if(ev==='del')delEntry()}
});
ov.addEventListener('click',e=>{if(e.target===ov)closeSheet()});
sheet.addEventListener('change',e=>{if(E&&e.target.id==='edate'){keepExtra();refreshHint()}if(F&&F.k==='acc'&&e.target.id==='f2'){const b=document.getElementById('ccbox');if(b)b.hidden=e.target.value!=='credito'}});
document.getElementById('nav').addEventListener('click',e=>{if(!e.target.closest('[data-plus]'))return;e.stopPropagation();const ar=areaOf(S.view);
  if(ar==='ag'){if(S.view==='agtodo')openForm('task',null,{});else openForm('ev',null,{date:S.agDay||todayStr()})}
  else if(ar==='casa'){openForm(S.view==='cdom'?'dev':S.view==='cinv'?'inv':S.view==='cute'?(itemsOf('util').length?'bill':'util'):'maint',null,{})}
  else if(ar==='cre'){if(S.view==='coach'||S.view==='crescita'){if(fitP()&&anaOf(fitP())){growthAct('wkstart',fitNextLetter()).then(()=>{if(S.view!=='coach')go('coach')})}else{toast('Completa prima l\'anamnesi');go('coach')}}else if(S.view==='salute'){growthAct('hkrun')}else{const ek=EDU_VIEW[S.view],s=eduState(ek);if(s.next)growthAct('lesopen',ek+'|'+s.next.id);else if(s.testReady)growthAct('lesopen',ek+'|test');else toast('Niente da aprire')}}
  else if(ar==='home')quickSheet();else openEntry()});
function quickSheet(){F=null;E=null;sheet.classList.remove('entry');sheet.innerHTML=`<div class="shead"><h2 style="margin:0">Aggiungi</h2><button class="ib" data-e="close" aria-label="Chiudi">×</button></div>
  <div class="qgrid">${[['qexp','coin','Spesa','fin'],['qinc','coin','Entrata','fin'],['qev','cal','Impegno','ag'],['qtask','check','Attività','ag'],['qread','bolt','Lettura','casa'],['qmaint','wrench','Manutenzione','casa']].map(([k,ic,l,ar])=>`<button class="qbtn a-${ar}" data-e="${k}">${ico(ic)}<span>${l}</span></button>`).join('')}</div>`;
  ov.classList.add('open');document.body.style.overflow='hidden';document.body.classList.add('sheet-open')}
document.addEventListener('keydown',e=>{if(!ov.classList.contains('open'))return;if(e.key==='Escape'){closeSheet();return}
  if(E&&!/INPUT|SELECT/.test(document.activeElement?.tagName||'')){if(/^[0-9]$/.test(e.key))key(e.key);else if(e.key===','||e.key==='.')key(',');else if(e.key==='Backspace')key('⌫');else if(e.key==='Enter')saveEntry()}});
main.addEventListener('keydown',e=>{if(e.target.id==='say'&&e.key==='Enter'){e.preventDefault();e.stopPropagation();sayGo()}if(e.target.id==='say2'&&e.key==='Enter'){e.preventDefault();e.stopPropagation();say2Go()}});
main.addEventListener('input',e=>{if(S.view==='movimenti'&&movInput(e))return;
  if(e.target.id==='code'&&e.target.value.replace(/\D/g,'').length===6)e.target.form?.requestSubmit()});
main.addEventListener('change',e=>{const t=e.target;if(t.id==='vrate'){ls.set('vrate',t.value);speak('Velocità aggiornata.');return}
  if(t.dataset.step){const [oid,sid]=t.dataset.step.split('|');const on=t.checked;t.blur();mutateSettings(st=>{const o=st.opps.find(x=>x.id===oid);const s2=o&&o.steps.find(x=>x.id===sid);if(s2)s2.done=on});return}
  if(t.dataset.push&&t.type==='checkbox'){const k=t.dataset.push;t.blur();pushSet(k,k==='am'||k==='pm'?(t.checked?{am:'08:00',pm:'20:30'}[k]:''):t.checked);return}
  if(t.dataset.sec){const k=t.dataset.sec,on=t.checked;t.blur();mutateSettings(st=>{st.secChecks=st.secChecks||{};st.secChecks[k]=on});return}
  else if(t.id==='imp'&&t.files[0]){importCsv(t.files[0]);t.value=''}
  else if(t.id==='icsimp'&&t.files[0]){importIcs(t.files[0]);t.value=''}
  else if(t.id==='bkimp'&&t.files[0]){backupImport(t.files[0]);t.value=''}
  else if(t.dataset.bud){const val=parseEur(t.value);if(isNaN(val)){toast('Importo non valido');t.value='';return}const id=t.dataset.bud;
    if((catById(id).budget||0)!==val)mutateSettings(s=>{s.cats.find(c=>c.id===id).budget=val})}});
/* l'orario si salva quando lasci il campo: a ogni scatto della rotella si chiuderebbe */
main.addEventListener('focusout',e=>{const t=e.target;if(t.dataset.push&&t.type==='time'&&t.value)pushSet(t.dataset.push,t.value)});
main.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.fold)ls.set('fold.'+d.dataset.fold,d.open?'1':'0')},true);
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(V[h]&&h!==S.view){agReset(areaOf(S.view),areaOf(h));S.view=h;draw()}});
{let h=location.hash.slice(1);if(h==='budget')h='piano';if(V[h]||['home','agenda','agcal','agtodo','casa','cman','cute','cdom','cinv'].includes(h)||h==='punto')S.view=h}
// ricarica i dati quando torni sull'app (altri dispositivi)
let lastSync=Date.now();
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState!=='visible'||S.phase!=='app')return;if(await idleCheck())return;if(Date.now()-lastSync<60000)return;lastSync=Date.now();
  try{await route();if(S.phase==='app'&&Vault.ready()&&!S.offline){if(await syncDelta()){saveSnap();draw()}pushWake();squadPull().catch(()=>{})}}catch(e){console.warn(e)}});

Object.assign(V,AGV,CASAV,{home:homeView,punto:puntoView});
