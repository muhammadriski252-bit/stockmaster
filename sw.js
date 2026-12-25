/* STOCKMASTER PRO: offline shell dan aset aplikasi. Data Supabase tidak pernah masuk cache. */
const V = "stockmaster-v31"; // Filter kategori/lokasi, ekspor hierarki, dan analitik perpindahan
const SHELL = ["./", "./index.html", "./scanner.js", "./advanced-features.js", "./lokasi-rak.js", "./scanner-phone.html"];
const LIBS = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//;
const PRE = [
  "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js",
  "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(async c => {
    await c.addAll(SHELL);
    await Promise.all(PRE.map(u => c.add(u).catch(() => {})));
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r=e.request;
  if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(u.hostname.endsWith("supabase.co"))return;
  /* Halaman dan skrip sendiri: ambil terbaru dari jaringan, cache hanya untuk offline. */
  const isShell=u.origin===location.origin && SHELL.some(p=>p!=="./" && u.pathname.endsWith(p.slice(1)));
  if(r.mode==="navigate"||isShell){
    const key=r.mode==="navigate"&&u.pathname.endsWith("/")?"./index.html":u.origin+u.pathname;
    e.respondWith(fetch(r).then(res=>{
      if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(key,cp));}
      return res;
    }).catch(()=>caches.match(key,{ignoreSearch:true}).then(x=>x||(r.mode==="navigate"?caches.match("./index.html"):Response.error()))));
    return;
  }
  if(LIBS.test(r.url)){
    e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{
      if(res.ok||res.type==="opaque"){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}
      return res;
    })));
  }
});
