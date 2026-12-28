/* Service worker: l'app si apre anche senza rete. I dati restano su Supabase, cifrati; qui solo i file dell'app. */
const VERSION='2026.12.28-4';
const CACHE='atlas-'+VERSION;
const ASSETS=["./index.html", "style.css?v=2026.12.28-4", "vendor/supabase.js?v=2026.12.28-4", "vault.js?v=2026.12.28-4", "config.js?v=2026.12.28-4", "growth.js?v=2026.12.28-4", "courses.js?v=2026.12.28-4", "listen.js?v=2026.12.28-4", "app.js?v=2026.12.28-4", "manifest.webmanifest", "icon.svg", "icon-192.png", "apple-touch-icon.png", "fonts/fraunces-latin-500-normal.woff2", "fonts/fraunces-latin-600-normal.woff2", "fonts/manrope-latin-400-normal.woff2", "fonts/manrope-latin-500-normal.woff2", "fonts/manrope-latin-600-normal.woff2", "fonts/manrope-latin-700-normal.woff2", "fonts/manrope-latin-800-normal.woff2"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith('atlas-')||k.startsWith('budget-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(u.pathname.endsWith('version.json'))return; /* sempre dalla rete */
  if(r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html')){
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',cp));return res}).catch(()=>caches.match('./index.html')));return}
  e.respondWith(caches.match(r).then(m=>m||fetch(r)))});
/* avvisi: il testo arriva cifrato e lo apre iPhone. Va mostrato sempre qualcosa: dopo alcuni avvisi muti Apple cancella l'iscrizione */
self.addEventListener('push',e=>{let n=e.notification||null;if(!n)try{n=e.data.json().notification}catch(x){}n=n||{}; /* iPhone recenti danno l'avviso già letto in e.notification */
  e.waitUntil(self.registration.showNotification(String(n.title||'Atlas'),{body:String(n.body||'Apri Atlas per vedere cosa c\'è.'),lang:'it',icon:'icon-192.png'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const home=new URL('./#home',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():self.clients.openWindow(home)))});
