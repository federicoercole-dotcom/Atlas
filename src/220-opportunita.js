/* ================= opportunità ================= */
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
  const card=o=>{const a=oppStats(o),m=oppStats(o,mFrom),late=o.status==='attiva'&&o.review&&o.review<todayStr(),done=(o.steps||[]).filter(x=>x.done).length,used=a.inc||a.cost||a.min;
    const ok=a.rate!==null&&a.rate>=rate;
    return `<div class="goal"><div class="gh"><span>${esc(o.name)}</span><button class="btn sm" data-act="form" data-k="opp" data-id="${o.id}">Modifica</button></div>
     ${o.why?`<p>${esc(o.why)}</p>`:''}
     ${used?`<p class="num"><b style="color:${a.rate===null?'var(--muted)':ok?'var(--good)':'var(--bad)'}">${a.rate===null?'ore da segnare':eur(a.rate)+' l\'ora'}</b> · netto ${eur(a.net)} in ${fmtH(a.min)}<br>${o.tax?'dopo tasse al '+o.tax+'%':'tasse non stimate'}</p>`:''}
     ${o.target&&o.status==='attiva'?`<p class="num" style="margin:0 0 4px">Questo mese ${eur0(m.net)} su ${eur0(o.target)}</p><div class="bar" style="margin-bottom:8px"><div style="width:${Math.min(100,Math.max(0,m.net/o.target*100)).toFixed(1)}%;background:var(--good)"></div></div>`:''}
     ${o.review&&o.status==='attiva'?`<p style="${late?'color:var(--bad);font-weight:700':''}">${late?'Da rivalutare: ':'Da rivedere: '}${esc(shortDate(o.review))}</p>`:''}
     ${(o.steps||[]).length?`<div style="margin:6px 0 10px"><p class="note" style="margin:0 0 4px">Passi ${done} su ${o.steps.length}</p>${o.steps.map(st=>`<label class="check" style="min-height:36px"><input type="checkbox" data-step="${esc(o.id)}|${esc(st.id)}" ${st.done?'checked':''}>${esc(st.t)}</label>`).join('')}</div>`:''}
     <div class="btns">${o.status==='proposta'?`<button class="btn sm pri" data-act="oppst" data-id="${o.id}" data-v="attiva">Sì, lo facciamo</button><button class="btn sm" data-act="oppst" data-id="${o.id}" data-v="pausa">Non ora</button><button class="btn sm del" data-act="oppst" data-id="${o.id}" data-v="archiviata">No</button>`
       :o.status==='attiva'?`<button class="btn sm pri" data-act="form" data-k="opph" data-id="${o.id}">+ Ore</button><button class="btn sm" data-act="oppinc" data-id="${o.id}">+ Incasso</button><button class="btn sm" data-act="oppcost" data-id="${o.id}">+ Costo</button>${late?`<button class="btn sm" data-act="oppst" data-id="${o.id}" data-v="pausa">Metti in pausa</button>`:''}`
       :`<button class="btn sm" data-act="oppst" data-id="${o.id}" data-v="attiva">Riattiva</button>`}</div></div>`};
  const by=st=>ops.filter(o=>o.status===st),sec=(t,l)=>l.length?`<section class="panel"><h2>${t} <small>${l.length}</small></h2>${l.map(card).join('')}</section>`:'',old=[...by('pausa'),...by('archiviata')],act=by('attiva');
  const how=ops.length?'':'<section class="panel"><h2>Come funziona</h2><p style="margin:0;font-size:15px">Aggiungi un\'idea con il +: parte «da valutare». Quando decidi <b>Sì, lo facciamo</b> registri ore, incassi e costi, e Atlas calcola quanto ti rende ogni ora.</p></section>';
  const kpis=act.length?`<section class="kpis"><div class="kpi" style="--c:var(--good)"><span>Netto mese</span><b class="num">${eur0(mNet)}</b></div><div class="kpi" style="--c:var(--sage)"><span>Ore mese</span><b class="num">${fmtH(mMin)}</b></div><div class="kpi" style="--c:var(--clay)"><span>€ per ora</span><b class="num" style="color:${mRate===null?'var(--muted)':mRate>=rate?'var(--good)':'var(--bad)'}">${mRate===null?'—':eur0(mRate)}</b></div></section>`:'';
  const sq=squadHtml();
  return backNav('Entrate extra','Opportunità').replace('<span style="width:44px"></span>','<button class="ib" data-act="form" data-k="opp" aria-label="Nuova opportunità">+</button>')+(agentKeys()?sq:'')+kpis+sec('Attive',act)+sec('Da valutare',by('proposta'))+how+(agentKeys()?'':sq)
   +(old.length?fold('oppold',`In pausa e archiviate <small>${old.length}</small>`,old.map(card).join(''),false):'')
   +`<section class="panel"><h2>Il tuo tempo vale ${eur0(rate)} l'ora <button class="btn sm" data-act="form" data-k="opprate">Modifica</button></h2><p class="note" style="margin:0">Sotto questa soglia un'opportunità costa più di quanto rende. Gli incassi entrano nelle entrate normali.</p></section>`}

