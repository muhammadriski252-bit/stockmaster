/* STOCKMASTER PRO: cache shell lokal agar perpindahan menu tetap cepat saat offline.
   Data Supabase/API tidak pernah masuk cache. */
const V = "stockmaster-v102";
const SHELL = [
 "./","./index.html","./katalog.html","./scanner-phone.html",
 "./tema.css","./assets/grand-toserba-logo.png","./tema.js","./scanner.js","./advanced-features.js","./lokasi-rak.js","./lokasi-rak-suite.js",
 "./so-insights.js","./so-opname-100.js","./pusat-berbagi-pro.js",
 "./pusat-berbagi-batch02.js","./pusat-berbagi-batch03.js","./pusat-berbagi-batch04.js",
 "./pusat-berbagi-batch05.js","./pusat-berbagi-batch09.js","./pusat-berbagi-batch10.js"
];
const LIBS = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//;
const PRE = [
 "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
 "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
 "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js",
 "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js"
];
self.addEventListener("install", e => {
 e.waitUntil((async()=>{
  const c=await caches.open(V);
  /* Lewati cache browser, agar versi baru tidak terisi berkas lama. */
  await c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})));
  await Promise.all(PRE.map(u=>c.add(u).catch(()=>null)));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate", e => {
 e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", e => {
 const r=e.request;
 if(r.method!=="GET")return;
 const u=new URL(r.url);
 /* Jangan cache API, autentikasi, database, atau respons pribadi Supabase. */
 if(u.hostname.endsWith("supabase.co"))return;
 if(u.pathname.includes("/auth/")||u.pathname.includes("/rest/")||u.pathname.includes("/storage/"))return;
 const localAsset=u.origin===location.origin&&(r.mode==="navigate"||/\.(?:html|js|css|png)$/.test(u.pathname));
 if(localAsset){
  const key=(r.mode==="navigate"&&u.pathname.endsWith("/"))?new URL("./index.html",location.href).href:r.url;
  const cachePromise=caches.open(V);
  const updatePromise=cachePromise.then(cache=>fetch(r).then(res=>{
   if(res&&res.ok)cache.put(key,res.clone()).catch(()=>{});
   return res;
  }));
  e.waitUntil(updatePromise.catch(()=>null));
  e.respondWith(cachePromise.then(cache=>cache.match(key,{ignoreSearch:true})).then(hit=>{
   if(hit)return hit;
   return updatePromise.catch(()=>Response.error());
  }));
  return;
 }
 if(LIBS.test(r.url)){
  e.respondWith((async()=>{
   const hit=await caches.match(r);
   if(hit)return hit;
   const res=await fetch(r);
   if(res.ok||res.type==="opaque"){const c=await caches.open(V);c.put(r,res.clone()).catch(()=>{});}
   return res;
  })());
 }
});
