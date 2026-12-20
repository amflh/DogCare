const CACHE="dogcare-v16";
const FILES=["./","./index.html","./manifest.webmanifest","./icon.svg"];

self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES);
  await self.skipWaiting();
 })());
});

self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("dogcare-")&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});

self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;

 // Zawsze pobieraj najnowszy dokument aplikacji z GitHub Pages.
 // Dzięki temu zainstalowana PWA nie utknie na starej wersji HTML.
 if(request.mode==="navigate"){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request,{cache:"no-store"});
    if(response&&response.ok){
     const cache=await caches.open(CACHE);
     await cache.put("./index.html",response.clone());
    }
    return response;
   }catch(error){
    return (await caches.match("./index.html"))||Response.error();
   }
  })());
  return;
 }

 event.respondWith((async()=>{
  const cached=await caches.match(request);
  const network=fetch(request).then(async response=>{
   if(response&&response.ok){
    const cache=await caches.open(CACHE);
    await cache.put(request,response.clone());
   }
   return response;
  });
  if(cached){
   event.waitUntil(network.catch(()=>{}));
   return cached;
  }
  try{return await network;}catch(error){return (await caches.match("./index.html"))||Response.error();}
 })());
});
