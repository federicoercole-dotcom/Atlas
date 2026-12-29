(()=>{const db=JSON.parse(sessionStorage.getItem('mockdb')||'null')||{settings:[],transactions:[],recurring_runs:[],vault:[],vault_keys:[]};window.__db=db;const save=()=>sessionStorage.setItem('mockdb',JSON.stringify(db));
let session=null,aal='aal1',factors=[];
function Q(table){let rows=null,filters=[],op='select',payload=null,opts={},single=false,rng=null,lim=null,ord=null;
 const api={select(){return api},eq(c,v){filters.push(r=>r[c]===v);return api},gte(c,v){filters.push(r=>r[c]>=v);return api},lt(c,v){filters.push(r=>r[c]<v);return api},in(c,arr){filters.push(r=>arr.includes(r[c]));return api},
  order(c,o){ord=[c,o&&o.ascending];return api},range(a,b){rng=[a,b];return api},limit(n){lim=n;return api},maybeSingle(){single=true;return api},
  insert(p){op='insert';payload=p;return api},update(p){op='update';payload=p;return api},upsert(p,o){op='upsert';payload=p;opts=o||{};return api},delete(){op='delete';return api},
  then(res,rej){return Promise.resolve(run()).then(res,rej)}};
 function key(t,r){return t==='vault_keys'?r.user_id:t==='vault'?r.user_id+'|'+r.id:t==='settings'?r.user_id:t==='transactions'?r.user_id+r.id:r.user_id+r.rec_id+r.ym}
 function run(){if(window.__offline)return {data:null,error:{message:'TypeError: Failed to fetch'}};if(aal!=='aal2')return op==='select'?{data:single?null:[],error:null}:{error:{code:'42501',message:'rls'}};
  const no=window.__rifiuta&&op!=='select'&&window.__rifiuta(table,op,payload);if(no)return {data:null,error:no}; /* il server risponde con un errore */
  if((table==='vault'||table==='vault_keys')&&window.__noVault)return {data:null,error:{code:'PGRST205',message:'Could not find the table'}};const T=db[table]=db[table]||[];
  if(op==='insert'||op==='upsert'){const arr=Array.isArray(payload)?payload:[payload];for(const p of arr){const r={created_at:new Date().toISOString(),updated_at:new Date().toISOString(),...p};const i=T.findIndex(x=>key(table,x)===key(table,r));
     if(i>=0){if(op==='insert')return {error:{code:'23505',message:'dup'}};if(opts.ignoreDuplicates)continue;T[i]={...T[i],...r,created_at:p.created_at||T[i].created_at}}else T.push(r)}save();return {error:null}}
  let out=T.filter(r=>filters.every(f=>f(r)));
  if(op==='update'){for(const r of out)Object.assign(r,JSON.parse(JSON.stringify(payload)));save();return {data:out.map(r=>({updated_at:r.updated_at})),error:null}}
  if(op==='delete'){db[table]=T.filter(r=>!out.includes(r));save();return {error:null}}
  if(ord)out=out.slice().sort((a,b)=>(a[ord[0]]<b[ord[0]]?-1:1)*(ord[1]?1:-1));
  if(rng)out=out.slice(rng[0],rng[1]+1);if(lim)out=out.slice(0,lim);
  return {data:single?(out[0]||null):JSON.parse(JSON.stringify(out)),error:null}}
 return api}
const cbs=[];
/* 04-avvisi.sql: sostituisce gli avvisi futuri dell'utente */
async function rpc(name,{p}={}){if(name!=='avvisi_programma'||window.__noAvvisi)return {data:null,error:{code:'PGRST202',message:'Could not find the function'}};if(window.__offline)return {data:null,error:{message:'TypeError: Failed to fetch'}};if(aal!=='aal2')return {data:null,error:{code:'42501',message:'rls'}};
 window.__piani=(window.__piani||0)+1;const now=new Date().toISOString();db.avvisi_coda=(db.avvisi_coda||[]).filter(r=>r.stato||(p.length&&r.at<=now)).concat(p.filter(x=>x.at>now).map(x=>({...x,user_id:'u1',stato:null})));save();return {data:p.length,error:null}}
window.supabase={createClient(){return{from:Q,rpc,auth:{
 getSession:async()=>({data:{session}}),onAuthStateChange(cb){cbs.push(cb)},
 signInWithPassword:async({email,password})=>{if(password!=='passwordlunga1')return {error:{message:'Invalid login credentials'}};session={user:{id:'u1',email}};aal='aal1';return {error:null}},
 signUp:async()=>({data:{session:null},error:null}),signOut:async(o)=>{window.__signout=(o&&o.scope)||'global';session=null;cbs.forEach(c=>c('SIGNED_OUT'));return {}},
 resetPasswordForEmail:async()=>({error:null}),updateUser:async()=>({error:null}),
 mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:aal,nextLevel:factors.some(f=>f.status==='verified')?'aal2':aal}}),
  listFactors:async()=>({data:{all:factors,totp:factors}}),
  enroll:async()=>{const f={id:'f'+factors.length,status:'unverified',friendly_name:'Telefono'};factors.push(f);return {data:{id:f.id,totp:{qr_code:'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2210%22 height=%2210%22/>',secret:'ABCDEF123456',uri:'otpauth://totp/x'}}}},
  unenroll:async({factorId})=>{factors=factors.filter(f=>f.id!==factorId);return {error:null}},
  challengeAndVerify:async({factorId,code})=>{if(code!=='123456')return {error:{message:'Invalid TOTP code entered'}};factors.find(f=>f.id===factorId).status='verified';aal='aal2';return {error:null}}}}}}};
})();
