/* ===================== COMANDI =====================
   «sposta il dentista a venerdì», «segna fatta la spesa», «annulla la cena di domani»: agiscono su voci che esistono già.
   Tre passi separati: `parseCmd` capisce la frase, `cmdFind` trova le voci, `cmdAsk` chiede. Si modifica solo in `cmdRun`, dopo il sì. */
const CMD_SI=/^(?:si|ok|okay|va bene|conferma|confermo|procedi|certo|esatto)\b/,CMD_NO=/^(?:no|lascia stare|lascia perdere|niente|annulla)$/;
const CMD_GEN=/^(?:impegn[oi]|appuntament[oi]|event[oi]|attivita|compit[oi]|promemoria|scadenza|scadenze|voce)$/;
const CMD_NUM={un:1,"un'":1,una:1,uno:1,due:2,tre:3,quattro:4,cinque:5,sei:6,sette:7,otto:8,dieci:10,quindici:15,venti:20,trenta:30};
/* una destinazione è valida solo se, tolti giorno e ora, non resta altro */
function cmdWhen(x){let s=' '+x.trim()+' ';const sera=/\b(?:sera|stasera|pomeriggio)\b/.test(s);
  if(/^ (?:la |alla )?(?:prossima settimana|settimana prossima) $/.test(s))return {date:addDays(todayStr(),7),time:null};
  s=s.replace(/^ al (?=\d)/,' il ').replace(/^ (?:al|a|per|entro) /,' ').replace(/^ le (?=\d)/,' alle ');
  const w=parseWhen(s.trim());if(!w.date&&!w.time)return null;
  if(w.title.toLowerCase().replace(/\b(?:prossim[oa]|di|del|della|mattina|mattino|pomeriggio|sera|il|la|alle|e)\b/g,'').trim())return null;
  if(w.time&&sera&&w.time<'12:00')w.time=pad(Number(w.time.slice(0,2))+12)+w.time.slice(2);
  return {date:w.date,time:w.time}}
