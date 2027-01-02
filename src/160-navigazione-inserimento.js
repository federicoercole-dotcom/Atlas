/* ---------- navigazione fluida (solo transform/opacity: composited) ---------- */
const tabIdx=v=>{const a=AREAS[areaOf(v)];return a?a.tabs.findIndex(t=>t[0]===v):-1};
function animateMain(kind,dir){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;main.style.opacity='0';requestAnimationFrame(()=>requestAnimationFrame(()=>{main.style.opacity='';animateMain_(kind,dir)}))}
function animateMain_(kind,dir){if(S.view==='home'){main.animate([{opacity:0},{opacity:1}],{duration:320});return} /* la Home è fissa allo schermo: una trasformazione di `main` la sposterebbe */
  const fr=kind==='tab'?[{opacity:0,transform:`translate3d(${dir*22}px,0,0)`},{opacity:1,transform:'none'}]:kind==='out'?[{opacity:0,transform:'scale(1.03)'},{opacity:1,transform:'none'}]:[{opacity:0,transform:'translate3d(0,10px,0)'},{opacity:1,transform:'none'}];
  main.animate(fr,{duration:kind==='tab'?240:320,easing:'cubic-bezier(.2,.8,.2,1)'})}
let portalBusy=false;
function portal(el,area,swap){const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,W=innerWidth,H=innerHeight,size=Math.max(56,Math.min(r.width,r.height));
  const R=Math.hypot(Math.max(cx,W-cx),Math.max(cy,H-cy)),s=(R*2.05)/size;portalBusy=true;
  const o=document.createElement('div');o.className='portal a-'+area;o.style.cssText=`left:${cx-size/2}px;top:${cy-size/2}px;width:${size}px;height:${size}px`;document.body.appendChild(o);
  el.classList.add('hit');
  const a=o.animate([{transform:'scale(.6)',opacity:.0},{transform:'scale(1.15)',opacity:1,offset:.22},{transform:`scale(${s})`,opacity:1}],{duration:480,easing:'cubic-bezier(.65,0,.25,1)',fill:'forwards'});
  const done=()=>{swap();requestAnimationFrame(()=>{o.animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease-out',fill:'forwards'}).onfinish=()=>{o.remove();portalBusy=false}})};
  a.onfinish=done;setTimeout(()=>{if(o.isConnected&&portalBusy&&a.playState!=='finished'){a.cancel();done()}},900)}

/* inserimento universale dalla Home */
const WD=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
/* «15 gennaio» e «alle 18 e mezza» diventano 15/1 e 18:30 prima di cercare giorno e ora */
const WM='gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
function parseWhen(text){text=text.replace(new RegExp('\\b(\\d{1,2})[°º]?\\s+(?:di )?('+WM.join('|')+')(?:\\s+(\\d{4}))?\\b','i'),(m,d,mo,y)=>d+'/'+(WM.indexOf(mo.toLowerCase())+1)+(y?'/'+y:'')).replace(/\b(alle|ore|le)\s+(\d{1,2}) e (mezz[ao]|un quarto|\d{2})\b/i,(m,a,h,x)=>a+' '+h+':'+(/^m/i.test(x)?'30':/^u/i.test(x)?'15':x));
  let low=' '+text.toLowerCase().replace(/lunedi\b/g,'lunedì').replace(/martedi\b/g,'martedì').replace(/mercoledi\b/g,'mercoledì').replace(/giovedi\b/g,'giovedì').replace(/venerdi\b/g,'venerdì')+' ';let date=null,time=null;const used=[];
  const tm=low.match(/\b(?:alle|ore|per le|dalle)\s+(\d{1,2})(?:[:.](\d{2}))?\b|\b(\d{1,2})[:.](\d{2})\b/);if(tm){const h=Number(tm[1]||tm[3]),m=Number(tm[2]||tm[4]||0);if(h<24&&m<60){time=pad(h)+':'+pad(m);used.push(tm[0])}}
  if(/\bdopodomani\b/.test(low)){date=addDays(todayStr(),2);used.push('dopodomani')}else if(/\bdomani\b/.test(low)){date=addDays(todayStr(),1);used.push('domani')}else if(/\boggi\b|\bstasera\b|\bstamattina\b/.test(low)){date=todayStr();used.push((low.match(/\boggi\b|\bstasera\b|\bstamattina\b/))[0])}
  if(!date){for(let i=0;i<7;i++){const re=new RegExp('\\b(?:(?:il|di|questo|prossimo)\\s+)?'+WD[i]+'(?:\\s+prossimo)?(?=\\s)');const mm=low.match(re);if(mm){let n=(i-new Date(todayStr()+'T12:00:00').getDay()+7)%7;if(n===0)n=7;date=addDays(todayStr(),n);used.push(mm[0]);break}}}
  if(!date){const dm=low.match(/\b(?:il\s+)?(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\b/);if(dm&&!(tm&&tm[0].includes(dm[0]))){let y=dm[3]?Number(dm[3].length===2?'20'+dm[3]:dm[3]):Number(todayStr().slice(0,4));const d=y+'-'+pad(Number(dm[2]))+'-'+pad(Number(dm[1]));if(!dm[3]&&d<todayStr())y++;date=y+'-'+pad(Number(dm[2]))+'-'+pad(Number(dm[1]));used.push(dm[0])}}
  if(!date){const dm=low.match(/\bil\s+(\d{1,2})\b(?!\s*(?:€|euro))/);if(dm&&Number(dm[1])>=1&&Number(dm[1])<=31){let ym=curYm();if(Number(dm[1])<Number(todayStr().slice(8)))ym=addM(ym,1);date=ym+'-'+pad(Math.min(Number(dm[1]),dim(ym)));used.push(dm[0])}}
  let title=' '+text+' ';for(const u of used)title=title.replace(new RegExp(u.trim().replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&'),'i'),' ');
  title=title.replace(/\s+(alle|ore|il|di|per|entro|da|a)\s*$/i,' ').replace(/^\s*(ricordami di|ricorda(mi)?|devo|appuntamento( con| dal| dalla)?)\s+/i,'').replace(/\s+/g,' ').trim();
  return {date,time,title:cap(title||'')}}
function say2Go(){const el=document.getElementById('say2');if(!el)return;const raw=el.value.trim();if(!raw)return;el.value='';el.blur();if(/^ATLAS\|/i.test(raw)){handleAtlasText(raw);return}handleSay(raw)}
function routeText(raw){const wt=parseWait(raw);if(wt){openForm('wait',null,wt);return}
  const w=parseWhen(raw),money=/€|\beuro\b|\bspeso\b|\bpagato\b|\bieri\b/i.test(raw);
  if((w.time||w.date)&&!money){if(w.time||/\b(appuntamento|visita|riunione|cena|pranzo|incontro|call|dentista|medico)\b/i.test(raw))openForm('ev',null,{title:w.title,date:w.date||todayStr(),time:w.time||''});else openForm('task',null,{title:w.title,due:w.date});return}
  const r=parseSay(raw);if(r){openEntry(null,{type:r.type,buf:toIn(r.amount).replace(/,00$/,''),cat:r.cat,acc:r.acc||E_defaultAcc(),date:r.date,note:r.note,more:!r.cat||r.date!==todayStr()});if(!r.cat)setTimeout(()=>toast('Scegli la categoria e premi Registra'),60);return}
  openForm('task',null,{title:cap(raw)})}
/* ---------- Apple Pay e Siri: arrivano dagli appunti, tutto resta sul telefono ---------- */
function parseAmt(x){let t=String(x||'').replace(/[^\d,.\-]/g,'');if(!t)return 0;const c=t.lastIndexOf(','),d=t.lastIndexOf('.');
  if(c>=0&&d>=0){t=c>d?t.replace(/\./g,'').replace(',','.'):t.replace(/,/g,'')}else if(c>=0)t=t.replace(/\./g,'').replace(',','.');else if(d>=0&&/\.\d{3}$/.test(t)&&t.split('.').length>=2&&!/\.\d{1,2}$/.test(t))t=t.replace(/\./g,'');
  const n=Math.round(Math.abs(parseFloat(t))*100);return isFinite(n)?n:0}
function parseAtlasClip(txt){const out=[];for(const line of String(txt||'').split(/\r?\n/)){const p=line.split('|').map(x=>x.trim());if((p[0]||'').toUpperCase()!=='ATLAS')continue;
    if(/^say$/i.test(p[1]||'')){const t=p.slice(2).join(' ').trim();if(t)out.push({say:t});continue}
    const amount=parseAmt(p[1]);if(!amount||amount>10000000)continue;out.push({amount,merchant:(p[2]||'').slice(0,60),card:(p[3]||'').slice(0,40)})}return out}
/* conto della carta usata con Apple Pay: nome identico, altrimenti il nome di conto più lungo contenuto nel nome della carta
   (così «Carta Intesa» non finisce sul conto «Intesa» se esiste un conto chiamato proprio «Carta Intesa») */
function cardAcc(card){const c=String(card||'').toLowerCase().trim(),A=S.settings.accounts;if(c){const n=a=>a.name.toLowerCase().trim();
    const a=A.find(a=>n(a)===c)||A.filter(a=>n(a)&&c.includes(n(a))).sort((x,y)=>n(y).length-n(x).length)[0]||A.filter(a=>n(a).includes(c)).sort((x,y)=>n(x).length-n(y).length)[0];if(a)return a.id}
  return (A.find(a=>kindOf(a)==='carta')||A.find(a=>a.id===E_defaultAcc())||A[0])?.id}
function openPay(x){if(!x)return;if(x.say){if(!cmdSay(x.say))routeText(x.say);return}
  const g=parseSay((x.merchant||'spesa')+' '+(x.amount/100).toFixed(2).replace('.',','));
  const lc=learnedCat(x.merchant);openEntry(null,{type:'exp',buf:toIn(x.amount).replace(/,00$/,''),cat:lc||g&&g.cat||null,acc:cardAcc(x.card),date:todayStr(),note:x.merchant?cap(x.merchant.toLowerCase()).slice(0,60):'',more:!(lc||g&&g.cat)});
  setTimeout(()=>toast(lc||g&&g.cat?'Da Apple Pay: controlla e registra':'Da Apple Pay: scegli la categoria'+(S.payQ&&S.payQ.length?' · altre '+S.payQ.length+' in coda':'')),80)}
function handleAtlasText(t){const list=parseAtlasClip(t);if(!list.length){toast('Negli appunti non c\'è niente per Atlas');return false}
  let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;const key=String(h>>>0);if(ls.get('atlas.clip')===key){toast('Queste spese sono già state importate');return true}ls.set('atlas.clip',key);
  S.payQ=list.slice(1);openPay(list[0]);return true}
async function clipImport(){let t='';try{t=await navigator.clipboard.readText()}catch(e){toast('iPhone non ha dato il permesso: tieni premuto nella barra e scegli Incolla');return}
  if(handleAtlasText(t)){try{await navigator.clipboard.writeText('')}catch(e){}}}

