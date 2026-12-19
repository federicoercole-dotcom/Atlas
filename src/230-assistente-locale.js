/* ================= V3: assistente locale ================= */
function userName(){if(S.settings?.name)return S.settings.name;const e=(S.email||'').split('@')[0].split(/[._-]/)[0];return e?cap(e.toLowerCase()):''}
function pastMonthHero(st,tb){const left=tb-st.budExp;return `<section class="hero"><p class="lbl">${left<0?'Sforamento del budget':'Budget non speso'}</p><p class="big num">${eur(Math.abs(left))}</p><p class="sub">Entrate ${eur0(st.inc)} · uscite ${eur0(st.exp)} · risparmio ${eur0(st.inc-st.exp)}</p></section>`}
function foldsBelow(st){const recent=[...st.tx].filter(shown).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts).slice(0,5);
  const rows=budCats().map(c=>({c,sp:st.byCat[c.id]||0})).filter(x=>x.c.budget).sort((a,b)=>b.sp/b.c.budget-a.sp/a.c.budget).map(({c,sp})=>`<div class="row"><div class="nm"><span class="dot" style="background:${c.color}"></span><span>${esc(c.name)}</span></div><div class="vl num">${eur(sp)} <small>/ ${eur(c.budget)}</small></div><div class="bar"><div class="${barCls(sp,c.budget)}" style="width:${Math.min(100,sp/c.budget*100).toFixed(1)}%"></div></div></div>`).join('');
  return fold('saldi','Saldi dei conti',balancesBody(),false)+fold('dove','Dove vanno i soldi',donut(st),false)+(rows?fold('tetti','Tetti del mese',rows,false):'')
   +fold('recenti','Ultimi movimenti',(recent.length?recent.map(t=>txRow(t)).join(''):'<p class="empty">Ancora nulla. Tocca + per registrare la prima spesa.</p>')+'<button class="btn sm" data-go="movimenti" style="margin-top:8px">Tutti i movimenti</button>',true)}
function weekPanel(){const t=new Date(todayStr()+'T12:00:00'),dow=(t.getDay()+6)%7,mon=addDays(todayStr(),-dow),days=[];let tot=0;
  for(let i=0;i<7;i++){const d=addDays(mon,i);const v=(S.byM[d.slice(0,7)]||[]).filter(x=>x.date===d&&x.type!=='inc'&&!isGiro(x)).reduce((s,x)=>s+x.amount,0);tot+=d<=todayStr()?v:0;days.push({d,v,fut:d>todayStr(),today:d===todayStr()})}
  const mx=Math.max(1,...days.map(x=>x.v));
  return `<section class="panel week"><h2>Questa settimana <small class="num">${eur0(tot)} spesi</small></h2><div class="wbars" role="img" aria-label="Spesa giorno per giorno della settimana">${days.map((x,i)=>`<div class="wcol ${x.today?'today':''} ${x.fut?'fut':''}"><div style="height:${x.fut?3:Math.max(3,x.v/mx*100).toFixed(1)}%"></div><span>${'LMMGVSD'[i]}</span></div>`).join('')}</div></section>`}

