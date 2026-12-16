const V={
oggi(){const st=stats(S.ym),isCur=S.ym===curYm(),tb=totBudget(),D=dim(S.ym),day=isCur?Number(todayStr().slice(8)):D;
  const left=tb-st.budExp,TA=isCur?trueAvailable():null,TAok=TA&&!TA.incomplete?TA:null;
  const SP=isCur?spendParts():null,perB=tb&&isCur?SP.perB:null,tdAll=SP?Math.max(SP.td.a,SP.td.b):0;
  const name=userName();
  const dateStr=cap(new Date().toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'}));
  const head=`<header class="greet"><div><span class="kick">${esc(dateStr)}</span><h1>Finanze</h1></div><button class="avatar" data-go="altro" aria-label="Altro e impostazioni">${esc((name||'F').charAt(0))}</button></header>`;
  if(!isCur)return head+monthNav('Panoramica')+offlineBanner()+pastMonthHero(st,tb)+foldsBelow(st);
  let hero;
  if(!tb&&!TAok)hero=finHub(st,tb,TAok,day,D)+`<section class="hero"><p class="lbl">Speso questo mese</p><p class="big num">${eur(st.exp)}</p><p class="sub">Imposta i tetti e i saldi dei conti per sapere ogni giorno quanto puoi spendere davvero.</p><button class="cta" data-go="piano">Vai al Piano</button></section>`;
  else{const p=tb?st.budExp/tb*100:0,rc=Math.min(st.budRec,tb),expPace=tb?rc+(tb-rc)*day/D:0,diff=expPace-st.budExp;
    const badge=TAok&&TAok.nextInc?`fino a "${esc(TAok.nextInc.desc)}" del ${TAok.nextInc.day}`:'fino a fine mese';
    const mini=[tb?`<div class="mini"><span>Budget del mese</span><b class="num">${eur0(Math.max(0,left))} <small>${left>=0?'rimasti':'oltre'}</small></b></div>`:'',
      TAok?`<div class="mini"><span>Sui conti</span><b class="num">${eur0(TAok.value)} <small>liberi</small></b></div>`:TA&&TA.incomplete?`<button class="mini" data-go="xconti"><span>Sui conti</span><b>imposta i saldi</b></button>`:''].join('');
    const note=tb?(diff>=0?`Sei ${eur0(diff)} sotto il ritmo previsto.`:`Sei ${eur0(-diff)} sopra il ritmo previsto: rallenta un po'.`):'';
    hero=finHub(st,tb,TAok,day,D)+`<section class="hero hub-sub"><div class="hrow"><span class="lbl">Ritmo del mese</span><span class="pillh">${badge}</span></div>
     ${mini?`<div class="minis">${mini}</div>`:''}
     ${tb?`<div class="meter" role="img" aria-label="Speso il ${p.toFixed(0)}% del budget"><div class="fill ${p>100?'over':''}" style="width:${Math.min(100,p).toFixed(1)}%"></div><div class="pace" style="left:${Math.min(100,expPace/tb*100).toFixed(1)}%"></div></div>`:''}
     ${note?`<p class="sub">${note}${st.freeExp>0?` Più ${eur0(st.freeExp)} in categorie senza tetto.`:''}</p>`:''}
     ${TAok?`<details class="why"><summary>Come lo calcolo</summary><table class="sumtable mini"><tr><td>Sui conti (escluso risparmio)</td><td class="num">${eur(TAok.spend)}</td></tr>${TAok.outside?`<tr><td>Accantonamenti non separati</td><td class="num">−${eur(TAok.outside)}</td></tr>`:''}${TAok.pendExp?`<tr><td>Ricorrenti in arrivo</td><td class="num">−${eur(TAok.pendExp)}</td></tr>`:''}${TAok.goalPend?`<tr><td>Quote obiettivi da versare</td><td class="num">−${eur(TAok.goalPend)}</td></tr>`:''}<tr class="tot"><td>Liberi per ${TAok.days} ${TAok.days===1?'giorno':'giorni'}</td><td class="num">${eur(TAok.value)}</td></tr>${tdAll?`<tr><td>Già speso oggi</td><td class="num">${eur(tdAll)}</td></tr>`:''}${perB!==null?`<tr><td>Budget rimasto per oggi</td><td class="num">${eur(Math.floor(perB))}</td></tr>`:''}</table><p style="margin:8px 0 0;font-size:13px;opacity:.85">Ti mostro il più basso tra budget e liquidità.</p></details>`:''}</section>`}
  const quick=quickList()[0];
  return head+offlineBanner()

   +(hero.startsWith('<section class="crehero')?hero.replace('</section>','</section>'+`<label class="say"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/></svg><input id="say" placeholder="Scrivi: «pizza 18 carta»" autocomplete="off" enterkeyhint="send" aria-label="Scrivi una spesa"><button class="clipb" data-act="clip" aria-label="Incolla da Apple Pay o Siri"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9.5 11h5M9.5 15h3"/></svg></button><button data-act="say" aria-label="Registra">→</button></label>`):`<label class="say"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/></svg><input id="say" placeholder="Scrivi: «pizza 18 carta»" autocomplete="off" enterkeyhint="send" aria-label="Scrivi una spesa"><button class="clipb" data-act="clip" aria-label="Incolla da Apple Pay o Siri"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9.5 11h5M9.5 15h3"/></svg></button><button data-act="say" aria-label="Registra">→</button></label>`+hero)+briefingHtml()
   +`<section class="acts" aria-label="Azioni rapide"><button data-act="newexp"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Spesa</button><button data-act="newgiro"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 7h12l-3-3M17 17H5l3 3"/></svg>Giroconto</button>${quick?`<button data-act="quick0"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M13 3L4 14h7l-1 7 9-11h-7z"/></svg>${esc((quick.note||catById(quick.cat).name).slice(0,10))} ${eur0(quick.amount).replace(' €','')}</button>`:`<button data-act="newinc"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>Entrata</button>`}<button data-go="xconti"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></svg>Allinea saldo</button></section>`
   +weekPanel()+foldsBelow(st)},

movimenti(){const st=stats(S.ym),mv=S.mview||'cat';
  return monthNav('Movimenti')+offlineBanner()
   +`<section class="msum"><div><span>Entrate</span><b class="num">${eur0(st.inc)}</b></div><div><span>Uscite</span><b class="num">${eur0(st.exp)}</b></div><div><span>Saldo</span><b class="num ${st.inc-st.exp>=0?'pos':''}">${eurS(Math.round((st.inc-st.exp)/100)*100).replace(',00','')}</b></div></section>`
   +`<div class="seg3" role="tablist" aria-label="Vista">${[['cat','Categorie'],['day','Giorni'],['acc','Conti']].map(([k,l])=>`<button role="tab" aria-selected="${mv===k}" class="${mv===k?'on':''}" data-act="mview" data-v="${k}">${l}</button>`).join('')}</div>`
   +calendarHtml(st)
   +`<div class="mtools"><div class="chips scroll">${[['all','Tutto'],['exp','Uscite'],['inc','Entrate'],['giro','Giroconti'],['730','730']].map(([k,l])=>`<button class="chip ${(S.mtype||'all')===k?'on':''}" data-act="mtype" data-v="${k}">${l}</button>`).join('')}</div><button class="ib sm" data-act="msearch" aria-label="Cerca" aria-expanded="${!!S.msearch}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></button></div>`
   +(S.msearch||S.q?`<div class="search"><input id="q" type="search" placeholder="Cerca negozio, nota, importo" value="${esc(S.q)}" autocomplete="off" aria-label="Cerca"></div>`:'')
   +(S.mday?`<div class="alert info"><span>Solo il <b>${esc(dLabel(S.mday).toLowerCase())}</b> · <button class="lnk" data-act="mday" data-v="">mostra tutto il mese</button></span></div>`:'')
   +`<div id="list">${listHtml()}</div>`},

piano(){const s=S.settings,st=stats(S.ym),tb=totBudget(),cm=completeMonths(3);
  const recInc=s.recurring.filter(r=>r.type==='inc'&&!catById(r.cat).extra).reduce((a,r)=>a+r.amount,0);
  const curInc=st.inc-st.extraInc,ai=avg(cm,x=>x.inc-x.extraInc)||0,incP=recInc||curInc||ai,src=recInc?'ricorrenti':curInc?'incassate questo mese':'media 3 mesi';
  const fq=s.funds.reduce((a,f)=>a+fundQuota(f),0),dq=s.debts.reduce((a,d)=>a+(debtState(d).bal>0?(d.payment||0):0),0),gq=s.goals.reduce((a,g)=>a+goalQuota(g),0),free=incP-tb-fq-dq-gq;
  const rows=budCats().map(c=>{const sp=st.byCat[c.id]||0,b=c.budget||0,a=cm.length?avg(cm,x=>x.byCat[c.id]||0):null;
    return `<div class="row"><div class="nm"><span class="dot" style="background:${c.color}"></span><span>${esc(c.name)}</span></div>
    <input class="binput num" inputmode="decimal" data-bud="${c.id}" value="${toIn(b)}" placeholder="0,00" aria-label="Tetto ${esc(c.name)}">
    <div class="rowmeta"><span class="num">Speso ${eur(sp)}${b?` · ${pct(sp,b)}%`:''} · ${c.need?'essenziale':'discrezionale'}</span>${a?`<button class="btn sm" data-act="useavg" data-cat="${c.id}" data-v="${a}">Media ${eur0(a)}</button>`:''}</div>
    ${b?`<div class="bar"><div class="${barCls(sp,b)}" style="width:${Math.min(100,sp/b*100).toFixed(1)}%"></div></div>`:''}</div>`}).join('');
  const funds=s.funds.map(f=>{const x=fundStatus(f);const okp=Math.min(100,Math.max(0,x.bal/f.annual*100));
    return `<div class="goal"><div class="gh"><span>${esc(f.name)}</span><span class="num">${eur0(x.bal)} / ${eur0(f.annual)}</span></div>
     <p>Scadenza a ${MONTHS[f.due-1]} · quota ${eur(fundQuota(f))}/mese${x.short?` · <b style="color:var(--bad)">alla scadenza mancheranno ${eur0(x.short)}</b>`:''}</p>
     <div class="bar" style="margin-bottom:10px"><div style="width:${okp.toFixed(1)}%;background:${x.short?'var(--warn)':'var(--good)'}"></div></div>
     <div class="btns"><button class="btn sm pri" data-act="fundpay" data-id="${f.id}">Registra il pagamento</button><button class="btn sm" data-act="form" data-k="fund" data-id="${f.id}">Modifica</button></div></div>`}).join('');
  const debts=[...s.debts].map(d=>({d,x:debtState(d)})).sort((a,b)=>(b.d.rate||0)-(a.d.rate||0));
  const debtsH=debts.map(({d,x},i)=>{const end=x.n===null?null:addM(curYm(),x.n);
    return `<div class="goal"><div class="gh"><span>${esc(d.name)}${x.bal>0&&i===0&&debts.length>1?' <span class="tag">rimborsa prima questo</span>':''}</span><span class="num">${eur0(x.bal)}</span></div>
     <p>Tasso ${((d.rate||0)/100).toLocaleString('it-IT')}% · rata ${eur(d.payment||0)}${x.bal===0?' · <b style="color:var(--good)">estinto</b>':x.n===null?' · <b style="color:var(--bad)">la rata non copre gli interessi</b>':` · fine ${mLabel(end).toLowerCase()} · interessi futuri ${eur0(x.int)}`}</p>
     <div class="btns"><button class="btn sm pri" data-act="debtpay" data-id="${d.id}">+ Rata</button><button class="btn sm" data-act="form" data-k="debt" data-id="${d.id}">Modifica</button></div></div>`}).join('');
  const g=s.goals;
  return monthNav('Piano')+offlineBanner()+`<section class="panel"><h2>Il piano del mese</h2><table class="sumtable"><tr><td>Entrate previste <small class="mut">(${src})</small></td><td class="num">${eur(incP)}</td></tr>
    <tr><td>Tetti di spesa</td><td class="num">−${eur(tb)}</td></tr>${fq?`<tr><td>Accantonamenti</td><td class="num">−${eur(fq)}</td></tr>`:''}${dq?`<tr><td>Rate dei debiti</td><td class="num">−${eur(dq)}</td></tr>`:''}<tr><td>Quote obiettivi</td><td class="num">−${eur(gq)}</td></tr>
    <tr class="tot"><td>Non assegnato</td><td class="num" style="${free<0?'color:var(--bad)':''}">${eur(free)}</td></tr></table>
    <p class="note">${free<0?'Stai pianificando più di quanto entra: abbassa qualche tetto o allunga un obiettivo.':incP?'Ogni euro non assegnato tende a sparire: destinalo a un obiettivo o al fondo emergenza.':'Aggiungi lo stipendio tra le voci ricorrenti (Altro → Voci ricorrenti).'}${st.extraInc?` Questo mese hai ricevuto ${eur(st.extraInc)} di mensilità aggiuntiva: il consulente ti suggerisce dove metterla.`:''}</p></section>
   ${fold('ptetti','Tetti per categoria <small>al mese</small>',rows+'<p class="note">Lascia vuoto per nessun tetto. Accantonamenti e rate dei debiti sono gestiti a parte.</p>',true)}
   ${fold('pfondi','Accantonamenti <small>spese annuali</small>',(funds||'<p class="empty">Assicurazione auto, bollo, regali di Natale, manutenzioni: dividi la spesa annuale in quote mensili e non arriva più come una sorpresa.</p>')+'<button class="btn sm" data-act="form" data-k="fund" style="margin-top:8px">+ Nuovo accantonamento</button>',false)}
   ${fold('pemer','Fondo emergenza',`<p style="margin:0;font:600 26px Fraunces,Georgia,serif" class="num">${eur(emerValue())}</p><p class="note">${s.emergencyAcc?'Collegato al conto <b>'+esc(accName(s.emergencyAcc))+'</b>: si aggiorna da solo.'+dupNote(s.emergencyAcc):'Inserito a mano. Collegalo a un conto risparmio per non aggiornarlo più.'}</p><button class="btn sm" data-act="form" data-k="emer" style="margin-top:8px">Modifica</button>`,false)}
   ${fold('pobi','Obiettivi',(g.length?g.map(x=>{const sv=goalSaved(x),p=x.target?Math.min(1,sv/x.target):0,q=goalQuota(x),n=monthsTo(x.deadline);
     return `<div class="goal"><div class="gh"><span>${esc(x.name)}</span><span class="num">${eur0(sv)} / ${eur0(x.target)}</span></div>
     <p>${sv>=x.target?'Obiettivo raggiunto.':n?`Metti da parte <b class="num">${eur(q)}</b> al mese per ${n} ${n===1?'mese':'mesi'}.`:'Nessuna scadenza.'}${x.acc?' · sul conto '+esc(accName(x.acc))+dupNote(x.acc):''}</p>
     <div class="bar" style="margin-bottom:10px"><div style="width:${(p*100).toFixed(1)}%;background:var(--good)"></div></div>
     <div class="btns"><button class="btn sm pri" data-act="${x.acc?'goalgiro':'form'}" data-k="contrib" data-id="${x.id}">+ Versa</button><button class="btn sm" data-act="form" data-k="goal" data-id="${x.id}">Modifica</button></div></div>`}).join(''):'<p class="empty">Dai un nome e una cifra a quello per cui risparmi: l\'app calcola la quota mensile.</p>')+'<button class="btn sm" data-act="form" data-k="goal" style="margin-top:8px">+ Nuovo obiettivo</button>',false)}
   ${fold('pscad','Scadenze <small>bollo, tasse, rinnovi</small>',deadlinesBody(),(s.deadlines||[]).length>0)}
   ${fold('pdebiti','Debiti e finanziamenti',(debtsH||'<p class="empty">Nessun debito registrato. Se hai un finanziamento, rate o una carta revolving, inseriscili: l\'app calcola quando finiscono e quanto costano.</p>')+'<button class="btn sm" data-act="form" data-k="debt" style="margin-top:8px">+ Nuovo debito</button>',debts.length>0)}`},

consulente(){return monthNav('Consulente')+advisorCompact()},

opportunita(){return oppView()},

altro(){const items=[['xauto','Apple Pay e Siri','Registra le spese dal pagamento o con la voce'],['opportunita','Opportunità','Entrate extra e quanto rende il tuo tempo'],['xconti','Conti e metodi','Saldi, tipi di conto, correzioni'],['xric','Voci ricorrenti','Stipendio, affitto, abbonamenti'],['xcat','Categorie','Nomi, essenziali e discrezionali'],['xprom','Promemoria e calendario','Sera, mattino e scadenze sul telefono'],['xdati','Dati','Esporta e importa CSV'],['xvoce','Voce di Atlas','Scegli la voce e la velocità'],['xsic','Sicurezza','Dispositivi 2FA, blocco, controlli']];
  return `<header class="top"><h1 style="text-align:left"><span class="kick">Impostazioni e strumenti</span>Altro</h1></header>
   <section class="panel menu">${items.map(([k,t,d])=>`<button class="tx" data-go="${k}"><span class="ic" style="background:var(--olive)">${t.slice(0,2)}</span><span><span class="t1">${t}</span><span class="t2">${d}</span></span><span class="am" aria-hidden="true">›</span></button>`).join('')}</section>
  <section class="panel ver"><div><b>Atlas</b><span>versione ${APP_V}${S.newV?' · disponibile '+esc(S.newV):''}</span></div><button class="btn sm" data-act="updcheck">${S.newV?'Aggiorna ora':'Controlla aggiornamenti'}</button></section>`},

xvoce(){const vs='speechSynthesis' in window?itVoices():[],cur=itVoice&&itVoice.voiceURI,rate=Number(ls.get('vrate'))||1;
  return backNav('Altro','Voce di Atlas')+`<section class="panel"><h2>Voci italiane sul telefono <small>${vs.length}</small></h2>
   ${vs.length?vs.map((v,i)=>`<button class="tx vrow${v.voiceURI===cur?' on':''}" data-act="vpick" data-v="${esc(v.voiceURI)}"><span class="ic" style="background:var(--olive)">${ico('vol')}</span><span><span class="t1">${esc(v.name)}</span><span class="t2">${i===0?'la più naturale disponibile':vScore(v)<0?'voce di effetto':'voce di sistema'}${v.voiceURI===cur?' · in uso':''}</span></span><span class="am">${v.voiceURI===cur?'✓':'Prova'}</span></button>`).join(''):'<p class="empty-s">Nessuna voce italiana disponibile in questo momento.</p>'}
   <label class="field" style="margin-top:12px">Velocità <input type="range" id="vrate" min="0.8" max="1.2" step="0.05" value="${rate}"></label>
   <button class="btn pri" data-act="vtest">Ascolta una prova</button></section>
  <section class="panel"><h2>Perché non trovi la voce scaricata</h2><p class="note" style="margin-top:0">Apple non concede alle web app le voci scaricate (Premium e Avanzate) né quella di Siri: Atlas può usare solo le voci di sistema elencate qui sopra. Scaricarne altre non cambia questa lista.</p>
   <p class="note">Atlas sceglie da solo la più naturale tra quelle disponibili. Se ne preferisci un'altra, toccala: la ricorda. Una velocità un po' sotto 1 la rende meno meccanica.</p></section>`},
xconti(){const s=S.settings;return backNav('Altro','Conti e metodi')+`<section class="panel"><h2>Conti <button class="btn sm" data-act="form" data-k="acc">+ Nuovo</button></h2>${s.accounts.map(a=>{const b=balanceOf(a);return `<button class="tx" data-act="form" data-k="acc" data-id="${a.id}"><span class="ic" style="background:var(--olive)">${initials(a.name)}</span><span><span class="t1">${esc(a.name)}</span><span class="t2">${esc(KINDS[kindOf(a)])}${a.since?' · allineato il '+esc(dLabel(a.since).toLowerCase()):''}</span></span><span class="am num">${b===null?'<span class="tag">imposta saldo</span>':eur(b)}</span></button>`}).join('')}<button class="btn full" data-act="accver" data-v="${esc((s.accounts.find(a=>kindOf(a)==='conto')||s.accounts[0]||{}).id||'')}" style="margin-top:10px">Il saldo non torna? Verifica un conto</button><p class="note">Solo nomi generici: mai IBAN o numeri di carta. Usa il tipo "Conto risparmio" per i soldi messi da parte: non entrano nel disponibile di tutti i giorni.</p></section>`},

xric(){const r=S.settings.recurring,recExp=r.filter(x=>x.type!=='inc'),annual=recExp.reduce((a,x)=>a+x.amount*12,0);
  return backNav('Altro','Voci ricorrenti')+`<section class="panel"><h2>Ogni mese <button class="btn sm" data-act="form" data-k="rec">+ Nuova</button></h2>${r.length?[...r].sort((a,b)=>b.amount-a.amount).map(x=>`<button class="tx" data-act="form" data-k="rec" data-id="${x.id}"><span class="ic" style="background:${catById(x.cat).color}">${initials(x.desc)}</span><span><span class="t1">${esc(x.desc)}</span><span class="t2">Giorno ${x.day} · ${esc(catById(x.cat).name)} · ${esc(accName(x.acc))}</span></span><span class="am num ${x.type==='inc'?'inc':''}">${x.type==='inc'?'+':''}${eur(x.amount)}${x.type!=='inc'?`<span class="t2" style="font-weight:500">${eur0(x.amount*12)}/anno</span>`:''}</span></button>`).join('')+(recExp.length?`<p class="note">Le uscite ricorrenti costano <b class="num">${eur(annual)}</b> l'anno.</p>`:''):'<p class="empty">Affitto, bollette, abbonamenti, stipendio, rate: inseriti una volta, registrati da soli ogni mese.</p>'}</section>`},

xcat(){return backNav('Altro','Categorie')+`<section class="panel"><h2>Categorie <button class="btn sm" data-act="form" data-k="cat">+ Nuova</button></h2>
   <p class="note" style="margin:0 0 6px">Uscite</p><div class="chips">${cats('exp').filter(c=>!c.fund&&!c.debt&&!c.opp).map(c=>`<button class="chip" data-act="form" data-k="cat" data-id="${c.id}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</button>`).join('')}</div>
   <p class="note" style="margin:12px 0 6px">Entrate</p><div class="chips">${cats('inc').filter(c=>!c.opp).map(c=>`<button class="chip" data-act="form" data-k="cat" data-id="${c.id}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</button>`).join('')}</div>
   <p class="note">Le categorie di accantonamenti, debiti e opportunità si gestiscono dalle rispettive sezioni.</p></section>`},

xauto(){const step=(n,t,d)=>`<li><b>${t}</b>${d?`<span>${d}</span>`:''}</li>`;
  return backNav('Altro','Apple Pay e Siri')+`<section class="panel"><h2>Come funziona</h2><p style="margin:0;font-size:15px">Un <b>Comando rapido</b> dell'iPhone mette i dati del pagamento negli appunti. Quando apri Atlas tocchi l'icona <b>Incolla</b> nella barra dei comandi e la spesa è già compilata: controlli e registri.</p>
   <p class="note">Tutto resta sul telefono: nessun server riceve i tuoi pagamenti, la cifratura end-to-end resta intatta. Funziona anche con più pagamenti in fila.</p></section>
  <details class="panel fold" data-fold="apay" open><summary><h2>Apple Pay: automazione</h2></summary><div class="fb"><ol class="steps big">
   ${step(1,'Apri Comandi rapidi → Automazione → +','Scegli <b>Wallet</b> (su iOS 17-25 si chiama <b>Transazione</b>), seleziona le carte, imposta <b>Esegui immediatamente</b> e tocca Avanti.')}
   ${step(2,'Nuova automazione vuota → aggiungi l\'azione «Testo»','Scrivi <code>ATLAS|</code> poi inserisci la variabile <b>Input comando rapido → Importo</b>, poi <code>|</code>, la variabile <b>Esercente</b>, poi <code>|</code> e la variabile <b>Carta</b>. Risultato: <code>ATLAS|Importo|Esercente|Carta</code>')}
   ${step(3,'Aggiungi «Ottieni appunti», poi «Se»','Condizione: <b>Appunti</b> contiene <code>ATLAS|</code>. Dentro "Se": azione <b>Testo</b> con Appunti, a capo, e il Testo del passo 2. In "Altrimenti": il Testo del passo 2. Così più pagamenti si accumulano.')}
   ${step(4,'Aggiungi «Copia negli appunti»','Usa il risultato di "Se".')}
   ${step(5,'Facoltativo: «Mostra notifica»','Es. "Spesa di [Importo] da registrare in Atlas".')}</ol>
   <p class="note">Versione semplice: salta il passo 3 e copia direttamente il Testo del passo 2 (tiene solo l'ultimo pagamento).</p></div></details>
  <details class="panel fold" data-fold="asiri"><summary><h2>Siri: «Ehi Siri, spesa Atlas»</h2></summary><div class="fb"><ol class="steps big">
   ${step(1,'Comandi rapidi → + → rinomina in «Spesa Atlas»','Il nome è la frase da dire a Siri.')}
   ${step(2,'Azione «Detta testo»','Lingua italiano.')}
   ${step(3,'Azione «Testo»','<code>ATLAS|SAY|</code> seguito dalla variabile <b>Testo dettato</b>.')}
   ${step(4,'«Copia negli appunti» e «Mostra notifica»','Poi apri Atlas e tocca Incolla: capisce spese («pizza 18 carta»), impegni («dentista domani alle 15») e attività.')}</ol>
   <p class="note">Limite di iOS: un Comando rapido non può aprire direttamente una web app installata sulla Home (aprirebbe Safari, dove non hai effettuato l'accesso). Per questo passiamo dagli appunti.</p></div></details>
  <section class="panel"><h2>Prova adesso</h2><p style="margin:0 0 10px;font-size:15px">Copia questa riga e tocca Incolla nella Home:</p><div class="secret">ATLAS|12,50|Bar Centrale|Carta</div></section>`},
xprom(){return backNav('Altro','Promemoria e calendario')+`<section class="panel"><h2>Promemoria sul telefono</h2>
   <p style="margin:0 0 12px;font-size:15px">L'app non può inviarti notifiche da sola senza un server. Il modo affidabile e privato è il <b>calendario del telefono</b>: scarichi un evento che si ripete ogni giorno e la notifica arriva anche ad app chiusa.</p>
   <div class="prow"><label class="field">Promemoria serale<input id="t-sera" type="time" value="21:30"></label><button class="btn pri" data-act="icsday" data-v="sera">Aggiungi al calendario</button></div>
   <div class="prow"><label class="field">Briefing del mattino<input id="t-mattina" type="time" value="08:00"></label><button class="btn pri" data-act="icsday" data-v="mattina">Aggiungi al calendario</button></div>
   <p class="note">Apri il file scaricato e scegli "Aggiungi tutto". La notifica porta il link all'app. Se hai già il promemoria nell'app Promemoria, non serve quello serale.</p></section>
  <section class="panel"><h2>Scadenze <small>${(S.settings.deadlines||[]).length}</small></h2>${deadlinesBody()}</section>`},

xdati(){const last=ls.get('lastExport');return backNav('Altro','Dati')+`<section class="panel"><h2>Copia dei dati</h2><div class="btns"><button class="btn" data-act="export">Esporta CSV</button><label class="btn" style="display:inline-flex;align-items:center">Importa CSV<input type="file" id="imp" accept=".csv,text/csv" hidden></label></div>
   <p class="note">${last?'Ultima esportazione: '+esc(dLabel(last).toLowerCase())+'.':'Non hai ancora esportato.'} Il file si apre con Excel o Numbers. L'import accetta i CSV di questa app.</p>
   <p class="note"><b>Attenzione:</b> il CSV non è cifrato. Se lo esporti, tienilo in un posto sicuro e cancellalo quando non serve.</p></section>
   <section class="panel"><h2>Backup cifrato</h2><p style="margin:0 0 12px;font-size:15px">Una copia completa e <b>illeggibile senza la tua frase</b>: ti protegge se il server perde o cancella i dati. Salvala su iCloud Drive o su un disco.</p>
   <div class="btns"><button class="btn pri" data-act="bkexp">Scarica backup cifrato</button><label class="btn" style="display:inline-flex;align-items:center">Ripristina<input type="file" id="bkimp" accept=".atlas,application/json" hidden></label></div>
   <p class="note">${ls.get('lastBackup')?'Ultimo backup: '+esc(dLabel(ls.get('lastBackup')).toLowerCase())+'.':'Nessun backup ancora.'} Il ripristino aggiunge e riporta i dati del file, senza cancellare quelli più recenti.</p>
   <p class="note">Sul telefono resta una copia locale <b>cifrata</b> per usare l'app senza connessione.</p></section>`},

xsic(){const c=S.settings.secChecks||{},last=ls.get('lastExport'),expOk=!!last&&last>=addDays(todayStr(),-35);
  const items=[['gh2fa','Verifica in due passaggi attiva sull\'account GitHub'],['sb2fa','Verifica in due passaggi attiva sull\'account Supabase'],['signup','Supabase → Authentication → Sign In / Providers: "Allow new users to sign up" disattivato'],['pw12','Supabase → lunghezza minima password impostata a 12 caratteri'],['branch','GitHub: protezione del ramo main attiva (verificata)'],['factor2','Secondo dispositivo 2FA aggiunto nell\'app'],['vpaper','Frase segreta e codice di recupero scritti su carta'],['sqlclean','Supabase: eseguito lo script 02-cleanup.sql (vecchie tabelle eliminate)']];
  return backNav('Altro','Sicurezza')+`<section class="panel"><h2>Accesso</h2><p style="margin:0 0 10px;font-size:15px">Accesso: <b>${esc(S.email||'')}</b> con codice dal telefono.</p>
   <div class="btns"><button class="btn" data-act="factors">Dispositivi 2FA</button><button class="btn del" data-act="logout">Esci</button><button class="btn del" data-act="logoutall">Esci da tutti i dispositivi</button></div>
   <p class="note" style="margin:14px 0 6px">Blocco automatico dopo inattività (su questo dispositivo):</p><div class="chips">${[["1","1 ora"],["8","8 ore"],["24","24 ore"],["168","7 giorni"]].map(([h,l])=>`<button class="chip ${lockH()===Number(h)?'on':''}" data-act="lockset" data-v="${h}">${l}</button>`).join('')}</div><p class="note" style="margin:8px 0 0">Dopo questo tempo serve di nuovo email, password e codice.</p></section>
  <section class="panel"><h2>Cifratura end-to-end <span class="tag good">attiva</span></h2>
   <p style="margin:0 0 10px;font-size:15px">I dati sono cifrati sul telefono (AES-256) con la tua frase segreta: sul server c'è solo testo illeggibile.</p>
   <p class="note" style="margin:0 0 6px">Richiedi la frase quando torni nell'app dopo:</p><div class="chips">${[[0,'Subito'],[1,'1 minuto'],[5,'5 minuti'],[15,'15 minuti']].map(([m,l])=>`<button class="chip ${lockMin()===m?'on':''}" data-act="lockmin" data-v="${m}">${l}</button>`).join('')}</div>
   <div class="btns" style="margin-top:12px"><button class="btn" data-act="form" data-k="vpass">Cambia frase</button><button class="btn" data-act="form" data-k="vcode">Nuovo codice di recupero</button><button class="btn" data-act="locknow">Blocca ora</button></div>
   <div class="biobox"><p style="margin:14px 0 8px;font-size:15px"><b>Face ID</b> · ${bioGet()?'attivo su questo dispositivo dal '+esc(dLabel(bioGet().at).toLowerCase()):'non attivo'}</p>
   ${bioGet()?'<button class="btn" data-act="biooff">Disattiva Face ID</button>':'<button class="btn" data-act="form" data-k="bio">Attiva Face ID</button>'}
   <p class="note" style="margin:8px 0 0">Face ID sblocca la stessa chiave della frase, senza mai inviarla. Ogni 14 giorni la frase ti viene chiesta comunque, così non la dimentichi.</p></div></section>
  <details class="panel fold" data-fold="seclog"${ls.get('fold.seclog')==='1'?' open':''}><summary><h2>Registro accessi</h2></summary><div class="fb">${(()=>{const l=itemsOf('log').sort((a,b)=>b.at.localeCompare(a.at)).slice(0,20);
    return l.length?l.map(x=>`<div class="logrow"><b>${esc(LOGL[x.t]||x.t)}</b><span>${esc(x.d||'')}${x.dev?' · '+esc(x.dev):''}</span><time>${esc(new Date(x.at).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</time></div>`).join('')+'<p class="note">Se vedi uno sblocco che non riconosci: cambia subito password e frase.</p>':'<p class="empty-s">Nessun evento ancora.</p>'})()}</div></details>
  <section class="panel"><h2>Controlli di sicurezza <small>${items.filter(([k])=>c[k]).length+(expOk?1:0)}/${items.length+1}</small></h2>
   ${items.map(([k,l])=>`<label class="check"><input type="checkbox" data-sec="${k}" ${c[k]?'checked':''}>${l}</label>`).join('')}
   <label class="check"><input type="checkbox" disabled ${expOk?'checked':''}>Esportazione CSV negli ultimi 35 giorni${expOk?'':' <button class="btn sm" data-act="export" style="margin-left:6px">Esporta ora</button>'}</label></section>
  <details class="panel fold"><summary><h2>Se perdi l'accesso</h2></summary><ol class="steps">
   <li><b>Password dimenticata</b>: nella schermata di accesso usa "Password dimenticata?". Dopo il link servirà comunque il codice 2FA.</li>
   <li><b>Telefono perso</b>: usa il secondo dispositivo 2FA, poi da Altro → Sicurezza → Dispositivi 2FA rimuovi quello perso.</li>
   <li><b>Nessun dispositivo 2FA</b>: accedi al pannello di Supabase (protetto dalla sua verifica in due passaggi), progetto budget-personale → Authentication → Users → il tuo utente, ed elimina il fattore MFA. Al successivo accesso l'app ti farà configurare un nuovo dispositivo. [La voce esatta del menu può cambiare con gli aggiornamenti di Supabase]</li>
   <li><b>Account Supabase inaccessibile</b>: recupera prima l'account Supabase con il suo processo di recupero; senza quello nessuno, nemmeno tu, può leggere i dati.</li>
   <li>In ogni caso, dopo il ripristino cambia la password ed esporta un CSV.</li></ol></details>`}
};

function mFilter(){const q=S.q.trim().toLowerCase(),mt=S.mtype||'all',dset=new Set(S.settings.detr||[]);
  return (S.byM[S.ym]||[]).filter(t=>(!S.mday||t.date===S.mday)&&(mt==='all'||mt==='exp'&&t.type==='exp'&&!isGiro(t)||mt==='inc'&&t.type==='inc'&&!isGiro(t)||mt==='giro'&&isGiro(t)||mt==='730'&&dset.has(t.id))
    &&(!q||(t.note||'').toLowerCase().includes(q)||catById(t.cat).name.toLowerCase().includes(q)||accName(t.acc).toLowerCase().includes(q)||(t.amount/100).toFixed(2).replace('.',',').includes(q.replace('.',','))))}
function listHtml(){const mv=S.mview||'cat',all=mFilter();
  if(!all.length)return `<p class="empty">${(S.byM[S.ym]||[]).length?'Nessun movimento con questi filtri.':'Nessun movimento in '+mLabel(S.ym).toLowerCase()+'.'}</p>`;
  if(mv==='acc'){return S.settings.accounts.map(a=>{const l=all.filter(t=>t.acc===a.id).sort((x,y)=>y.date.localeCompare(x.date)||y.ts-x.ts);if(!l.length&&S.macc!==a.id)return '';const b=balanceOf(a),open=S.macc===a.id,net=l.reduce((s,t)=>s+(t.type==='inc'?t.amount:-t.amount),0);
      return `<section class="panel grp"><button class="gh2" data-act="macc" data-v="${a.id}" aria-expanded="${open}"><span class="ic" style="background:var(--olive)">${initials(a.name)}</span><span class="gn"><b>${esc(a.name)}</b><small>${l.length} ${plur(l.length,'movimento','movimenti')} · ${eurS(net)} nel mese</small></span><b class="num">${b===null?'—':eur(b)}</b><svg aria-hidden="true" class="chev" viewBox="0 0 24 24"><path d="${open?'M6 15l6-6 6 6':'M6 9l6 6 6-6'}"/></svg></button>${open?l.map(t=>txRow(t,true)).join('')||'<p class="empty">Nessun movimento questo mese.</p>':''}</section>`}).join('')}
  if(mv==='cat'){const g={};for(const t of all){const k=isGiro(t)?GIRO:t.cat;if(isGiro(t)&&!shown(t))continue;(g[k]=g[k]||[]).push(t)}
    const tot=Object.values(g).flat().filter(t=>t.type!=='inc').reduce((s,t)=>s+t.amount,0)||1;
    return Object.entries(g).map(([k,l])=>({k,l,v:l.reduce((s,t)=>s+t.amount,0),inc:l[0].type==='inc'&&!isGiro(l[0])})).sort((a,b)=>(a.inc-b.inc)||b.v-a.v).map(({k,l,v,inc})=>{const c=catById(k),open=(S.mopen||[]).includes(k),p=inc?null:pct(v,tot);
      return `<section class="panel grp"><button class="gh2" data-act="mopen" data-v="${esc(k)}" aria-expanded="${open}"><span class="dot" style="background:${c.color}"></span><span class="gn"><b>${esc(c.name)}</b><small>${l.length} ${l.length===1?'movimento':'movimenti'}${inc?' · entrate':''}</small></span><b class="num ${inc?'inc':''}">${inc?'+':''}${eur(v)}</b><svg aria-hidden="true" class="chev" viewBox="0 0 24 24"><path d="${open?'M6 15l6-6 6 6':'M6 9l6 6 6-6'}"/></svg></button>
       ${p!==null?`<div class="gbar"><div style="width:${p}%;background:${c.color}"></div><span class="num">${p}%</span></div>`:''}${open?`<div class="gl">${l.sort((x,y)=>y.date.localeCompare(x.date)||y.ts-x.ts).map(t=>txRow(t)).join('')}</div>`:''}</section>`}).join('')}
  const l=all.filter(shown).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts),g={};for(const t of l)(g[t.date]=g[t.date]||[]).push(t);
  return `<section class="panel daylist">`+Object.keys(g).map(d=>{const net=g[d].reduce((s,t)=>s+(isGiro(t)?0:t.type==='inc'?t.amount:-t.amount),0);
    return `<div class="dh"><span>${dLabel(d)}</span><span class="num">${eurS(net)}</span></div>${g[d].map(t=>txRow(t)).join('')}`}).join('')+`</section>`}

