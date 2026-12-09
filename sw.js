const CACHE_NAME='fm-operations-v6';
const CORE=['./','./index.html','./styles.css?v=6','./intro.css','./src/intro.js','./admin.html','./admin.css?v=6','./src/backend.js?v=6','./src/config.js','./src/admin.js?v=6','./src/main.js?v=6','./src/api.js','./data-menu.json','./manifest.webmanifest','./assets/icon.svg'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(CORE)));
  self.skipWaiting();
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fm-operations-')&&k!==CACHE_NAME).map(k=>caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).catch(()=>caches.match('./index.html')));
    return;
  }
  const path=new URL(req.url).pathname;
  const networkFirst=req.destination==='script'||req.destination==='style'||path.endsWith('/data-menu.json');
  if(networkFirst){
    event.respondWith(fetch(req).then(res=>{
      if(res.ok){const copy=res.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(req,copy)))}
      return res;
    }).catch(()=>caches.match(req)));
    return;
  }
  event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(res=>{
    if(res.ok){const copy=res.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(req,copy)))}
    return res;
  })));
});
