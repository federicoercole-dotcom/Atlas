/* ---------- salute: import dal comando «Atlas Salute» ---------- */
const HK_KEYS={passi:'steps',steps:'steps',kcal:'kcal',energia:'kcal',calorie:'kcal',attiva:'kcal',esercizio:'exm',exercise:'exm',minuti:'exm',riposo:'rhr',rhr:'rhr',battito:'rhr',hrv:'hrv',vo2:'vo2',vo2max:'vo2',sonno:'sleep',sleep:'sleep',peso:'weight',weight:'weight'};
const HK_RANGE={steps:[0,100000],kcal:[0,10000],exm:[0,600],rhr:[25,150],hrv:[5,300],vo2:[10,90],sleep:[0,16],weight:[30,300]};
function parseHealth(txt){const vals={},s=String(txt||'');let m;const re=/([a-zA-Zàèéìòù0-9]+)\s*[=:]\s*(\d[\d.,:]*)/g;
  const dm=s.match(/\b(?:d|data|date)\s*[=:]\s*(\d{4}-\d\d-\d\d)/i);
  while((m=re.exec(s))){const k=HK_KEYS[m[1].toLowerCase()];if(!k)continue;let raw=m[2].replace(/[.,:]$/,''),v;
    if(k==='sleep'&&/^\d+:\d\d$/.test(raw)){const [h,mi]=raw.split(':').map(Number);v=h+mi/60}
    else{if(['steps','kcal','exm'].includes(k)&&/^\d{1,3}([.,]\d{3})+$/.test(raw))raw=raw.replace(/[.,]/g,'');v=parseFloat(raw.replace(',','.'))}
    if(!isFinite(v))continue;if(k==='sleep')v=v>1440?v/3600:v>24?v/60:v;
    if(['steps','kcal','exm','rhr'].includes(k))v=Math.round(v);else v=Math.round(v*10)/10;
    const [lo,hi]=HK_RANGE[k];if(v<lo||v>hi||(v===0&&k!=='exm'))continue;vals[k]=v}
  return {vals,n:Object.keys(vals).length,date:dm?dm[1]:null}}
async function hkImport(txt){if(!/ATLAS-SALUTE/i.test(txt||'')&&!/(passi|riposo|hrv|sonno|steps)\s*[=:]/i.test(txt||'')){toast('Negli appunti non ci sono dati del comando Atlas Salute');S.hkManual=true;draw();return}
  const r=parseHealth(txt);if(!r.n){toast('Nessun valore riconosciuto');return}
  const t=todayStr(),y=addDays(t,-1),by={};for(const [k,v] of Object.entries(r.vals)){if(k==='weight')continue;const d=r.date||(['steps','kcal','exm'].includes(k)?y:t);(by[d]=by[d]||{})[k]=v}
  const items=Object.entries(by).map(([d,vals])=>({...(dayLog(d)||{_k:'daylog',id:nid(),date:d}),...vals,src:'watch'}));
  if(r.vals.weight){const d=r.date||t,cur=bodyLogs().find(x=>x.date===d);items.push({...(cur||{_k:'body',id:nid(),date:d}),weight:r.vals.weight,waist:(cur&&cur.waist)||null})}
  S.hkWait=false;S.hkManual=false;try{ls.set('hkLast',String(Date.now()))}catch(e){}
  if(await saveItems(items))toast(`Importati ${r.n} ${plur(r.n,'valore','valori')} dall'Apple Watch`)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.hkWait&&S.view==='salute'){toast('Tocca «Importa i dati copiati» per salvarli');draw()}});