function cmdTo(rest,verb){const back=/^anticip/.test(verb)||/\bindietro\b/.test(rest);
  const r=rest.match(/^(.*?)\s*(?:\b(?:in )?(?:avanti|indietro)\s+)?\b(di|tra|fra)\s+(mezz['a]\s*|un['ao]?\s*|\d+\s*|due |tre |quattro |cinque |sei |sette |otto |dieci |quindici |venti |trenta )(ora|ore|minut[oi]|giorn[oi]|settiman[ae]|mes[ei])$/);
  if(r){const m=/^mezz/.test(r[3]),n=m?.5:CMD_NUM[r[3].trim()]||Number(r[3])||1,u=r[4],s=back?-1:1;
    const days=/^giorn/.test(u)?n:/^settiman/.test(u)?n*7:0,mon=/^mes/.test(u)?n:0,mins=/^or/.test(u)?n*60:/^min/.test(u)?n:0;
    if(r[2]!=='di'){if(!mins)return {what:r[1],to:{date:mon?addMonths(todayStr(),mon):addDays(todayStr(),days)}}}
    else return {what:r[1],to:{rel:{days:s*days,mon:s*mon,mins:s*mins}}}}
  const re=/(?:^|\s)(a|al|alla|alle|per|entro)\s+/g;let m;
  while((m=re.exec(rest))){const w=cmdWhen(m[1]+' '+rest.slice(m.index+m[0].length));if(w)return {what:rest.slice(0,m.index),to:w};re.lastIndex=m.index+1}
  if(/\b(?:di|del|dell'|delle|della)\s*(?:oggi|domani|dopodomani|luned|marted|mercoled|gioved|venerd|sabato|domenica|\d)/.test(rest))return {what:rest,to:null};
  const w=parseWhen(rest);return w.date?{what:w.title,to:{date:w.date,time:w.time}}:{what:rest,to:null}}
/* → {verb:'mov'|'done'|'del', what, to, sure, only}. `sure` falso: la frase vale come comando solo se trova la voce */
function parseCmd(raw){let q=String(raw||'').toLowerCase().replace(/[’`]/g,"'").replace(/[.!]+\s*$/,'').replace(/\s+/g,' ').trim(),gen=false;
  q=q.replace(/^(?:ehi |ok )?atlas,? /,'').replace(/^per favore,? /,'').replace(/,? per favore$/,'');
  q=q.replace(/^(?:puoi|potresti|vorrei|voglio)\s+(?=(?:spost|rimand|rinvi|postic|antic|annull|cancell|elimin)\w*re\b|toglier[ei]?\b)/,()=>{gen=true;return ''});
  if(/\?$/.test(q)){if(!gen)return null;q=q.replace(/\s*\?+$/,'')}
  if(/€|\beuro\b/.test(q))return null;let m;const I=gen?'(?:re)?':'';
  if((m=q.match(new RegExp(`^(sposta${I}|spostami|rimanda${I}|rimandami|rinvia${I}|posticipa${I}|anticipa${I})(?:\\s+(.*))?$`))))return {verb:'mov',sure:true,...cmdTo(m[2]||'',m[1])};
  if((m=q.match(new RegExp(`^(annulla${I}|cancella${I}|elimina${I}|disdici|rimuovi|togli(?:ere)?)\\s+(.+)$`))))return {verb:'del',sure:true,what:m[2]};
  const K=w=>/^arriv/.test(w)?['wait']:/^pagat/.test(w)?['dl','bill','task']:null,P='(fatt|complet[a]?t|finit|arrivat|pagat|chius)[oaie]';
  if((m=q.match(new RegExp(`^(?:segna|segnami|metti)\\s+(?:come )?${P}\\s+(.+)$`))))return {verb:'done',sure:true,what:m[2],only:K(m[1])};
  if((m=q.match(new RegExp(`^(?:segna|segnami|metti)\\s+(.+?)\\s+(?:come )?${P}$`))))return {verb:'done',sure:true,what:m[1],only:K(m[2])};
  if((m=q.match(/^(?:spunta|completa)\s+(.+)$/)))return {verb:'done',sure:true,what:m[1]};
  if(/\d/.test(q))return null;
  if((m=q.match(new RegExp(`^(?:ho |abbiamo |è |e' |sono )?${P}\\s+(.+)$`)))||(m=q.match(/^(chiud)i\s+(.+)$/)))return {verb:'done',sure:false,what:m[2],only:K(m[1])};
  if((m=q.match(new RegExp(`^(.+?)\\s+(?:è |e' |sono )?${P}$`))))return {verb:'done',sure:false,what:m[1],only:K(m[2])};
  return null}
function cmdFind(c){const t=todayStr(),w=parseWhen(c.what.replace(/\b(?:delle|dalle|dell')\s*(?=\d)/g,'alle ')),all=nrm(w.title).split(' ').filter(x=>x.length>=3&&!STOP.has(x));
  const words=all.filter(x=>!CMD_GEN.test(x)),gen=all.find(x=>CMD_GEN.test(x))||'',kinds=c.only||(/^(?:impegn|appunt|event)/.test(gen)?['ev']:/^(?:attiv|compit)/.test(gen)?['task']:/^scad/.test(gen)?['dl','bill','maint']:null);
  if(!words.length&&!w.date&&!w.time)return {words,list:[],empty:true};
  const sc=x=>{const ws=nrm(x).split(/[ .,]+/);return words.reduce((s,q)=>s+(ws.includes(q)?1:ws.some(y=>y.length>=3&&y.startsWith(q.length>4?q.slice(0,-1):q))?.9:0),0)};
  const need=c.sure?Math.max(.9,words.length/2):words.length*.9,out=[],add=(k,it,title,d,extra)=>{const s=sc(title+' '+(extra||''));if(words.length?s>=need:k==='ev'||!w.time)out.push({k,id:it.id,it,title,d:d||'',time:k==='ev'?it.time||'':'',s})};
  const run=from=>{const on=d=>!from||(d&&(d===from||(from===addDays(t,7)&&d===t))),ok=k=>!kinds||kinds.includes(k);out.length=0;
    if(ok('ev')&&c.verb!=='done')for(const e of itemsOf('ev')){if(w.time&&from!==undefined&&e.time!==w.time)continue;const a=e.date>t?e.date:t;let d='';for(let i=0;i<(e.rep&&e.rep!=='none'?370:1);i++){const x=addDays(a,i);if(occursOn(e,x)&&on(x)){d=x;break}}if(d)add('ev',e,e.title,d,e.place)}
    if(ok('task'))for(const x of openTasks())if(on(x.due))add('task',x,x.title,x.due);
    if(ok('wait'))for(const x of waitsOpen())if(on(x.due))add('wait',x,x.title,x.due,x.who);
    if(ok('dl'))for(const x of S.settings.deadlines||[])if(on(x.date))add('dl',x,x.name,x.date);
    if(ok('bill'))for(const x of itemsOf('bill'))if(!x.paid&&on(x.due))add('bill',x,'Bolletta '+billName(x),x.due);
    if(ok('maint'))for(const x of itemsOf('maint'))if(on(maintNext(x)))add('maint',x,x.name,maintNext(x));return out.length};
  let miss=false;if(!run(w.date||null)&&words.length&&(w.date||w.time)&&c.sure){miss=!!run(undefined)}
  /* chiudere un sollecito non chiude l'attesa: vale la voce, non la sua copia */
  let l=out.filter(x=>!(x.it.wref&&out.some(y=>y.id===x.it.wref)));if(c.verb==='mov'&&c.to&&!c.to.date&&(c.to.time||c.to.rel?.mins))l=l.filter(x=>x.k==='ev');
  const top=Math.max(0,...l.map(x=>x.s));l=l.filter(x=>x.s===top).sort((a,b)=>(a.d||'9').localeCompare(b.d||'9')||a.time.localeCompare(b.time));
  return {words,list:l,miss}}
const cmdAt=(d,time)=>(d?dayName(d):'senza data')+(time?' alle '+time:'');
/* dove finisce la voce: giorno, ora e fine con la stessa durata */
function cmdDest(x,to){const t=todayStr(),r=to.rel;let d=to.date||x.d||t,time=x.time?to.time||x.time:to.time||'';
  if(r){if(x.k!=='ev'&&d<t)d=t;if(r.mon)d=addMonths(d,r.mon);if(r.days)d=addDays(d,r.days);if(r.mins&&x.time){const n=mm(x.time)+r.mins,o=Math.floor(n/1440),z=n-o*1440;if(o)d=addDays(d,o);time=pad(Math.floor(z/60))+':'+pad(z%60)}}
  let end='';if(x.k==='ev'&&time&&x.it.end&&x.time&&x.it.end>x.time){const e=mm(time)+mm(x.it.end)-mm(x.time);if(e<1440)end=pad(Math.floor(e/60))+':'+pad(e%60)}
  return {d,time:x.k==='ev'?time:'',end}}
const cmdRep=x=>x.k==='ev'&&x.it.rep&&x.it.rep!=='none';
const cmdLive=x=>x.k==='dl'?(S.settings.deadlines||[]).find(y=>y.id===x.id):getItem(x.id);
function cmdShow(c,text,chips,voice){S.cmd=c;const a={cmd:true,text,chips:chips||[]};
  if(document.getElementById('hxans'))showAns(a);else{go('home');setTimeout(()=>{S.cmd=c;showAns(a)},450)}
  if(voice)speak(text)}
function cmdEnd(text){S.cmd=null;S.ans=null;const el=document.getElementById('hxans');if(el)el.hidden=true;if(text)toast(text)}
const CMD_NOCHIP={act:'cmdno',v:'',l:'No'};
/* vero se la frase era un comando e ha avuto risposta */
function cmdSay(q,voice){const c=parseCmd(q);if(!c)return false;const f=cmdFind(c);if(!f.list.length&&!c.sure)return false;
  if(f.empty){cmdShow(null,c.verb==='mov'?'Cosa devo spostare? Per esempio: «sposta il dentista a venerdì».':c.verb==='del'?'Cosa devo togliere? Per esempio: «annulla la cena di domani».':'Cosa hai fatto? Per esempio: «segna fatta la spesa».',[],voice);return true}
  if(!f.list.length){cmdShow(null,`Non trovo «${f.words.join(' ')||cut(c.what,40)}» in ${c.verb==='mov'||c.verb==='del'?'agenda o tra le attività':'ciò che hai da fare'}. Non ho cambiato nulla.`,[{act:'addtask',v:q,l:'Aggiungi come attività'}],voice);return true}
  c.list=f.list.slice(0,4);c.more=f.list.length-c.list.length;c.miss=f.miss;
  if(f.list.length>1){cmdShow(c,`Quale? Ne ho trovate ${f.list.length}${c.more?', ecco le più vicine':''}.`,[...c.list.map((x,i)=>({act:'cmdpick',v:String(i),l:cap(x.d?shortDate(x.d):'senza data')+(x.time?' '+x.time:'')+' · '+x.title})),{act:'cmdno',v:'',l:'Nessuna'}],voice);return true}
  cmdAsk(c,c.list[0],voice);return true}
function cmdAsk(c,x,voice){c.x=x;const pre=c.miss?'In quella data non la trovo, ma c\'è questa. ':'',T=`«${x.title}»`,solo=cmdRep(x)?' Cambia solo questa volta, le altre restano.':'';
  if(c.verb!=='done'&&['dl','bill','maint'].includes(x.k)){S.cmd=c;cmdShow(c,`${pre}${T} è una ${x.k==='maint'?'manutenzione':'scadenza da pagare'}, prevista ${cmdAt(x.d)}: si cambia dalla sua scheda.`,[{act:'cmdopen',v:'',l:'Apri la scheda',cls:'pri'},CMD_NOCHIP],voice);return}
  if(c.verb==='mov'){if(!c.to){const t=todayStr();cmdShow(c,`${pre}${T} è ${cmdAt(x.d,x.time)}. Per quando?`,[[1,'Domani'],[2,cap(dayName(addDays(t,2)))],[7,'Tra una settimana']].map(([n,l])=>({act:'cmdto',v:addDays(t,n),l})).concat({...CMD_NOCHIP,l:'Lascia stare'}),voice);return}
    const n=cmdDest(x,c.to);if(n.d===x.d&&n.time===x.time){cmdShow(null,`${T} è già ${cmdAt(x.d,x.time)}. Non ho cambiato nulla.`,[],voice);return}
    c.n=n;const hit=x.k==='ev'&&n.time?dayEvents(n.d).find(e=>e.id!==x.id&&e.time&&e.time<(n.end||n.time+'z')&&(evEnd(e)>n.time||e.time===n.time)):null,past=n.d<todayStr()||(n.d===todayStr()&&n.time&&n.time<nowHM());
    cmdShow(c,`${pre}Sposto ${T} da ${cmdAt(x.d,x.time)} a ${cmdAt(n.d,n.time)}?${solo}${hit?` Attenzione: a quell'ora hai già «${hit.title}».`:''}${past?' Attenzione: è un momento già passato.':''}${c.to.time&&x.k!=='ev'?' Qui non c\'è un orario, cambio solo il giorno.':''}`,[{act:'cmdgo',v:'',l:'Sì, sposta',cls:'pri'},CMD_NOCHIP],voice);return}
  if(c.verb==='del'){cmdShow(c,`${pre}Tolgo ${T}, ${cmdAt(x.d,x.time)}?${solo}`,[{act:'cmdgo',v:'',l:'Sì, togli',cls:'pri'},CMD_NOCHIP],voice);return}
  const pay=['dl','bill'].includes(x.k)&&x.it.amount;
  cmdShow(c,`${pre}${x.k==='wait'?`Segno arrivato ${T}?`:pay?`Segno pagata oggi ${T}, ${eur(x.it.amount)}? La spesa finisce anche in Finanze.`:`Segno fatta oggi ${T}?`}`,[{act:'cmdgo',v:'',l:x.k==='wait'?'Sì, arrivato':pay?'Sì, pagata':'Sì, fatta',cls:'pri'},CMD_NOCHIP],voice)}
/* risposta scritta o detta a una conferma aperta: sì, no, oppure la data che mancava */
function cmdReply(q,voice){const c=S.cmd;if(!c||!S.ans?.cmd)return false;const t=nrm(q).replace(/[.,]+$/,'');
  if(CMD_NO.test(t)){cmdEnd('Non ho cambiato nulla');return true}
  if(c.x&&c.verb==='mov'&&!c.to){const w=cmdWhen(q.toLowerCase());if(w&&(w.date||c.x.k==='ev')){c.to=w;cmdAsk(c,c.x,voice);return true}return false}
  if(c.x&&S.ans.chips.some(b=>b.act==='cmdgo')&&CMD_SI.test(t)&&t.split(' ').length<=3){cmdRun();return true}
  return false}
async function cmdRun(){const c=S.cmd;if(!c||!c.x)return;const x=c.x,it=cmdLive(x);cmdEnd();
  if(!it||it.done||it.paid||JSON.stringify(it)!==JSON.stringify(x.it)){toast('Nel frattempo è cambiata: riprova');return}
  if(c.verb==='done'){if(x.k==='task')await areaAct('tdone',x.id);else if(x.k==='wait')await waitToggle(x.id);else if(x.k==='maint')await areaAct('mdone',x.id);else if(x.k==='bill')await casaPay('bill',x.id);
    else if(!x.it.amount){const nx=dlClose(x.id);if(nx!==undefined)toast(nx?'Fatto: prossima '+dayName(nx):'Scadenza completata')}
    else if(x.it.area==='casa')await casaPay('dl',x.id);else openEntry(null,{type:'exp',cat:x.it.cat||null,note:x.it.name,buf:toIn(x.it.amount).replace(/,00$/,''),more:false,dl:x.id});return}
  const uid=x.k+'-'+x.id,inCal=(calRec().m||{})[uid],rep=cmdRep(x);
  if(c.verb==='del'){if(rep){if(await saveItems([{...it,skip:[...(it.skip||[]),x.d],upd:Date.now()}]))toast('Saltato '+dayName(x.d)+': '+x.title,()=>saveItems([it]))}
    else if(await saveItems([],[x.id]))toast(inCal?'Tolto qui: toglilo anche dal calendario dell\'iPhone':'Tolto: '+x.title,()=>saveItems([it]));return}
  const n=c.n,msg=`Spostato: ${x.title}, ${cmdAt(n.d,n.time)}`,up=Date.now();
  if(x.k!=='ev'){if(await saveItems([{...it,due:n.d}])){if(inCal)calOffer(uid,msg);else toast(msg,()=>saveItems([it]))}return}
  const mv={date:n.d,time:n.time,end:n.end,upd:up};
  if(rep){const k={...it,...mv,id:nid(),rep:'none',until:'',skip:[],created:up};if(await saveItems([{...it,skip:[...(it.skip||[]),x.d],upd:up},k])){if(inCal)calOffer(uid,msg);else toast(msg,()=>saveItems([it],[k.id]))}return}
  if(await saveItems([{...it,...mv}])){if(inCal)calOffer(uid,msg);else toast(msg,()=>saveItems([it]))}}
function cmdAct(act,val){const c=S.cmd;if(act==='cmdno'){cmdEnd('Non ho cambiato nulla');return}if(!c)return;
  if(act==='cmdpick'){const x=c.list[Number(val)];if(x)cmdAsk(c,x)}
  else if(act==='cmdto'){c.to={date:val,time:null};cmdAsk(c,c.x)}
  else if(act==='cmdopen'){const x=c.x;cmdEnd();openForm(x.k,x.id)}
  else cmdRun()}
