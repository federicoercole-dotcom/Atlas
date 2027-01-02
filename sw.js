/* Service worker: l'app si apre anche senza rete. I dati restano su Supabase, cifrati; qui solo i file dell'app. */
const VERSION='2027.01.02-3';
const CACHE='atlas-'+VERSION;
const ASSETS=["./index.html", "style.css?v=2027.01.02-3", "vendor/supabase.js?v=2027.01.02-3", "vault.js?v=2027.01.02-3", "config.js?v=2027.01.02-3", "growth.js?v=2027.01.02-3", "courses.js?v=2027.01.02-3", "listen.js?v=2027.01.02-3", "app.js?v=2027.01.02-3", "manifest.webmanifest", "icon.svg", "icon-192.png", "apple-touch-icon.png", "fonts/fraunces-latin-500-normal.woff2", "fonts/fraunces-latin-600-normal.woff2", "fonts/manrope-latin-400-normal.woff2", "fonts/manrope-latin-500-normal.woff2", "fonts/manrope-latin-600-normal.woff2", "fonts/manrope-latin-700-normal.woff2", "fonts/manrope-latin-800-normal.woff2"];
/* le immagini della Home (circa 600 KB) cambiano di rado: archivio a parte, non si riscaricano a ogni versione.
   Se una cambia, aumentare il numero. Se non arrivano, l'app si installa lo stesso: le prenderà dalla rete */
const CSCENA='scena-1';
const SCENA=["scena/alba.webp", "scena/aurora.webp", "scena/crepuscolo.webp", "scena/mattina.webp", "scena/mezzogiorno.webp", "scena/notte.webp", "scena/pomeriggio.webp", "scena/profondita.png", "scena/tramonto.webp"];
const scena=()=>caches.open(CSCENA).then(c=>Promise.all(SCENA.map(f=>c.match(f).then(m=>m||c.add(f).catch(()=>{})))));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(f=>new Request(f,{cache:'reload'})))).then(scena).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith('atlas-')||k.startsWith('budget-')||k.startsWith('scena-'))&&k!==CACHE&&k!==CSCENA).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(u.pathname.endsWith('version.json'))return; /* sempre dalla rete */
  if(r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html')){
    /* senza `no-cache` il browser può ridare per 10 minuti la pagina vecchia: una versione guasta resterebbe anche dopo la correzione */
    e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',cp));return res}).catch(()=>caches.match('./index.html')));return}
  e.respondWith(caches.match(r).then(m=>m||fetch(r)))});
/* avvisi: il testo arriva cifrato e lo apre iPhone. Va mostrato sempre qualcosa: dopo alcuni avvisi muti Apple cancella l'iscrizione */
self.addEventListener('push',e=>{let n=e.notification||null;if(!n)try{n=e.data.json().notification}catch(x){}n=n||{}; /* iPhone recenti danno l'avviso già letto in e.notification */
  e.waitUntil(self.registration.showNotification(String(n.title||'Atlas'),{body:String(n.body||'Apri Atlas per vedere cosa c\'è.'),lang:'it',icon:'icon-192.png'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const home=new URL('./#home',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():self.clients.openWindow(home)))});