/* briefing: al massimo 3 cose davvero utili oggi */
function briefing(){const out=[],today=todayStr(),yest=addDays(today,-1),h=new Date().getHours(),zero=new Set(S.settings.zeroDays||[]);
  const has=d=>(S.byM[d.slice(0,7)]||[]).some(t=>t.date===d);
  const rec=S.settings.recurring.filter(r=>r.type!=='inc');
  if(h>=19&&!has(today)&&!zero.has(today))out.push({mov:{per:'custom',from:today,to:today,label:'oggi'},p:1,tone:'ok',ic:'check',t:'Chiudi la giornata',s:'Oggi non hai registrato spese. Tutto a zero?',btn:['zero',today,'Sì, zero'],btn2:['newexp','','Registra']});
  else if(!has(yest)&&!zero.has(yest)&&S.firstYm&&yest.slice(0,7)>=S.firstYm)out.push({mov:{per:'custom',from:yest,to:yest,label:'ieri'},p:2,tone:'ok',ic:'check',t:'Ieri non hai registrato spese',s:'Davvero zero? Un tocco per confermarlo.',btn:['zero',yest,'Sì, zero']});
  for(let i=0;i<=3;i++){const d=addDays(today,i),ym=d.slice(0,7),dd=Number(d.slice(8));
    for(const r of rec){if((r.start||'0000-00')>ym||Math.min(r.day,dim(ym))!==dd)continue;if(i===0&&(S.byM[ym]||[]).some(t=>t.rec===r.id))continue;
      const a=accById(r.acc),b=a?balanceOf(a):null,ok=b===null?null:b>=r.amount;
      out.push({go:'xric',p:ok===false?0:3,tone:ok===false?'bad':'info',ic:'cal',t:`${i===0?'Oggi':i===1?'Domani':cap(new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long'}))} addebito ${esc(r.desc)} · ${eur0(r.amount)}`,s:b===null?`Dal conto ${esc(accName(r.acc))}.`:ok?`Su ${esc(accName(r.acc))} ci sono ${eur0(b)}: copertura ok.`:`Su ${esc(accName(r.acc))} ci sono solo ${eur0(b)}: fai un giroconto.`})}}
  for(const a of S.settings.accounts){const c=ccInfo(a);if(!c)continue;
    if(c.closed){const n=Math.round((new Date(c.closed.debit+'T12:00:00')-new Date(today+'T12:00:00'))/864e5);if(n<=5){const from=a.payFrom?accById(a.payFrom):null,fb=from?balanceOf(from):null,ok=fb===null?null:fb>=c.closed.amount;
      out.push({mov:{acc:a.id,per:'d30',label:a.name},p:ok===false?0:3,tone:ok===false?'bad':'info',ic:'cal',t:`${n===0?'Oggi':n===1?'Domani':'Il '+dLabel(c.closed.debit).toLowerCase()} addebito ${esc(a.name)} · ${eur0(c.closed.amount)}`,s:!from?'Collega il conto di addebito nella scheda della carta.':ok===false?`Su ${esc(from.name)} ci sono solo ${eur0(fb)}: fai un giroconto.`:`Da ${esc(from.name)}${fb!==null?': copertura ok':''}.`})}}
    if(c.limit&&c.used>=c.limit*.8)out.push({mov:{acc:a.id,per:'d30',label:a.name},p:c.used>=c.limit?1:3,tone:c.used>=c.limit?'bad':'warn',ic:'alert',t:`${esc(a.name)}: plafond al ${pct(c.used,c.limit)}%`,s:`Usati ${eur0(c.used)} di ${eur0(c.limit)}.`})}
  for(const x of S.settings.deadlines||[]){const n=Math.round((new Date(x.date+'T12:00:00')-new Date(today+'T12:00:00'))/864e5);if(n>7)continue;
    out.push({go:x.area==='casa'?'casa':'piano',p:n<0?0:n<=2?1:3,tone:n<0?'bad':'warn',ic:'cal',t:`${n<0?'Scaduta':'Scadenza'}: ${esc(x.name)}${x.amount?' · '+eur0(x.amount):''}`,s:n<0?`Era il ${dLabel(x.date).toLowerCase()}.`:n===0?'È oggi.':n===1?'È domani.':`Tra ${n} giorni (${dLabel(x.date).toLowerCase()}).`,btn:['dldone',x.id,'Fatto']})}
  const st=stats(curYm());for(const c of budCats()){if(!c.budget)continue;const sp=st.byCat[c.id]||0;if(sp<c.budget*.8)continue;const D=dim(curYm()),dl=D-Number(today.slice(8))+1;
    out.push({mov:{cat:c.id,type:'exp',label:c.name+' · questo mese'},p:sp>c.budget?1:4,tone:sp>c.budget?'bad':'warn',ic:'alert',t:`${esc(c.name)} ${sp>c.budget?'oltre il tetto':'al '+pct(sp,c.budget)+'% del tetto'}`,s:sp>c.budget?`Superato di ${eur0(sp-c.budget)}.`:`Restano ${eur0(c.budget-sp)} per ${dl} ${dl===1?'giorno':'giorni'}.`})}
  for(const f of S.settings.funds){const x=fundStatus(f);if(x.n<=1&&x.short>0)out.push({go:'piano',p:2,tone:'warn',ic:'alert',t:`Accantonamento "${esc(f.name)}" scoperto`,s:`Alla scadenza mancano ${eur0(x.short)}.`})}
  const A=analyze().I.filter(x=>x.sev==='alta')[0];if(A)out.push({p:5,tone:'bad',ic:'alert',t:A.title,s:'Apri il Consulente per il dettaglio.',go:'consulente'});
  return out.sort((a,b)=>a.p-b.p)}
