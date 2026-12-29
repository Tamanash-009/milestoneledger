const CACHE='milestoneledger-shell-v1';
const FILES=['./','./index.html','./styles.css','./model.mjs','./app.mjs','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('milestoneledger-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,url=new URL(r.url);if(r.method!=='GET'||url.origin!==self.location.origin)return;if(r.mode==='navigate')e.respondWith(fetch(r).catch(()=>caches.match('./index.html')));else if(FILES.some(v=>new URL(v,self.location.href).href===url.href))e.respondWith(caches.match(r).then(v=>v||fetch(r)));});
