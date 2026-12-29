'use strict';
/* Atlas · cifratura end-to-end.
   Una chiave principale casuale (32 byte) cifra tutto. La chiave principale è salvata sul server
   solo "avvolta" (cifrata) da una chiave derivata dalla frase segreta (PBKDF2-SHA256, 600.000 iterazioni)
   e, in copia, da una derivata dal codice di recupero. La frase e la chiave non lasciano mai il dispositivo.
   Dalla chiave principale (HKDF) derivano: una chiave AES-GCM-256 per i dati e una chiave HMAC
   per rendere illeggibili anche gli identificativi delle righe. */
const Vault=(()=>{
  const C=crypto.subtle,te=new TextEncoder(),td=new TextDecoder();
  const ITER=600000,RITER=200000;
  const b64=u=>{const a=u instanceof Uint8Array?u:new Uint8Array(u);let s='';for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s)};
  const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
  const normPass=p=>String(p||'').normalize('NFKC').trim().replace(/\s+/g,' ');
  const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const normCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  function genCode(){const r=rnd(24);let s='';for(let i=0;i<24;i++)s+=ALPH[r[i]&31];return s.match(/.{4}/g).join('-')}
  async function kek(secret,salt,iter){const base=await C.importKey('raw',te.encode(secret),'PBKDF2',false,['deriveKey']);
    return C.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
  async function wrap(m,secret,iter){const salt=rnd(16),iv=rnd(12),k=await kek(secret,salt,iter);
    const ct=await C.encrypt({name:'AES-GCM',iv,additionalData:te.encode('atlas-master')},k,m);return {salt:b64(salt),iter,w:b64(iv)+'.'+b64(ct)}}
  async function unwrap(salt,iter,w,secret){const k=await kek(secret,unb64(salt),iter);const [iv,ct]=w.split('.');
    return new Uint8Array(await C.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:te.encode('atlas-master')},k,unb64(ct)))}
  async function derive(m){const base=await C.importKey('raw',m,'HKDF',false,['deriveKey']);const salt=new Uint8Array(32);
    const enc=await C.deriveKey({name:'HKDF',hash:'SHA-256',salt,info:te.encode('atlas/enc/v1')},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const mac=await C.deriveKey({name:'HKDF',hash:'SHA-256',salt,info:te.encode('atlas/id/v1')},base,{name:'HMAC',hash:'SHA-256',length:256},false,['sign']);
    return {enc,mac}}
  async function prfKey(prf){const base=await C.importKey('raw',prf,'HKDF',false,['deriveKey']);
    return C.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:te.encode('atlas/bio/v1')},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
  let K=null;const idCache=new Map();
  async function setMaster(m){K=await derive(m);idCache.clear();m.fill(0)}
  const api={
    ready:()=>!!K,
    lock(){K=null;idCache.clear()},
    /* lunga, varia, non solo cifre, non una parola ripetuta, non una fila di tasti o di lettere (abcdef, qwerty) */
    passOk(p){const s=normPass(p).toLowerCase(),fila='abcdefghijklmnopqrstuvwxyz 01234567890 qwertyuiop asdfghjkl zxcvbnm',giu=[...fila].reverse().join('');let n=0;
      for(let i=0;i+3<=s.length;i++){const t=s.slice(i,i+3);if(fila.includes(t)||giu.includes(t))n++}
      return s.length>=14&&new Set(s).size>=8&&!/^[\d\W_]+$/.test(s)&&!/^(.+?)\1+$/.test(s)&&n*2<s.length},
    /* prima configurazione: restituisce il record pubblico da salvare e il codice di recupero da mostrare una volta */
    async create(pass){const m=rnd(32),code=genCode();
      const p=await wrap(m,normPass(pass),ITER),r=await wrap(m,normCode(code),RITER);
      await setMaster(m.slice());m.fill(0);
      return {keys:{v:1,salt:p.salt,iter:p.iter,wrapped:p.w,rsalt:r.salt,riter:r.iter,rwrapped:r.w},code}},
    async unlock(keys,pass){await setMaster(await unwrap(keys.salt,keys.iter,keys.wrapped,normPass(pass)))},
    async unlockWithCode(keys,code){await setMaster(await unwrap(keys.rsalt,keys.riter,keys.rwrapped,normCode(code)))},
    /* nuova frase (serve la vecchia frase o il codice): la chiave principale non cambia, i dati non vanno ricifrati */
    async rewrap(keys,how,secret,newPass){const m=how==='code'?await unwrap(keys.rsalt,keys.riter,keys.rwrapped,normCode(secret)):await unwrap(keys.salt,keys.iter,keys.wrapped,normPass(secret));
      const p=await wrap(m,normPass(newPass),ITER);m.fill(0);return {...keys,salt:p.salt,iter:p.iter,wrapped:p.w}},
    async newCode(keys,pass){const m=await unwrap(keys.salt,keys.iter,keys.wrapped,normPass(pass)),code=genCode();
      const r=await wrap(m,normCode(code),RITER);m.fill(0);return {keys:{...keys,rsalt:r.salt,riter:r.iter,rwrapped:r.w},code}},
    /* Face ID: la chiave principale viene avvolta anche da una chiave derivata dal segreto PRF della passkey */
    async bioWrap(keys,pass,prf){const m=await unwrap(keys.salt,keys.iter,keys.wrapped,normPass(pass));const k=await prfKey(prf),iv=rnd(12);
      const ct=await C.encrypt({name:'AES-GCM',iv,additionalData:te.encode('atlas-bio')},k,m);m.fill(0);return b64(iv)+'.'+b64(ct)},
    async unlockWithPrf(w,prf){const k=await prfKey(prf),[iv,ct]=w.split('.');
      await setMaster(new Uint8Array(await C.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:te.encode('atlas-bio')},k,unb64(ct))))},
    b64,unb64,rnd,
    /* identificativo opaco della riga sul server */
    async rid(id){if(!K)throw new Error('locked');let v=idCache.get(id);if(v)return v;
      const s=new Uint8Array(await C.sign('HMAC',K.mac,te.encode(String(id))));v='v'+b64(s.subarray(0,18)).replace(/\+/g,'-').replace(/\//g,'_');idCache.set(id,v);return v},
    async seal(rowId,obj){if(!K)throw new Error('locked');const iv=rnd(12);
      const ct=await C.encrypt({name:'AES-GCM',iv,additionalData:te.encode(rowId)},K.enc,te.encode(JSON.stringify(obj)));return {iv:b64(iv),ct:b64(ct)}},
    async open(rowId,iv,ct){if(!K)throw new Error('locked');
      return JSON.parse(td.decode(await C.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:te.encode(rowId)},K.enc,unb64(ct))))}
  };
  return Object.freeze(api)})();