const ICONS={check:'<path d="M20 6L9 17l-5-5"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',alert:'<circle cx="12" cy="12" r="10"/><path d="M12 7v6M12 17h.01"/>'};
function briefingHtml(){const all=briefing(),it=S.briefAll?all:all.slice(0,3);
  return `<section class="brief"><div class="bh"><h2>Il tuo briefing</h2><span>${all.length?all.length===1?'1 cosa per oggi':all.length+' cose per oggi':'tutto in ordine'}</span></div>
   ${all.length?it.map(x=>`<div class="bcard ${x.tone}"${lnkA(x)}><span class="bic" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[x.ic]}</svg></span><div class="btx"><b>${x.t}</b><span>${x.s}</span></div>${x.btn?`<div class="bbtn">${x.btn2?`<button class="btn sm" data-act="${x.btn2[0]}">${x.btn2[2]}</button>`:''}<button class="btn sm" data-act="${x.btn[0]}" data-v="${esc(x.btn[1])}">${x.btn[2]}</button></div>`:''}</div>`).join('')
     +(all.length>3?`<button class="lnk" data-act="briefall">${S.briefAll?'Mostra meno':'Mostra tutte ('+all.length+')'}</button>`:'')
    :'<div class="bcard ok"><span class="bic" aria-hidden="true"><svg viewBox="0 0 24 24">'+ICONS.check+'</svg></span><div class="btx"><b>Niente da segnalare</b><span>Nessuna scadenza nei prossimi giorni e tetti sotto controllo.</span></div></div>'}</section>`}

