/* STOCKMASTER PRO: service worker agar aplikasi bisa dibuka tanpa internet.
   Halaman: ambil dari internet dulu, kalau gagal pakai salinan.
   Pustaka (font, xlsx, jspdf, zxing): pakai salinan dulu.
   Supabase TIDAK pernah disimpan di salinan. */
const V = "stockmaster-v3";
const SHELL = ["./", "./index.html", "./scanner.js", "./advanced-features.js"];
const LIBS = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)\//;

/* Pustaka yang dipakai aplikasi. Disimpan sejak awal agar impor .xlsx,
   PDF, dan scan tetap jalan offline. Gagal satu tidak menggagalkan semua. */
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
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.hostname.endsWith("supabase.co")) return; // data server: selalu langsung

  // Halaman aplikasi: internet dulu supaya versi baru langsung terpakai
  if (r.mode === "navigate" || (u.origin === location.origin && SHELL.some(p => u.pathname.endsWith(p.slice(1)) || u.pathname.endsWith("/")))) {
    e.respondWith(
      fetch(r)
        .then(res => {
          if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put("./index.html", cp)); }
          return res;
        })
        .catch(() => caches.match("./index.html").then(x => x || caches.match("./")))
    );
    return;
  }

  // Pustaka luar: salinan dulu, isi salinan saat pertama dimuat online
  if (LIBS.test(r.url)) {
    e.respondWith(
      caches.match(r).then(hit => hit || fetch(r).then(res => {
        if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
        return res;
      }))
    );
  }
});
