/* ================= utilità ================= */
const pad=n=>String(n).padStart(2,'0');
const grp=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const eur=c=>{c=Math.round(c||0);const neg=c<0;c=Math.abs(c);return (neg?'−':'')+grp(Math.floor(c/100))+','+pad(c%100)+'\u00a0€'};
const eur0=c=>{c=Math.round((c||0)/100);return (c<0?'−':'')+grp(Math.abs(c))+'\u00a0€'};
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const curYm=()=>todayStr().slice(0,7);
const addM=(ym,n)=>{let [y,m]=ym.split('-').map(Number);m+=n;while(m>12){m-=12;y++}while(m<1){m+=12;y--}return y+'-'+pad(m)};
const dim=ym=>{const [y,m]=ym.split('-').map(Number);return new Date(y,m,0).getDate()};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const mLabel=(ym,short)=>{const [y,m]=ym.split('-').map(Number);return cap(new Date(y,m-1,1).toLocaleDateString('it-IT',short?{month:'short'}:{month:'long',year:'numeric'}))};
const dLabel=d=>{const t=todayStr();if(d===t)return 'Oggi';const y=new Date();y.setDate(y.getDate()-1);const ys=y.getFullYear()+'-'+pad(y.getMonth()+1)+'-'+pad(y.getDate());if(d===ys)return 'Ieri';const [a,b,c]=d.split('-').map(Number);return cap(new Date(a,b-1,c).toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short'}))};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clone=o=>JSON.parse(JSON.stringify(o));
const parseEur=s=>{s=String(s??'').trim().replace(/[\s€]/g,'');if(!s)return 0;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=Number(s);return isFinite(n)&&n>=0?Math.round(n*100):NaN};
const toIn=c=>c?(c/100).toFixed(2).replace('.',','):'';
const pct=(a,b)=>b?Math.round(a/b*100):0;
const addDays=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())};
const ymDiff=(a,b)=>{const [y1,m1]=a.split('-').map(Number),[y2,m2]=b.split('-').map(Number);return (y2-y1)*12+(m2-m1)};
const isNetErr=e=>(navigator.onLine===false)||/failed to fetch|networkerror|network request|load failed|timeout|fetch/i.test((e&&(e.message||String(e)))||'');
const MONTHS=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const COLORS=['#8a9a78','#c27a55','#d4a35a','#6f8f8a','#a9798f','#5f7f9a','#b9895f','#7d7a5c','#c9a3a0','#59606b','#9a6b4f','#4f6b4a'];
const NEEDS=['spesa','casa','trasporti','salute','abbonamenti'];
const GIRO='__giro';
const KINDS={conto:'Conto corrente',contanti:'Contanti',carta:'Carta di debito/prepagata',credito:'Carta di credito',risparmio:'Conto risparmio',altro:'Altro'};
const kindOf=a=>a.kind||({contanti:'contanti',carta:'carta',conto:'conto'}[a.id])||'altro';
const parseSigned=x=>{x=String(x??'').trim();const neg=/^[-−]/.test(x);const v=parseEur(x.replace(/^[-−]\s*/,''));return isNaN(v)?NaN:(neg?-v:v)};
const eurS=c=>(c>0?'+':'')+eur(c);
const DEF={v:2,emergency:0,
  accounts:[{id:'carta',name:'Carta'},{id:'contanti',name:'Contanti'},{id:'conto',name:'Conto'}],
  cats:[['spesa','Spesa alimentare'],['casa','Casa e bollette'],['trasporti','Trasporti'],['ristoranti','Ristoranti e bar'],['shopping','Shopping'],['salute','Salute'],['svago','Svago'],['abbonamenti','Abbonamenti'],['regali','Regali'],['altro','Altro']].map(([id,name],i)=>({id,name,type:'exp',budget:0,color:COLORS[i],need:NEEDS.includes(id)}))
   .concat([['stipendio','Stipendio'],['extra','Entrate extra'],['rimborsi','Rimborsi']].map(([id,name],i)=>({id,name,type:'inc',budget:0,color:COLORS[(i+3)%12]}))),
  recurring:[],goals:[]};

