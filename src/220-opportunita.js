/* ================= opportunità ================= */
const OPP_ST={proposta:'Da valutare',attiva:'Attiva',pausa:'In pausa',archiviata:'Archiviata'};
const oppById=id=>(S.settings?.opps||[]).find(o=>o.id===id);
const isOppCatHidden=c=>c.opp&&['archiviata'].includes(oppById(c.opp)?.status);
const parseHours=x=>{x=String(x||'').trim().replace(',','.');const m=x.match(/^(\d+):(\d{1,2})$/);if(m)return Number(m[1])*60+Number(m[2]);const n=Number(x);return isFinite(n)&&n>0?Math.round(n*60):NaN};
const fmtH=min=>{const h=Math.floor(min/60),m=min%60;return h+(m?':'+pad(m):'')+' h'};
function oppStats(o,fromDate){let inc=0,cost=0,min=0;
  for(const t of S.tx.values()){if(fromDate&&t.date<fromDate)continue;if(t.cat===o.incCat)inc+=t.amount;else if(t.cat===o.expCat)cost+=t.amount}
  for(const h of o.hours||[]){if(fromDate&&h.d<fromDate)continue;min+=h.m}
  const tax=Math.round(inc*(o.tax||0)/100),net=inc-tax-cost;return {inc,cost,tax,net,min,rate:min?Math.round(net/(min/60)):null}}
function oppView(){const s=S.settings,ops=s.opps,rate=s.oppRate,mFrom=curYm()+'-01';
  let mNet=0,mMin=0;for(const o of ops){const x=oppStats(o,mFrom);mNet+=x.net;mMin+=x.min}const mRate=mMin?Math.round(mNet/(mMin/60)):null;
  const groups=[['attiva','Attive'],['proposta','Da valutare'],['pausa','In pausa'],['archiviata','Archiviate']];
  const card=o=>{const a=oppStats(o),m=oppStats(o,mFrom),late=o.status==='attiva'&&o.review&&o.review<todayStr(),done=(o.steps||[]).filter(x=>x.done).length;
    const ok=a.rate!==null&&a.rate>=rate;
    return `<div class="goal"><div class="gh"><span>${esc(o.name)}</span><span class="pill ${o.status==='attiva'?'ok':o.status==='proposta'?'media':'info'}" style="font-size:11.5px;padding:2px 8px;border-radius:8px">${OPP_ST[o.status]}</span></div>
     ${o.why?`<p>${esc(o.why)}</p>`:''}
     <p class="num">Netto${o.tax?' dopo tasse ('+o.tax+'%)':' (tasse non stimate)'} ${eur(a.net)} · ${fmtH(a.min)} · <b style="color:${a.rate===null?'var(--muted)':ok?'var(--good)':'var(--bad)'}">${a.rate===null?'— €/ora':eur(a.rate)+'/ora'}</b></p>
     ${o.target?`<p class="num" style="margin:0 0 4px">Questo mese ${eur(m.net)} su ${eur(o.target)} di obiettivo</p><div class="bar" style="margin-bottom:8px"><div style="width:${Math.min(100,Math.max(0,m.net/o.target*100)).toFixed(1)}%;background:var(--good)"></div></div>`:''}
     ${o.review?`<p style="${late?'color:var(--bad);font-weight:700':''}">${late?'Da rivalutare: scadenza passata il ':'Rivaluta entro il '}${esc(dLabel(o.review).toLowerCase())}</p>`:''}
     ${(o.steps||[]).length?`<div style="margin:6px 0 10px"><p class="note" style="margin:0 0 4px">Passi ${done}/${o.steps.length}</p>${o.steps.map(st=>`<label class="check" style="min-height:36px"><input type="checkbox" data-step="${esc(o.id)}|${esc(st.id)}" ${st.done?'checked':''}>${esc(st.t)}</label>`).join('')}</div>`:''}
     <div class="btns">${o.status==='proposta'?`<button class="btn sm pri" data-act="oppst" data-id="${o.id}" data-v="attiva">Sì, lo facciamo</button><button class="btn sm" data-act="oppst" data-id="${o.id}" data-v="pausa">Non ora</button><button class="btn sm del" data-act="oppst" data-id="${o.id}" data-v="archiviata">No</button>`
       :o.status==='attiva'?`<button class="btn sm pri" data-act="form" data-k="opph" data-id="${o.id}">+ Ore</button><button class="btn sm" data-act="oppinc" data-id="${o.id}">+ Incasso</button><button class="btn sm" data-act="oppcost" data-id="${o.id}">+ Costo</button>`
       :`<button class="btn sm" data-act="oppst" data-id="${o.id}" data-v="attiva">Riattiva</button>`}<button class="btn sm" data-act="form" data-k="opp" data-id="${o.id}">Modifica</button></div></div>`};
  return `<header class="top"><h1 style="text-align:left"><span class="kick">Entrate extra</span>Opportunità</h1><button class="btn sm pri" data-act="form" data-k="opp">+ Nuova</button></header>${squadHtml()}
   <section class="kpis"><div class="kpi" style="--c:var(--good)"><span>Netto mese</span><b class="num">${eur0(mNet)}</b></div><div class="kpi" style="--c:var(--sage)"><span>Ore mese</span><b class="num">${fmtH(mMin)}</b></div><div class="kpi" style="--c:var(--clay)"><span>€ per ora</span><b class="num" style="color:${mRate===null?'var(--muted)':mRate>=rate?'var(--good)':'var(--bad)'}">${mRate===null?'—':eur0(mRate)}</b><i>obiettivo ${eur0(rate)}</i></div></section>
   ${ops.length?groups.map(([st,l])=>{const list=ops.filter(o=>o.status===st);return list.length?`<section class="panel"><h2>${l} <small>${list.length}</small></h2>${list.map(card).join('')}</section>`:''}).join('')
     :`<section class="panel"><h2>Come funziona</h2><p style="margin:0 0 10px;font-size:15px">Aggiungi un'idea per guadagnare: parte "da valutare". Quando decidi <b>Sì, lo facciamo</b> diventa attiva e registri ore, incassi e costi.</p><p class="note" style="margin:0">L'app calcola quanto ti rende davvero ogni ora e ti avvisa alla data di revisione se sei sotto il valore del tuo tempo.</p></section>`}
   <section class="panel"><h2>Il valore del tuo tempo <button class="btn sm" data-act="form" data-k="opprate">Modifica</button></h2><p style="margin:0;font:600 24px Fraunces,Georgia,serif" class="num">${eur(rate)}/ora</p><p class="note">Sotto questa soglia un'opportunità ti costa più di quanto rende. Gli incassi entrano nelle tue entrate normali e nel budget.</p></section>`}

