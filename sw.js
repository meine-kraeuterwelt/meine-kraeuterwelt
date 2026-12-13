'use strict';
const CACHE='kraeuterwelt-shell-v027';
const FILES=['./index.html','./style.css','./app.js','./account.js','./scanner.js','./backup.js','./lexicon.js','./stock.js','./calendar.js','./journal.js','./extras.js','./pwa.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./bouquet.svg','./book.svg','./camera.svg','./plant.svg','./bottle.svg','./jar.svg','./heart.svg','./mortar.svg','./herbal-scene.webp'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kraeuterwelt-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;if(req.mode==='navigate'){event.respondWith(caches.open(CACHE).then(c=>c.match('./index.html')).then(r=>r||fetch(req)));return;}if(FILES.some(f=>new URL(f,self.registration.scope).href===req.url))event.respondWith(caches.open(CACHE).then(c=>c.match(req)).then(r=>r||fetch(req)));});

self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting();});
