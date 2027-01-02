/* Menyusun kotak ringkasan menjadi bento. Hanya menambah kelas/atribut tampilan. */
(function(){
 const SEL=".dash-stats,.kat-stats,.dash-shortcuts,.review-stats,#main .grid,#list.grid";
 const KOTAK=".tile,.card,.c,.dash-shortcut,.kat-stats>*,.review-stats>*";
 function susun(){
  document.querySelectorAll(SEL).forEach(g=>{
   const k=[...g.children].filter(c=>!c.hidden);
   if(k.length<2||!k.every(c=>c.matches(KOTAK))||g.matches(".kat-grid,.gal,.pn-angka,.pn-menu")||(g.id==="list"&&!k.every(c=>c.matches(".menu"))))  {g.classList.remove("bento");k.forEach(c=>{delete c.dataset.d;delete c.dataset.m});return}
   g.classList.add("bento");
   const m=k.length-1,d=k.map(()=>"1"),hp=k.map(()=>"1");
   d[0]="big";hp[0]="2";
   if(m===1){d[0]="tall";d[1]="2"}
   else if(m===2){d[1]=d[2]="2"}
   else if(m===3){d[3]="2"}
   else{const r=(m-4)%4;if(r===1)d[m]="4";else if(r===2)d[m]=d[m-1]="2";else if(r===3)d[m]="2"}
   if(m%2)hp[m]="2";
   k.forEach((c,i)=>{if(c.dataset.d!==d[i])c.dataset.d=d[i];if(c.dataset.m!==hp[i])c.dataset.m=hp[i]});
  });
 }
 let antre=false;
 new MutationObserver(()=>{if(antre)return;antre=true;requestAnimationFrame(()=>{antre=false;susun()})}).observe(document.body,{childList:true,subtree:true});
 susun();
})();

