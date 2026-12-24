// Dosyalardan biri değişince SURUM'u artır.
const SURUM='dagarcik-1';
const DOSYA=['./','index.html','app.css','app.js','icerik.js','manifest.webmanifest','icon-192.png','icon-512.png',
'fonts/figtree-latin-wght-normal.woff2','fonts/figtree-latin-ext-wght-normal.woff2','fonts/literata-latin-wght-normal.woff2','fonts/literata-latin-ext-wght-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SURUM).then(c=>c.addAll(DOSYA.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('dagarcik-')&&x!==SURUM).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('index.html'):Response.error())));
});