/* ---------- salute: andamenti e segnali ---------- */
function bpClass(s,d){return s>=140||d>=90?['bad','Alta']:s>=120||d>=70?['warn','Elevata']:['ok','Nella norma']}
function healthNotes(){const out=[],t=todayStr(),rb=hkBase('rhr');
  if(rb){const l=hkSeries('rhr',3).filter(x=>x.date>addDays(t,-3));if(l.length===3&&l.every(x=>x.rhr>=rb+7))out.push(['warn','Battito a riposo alto da 3 giorni',`Circa ${Math.round(l[2].rhr-rb)} battiti sopra il tuo solito. Può essere stanchezza, stress, alcol o un malanno in arrivo: riposa di più e alleggerisci gli allenamenti. Se continua o hai altri sintomi, senti il medico.`])}
  const sl=avgLast('sleep',7);if(sl!=null&&sl<6)out.push(['info','Dormi meno di 6 ore',`Media ${fmt1(sl)} ore negli ultimi 7 giorni. Il sonno è il primo strumento di recupero: prova orari regolari e niente schermi nell'ultima mezz'ora.`]);
  const st=avgLast('steps',7);if(st!=null&&st<4000)out.push(['info','Poco movimento',`Media ${Math.round(st).toLocaleString('it-IT')} passi. Due camminate di 10 minuti al giorno fanno già la differenza.`]);
  const bp=itemsOf('bp').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(-3),hi=bp.filter(x=>x.sys>=140||x.dia>=90).length;
  if(hi>=2)out.push(['warn','Pressione alta in più misurazioni','Due o più misurazioni recenti sopra 140/90: parlane con il tuo medico.']);else if(hi===1)out.push(['info','Una misurazione alta','Rimisurala dopo 5 minuti seduto e tranquillo, alla stessa ora per qualche giorno.']);
  return out}
function hkSpark(field){const t=todayStr(),days=[...Array(14)].map((_,i)=>addDays(t,-13+i)),vals=days.map(d=>{const x=dayLog(d);return x&&x[field]!=null?x[field]:null}),nn=vals.filter(v=>v!=null);
  if(nn.length<2)return '';const mn=Math.min(...nn),mx=Math.max(...nn),r=Math.max(1e-6,mx-mn);return `<div class="hsp">${vals.map(v=>`<i style="height:${v==null?0:15+(v-mn)/r*85}%"></i>`).join('')}</div>`}
function hkTile(label,field,unit,mode){const t=todayStr(),l=hkSeries(field,7);if(!l.length)return `<div class="htile"><em>${label}</em><b class="mut">—</b><span>nessun dato</span></div>`;
  const base=hkBase(field),last=l[l.length-1],v=mode==='avg'?l.reduce((s,x)=>s+x[field],0)/l.length:last[field],f=x=>field==='sleep'||field==='vo2'?fmt1(x):Math.round(x).toLocaleString('it-IT');
  let sub=mode==='avg'?`media ${l.length} ${plur(l.length,'giorno','giorni')}`:shortDate(last.date);
  if(field==='steps')sub+=` · obiettivo ${stepsGoal().toLocaleString('it-IT')}`;else if(base!=null&&mode!=='avg'){const dlt=v-base;sub+=` · di solito ${f(base)}`;if(Math.abs(dlt)>=1)sub+=` (${dlt>0?'+':''}${f(dlt)})`}
  return `<div class="htile"><em>${label}</em><b>${f(v)} <small>${unit}</small></b><span>${sub}</span>${hkSpark(field)}</div>`}
