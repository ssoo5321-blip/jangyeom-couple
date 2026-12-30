const CACHE='our-two-shell-v41';
const REQUIRED=['./index.html','./style.css?v=41','./app.js?v=41','./stickers.js?v=41','./notifications.js?v=41','./config.js'];
const FONT_CACHE='our-two-fonts-v1';
const OPTIONAL=['./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const absolute=p=>new URL(p,self.registration.scope).href;
const shell=absolute('./index.html');
const required=REQUIRED.map(absolute), optional=OPTIONAL.map(absolute);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(required.map(url=>new Request(url,{cache:'reload'})));
  await Promise.allSettled(optional.map(url=>cache.add(new Request(url,{cache:'reload'}))));
  await self.skipWaiting();
 })());
});
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')event.waitUntil(self.skipWaiting());});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('our-two-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url),scope=new URL(self.registration.scope);
 if(req.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const isPage=req.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===new URL(shell).pathname);
 const asset=required.includes(u.href)||optional.includes(u.href);
 const isFont=u.pathname.startsWith(new URL('./fonts/',self.registration.scope).pathname)&&/\.(ttf|woff2)$/.test(u.pathname);
 if(isFont){
  event.respondWith((async()=>{
   const cache=await caches.open(FONT_CACHE);const hit=await cache.match(req);if(hit)return hit;
   const response=await fetch(req);if(response.ok){try{await cache.put(req,response.clone())}catch{}}return response;
  })());return;
 }
 if(!isPage&&!asset)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(isPage){
   try{
    const response=await fetch(req,{cache:'no-store'});
    if(response.ok){try{await cache.put(shell,response.clone());}catch{}return response;}
    if(response.status<500)return response;
   }catch{}
   return await cache.match(shell)||Response.error();
  }
  // Versioned assets are installed together; unversioned config is network-first.
  if(u.search){const cached=await cache.match(req);if(cached)return cached;}
  try{const response=await fetch(req,{cache:'no-cache'});if(response.ok){try{await cache.put(req,response.clone());}catch{}}return response;}
  catch{return await cache.match(req)||Response.error();}
 })());
});
