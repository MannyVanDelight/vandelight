// Steelfront offline cache. Bump VERSION whenever any file changes, and set BUILD in index.html to the same value.
// The game page is fetched fresh whenever you're online (so updates land on the first launch);
// everything falls back to the cache when offline. Saved progress lives in localStorage and is never touched here.
const VERSION='steelfront-v12';
const FILES=['./','./index.html','./three.min.js','./manifest.webmanifest',
  './icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./icons/apple-touch-icon.png','./icons/favicon-32.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  if(new URL(req.url).searchParams.has('u'))return; // update check: always straight to the network
  if(req.mode==='navigate'){
    e.respondWith(fetch(req.url,{cache:'no-store',credentials:'same-origin'}).then(res=>{const copy=res.clone();caches.open(VERSION).then(c=>c.put('./index.html',copy));return res;})
      .catch(()=>caches.match('./index.html').then(r=>r||caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(res=>{
    if(res.ok&&new URL(req.url).origin===location.origin){const copy=res.clone();caches.open(VERSION).then(c=>c.put(req,copy));}
    return res;
  })));
});