V.salute=function(){const t=todayStr(),rd=readiness(),last=Number(ls.get('hkLast'))||0,notes=healthNotes(),H=GR.health||{steps:[]},bp=itemsOf('bp').sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)),d=dayLog(t)||{},lb=bp[0],bc=lb?bpClass(lb.sys,lb.dia):null;
  return creHead('Crescita','Salute')+`
  <section class="panel rise" style="--i:0"><h2>Apple Watch <small>${last?'aggiornato '+dayName(isoOf(new Date(last))):'mai aggiornato'}</small></h2>
   <div class="hkbtns"><button class="btn pri" data-g="hkrun">Aggiorna da Apple Watch</button><button class="btn${S.hkWait?' pri':''}" data-g="hkpaste">Importa i dati copiati</button></div>
   <p class="note" style="margin:8px 0 0">Il comando «${esc(H.shortcut)}» legge i dati sul telefono e li copia; qui li importi e Atlas li cifra. Non passano da nessun altro servizio.</p>
   ${S.hkManual?`<label class="field" style="margin-top:10px">Incolla il testo del comando<textarea id="hktxt" rows="3" placeholder="ATLAS-SALUTE passi=8123 riposo=58 …"></textarea></label><button class="btn" data-g="hktext">Importa</button>`:''}
   ${fold('hkhow','Come creare il comando «'+esc(H.shortcut)+'»',`<ol class="hsteps">${H.steps.map(([a,b])=>`<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ol><p class="note">${esc(H.note)}</p>`,!last)}</section>
  ${rd?`<section class="panel rise" style="--i:1"><h2>Prontezza di oggi</h2><div class="rdbig ${rd.lvl}"><b>${rd.label}</b><span>${esc(cap(rd.why.join(', ')))}.</span></div><p class="note" style="margin:8px 0 0">${esc(rd.tip)} Calcolata confrontando battito a riposo, HRV e sonno con i tuoi valori delle ultime settimane.</p></section>`:''}
  ${notes.length?`<section class="panel rise" style="--i:2"><h2>Da tenere d'occhio</h2>${notes.map(([tone,a,b])=>`<div class="cnote ${tone}"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</section>`:''}
  <section class="panel rise" style="--i:3"><h2>Ultimi 7 giorni</h2><div class="hgrid">
   ${hkTile('Passi','steps','','avg')}${hkTile('Sonno','sleep','ore','avg')}${hkTile('Battito a riposo','rhr','bpm')}${hkTile('HRV','hrv','ms')}${hkTile('VO2 max','vo2','')}${hkTile('Energia attiva','kcal','kcal','avg')}</div>
   <p class="note" style="margin:8px 0 0">«Di solito» è la tua mediana delle ultime 4 settimane: conta il confronto con te stesso, non con le tabelle.</p></section>
  <section class="panel rise" style="--i:4"><h2>Pressione <small>misurata a mano</small></h2>
   ${lb?`<p class="cbig num">${lb.sys}/${lb.dia}${lb.hr?` <small>· ${lb.hr} bpm</small>`:''}</p><p class="note" style="margin:0 0 10px"><span class="tag ${bc[0]==='ok'?'good':bc[0]}">${bc[1]}</span> ${shortDate(lb.date)} alle ${lb.time}</p>`:''}
   <div class="grid3"><label class="field">Massima<input type="number" inputmode="numeric" id="bps" placeholder="120"></label><label class="field">Minima<input type="number" inputmode="numeric" id="bpd" placeholder="80"></label><label class="field">Battito<input type="number" inputmode="numeric" id="bph" placeholder="facolt."></label></div>
   <button class="btn" data-g="bpsave">Registra pressione</button>
   <p class="note">Misurala seduto, dopo 5 minuti di riposo, braccio all'altezza del cuore. Sopra 140/90 in più misurazioni parlane con il medico.</p></section>
  ${fold('hkday','Inserisci a mano, senza orologio',`<div class="grid3"><label class="field">Passi<input type="number" inputmode="numeric" id="gsteps" value="${d.steps??''}" placeholder="6500"></label><label class="field">Sonno (ore)<input type="text" inputmode="decimal" id="gsleep" value="${d.sleep!=null?String(d.sleep).replace('.',','):''}" placeholder="7"></label><label class="field">Riposo (bpm)<input type="number" inputmode="numeric" id="grhr" value="${d.rhr??''}" placeholder="60"></label></div><button class="btn" data-g="daysave">Salva oggi</button>`,false)}
  <p class="note" style="padding:0 6px">Atlas mostra andamenti e segnali generali, non fa diagnosi. Per sintomi o valori che ti preoccupano, il riferimento è il medico.</p>`};