/* Ikon menu berwarna. Bentuk ikon dari Lucide (lisensi ISC, https://lucide.dev). */
(function(){
 const IK={"Dashboard":["#6366f1","#3b82f6","<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />"],"Analitik":["#8b5cf6","#6366f1","<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /> <path d=\"M7 16c.5-2 1.5-7 4-7 2 0 2 3 4 3 2.5 0 4.5-5 5-7\" />"],"Data Barang":["#0ea5e9","#2563eb","<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\" /> <path d=\"M12 22V12\" /> <polyline points=\"3.29 7 12 12 20.71 7\" /> <path d=\"m7.5 4.27 9 5.15\" />"],"Katalog Foto":["#ec4899","#a855f7","<path d=\"m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16\" /> <path d=\"M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2\" /> <circle cx=\"13\" cy=\"7\" r=\"1\" fill=\"currentColor\" /> <rect x=\"8\" y=\"2\" width=\"14\" height=\"14\" rx=\"2\" />"],"Supplier":["#14b8a6","#0d9488","<path d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\" /> <path d=\"M15 18H9\" /> <path d=\"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14\" /> <circle cx=\"17\" cy=\"18\" r=\"2\" /> <circle cx=\"7\" cy=\"18\" r=\"2\" />"],"Kategori":["#f59e0b","#f97316","<path d=\"M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z\" /> <rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\" /> <circle cx=\"17.5\" cy=\"17.5\" r=\"3.5\" />"],"Lokasi dan Rak":["#10b981","#059669","<path d=\"M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11\" /> <path d=\"M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z\" /> <path d=\"M6 13h12\" /> <path d=\"M6 17h12\" />"],"Snapshot Stok":["#06b6d4","#0284c7","<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\" /> <path d=\"M3 12a9 3 0 0 0 5 2.69\" /> <path d=\"M21 9.3V5\" /> <path d=\"M3 5v14a9 3 0 0 0 6.47 2.88\" /> <path d=\"M12 12v4h4\" /> <path d=\"M13 20a5 5 0 0 0 9-3 4.5 4.5 0 0 0-4.5-4.5c-1.33 0-2.54.54-3.41 1.41L12 16\" />"],"Stock Opname":["#3b82f6","#1d4ed8","<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /> <path d=\"m9 14 2 2 4-4\" />"],"Scanner":["#22c55e","#0d9488","<path d=\"M3 7V5a2 2 0 0 1 2-2h2\" /> <path d=\"M17 3h2a2 2 0 0 1 2 2v2\" /> <path d=\"M21 17v2a2 2 0 0 1-2 2h-2\" /> <path d=\"M7 21H5a2 2 0 0 1-2-2v-2\" /> <path d=\"M8 7v10\" /> <path d=\"M12 7v10\" /> <path d=\"M17 7v10\" />"],"Arsip Opname":["#a78bfa","#7c3aed","<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\" /> <path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\" /> <path d=\"M10 12h4\" />"],"Laporan":["#f43f5e","#e11d48","<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path d=\"M8 18v-1\" /> <path d=\"M12 18v-6\" /> <path d=\"M16 18v-3\" />"],"Penanganan Barang":["#fb923c","#ea580c","<path d=\"M12 22v-9\" /> <path d=\"M15.17 2.21a1.67 1.67 0 0 1 1.63 0L21 4.57a1.93 1.93 0 0 1 0 3.36L8.82 14.79a1.66 1.66 0 0 1-1.64 0L3 12.43a1.93 1.93 0 0 1 0-3.36z\" /> <path d=\"M20 13v3.87a2.06 2.06 0 0 1-1.11 1.83l-6 3.08a1.93 1.93 0 0 1-1.78 0l-6-3.08A2.06 2.06 0 0 1 4 16.87V13\" /> <path d=\"M21 12.43a1.93 1.93 0 0 0 0-3.36L8.83 2.2a1.64 1.64 0 0 0-1.63 0L3 4.57a1.93 1.93 0 0 0 0 3.36l12.18 6.86a1.64 1.64 0 0 0 1.63 0z\" />"],"Cadangan Data":["#38bdf8","#6366f1","<path d=\"M12 13v8\" /> <path d=\"M5 16.75A7 7 0 1 1 15.71 9h1.79a4.5 4.5 0 0 1 1.5 8.742\" /> <path d=\"m9 16 3-3 3 3\" />"],"Akun dan Pengaturan":["#64748b","#334155","<path d=\"M10 15H6a4 4 0 0 0-4 4v2\" /> <path d=\"m14.305 16.53.923-.382\" /> <path d=\"m15.228 13.852-.923-.383\" /> <path d=\"m16.852 12.228-.383-.923\" /> <path d=\"m16.852 17.772-.383.924\" /> <path d=\"m19.148 12.228.383-.923\" /> <path d=\"m19.53 18.696-.382-.924\" /> <path d=\"m20.772 13.852.924-.383\" /> <path d=\"m20.772 16.148.924.383\" /> <circle cx=\"18\" cy=\"15\" r=\"3\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" />"],"Audit Aktivitas":["#eab308","#ca8a04","<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /> <path d=\"m9 12 2 2 4-4\" />"],"Panduan Menu":["#2dd4bf","#0891b2","<path d=\"M12 5v16\" /> <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />"],"Pusat Berbagi":["#f472b6","#e11d48","<circle cx=\"18\" cy=\"5\" r=\"3\" /> <circle cx=\"6\" cy=\"12\" r=\"3\" /> <circle cx=\"18\" cy=\"19\" r=\"3\" /> <line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\" /> <line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\" />"]};
 IK["Pusat Fitur Tambahan"]=["#c084fc","#db2777","<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" /> <path d=\"M20 2v4\" /> <path d=\"M22 4h-4\" /> <circle cx=\"4\" cy=\"20\" r=\"2\" />"];
 const buat=n=>{const d=IK[n],s=document.createElement("span");s.className="mi";s.dataset.menu=n;s.setAttribute("aria-hidden","true");
  s.style.cssText="--a:"+d[0]+";--b:"+d[1];
  s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+d[2]+'</svg>';return s};
 const pasang=(el,n)=>{if(!IK[n]||el.querySelector(":scope>.mi"))return;const lama=el.querySelector(":scope>svg");if(lama)lama.remove();el.prepend(buat(n))};
 function hias(){
  document.querySelectorAll("#nav a").forEach(a=>{for(const t of a.childNodes)if(t.nodeType===3&&t.textContent.includes("✦"))t.textContent=t.textContent.replace("✦","").trim()});
  document.querySelectorAll("#nav a,#pl a").forEach(a=>{const t=a.textContent.trim();pasang(a,IK[t]?t:Object.keys(IK).find(k=>t.startsWith(k)))});
  document.querySelectorAll("#bn a[onclick]").forEach(a=>{const m=/go\('([^']+)'\)/.exec(a.getAttribute("onclick"));if(m)pasang(a,m[1])});
  document.querySelectorAll("#main .top h2").forEach(h=>pasang(h,h.textContent.trim()));
 }
 new MutationObserver(hias).observe(document.body,{childList:true,subtree:true});
 hias();
})();

/* Tabel tidak boleh digeser ke samping: rapatkan dulu, kalau masih lebar jadi kartu. */
(function(){
 const lebar=w=>w.scrollWidth-w.clientWidth>1;
 function label(t,h){
  t.rows[0].classList.toggle("hpk-pilih",!!t.rows[0].querySelector("input,select,button"));
  for(const r of [...t.rows].slice(1))[...r.cells].forEach((c,i)=>{
   const n=c.colSpan>1||!h[i]?"":h[i].textContent.trim();
   if(c.dataset.l!==n)c.dataset.l=n;
   c.classList.toggle("hpk-nama",/^(nama( barang| supplier)?|barang|supplier)$/i.test(n)&&![...r.cells].slice(0,i).some(x=>x.classList.contains("hpk-nama")));
   c.classList.toggle("hpk-kosong",/^-?$/.test(c.textContent.trim())&&!c.querySelector("button,input,select,img"));
  });
 }
 function atur(){
  document.querySelectorAll(".tw>table").forEach(t=>{
   const w=t.parentElement;
   if(t.closest(".sok")||!t.rows.length||!w.clientWidth)return;
   t.classList.remove("rapat","hpk");
   const h=[...t.rows[0].cells],bisa=h.length>=3&&h.every(c=>c.tagName==="TH");
   const judul=h.map(c=>c.textContent.trim()),arsip=judul.includes("Keputusan Admin")&&judul.includes("Putaran")&&judul.includes("Nama");t.classList.toggle("hpk-arsip",arsip);
   /* Arsip kolomnya banyak: langsung pakai susunan ringkas, jangan dijejalkan. */
   if(innerWidth>640){if(!lebar(w))return;if(!arsip){t.classList.add("rapat");if(!lebar(w))return;}}
   if(bisa){label(t,h);t.classList.remove("rapat");t.classList.add("hpk");}
  });
 }
 let antre=0;const nanti=()=>{if(!antre)antre=requestAnimationFrame(()=>{antre=0;atur()})};
 new MutationObserver(nanti).observe(document.body,{childList:true,subtree:true});
 addEventListener("resize",nanti);document.addEventListener("toggle",nanti,true);
 document.fonts?.ready.then(nanti);atur();
})();

/* Scanner petugas: hitungan terisi, saring yang belum, tombol Enter lanjut ke barang berikutnya. */
(function(){
 const daftar=document.querySelector("#work #items");if(!daftar)return;
 const bar=document.createElement("div");bar.className="hitung-bar";bar.hidden=true;
 bar.innerHTML='<strong aria-live="polite"></strong><label><input type="checkbox"> Belum dihitung saja</label>';
 const habis=document.createElement("p");habis.className="muted";habis.textContent="Semua barang di daftar ini sudah terisi.";habis.hidden=true;
 daftar.before(bar);daftar.after(habis);
 const saring=bar.querySelector("input"),teks=bar.querySelector("strong");
 /* Halaman petugas sudah punya tombol "Tampilkan yang belum dihitung"; jangan dobel. */
 if(document.getElementById("belumSaja"))saring.closest("label").remove();
 /* Baris baru disembunyikan hanya kalau hitungannya sudah aman tersimpan atau antre kirim. */
 const aman=r=>/Tersimpan|Menunggu (sinkronisasi|koneksi)/.test(r.querySelector(".item-status")?.textContent||"");
 function perbarui(){
  const baris=[...daftar.querySelectorAll(".item-row")];let isi=0,tampil=0;
  for(const r of baris){
   const q=r.querySelector(".physical-input");if(!q)continue;
   if(q.getAttribute("enterkeyhint")!=="next")q.setAttribute("enterkeyhint","next");
   const ada=q.value.trim()!==""||r.dataset.ada==="1";if(ada)isi++;
   const sembunyi=saring.checked&&ada&&aman(r)&&!r.contains(document.activeElement);
   if(r.hidden!==sembunyi)r.hidden=sembunyi;
   if(!sembunyi)tampil++;
  }
  bar.hidden=!baris.length;habis.hidden=!baris.length||tampil>0;
  const t="Terisi "+isi+" dari "+baris.length;if(teks.textContent!==t)teks.textContent=t;bar.style.setProperty("--isi",(baris.length?isi/baris.length*100:0)+"%");
 }
 daftar.addEventListener("keydown",e=>{
  if(e.key!=="Enter"||!e.target.classList.contains("physical-input"))return;
  e.preventDefault();
  const q=[...daftar.querySelectorAll(".item-row:not([hidden]) .physical-input:not(:disabled)")],n=q[q.indexOf(e.target)+1];
  if(n){n.focus();n.select();n.scrollIntoView({block:"center"})}else e.target.blur();
 });
 daftar.addEventListener("input",perbarui);
 daftar.addEventListener("focusout",()=>setTimeout(perbarui,0));
 saring.addEventListener("change",perbarui);
 new MutationObserver(perbarui).observe(daftar,{childList:true,subtree:true,characterData:true});
 perbarui();
})();

/* Daftar panjang bisa dibuka tutup. Awalnya tampil beberapa baris; pilihan buka diingat selama aplikasi terbuka. */
(function(){
 const utama=document.getElementById("main");if(!utama)return;
 const terbuka=new Set(),AWAL=5,BATAS=8;
 const abaikan="SELECT,DATALIST,NAV,THEAD,TR,UL.nr,.row,.hitung-bar";
 function daftar(){
  const hasil=[];
  utama.querySelectorAll(".tw>table").forEach(t=>{
   const baris=[...t.rows].slice(t.rows[0]?.querySelector("th")?1:0);
   hasil.push({induk:t.parentElement,isi:baris,awal:AWAL,batas:BATAS});
  });
  /* Daftar bukan tabel: banyak anak sejenis (kartu foto, hasil petugas, lokasi, riwayat). */
  utama.querySelectorAll("*").forEach(e=>{
   if(e.children.length<=12||e===utama||e.matches(abaikan)||e.matches(".saring")||e.closest("#daftar_selisih")||e.closest("table,select,nav,svg"))return;
   const isi=[...e.children].filter(c=>!c.classList.contains("lipat-tombol"));
   const jenis=c=>c.tagName+"."+c.classList[0];
   const sama=isi.filter(c=>jenis(c)===jenis(isi[isi.length-1]));
   if(sama.length>12)hasil.push({induk:e,isi:sama,awal:6,batas:12});
  });
  return hasil;
 }
 function tombol(kelas,kunci){
  const b=document.createElement("button");b.type="button";b.className="g lipat-tombol "+kelas;b.dataset.kunci=kunci;
  b.onclick=()=>{
   const buka=!terbuka.has(kunci);buka?terbuka.add(kunci):terbuka.delete(kunci);atur();
   if(!buka)utama.querySelector('.lipat-tombol[data-kunci="'+CSS.escape(kunci)+'"]')?.scrollIntoView({block:"center"});
   dispatchEvent(new Event("resize"));
  };
  return b;
 }
 /* Saring: kotak cari + pilihan kolom, untuk daftar yang belum punya pencarian sendiri. */
 const pilihan=new Map(),KOLOM=/^(supplier|kategori|merek|status( so)?|kondisi|rak|petugas|lokasi\/rak|alasan|jenis|sumber)$/i;
 const PUNYA=["Data Barang","Supplier","Kategori","Katalog Foto","Laporan","Audit Aktivitas","Panduan Menu"];
 const kepala=d=>d.induk.matches(".tw")&&d.induk.querySelector("table").rows[0]?.querySelector("th")?[...d.induk.querySelector("table").rows[0].cells].map(c=>c.textContent.trim()):[];
 const perluSaring=(d,halaman)=>!PUNYA.includes(halaman)&&!d.induk.closest(".sok")&&!kepala(d).includes("Keputusan Admin");
 const sel=(x,i)=>(x.cells?.[i]?.textContent||"").trim();
 function kotakSaring(d,kunci){
  let k=utama.querySelector('.saring[data-kunci="'+CSS.escape(kunci)+'"]');if(k)return k;
  const simpan=pilihan.get(kunci)||{q:"",kolom:{},selisih:false};pilihan.set(kunci,simpan);
  k=document.createElement("div");k.className="saring";k.dataset.kunci=kunci;
  const q=document.createElement("input");q.type="search";q.placeholder="Cari di daftar ini";q.setAttribute("aria-label","Cari di daftar ini");q.value=simpan.q;
  q.oninput=()=>{simpan.q=q.value;atur()};k.append(q);
  kepala(d).forEach((nama,i)=>{
   if(!KOLOM.test(nama))return;
   const isi=[...new Set(d.isi.map(x=>sel(x,i)).filter(v=>v&&v!=="-"))].sort((a,b)=>a.localeCompare(b,"id",{numeric:true}));
   if(isi.length<2||isi.length>60)return;
   const s=document.createElement("select");s.setAttribute("aria-label",nama);
   s.add(new Option(nama+": semua",""));isi.forEach(v=>s.add(new Option(v,v)));
   s.value=isi.includes(simpan.kolom[i])?simpan.kolom[i]:"";simpan.kolom[i]=s.value;
   s.onchange=()=>{simpan.kolom[i]=s.value;atur()};k.append(s);
  });
  if(kepala(d).includes("Selisih")){
   const l=document.createElement("label"),c=document.createElement("input");c.type="checkbox";c.checked=simpan.selisih;
   c.onchange=()=>{simpan.selisih=c.checked;atur()};l.append(c,"Selisih saja");k.append(l);
  }
  const n=document.createElement("small");n.setAttribute("aria-live","polite");k.append(n);
  (utama.querySelector('.lipat-atas[data-kunci="'+CSS.escape(kunci)+'"]')||d.induk).before(k);
  return k;
 }
 /* Kembalikan baris yang cocok, atau null kalau tidak sedang menyaring. */
 function jalankan(d,k,kunci){
  const s=pilihan.get(kunci),q=s.q.trim().toLowerCase(),kolom=Object.entries(s.kolom).filter(x=>x[1]),iS=kepala(d).indexOf("Selisih");
  const aktif=q||kolom.length||s.selisih;
  const ok=d.isi.filter(x=>(!q||x.textContent.toLowerCase().includes(q))&&kolom.every(([i,v])=>sel(x,+i)===v)&&(!s.selisih||!/^(0|-|)$/.test(sel(x,iS))));
  const n=k.querySelector("small"),teks=aktif?ok.length+" dari "+d.isi.length+" cocok":"";
  if(n.textContent!==teks)n.textContent=teks;
  return aktif?new Set(ok):null;
 }
 /* Panduan: satu kotak cari untuk semua menu. */
 let cariPanduan="";
 function panduan(halaman){
  let k=utama.querySelector(".saring-panduan");
  if(halaman!=="Panduan Menu"){k?.remove();return}
  const kartu=[...utama.querySelectorAll(":scope>.card")];if(!kartu.length)return;
  if(!k){
   k=document.createElement("div");k.className="saring saring-panduan";
   const q=document.createElement("input");q.type="search";q.placeholder="Cari di panduan, misalnya: cetak, foto, supplier";q.setAttribute("aria-label","Cari di panduan");q.value=cariPanduan;
   q.oninput=()=>{cariPanduan=q.value;atur()};k.append(q);kartu[0].before(k);
  }
  const q=cariPanduan.trim().toLowerCase();
  kartu.forEach(c=>c.classList.toggle("saring-sembunyi",!!q&&!c.textContent.toLowerCase().includes(q)));
 }
 function atur(){
  const halaman=typeof cur==="string"?cur:"",nomor={},dipakai=new Set();
  for(const d of daftar()){
   const kartu=d.induk.closest(".card,section,details")||utama;
   const judul=(kartu.querySelector("summary,h2,h3,.dash-panel-head b,b")?.textContent||"").replace(/\d+/g,"").trim().slice(0,40);
   const dasar=halaman+"|"+judul;nomor[dasar]=(nomor[dasar]||0)+1;
   const kunci=dasar+"|"+nomor[dasar];
   const panjang=d.isi.length>d.batas;
   const saring=panjang&&perluSaring(d,halaman)?kotakSaring(d,kunci):(utama.querySelector('.saring[data-kunci="'+CSS.escape(kunci)+'"]')?.remove(),null);
   const cocok=saring?jalankan(d,saring,kunci):null,buka=terbuka.has(kunci);
   d.isi.forEach((x,i)=>x.classList.toggle("lipat-sembunyi",cocok?!cocok.has(x):panjang&&!buka&&i>=d.awal));
   let atas=utama.querySelector('.lipat-atas[data-kunci="'+CSS.escape(kunci)+'"]'),bawah=utama.querySelector('.lipat-bawah[data-kunci="'+CSS.escape(kunci)+'"]');
   if(saring)dipakai.add(kunci);
   if(!panjang||cocok){atas?.remove();bawah?.remove();continue}
   if(!atas){atas=tombol("lipat-atas",kunci);d.induk.before(atas)}
   if(!bawah){bawah=tombol("lipat-bawah",kunci);d.induk.after(bawah)}
   const teks=buka?"▲ Tutup daftar":"▼ Buka semua ("+d.isi.length+")";
   for(const b of [atas,bawah]){if(b.textContent!==teks)b.textContent=teks;b.setAttribute("aria-expanded",buka)}
   bawah.hidden=!buka;
   dipakai.add(kunci);
  }
  /* Blok panjang (Panduan, panel bawah Dashboard): tampil judulnya saja. */
  const blok=halaman==="Panduan Menu"?":scope>.card":halaman==="Dashboard"?".dash-layout>.dash-panel:not([data-terbuka])":"";
  if(blok)utama.querySelectorAll(blok).forEach((k,i)=>{
   const anak=[...k.children].filter(c=>!c.classList.contains("lipat-blok"));
   if(anak.length<2)return;
   const kunci=halaman+"|blok|"+(anak[0].textContent.replace(/\d+/g,"").trim().slice(0,40)||i),buka=terbuka.has(kunci);
   let b=k.querySelector(":scope>.lipat-blok");
   if(!b){b=tombol("lipat-blok",kunci);anak[0].after(b)}
   anak.slice(1).forEach(c=>c.classList.toggle("lipat-sembunyi",!buka));
   const teks=buka?"▲ Tutup":"▼ Buka";if(b.textContent!==teks)b.textContent=teks;b.setAttribute("aria-expanded",buka);
   dipakai.add(kunci);
  });
  utama.querySelectorAll(".saring:not(.saring-panduan)").forEach(k=>{if(!dipakai.has(k.dataset.kunci))k.remove()});
  panduan(halaman);
  utama.querySelectorAll(".lipat-tombol").forEach(b=>{if(!dipakai.has(b.dataset.kunci))b.remove()});
 }
 let antre=0;const nanti=()=>{if(!antre)antre=requestAnimationFrame(()=>{antre=0;atur()})};
 new MutationObserver(nanti).observe(utama,{childList:true,subtree:true});
 atur();
})();