/* inserimento scritto: «pizza 18 carta», «ieri benzina 40», «entrata rimborso 25 conto» */
const KW={spesa:['spesa','supermercato','esselunga','conad','coop','lidl','carrefour','eurospin','pam','despar','md','alimentari','frutta','macelleria','panificio'],ristoranti:['pizza','pizzeria','bar','caffè','caffe','ristorante','cena','pranzo','aperitivo','sushi','colazione','kebab','gelato','birra'],trasporti:['benzina','gasolio','diesel','treno','bus','autobus','metro','taxi','uber','parcheggio','autostrada','pedaggio','carburante'],salute:['farmacia','medico','dentista','visita','analisi','ticket','ottico'],svago:['cinema','concerto','teatro','libro','libri','giochi','museo','partita'],shopping:['vestiti','scarpe','amazon','zara','abbigliamento','elettronica'],casa:['luce','gas','acqua','bolletta','affitto','internet','condominio','mutuo','ferramenta','ikea'],abbonamenti:['netflix','spotify','abbonamento','palestra','disney','prime','dazn'],regali:['regalo','regali','compleanno']};
function parseSay(text){let t=' '+String(text||'').trim()+' ';if(!t.trim())return null;const low=t.toLowerCase();
  const m=low.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|euro)?/);if(!m)return null;const amount=parseEur(m[1].replace('.',','));if(!amount||isNaN(amount))return null;
  let date=todayStr();if(/\bl'altro ieri\b|\baltroieri\b/.test(low))date=addDays(date,-2);else if(/\bieri\b/.test(low))date=addDays(date,-1);
  const type=/\b(entrata|incasso|incassato|ricevuto|stipendio|rimborso)\b|^\s*\+/.test(low)?'inc':'exp';
  const words=low.replace(m[0],' ').split(/[\s,;]+/).filter(Boolean);let acc=null,cat=null;const used=new Set(['ieri','oggi',"l'altro",'altroieri','euro','€','entrata','con','in','al','alla','da','di','per','il','la','lo','un','una','+']);
  for(const w of words){if(!acc){const a=S.settings.accounts.find(a=>a.name.toLowerCase()===w||a.name.toLowerCase().startsWith(w)&&w.length>=4);if(a){acc=a.id;used.add(w);continue}if(['cash','contanti'].includes(w)){const a=S.settings.accounts.find(a=>kindOf(a)==='contanti');if(a){acc=a.id;used.add(w);continue}}if(['bancomat','carta'].includes(w)){const a=S.settings.accounts.find(a=>kindOf(a)==='carta');if(a){acc=a.id;used.add(w);continue}}}}
  const list=cats(type).filter(c=>!c.fund&&!c.debt&&!isOppCatHidden(c));
  for(const w of words){if(used.has(w)||cat)continue;const c=list.find(c=>c.name.toLowerCase().split(/[\s/]+/).some(p=>p===w||(w.length>=5&&p.length>=5&&p.slice(0,Math.min(6,w.length-1))===w.slice(0,Math.min(6,w.length-1)))));if(c){cat=c.id;break}}
  if(!cat){/* impara dalle note che hai già usato */const nm={};for(const x of S.tx.values()){if(x.type!==type||isGiro(x)||!x.note)continue;const k=x.note.toLowerCase().split(/\s+/)[0];if(words.includes(k)){nm[x.cat]=(nm[x.cat]||0)+1}}const best=Object.entries(nm).sort((a,b)=>b[1]-a[1])[0];if(best)cat=best[0]}
  if(!cat&&type==='exp'){for(const w of words){for(const [cid,ks] of Object.entries(KW))if(ks.includes(w)&&list.some(c=>c.id===cid)){cat=cid;break}if(cat)break}}
  const orig=String(text).replace(new RegExp(m[0].trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),' ');
  const note=orig.split(/\s+/).filter(w=>w&&!used.has(w.toLowerCase())&&!(acc&&accName(acc).toLowerCase()===w.toLowerCase())).join(' ').replace(/^\+/,'').trim();
  return {type,amount,date,acc,cat,note:note?cap(note).slice(0,60):''}}
function sayGo(){const el=document.getElementById('say');if(!el)return;if(/^ATLAS\|/i.test(el.value.trim())){const t=el.value.trim();el.value='';el.blur();handleAtlasText(t);return}const r=parseSay(el.value);if(!r){toast('Scrivi almeno un importo, es. «pizza 18 carta»');return}
  el.value='';el.blur();openEntry(null,{type:r.type,buf:toIn(r.amount).replace(/,00$/,''),cat:r.cat,acc:r.acc||E_defaultAcc(),date:r.date,note:r.note,more:!r.cat||r.date!==todayStr()});
  if(!r.cat)setTimeout(()=>toast('Scegli la categoria e premi Registra'),60)}
const E_defaultAcc=()=>{const l=ls.get('lastAcc');return S.settings.accounts.some(a=>a.id===l)?l:S.settings.accounts[0]?.id};

/* calendario del mese nei Movimenti */
function calendarHtml(st){const ym=S.ym,D=dim(ym),first=(new Date(ym+'-01T12:00:00').getDay()+6)%7,per={};
  for(const t of st.tx){if(t.type==='inc'||isGiro(t))continue;per[t.date]=(per[t.date]||0)+t.amount}
  const vals=Object.values(per).filter(v=>v>0).sort((a,b)=>a-b),q=p=>vals.length?vals[Math.min(vals.length-1,Math.floor(p*vals.length))]:1;
  const lvl=v=>!v?0:v<=q(.25)?1:v<=q(.5)?2:v<=q(.8)?3:4;let cells='';
  for(let i=0;i<first;i++)cells+='<span aria-hidden="true"></span>';
  for(let d=1;d<=D;d++){const ds=ym+'-'+pad(d),v=per[ds]||0,fut=ds>todayStr();cells+=`<button class="cd l${fut?'f':lvl(v)} ${S.mday===ds?'sel':''} ${ds===todayStr()?'td':''}" data-act="mday" data-v="${ds}" ${fut?'disabled':''} aria-label="${d} ${MONTHS[Number(ym.slice(5))-1]}: ${v?eur(v):'nessuna spesa'}">${d}</button>`}
  return fold('mcal','Spesa giorno per giorno <small>tocca un giorno</small>',`<div class="cal"><div class="cw">${['L','M','M','G','V','S','D'].map(x=>`<span>${x}</span>`).join('')}</div><div class="cg">${cells}</div></div>`,true)}

/* scadenze + calendario del telefono (.ics) */
function icsDate(d){return d.replace(/-/g,'')}
function icsEsc(s){return String(s||'').replace(/[\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n')}
function icsDownload(name,events,quiet){const now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Atlas//IT','CALSCALE:GREGORIAN'].concat(...events.map(e=>['BEGIN:VEVENT','UID:'+e.uid+'@budget','DTSTAMP:'+now,...e.lines,'SUMMARY:'+icsEsc(e.title),e.desc?'DESCRIPTION:'+icsEsc(e.desc):null,...(e.triggers||[e.trigger||'PT0M']).flatMap(tr=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(e.title),'TRIGGER:'+tr,'END:VALARM']),'END:VEVENT'].filter(Boolean))).concat(['END:VCALENDAR']).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/calendar'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);if(!quiet)toast('Apri il file e scegli "Aggiungi al calendario"')}
function icsDaily(kind,time){const [hh,mm]=time.split(':');const start=addDays(todayStr(),new Date().getHours()*60+new Date().getMinutes()>=Number(hh)*60+Number(mm)?1:0);
  const t=kind==='sera'?{title:'Atlas: registra le spese di oggi',desc:'Apri l\'app e chiudi la giornata.'}:{title:'Atlas: il tuo briefing',desc:'Apri l\'app per vedere cosa ti aspetta oggi.'};
  icsDownload('budget-'+kind+'.ics',[{uid:'daily-'+kind,title:t.title,desc:t.desc,lines:['DTSTART:'+icsDate(start)+'T'+hh+mm+'00','DURATION:PT5M','RRULE:FREQ=DAILY']}])}
function nextDate(d,rep){if(rep==='monthly'){const [y,m,dd]=d.split('-').map(Number);const nm=addM(y+'-'+pad(m),1);return nm+'-'+pad(Math.min(dd,dim(nm)))}if(rep==='yearly'){const [y,m,dd]=d.split('-').map(Number);const ym=(y+1)+'-'+pad(m);return ym+'-'+pad(Math.min(dd,dim(ym)))}return null}
function deadlinesBody(){const l=[...(S.settings.deadlines||[])].sort((a,b)=>a.date.localeCompare(b.date));
  return (l.length?l.map(x=>{const n=Math.round((new Date(x.date+'T12:00:00')-new Date(todayStr()+'T12:00:00'))/864e5);
    return `<div class="goal"><div class="gh"><span>${esc(x.name)}</span><span class="num">${x.amount?eur0(x.amount):''}</span></div><p style="${n<0?'color:var(--bad);font-weight:700':''}">${n<0?'Scaduta il ':n===0?'Oggi, ':''}${esc(dLabel(x.date).toLowerCase())}${n>1?` · tra ${n} giorni`:''}${x.repeat==='monthly'?' · ogni mese':x.repeat==='yearly'?' · ogni anno':''}</p>
     <div class="btns"><button class="btn sm pri" data-act="dldone" data-v="${x.id}">Fatto</button>${x.amount?`<button class="btn sm" data-act="dlpay" data-v="${x.id}">Registra pagamento</button>`:''}<button class="btn sm" data-act="form" data-k="dl" data-id="${x.id}">Modifica</button></div></div>`}).join(''):'<p class="empty">Bollo, tasse, rinnovi, revisione auto, assicurazioni: il briefing te le ricorda 7 giorni prima.</p>')
   +`<div class="btns" style="margin-top:8px"><button class="btn sm" data-act="form" data-k="dl">+ Nuova scadenza</button>${l.length?'<button class="btn sm" data-act="dlics">Aggiungi al calendario</button>':''}</div>`}

