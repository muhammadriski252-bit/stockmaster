/* STOCKMASTER PRO — approved feature extensions (branch-only; no automatic deployment) */
(() => {
  if (typeof nav !== "function" || typeof go !== "function" || typeof render !== "function") return;
  const baseNav = nav, baseGo = go, baseRender = render;
  let open = false, activeTab = "ringkasan", globalSearchRows = [], photoRowsCache = [];
  const $x = id => document.getElementById(id);
  const safe = v => typeof esc === "function" ? esc(String(v ?? "")) : String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const admin = () => typeof AU !== "undefined" && AU && AU.role === "admin";
  const data = () => typeof S !== "undefined" ? S : {};
  const meta = () => { const d=data(); d.meta=d.meta||{}; return d.meta; };
  const card = (title, desc, body) => `<section class="card" style="margin:12px 0"><h3 style="margin:0 0 6px">${title}</h3><p class="mu">${desc}</p>${body||""}</section>`;
  const button = (label, action, cls="g") => `<button class="${cls}" onclick="${action}">${label}</button>`;
  const status = (ok, label) => `<span class="tg ${ok?"ok":"wa"}">${ok?"Siap":"Perlu perhatian"} · ${label}</span>`;
  function navWithCenter(){ baseNav(); const n=$x("nav"); if(n && !n.querySelector('[data-sm96-center]')) n.insertAdjacentHTML("beforeend",'<a data-sm96-center class="g" style="display:block;margin:10px 6px;padding:10px" onclick="go(\'Pusat Fitur Tambahan\')">✦ Pusat Fitur Tambahan</a>'); }
  function openPage(){ open=true; activeTab="ringkasan"; paint(); }
  function goWithCenter(m,sesudah){ if(m==="Pusat Fitur Tambahan"){ if(typeof drawer==="function")drawer(0); openPage(); return; } open=false; return baseGo(m,sesudah); }
  function renderWithCenter(){ baseRender(); if(open) paint(); }
  function tab(name){activeTab=name;paint();}
  function paint(){
    const main=$x("main"); if(!main)return;
    const tabs=[["ringkasan","Ringkasan"],["backup","Backup pilihan"],["media","Duplikasi foto"],["arsip","Arsip lama"],["ambang","Ambang peringatan"],["perangkat","Kesiapan perangkat"],["simulasi","Simulasi"],["kualitas","Kualitas katalog"],["nilai","Barang bernilai tinggi"],["seri","Seri & IMEI"],["riwayat","Riwayat perubahan"],["konversi","Konversi satuan"],["banding","Bandingkan SO"],["global","Pencarian global"],["foto","Dokumentasi foto"],["pengingat","Pengingat"],["bantuan","Pusat bantuan"],["kesehatan","Kesehatan aplikasi"],["masalah","Data bermasalah"],["tampilan","Tampilan"],["recount","Recount terarah"]];
    const d=data(),sessions=(d.sos||[]).filter(s=>s&&s.done&&!s.del),thresholds=meta().alertThresholds||{foto:20,barcode:5,approval:3};
    main.innerHTML=`<div class="top"><div><small>STOCKMASTER PRO · FITUR TAMBAHAN</small><h2>Pusat Fitur Tambahan</h2><p class="mu">Perangkat bantu Admin untuk pengelolaan arsip, keamanan data, dan kesiapan operasional.</p></div></div>
      <div class="row" style="gap:6px;flex-wrap:wrap">${tabs.map(([k,v])=>`<button class="${activeTab===k?"":"g"}" onclick="sm96Tab('${k}')">${v}</button>`).join("")}</div>${tabBody(tabs,d,sessions,thresholds)}`;
    if(activeTab==="nilai"&&typeof sm96RenderHighValue==="function")sm96RenderHighValue();
    if(activeTab==="seri"&&typeof sm96RenderSerialAudit==="function")sm96RenderSerialAudit();
  }
  function tabBody(tabs,d,sessions,thresholds){
    if(activeTab==="backup")return backupPanel(d);
    if(activeTab==="media")return mediaPanel(d);
    if(activeTab==="arsip")return archivePanel(sessions);
    if(activeTab==="ambang")return thresholdPanel(thresholds);
    if(activeTab==="perangkat")return devicePanel();
    if(activeTab==="simulasi")return simulationPanel();
    if(activeTab==="kualitas")return qualityPanel(d);
    if(activeTab==="nilai")return highValuePanel(d);
    if(activeTab==="seri")return serialAuditPanel(d);
    if(activeTab==="riwayat")return historyPanel(d);
    if(activeTab==="konversi")return conversionPanel(d);
    if(activeTab==="banding")return comparisonPanel(d);
    if(activeTab==="global")return globalSearchPanel();
    if(activeTab==="foto")return photoCenterPanel(d);
    if(activeTab==="pengingat")return reminderPanel(d);
    if(activeTab==="bantuan")return helpPanel();
    if(activeTab==="kesehatan")return healthPanel(d);
    if(activeTab==="masalah")return problemsPanel(d);
    if(activeTab==="tampilan")return displayPanel();
    if(activeTab==="recount")return recountPanel(d);
    return summaryPanel(d,sessions,thresholds);
  }

  const isPendingUnknownScan = q => !["Selesai","Identitas ditemukan","Bukan barcode barang"].includes(q?.status);
  function summaryPanel(d,sessions,t){
    const active=(d.sos||[]).filter(s=>!s.done&&!s.del).length;
    const photos=(d.photos||[]).filter(p=>!p.del).length,scans=(d.scans||[]).length;
    const unknown=(d.sos||[]).filter(s=>s&&!s.done&&!s.del).reduce((n,s)=>n+(s.scanReviewQueue||[]).filter(isPendingUnknownScan).length,0);
    const pendingSync=(d.queue||[]).filter(q=>q.status!=="Tersinkronisasi").length;
    const photoReview=(d.photos||[]).filter(p=>!p.del&&p.quality&&p.quality.status&&p.quality.status!=="Layak").length;
    const approvalPending=sessions.filter(s=>["Menunggu Pemeriksaan","Diperiksa Admin"].includes(typeof soApprovalStage==="function"?soApprovalStage(s):s.approval?.stage||"Menunggu Pemeriksaan")).length;
    const alerts=[];
    if(unknown>=Number(t.barcode??5))alerts.push({label:"Antrean barcode menunggu Admin",count:unknown,tab:"pengingat"});
    if(photoReview>=Number(t.foto??20))alerts.push({label:"Foto perlu ditinjau",count:photoReview,tab:"foto"});
    if(approvalPending>=Number(t.approval??3))alerts.push({label:"Persetujuan SO tertunda",count:approvalPending,tab:"kesehatan"});
    if(pendingSync>0)alerts.push({label:"Perubahan menunggu sinkronisasi",count:pendingSync,tab:"kesehatan"});
    const stats='<div class="dash-stats"><div class="tile"><span>Barang katalog</span><b>'+(d.items||[]).length+'</b></div><div class="tile"><span>Sesi SO aktif</span><b>'+active+'</b></div><div class="tile"><span>Arsip selesai</span><b>'+sessions.length+'</b></div><div class="tile"><span>Persetujuan tertunda</span><b>'+approvalPending+'</b></div><div class="tile"><span>Metadata foto</span><b>'+photos+'</b></div><div class="tile"><span>Riwayat scan</span><b>'+scans+'</b></div><div class="tile"><span>Barcode menunggu</span><b>'+unknown+'</b></div><div class="tile"><span>Antrean sinkron</span><b>'+pendingSync+'</b></div></div>';
    const alertRows=alerts.length?alerts.map(x=>'<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--edge);padding:8px 0"><span>'+safe(x.label)+' · <b>'+x.count+'</b></span>'+button("Periksa","sm96Tab('"+x.tab+"')")+'</div>').join(""):"<p class='mu'>Tidak ada peringatan yang melewati ambang saat ini.</p>";
    const actions='<div class="row" style="margin-top:12px;flex-wrap:wrap">'+button("Kesehatan aplikasi","sm96Tab('kesehatan')")+button("Periksa integritas data","sm96Tab('masalah')")+button("Backup pilihan","sm96Tab('backup')")+'</div>';
    return card("Pusat kontrol operasional","Ringkasan data aktif dan peringatan berdasarkan ambang Admin. Peringatan hanya membantu prioritas; tidak mengubah status data.",stats+"<h4>Peringatan prioritas</h4>"+alertRows+actions);
  }
  function backupPanel(d){
    if(!admin())return card("Akses Admin diperlukan","Backup pilihan hanya dapat dibuat oleh Admin.");
    const groups=[["items","Data barang"],["suppliers","Supplier"],["cats","Kategori"],["locs","Lokasi gudang"],["snaps","Snapshot"],["sos","Sesi dan arsip SO"],["photos","Metadata foto"],["scans","Data pemindaian Scanner"],["notes","Penanganan barang"],["pairs","Pasangan plus-minus"],["audit","Log aktivitas"],["hist","Riwayat harga"],["imports","Riwayat impor/ekspor"],["queue","Antrean sinkronisasi"],["purged","Riwayat penghapusan"]];
    return card("Backup berdasarkan pilihan Admin","Pilih bagian yang akan dimasukkan. Hasilnya merupakan arsip selektif, bukan file restore penuh.",`<div class="grid2">${groups.map(([k,l])=>`<label class="row"><input type="checkbox" class="sm96-backup" value="${k}" checked style="width:auto"> ${l} (${(d[k]||[]).length})</label>`).join("")}</div><div class="row"><button onclick="sm96ExportSelected()">Buat backup pilihan</button></div><p class="mu" id="sm96-backup-status" role="status"></p>`);
  }
  function mediaPanel(d){
    const count=(d.photos||[]).filter(p=>!p.del).length;
    return card("Pemeriksaan duplikasi foto dan dokumen","Pemeriksaan membaca file foto lokal dan membandingkan SHA-256. Tidak menghapus atau mengubah file.",`<p>Metadata aktif: <b>${count}</b></p><button onclick="sm96FindDuplicates()">Periksa duplikasi</button><div id="sm96-duplicates" class="mu" role="status" style="margin-top:10px"></div>`);
  }

  function archivePanel(sessions){
    const marked=Object.entries(meta().oldArchive||{}).map(([id,v])=>({id,v,s:sessions.find(x=>x.id===id)}));
    const rows=marked.map(x=>'<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--edge);padding:7px 0"><span>'+safe(x.s?.no||x.id)+' · '+safe(x.v.before||"")+'</span>'+button("Batalkan tanda","sm96UnmarkOldArchive('"+safe(x.id)+"')")+'</div>').join("")||"<p class='mu'>Belum ada arsip yang ditandai.</p>";
    const date=new Date(Date.now()-180*86400000).toISOString().slice(0,10);
    return card("Pengelolaan arsip SO lama","Tandai arsip selesai yang melewati tanggal pilihan. Penandaan tidak menghapus sesi, Snapshot, hasil, atau bukti.",'<div class="row"><label>Arsip sebelum tanggal <input type="date" id="sm96-archive-date" value="'+date+'"></label><button onclick="sm96MarkOldArchives()">Tandai arsip lama</button></div><div class="mu">Jumlah arsip selesai: '+sessions.length+'. <span id="sm96-archive-status"></span></div><h4>Arsip yang ditandai ('+marked.length+')</h4><div style="max-height:300px;overflow:auto">'+rows+'</div>');
  }
  function thresholdPanel(t){
    return card("Pengaturan ambang batas peringatan","Ambang hanya memicu indikator tindak lanjut; tidak mengubah aturan pengesahan SO.",`<div class="grid2"><label>Foto belum lengkap <input id="sm96-th-foto" type="number" min="0" value="${t.foto??20}"></label><label>Barcode menunggu Admin <input id="sm96-th-barcode" type="number" min="0" value="${t.barcode??5}"></label><label>Persetujuan tertunda <input id="sm96-th-approval" type="number" min="0" value="${t.approval??3}"></label></div><button onclick="sm96SaveThresholds()">Simpan ambang</button><span id="sm96-th-status" class="mu" role="status"></span>`);
  }
  function devicePanel(){
    const checks=[["Browser online",navigator.onLine],["IndexedDB",!!window.indexedDB],["Kamera",!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)],["BarcodeDetector",!!window.BarcodeDetector],["Web Crypto",!!(window.crypto&&crypto.subtle)],["Service Worker","serviceWorker" in navigator]];
    const storage=!!(navigator.storage&&navigator.storage.estimate);
    return card("Pemeriksaan kesiapan perangkat petugas","Pemeriksaan kemampuan browser; izin kamera dan kondisi fisik kamera tetap perlu diperiksa pada perangkat.",`<div class="grid2">${checks.map(([n,v])=>`<div class="row" style="justify-content:space-between">${n} ${status(v,v?"Tersedia":"Tidak tersedia")}</div>`).join("")}</div><div class="row"><button onclick="sm96StorageCheck()">Periksa kapasitas penyimpanan</button><button class="g" onclick="sm96CameraCheck()">Periksa izin kamera</button></div><p id="sm96-device-extra" class="mu" role="status">${storage?"Kapasitas penyimpanan dapat diperiksa.":"Browser tidak menyediakan Storage Estimate."}</p>`);
  }
  function simulationPanel(){
    return card("Simulasi alur sebelum digunakan","Simulasi ini berjalan di memori halaman dan tidak menyimpan data ke katalog, Snapshot, sesi SO, atau Supabase.",`<div class="row" style="flex-wrap:wrap"><button onclick="sm96RunScenario('sesuai')">Barang sesuai</button><button class="g" onclick="sm96RunScenario('selisih')">Ada selisih</button><button class="g" onclick="sm96RunScenario('hilang')">Tidak ditemukan</button><button class="g" onclick="sm96RunScenario('tambahan')">Temuan tambahan</button><button class="g" onclick="sm96RunScenario('rusak')">Barang rusak</button></div><div id="sm96-simulation-result" class="mu" role="status" style="margin-top:10px">Pilih skenario untuk melihat hasil simulasi.</div>`);
  }
  window.sm96Tab=tab;
  window.sm96ExportSelected=async function(){
    if(!admin())return alert("Hanya Admin yang dapat membuat backup pilihan.");
    if(!globalThis.crypto?.subtle?.digest)return alert("Browser ini tidak menyediakan Web Crypto untuk checksum SHA-256. Gunakan browser yang mendukung Web Crypto agar backup dapat diverifikasi.");
    const issues=typeof valid==="function"?valid(data()):[];const integrity=issues.length?issues:(typeof integ==="function"?integ(data()):[]);if(integrity.length)return alert("Backup diblokir. Perbaiki integritas data terlebih dahulu: "+integrity.slice(0,8).join("; "));
    const keys=[...document.querySelectorAll(".sm96-backup:checked")].map(x=>x.value);if(!keys.length)return alert("Pilih minimal satu bagian.");
    const d=data(),picked={};keys.forEach(k=>picked[k]=Array.isArray(d[k])?JSON.parse(JSON.stringify(d[k])):[]);
    const payload={app:"STOCKMASTER PRO",type:"selective-backup",version:1,createdAt:new Date().toISOString(),included:keys,data:picked};
    const canonical=JSON.stringify(payload.data);payload.checksum=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(canonical)).then(b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""));
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="stockmaster-backup-pilihan-"+new Date().toISOString().replace(/[:.]/g,"-")+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    if(typeof audit==="function")audit("backup selektif","backup",null,null,{included:keys});if(typeof save==="function")save();
    const el=$x("sm96-backup-status");if(el)el.textContent="Backup selektif berhasil disiapkan. Simpan file di luar perangkat ini.";
  };
  window.sm96FindDuplicates=async function(){
    const el=$x("sm96-duplicates");if(!el)return;if(!globalThis.crypto?.subtle?.digest){el.textContent="Pemeriksaan duplikasi memerlukan Web Crypto SHA-256 yang tidak tersedia pada browser ini.";return;}const rows=(data().photos||[]).filter(p=>!p.del);el.textContent="Memeriksa file…";
    const seen=new Map(),dups=[];let checked=0,missing=0;
    for(const p of rows){const raw=await getK("ph:"+p.id)||await getK("th:"+p.id);if(!raw){missing++;continue;}
      const bytes=new TextEncoder().encode(String(raw));const hash=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(x=>x.toString(16).padStart(2,"0")).join("");
      checked++;if(seen.has(hash))dups.push({hash,first:seen.get(hash),next:p});else seen.set(hash,p);
    }
    el.innerHTML=`Diperiksa: ${checked} · File tidak tersedia lokal: ${missing} · Duplikasi: <b>${dups.length}</b>`+(dups.length?`<ul>${dups.map(x=>`<li>${safe(x.first.item||x.first.id)} ↔ ${safe(x.next.item||x.next.id)} · ${safe(x.next.type||"Foto")}</li>`).join("")}</ul>`:"<p>Tidak ditemukan file identik pada salinan lokal yang diperiksa.</p>");
  };
  window.sm96UnmarkOldArchive=function(id){
    if(!admin())return alert("Hanya Admin.");
    const m=meta();if(!m.oldArchive||!Object.prototype.hasOwnProperty.call(m.oldArchive,id))return;
    const previous=m.oldArchive[id];delete m.oldArchive[id];
    if(typeof audit==="function")audit("batalkan tanda arsip lama","sos",id,previous,null);
    if(typeof save==="function")save();paint();
  };
  window.sm96MarkOldArchives=function(){
    if(!admin())return alert("Hanya Admin.");const date=$x("sm96-archive-date")?.value;if(!date)return alert("Pilih tanggal.");
    const d=data(),ids=(d.sos||[]).filter(s=>{const t=String(s.doneAt||s.endedAt||s.endAt||s.at||"").slice(0,10);return s.done&&!s.del&&t&&t<date;}).map(s=>s.id);
    const m=meta();m.oldArchive=m.oldArchive||{};ids.forEach(id=>m.oldArchive[id]={markedAt:new Date().toISOString(),before:date});
    if(typeof audit==="function")audit("tandai arsip lama","sos",null,null,{count:ids.length,before:date});if(typeof save==="function")save();
    const el=$x("sm96-archive-status");if(el)el.textContent=ids.length+" arsip ditandai; data asli tetap utuh.";paint();
  };
  window.sm96SaveThresholds=function(){
    if(!admin())return alert("Hanya Admin.");const num=id=>Math.max(0,Number($x(id)?.value||0));
    meta().alertThresholds={foto:num("sm96-th-foto"),barcode:num("sm96-th-barcode"),approval:num("sm96-th-approval"),updatedAt:new Date().toISOString()};
    if(typeof audit==="function")audit("ubah ambang peringatan","settings",null,null,meta().alertThresholds);if(typeof save==="function")save();const e=$x("sm96-th-status");if(e)e.textContent="Ambang peringatan disimpan.";
  };
  window.sm96StorageCheck=async function(){const e=$x("sm96-device-extra");if(!e)return;if(!navigator.storage?.estimate){e.textContent="Storage Estimate tidak didukung.";return;}const x=await navigator.storage.estimate();e.textContent="Terpakai "+Math.round((x.usage||0)/1048576)+" MB dari "+Math.round((x.quota||0)/1048576)+" MB (perkiraan browser).";};
  window.sm96CameraCheck=async function(){const e=$x("sm96-device-extra");if(!e)return;if(!navigator.mediaDevices?.getUserMedia){e.textContent="API kamera tidak tersedia pada browser ini.";return;}try{const st=await navigator.mediaDevices.getUserMedia({video:true});st.getTracks().forEach(t=>t.stop());e.textContent="Kamera berhasil diakses. Tes ini hanya memastikan izin dan akses kamera."; }catch(err){e.textContent="Kamera belum dapat diakses: "+String(err.message||err);}};
  window.sm96RunScenario=function(key){
    const scenarios={sesuai:{name:"Barang sesuai",system:5,physical:5,delta:0,condition:"Normal",expected:"Sesuai; selisih 0."},selisih:{name:"Ada selisih",system:5,physical:3,delta:-2,condition:"Normal",expected:"Kurang 2; masuk daftar keputusan Admin."},hilang:{name:"Tidak ditemukan",system:4,physical:0,delta:-4,condition:"Tidak ditemukan + catatan",expected:"Fisik 0; catatan wajib; bukti audit."},tambahan:{name:"Temuan tambahan",system:0,physical:2,delta:2,condition:"Barang di luar daftar",expected:"Saldo pembanding 0; katalog dan Snapshot tidak berubah."},rusak:{name:"Barang rusak",system:1,physical:1,delta:0,condition:"Barang rusak",expected:"Jumlah fisik tetap 1; kondisi dicatat terpisah."}};
    const x=scenarios[key];const e=$x("sm96-simulation-result");if(e)e.innerHTML=`<b>${x.name}</b><br>Saldo pembanding: ${x.system} · Fisik: ${x.physical} · Selisih: ${x.delta}<br>Kondisi: ${x.condition}<br><b>Hasil yang diharapkan:</b> ${x.expected}<br><span class="tg ok">Simulasi lokal · tidak menyimpan data</span>`;
  };
  
  function qualityPanel(d){
    const items=(d.items||[]).filter(x=>x&&!x.del),bad=[],skuSeen=new Map(),codeSeen=new Map();
    const suppliers=new Set((d.suppliers||[]).filter(x=>x&&!x.del).map(x=>x.id));
    const categories=new Set((d.cats||[]).filter(x=>x&&!x.del).map(x=>x.id));
    for(const it of items){
      const name=String(it.nama||"").trim(),sku=String(it.sku||it.kode||"").trim();
      if(!name)bad.push("Nama kosong · "+(sku||it.id));
      if(!sku)bad.push("SKU/kode kosong · "+(name||it.id));
      else{
        const key=sku.toLocaleLowerCase("id-ID"),owner=skuSeen.get(key);
        if(owner&&owner!==it.id)bad.push("SKU/kode ganda "+sku+" · "+(name||it.id));
        else skuSeen.set(key,it.id);
      }
      if(!it.supplierId&&!it.supplier)bad.push("Supplier belum terhubung · "+(name||it.id));
      else if(it.supplierId&&!suppliers.has(it.supplierId))bad.push("Referensi supplier tidak ditemukan · "+(name||it.id));
      if(!it.kategoriId&&!it.kategori)bad.push("Kategori belum terhubung · "+(name||it.id));
      else if(it.kategoriId&&!categories.has(it.kategoriId))bad.push("Referensi kategori tidak ditemukan · "+(name||it.id));
      const rawCodes=[it.barcode,...(Array.isArray(it.barcodes)?it.barcodes:[]),...(Array.isArray(it.aliases)?it.aliases:[]),...(Array.isArray(it.alias)?it.alias:[it.alias])].filter(x=>x!=null&&String(x)!=="");
      const codes=rawCodes.map(x=>String(x).trim()).filter(Boolean),withinItem=new Set();
      if(!codes.length)bad.push("Barcode/alias belum tersedia · "+(name||it.id));
      rawCodes.forEach(raw=>{
        const original=String(raw),code=original.trim();
        if(original!==code)bad.push("Barcode/alias memiliki spasi di awal/akhir · "+(name||it.id));
        if(/[\s\x00-\x1F\x7F]/.test(code))bad.push("Barcode/alias mengandung spasi atau karakter kontrol · "+(name||it.id));
        if(!code)return;
        const key=code.toLocaleLowerCase("id-ID");
        if(withinItem.has(key))bad.push("Barcode/alias berulang pada barang yang sama "+code+" · "+(name||it.id));
        withinItem.add(key);
        const owner=codeSeen.get(key);
        if(owner&&owner!==it.id)bad.push("Barcode/alias ganda "+code+" · "+(name||it.id));
        else codeSeen.set(key,it.id);
      });
    }
    const conv=items.filter(x=>Array.isArray(x.unitConversions)&&x.unitConversions.length).length;
    const findings=bad.length?bad.slice(0,200).map(x=>'<li>'+safe(x)+'</li>').join(""):"<li>Tidak ada masalah pada pemeriksaan dasar.</li>";
    return card("Pemeriksaan kelengkapan dan kualitas katalog","Pemeriksaan baca-saja atas nama, SKU unik, referensi supplier/kategori, kelengkapan barcode, spasi/karakter kontrol, serta duplikasi barcode dan alias. Perbaikan identitas tetap dilakukan melalui menu Data Barang.",'<div class="dash-stats"><div class="tile"><span>Total barang aktif</span><b>'+items.length+'</b></div><div class="tile"><span>Temuan kualitas</span><b>'+bad.length+'</b></div><div class="tile"><span>Barang dengan konversi satuan</span><b>'+conv+'</b></div></div><div style="max-height:360px;overflow:auto"><ul>'+findings+'</ul></div><p class="mu">Pemeriksaan tidak mengubah katalog, barcode, supplier, kategori, atau Snapshot.</p>');
  }
  function highValuePanel(d){
    const items=(d.items||[]).filter(x=>!x.del);
    return card("Mode pemeriksaan barang bernilai tinggi","Admin dapat menandai barang yang memerlukan pemeriksaan lebih teliti. Penandaan tidak mengubah stok atau Snapshot.",`<input id="sm96-highvalue-q" placeholder="Cari nama / SKU barang" oninput="sm96RenderHighValue()" style="width:100%"><div id="sm96-highvalue-list" style="max-height:420px;overflow:auto;margin-top:10px"></div>`);
  }
  function serialAuditPanel(d){
    const rows=[];
    (d.sos||[]).filter(s=>s&&!s.del).forEach(s=>(s.lines||[]).forEach(l=>{
      if(!l||l.batal)return;
      (l.serialNumbers||[]).forEach(raw=>{
        const serial=String(raw||"").trim();if(!serial)return;
        rows.push({serial,key:serial.toLocaleUpperCase("id-ID"),item:l.nama||l.sku||l.kode||"Barang",sku:l.sku||l.kode||"",session:s.no||s.id,supplier:typeof supOf==="function"?supOf(s,l)||s.sup||"-":l.supplier||s.sup||"-",status:s.done?"Arsip selesai":"Sesi aktif",physical:typeof phys==="function"?(phys(l)??"Belum dihitung"):"Belum dihitung"});
      });
    }));
    const counts=new Map();rows.forEach(x=>counts.set(x.key,(counts.get(x.key)||0)+1));
    const duplicate=rows.filter(x=>counts.get(x.key)>1).length;
    return card("Pemeriksaan nomor seri dan IMEI lintas sesi","Menelusuri nomor seri yang sudah dicatat pada seluruh sesi aktif dan arsip selesai. Pemeriksaan hanya membaca data; temuan duplikasi perlu ditinjau Admin dan tidak mengubah hasil SO.",'<div class="dash-stats"><div class="tile"><span>Nomor seri tercatat</span><b>'+rows.length+'</b></div><div class="tile"><span>Catatan pada nomor duplikat</span><b>'+duplicate+'</b></div><div class="tile"><span>Nomor unik</span><b>'+new Set(rows.map(x=>x.key)).size+'</b></div></div><input id="sm96-serial-q" placeholder="Cari nomor seri, barang, SKU, supplier, atau sesi" oninput="sm96RenderSerialAudit()" style="width:100%"><div id="sm96-serial-list" style="max-height:440px;overflow:auto;margin-top:10px"></div>');
  }
  function historyPanel(d){
    const rows=(d.audit||[]).slice().reverse().slice(0,250);
    return card("Riwayat perubahan data dan aktivitas Admin","Menampilkan catatan audit yang memang sudah direkam; bukan rekaman semua klik atau aktivitas sebelum audit tersedia.",`<input id="sm96-audit-q" placeholder="Cari tindakan, pelaku, atau jenis data" oninput="sm96FilterAudit()" style="width:100%"><div id="sm96-audit-list" style="max-height:440px;overflow:auto;margin-top:10px">${auditRows(rows)}</div>`);
  }

  function conversionPanel(d){
    const items=(d.items||[]).filter(x=>!x.del);
    const opts=items.map(x=>"<option value='"+safe(x.id)+"'>"+safe(x.nama)+" · "+safe(x.sku||x.kode||"")+"</option>").join("");
    return card("Konversi satuan barang","Atur satuan kemasan ke satuan dasar.",'<div class="grid2"><label>Barang<select id="sm96-unit-item">'+opts+'</select></label><label>Satuan dasar<input id="sm96-base-unit" placeholder="contoh: pcs"></label><label>Satuan kemasan<input id="sm96-alt-unit" placeholder="contoh: dus"></label><label>Isi per kemasan<input id="sm96-factor" type="number" min="0.000001" step="any" placeholder="contoh: 12"></label></div><button onclick="sm96SaveUnitConversion()">Simpan konversi</button><div id="sm96-unit-status" class="mu" role="status"></div>');
  }
  function comparisonPanel(d){
    const sessions=(d.sos||[]).filter(x=>x&&x.done&&!x.del);
    const opts=sessions.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.no||x.id)+' · '+safe(x.sup||"")+'</option>').join("");
    return card("Perbandingan hasil SO per supplier dan lokasi","Pilih dua arsip selesai. Perbandingan hanya membaca hasil final dan rincian lokasi; tidak mengubah arsip, Snapshot, atau stok.",'<div class="grid2"><label>SO pembanding A<select id="sm96-cmp-a">'+opts+'</select></label><label>SO pembanding B<select id="sm96-cmp-b">'+opts+'</select></label></div><button onclick="sm96CompareSessions()">Bandingkan hasil</button><div id="sm96-cmp-result" style="margin-top:12px;overflow:auto" role="status">'+(sessions.length<2?"Perlu minimal dua arsip selesai untuk membandingkan.":"Pilih dua sesi, lalu tekan Bandingkan hasil.")+'</div>');
  }
  window.sm96CompareSessions=function(){
    const idA=$x("sm96-cmp-a")?.value,idB=$x("sm96-cmp-b")?.value,el=$x("sm96-cmp-result");
    if(!el)return;
    if(!idA||!idB||idA===idB){el.textContent="Pilih dua sesi arsip yang berbeda.";return;}
    const sessions=data().sos||[],a=sessions.find(x=>x.id===idA&&x.done&&!x.del),b=sessions.find(x=>x.id===idB&&x.done&&!x.del);
    if(!a||!b){el.textContent="Sesi tidak ditemukan atau belum menjadi arsip selesai.";return;}
    const collect=s=>{
      const out=new Map();
      (s.lines||[]).filter(l=>l&&!l.batal).forEach(l=>{
        const supplier=typeof supOf==="function"?supOf(s,l)||"-":l.supplier||s.sup||"-";
        const locations=Array.isArray(l.locationCounts)&&l.locationCounts.length?l.locationCounts:[{locationId:"",locationName:l.temuNama||l.lokasi||"Lokasi tidak tercatat",quantity:typeof phys==="function"?(phys(l)??0):0}];
        locations.forEach(loc=>{
          const item=l.itemId||l.sku||l.kode||l.nama||"Barang",location=loc.locationName||loc.locationCode||loc.locationId||"Lokasi tidak tercatat",locationKey=loc.locationId||loc.locationCode||loc.locationName||"Lokasi tidak tercatat";
          const key=JSON.stringify([item,supplier,locationKey]),prior=out.get(key)||{itemName:l.nama||l.sku||l.kode||"Barang",supplier,location,physical:0,system:Number(l.sys)||0};
          prior.physical+=Number(loc.quantity)||0;out.set(key,prior);
        });
      });
      return out;
    };
    const A=collect(a),B=collect(b),keys=new Set([...A.keys(),...B.keys()]);
    const rows=[...keys].map(k=>{const x=A.get(k),y=B.get(k),v=x||y;return{...v,a:x?.physical??0,b:y?.physical??0,delta:(y?.physical??0)-(x?.physical??0)}}).sort((x,y)=>x.supplier.localeCompare(y.supplier,"id")||x.location.localeCompare(y.location,"id")||x.itemName.localeCompare(y.itemName,"id"));
    const body=rows.map(x=>'<tr><td>'+safe(x.itemName)+'</td><td>'+safe(x.supplier)+'</td><td>'+safe(x.location)+'</td><td>'+x.a+'</td><td>'+x.b+'</td><td><b>'+((x.delta>0?"+":"")+x.delta)+'</b></td></tr>').join("")||"<tr><td colspan='6'>Tidak ada rincian untuk dibandingkan.</td></tr>";
    el.innerHTML='<p><b>'+safe(a.no||a.id)+'</b> dibandingkan dengan <b>'+safe(b.no||b.id)+'</b> · '+rows.length+' kombinasi barang/supplier/lokasi</p><table><thead><tr><th>Barang</th><th>Supplier</th><th>Lokasi</th><th>Fisik A</th><th>Fisik B</th><th>Perubahan</th></tr></thead><tbody>'+body+'</tbody></table><p class="mu">Angka fisik dibaca per lokasi. Lokasi yang tidak tercatat ditampilkan terpisah; perbandingan ini bukan penyesuaian stok.</p>';
  };
  function globalSearchPanel(){
    return card("Pencarian global","Cari barang, supplier, kategori, lokasi, Snapshot, sesi SO, dan catatan penanganan dari satu tempat.",'<input id="sm96-global-q" placeholder="Ketik nama, SKU, barcode, supplier, lokasi, atau nomor SO" oninput="sm96SearchEverywhere()" style="width:100%"><div id="sm96-global-results" style="margin-top:10px;max-height:460px;overflow:auto"></div>');
  }
  function photoCenterPanel(d){
    const photos=(d.photos||[]).filter(x=>!x.del);
    const types=[...new Set(photos.map(x=>x.type||"Tanpa kategori"))];
    return card("Pusat dokumentasi foto barang","Telusuri metadata, cari foto berdasarkan barang atau waktu, lalu buka pratinjau file yang tersedia pada perangkat. Foto tidak dihapus atau dipindahkan.",'<p>Total metadata foto aktif: <b>'+photos.length+'</b></p><div class="grid2"><label>Cari foto<input id="sm96-photo-q" placeholder="Nama barang, referensi, atau waktu" oninput="sm96FilterPhotos()" style="width:100%"></label><label>Jenis foto<select id="sm96-photo-type" onchange="sm96FilterPhotos()"><option value="">Semua jenis</option>'+types.map(x=>'<option>'+safe(x)+'</option>').join("")+'</select></label></div><div id="sm96-photo-list" style="max-height:420px;overflow:auto;margin-top:10px">'+photoRows(photos)+'</div><div id="sm96-photo-preview" style="margin-top:12px"></div>');
  }
  function photoRows(rows){
    photoRowsCache=rows.slice();
    return rows.length?'<table><thead><tr><th>Barang / Referensi</th><th>Jenis</th><th>Waktu</th><th></th></tr></thead><tbody>'+rows.map((p,i)=>'<tr><td>'+safe(p.item||p.id)+'</td><td>'+safe(p.type||"-")+'</td><td>'+safe(p.at||"-")+'</td><td><button class="g" onclick="sm96PreviewPhotoByIndex('+i+')">Lihat foto</button></td></tr>').join("")+'</tbody></table>':"<p class='mu'>Tidak ada metadata foto.</p>";
  }
  function reminderPanel(d){
    const open=(d.sos||[]).map((s,i)=>({s,i})).filter(x=>x.s&&!x.s.done&&!x.s.del);
    const queue=open.flatMap(x=>(x.s.scanReviewQueue||[]).map((q,qi)=>({...q,session:x.s,index:x.i,queueIndex:qi})).filter(isPendingUnknownScan));
    const pending=(d.notes||[]).map((x,i)=>({...x,index:i})).filter(x=>!x.del&&(!x.status||!["Selesai","Ditutup","Layak Dijual"].includes(x.status)));
    const recount=open.reduce((n,x)=>n+(x.s.lines||[]).filter(l=>!l.batal&&l.recount).length,0);
    const sessionRows=open.map(x=>'<tr><td>'+safe(x.s.no||x.s.id)+'</td><td>'+safe(x.s.sup||"-")+'</td><td>'+((x.s.lines||[]).filter(l=>!l.batal&&l.recount).length)+'</td><td><button class="g" onclick="sm96OpenRecountByIndex('+x.i+')">Buka sesi</button></td></tr>').join("")||"<tr><td colspan='4'>Tidak ada sesi aktif.</td></tr>";
    const barcodeRows=queue.slice(0,100).map(x=>'<tr><td>'+safe(x.code||x.barcode||"-")+'</td><td>'+safe(x.session.no||x.session.id)+'</td><td>'+safe(x.lastSeen||x.at||"-")+'</td><td><button class="g" onclick="sm96ReviewUnknownByIndex('+x.index+','+x.queueIndex+')">Tinjau barcode</button></td></tr>').join("")||"<tr><td colspan='4'>Tidak ada barcode yang menunggu Admin.</td></tr>";
    const noteRows=pending.slice(0,100).map(x=>'<tr><td>'+safe(x.nama||x.kode||x.id)+'</td><td>'+safe(x.status||"Belum ditindaklanjuti")+'</td><td>'+safe(x.supplier||"-")+'</td></tr>').join("")||"<tr><td colspan='3'>Tidak ada catatan penanganan terbuka.</td></tr>";
    return card("Papan kerja tindak lanjut Admin","Daftar kerja dihitung dari data yang tersimpan. Buka sesi untuk melanjutkan recount atau meninjau antrean barcode. Tidak ada status yang diubah otomatis.",'<div class="dash-stats"><div class="tile"><span>SO masih berjalan</span><b>'+open.length+'</b></div><div class="tile"><span>Barang perlu recount</span><b>'+recount+'</b></div><div class="tile"><span>Barcode menunggu Admin</span><b>'+queue.length+'</b></div><div class="tile"><span>Catatan penanganan terbuka</span><b>'+pending.length+'</b></div></div><h4>Sesi yang masih berjalan</h4><div style="overflow:auto;max-height:300px"><table><thead><tr><th>Sesi</th><th>Supplier</th><th>Recount</th><th>Aksi</th></tr></thead><tbody>'+sessionRows+'</tbody></table></div><h4>Barcode belum teridentifikasi</h4><div style="overflow:auto;max-height:300px"><table><thead><tr><th>Kode</th><th>Sesi</th><th>Waktu</th><th>Aksi</th></tr></thead><tbody>'+barcodeRows+'</tbody></table></div><h4>Penanganan barang terbuka</h4><div style="overflow:auto;max-height:300px"><table><thead><tr><th>Barang</th><th>Status</th><th>Supplier</th></tr></thead><tbody>'+noteRows+'</tbody></table></div><div class="row"><button class="g" onclick="go(\'Penanganan Barang\')">Buka Penanganan Barang</button></div>');
  }
  function helpPanel(){
    const links=[["Data Barang","Katalog dan identitas barang"],["Snapshot Stok","Saldo pembanding yang diimpor"],["Stock Opname","Pemeriksaan per supplier dan sesi"],["Lokasi dan Rak","Master lokasi serta barcode lokasi"],["Scanner","Pemindaian barang dan bukti per lokasi"],["Arsip Opname","Hasil SO yang sudah selesai"],["Laporan","Ringkasan dan ekspor laporan"],["Cadangan Data","Ekspor, pemeriksaan, dan pemulihan data"],["Analitik","Perbandingan dan tren"],["Akun dan Pengaturan","Akses akun dan sinkronisasi"]];
    return card("Pusat bantuan dan panduan penggunaan","Pilih menu untuk membuka modul terkait. Petunjuk operasional rinci tetap tersedia pada Panduan Menu.",'<div class="grid2">'+links.map(x=>'<button class="g" style="text-align:left" onclick="go(\''+x[0]+'\')"><b>'+x[0]+'</b><small class="mu" style="display:block">'+x[1]+'</small></button>').join("")+'</div>');
  }
  window.sm96SearchEverywhere=function(){
    const q=String($x("sm96-global-q")?.value||"").trim().toLowerCase(),el=$x("sm96-global-results");if(!el)return;
    if(!q){globalSearchRows=[];el.innerHTML="";return;}const d=data(),rows=[];
    (d.items||[]).forEach(x=>{const vals=[x.nama,x.sku,x.kode,x.barcode,x.alias,...(typeof itemBarcodes==="function"?itemBarcodes(x):[])];if(vals.some(v=>String(v||"").toLowerCase().includes(q)))rows.push({type:"Barang",name:x.nama||x.sku,id:x.id,detail:x.sku||x.kode||""});});
    (d.suppliers||[]).forEach(x=>{if([x.nama,x.kode,x.info].some(v=>String(v||"").toLowerCase().includes(q)))rows.push({type:"Supplier",name:x.nama,id:x.id,detail:x.kode||""});});
    (d.cats||[]).forEach(x=>{if(String(x.nama||"").toLowerCase().includes(q))rows.push({type:"Kategori",name:x.nama,id:x.id,detail:""});});
    (d.locs||[]).forEach(x=>{if([x.nama,x.kode].some(v=>String(v||"").toLowerCase().includes(q)))rows.push({type:"Lokasi",name:x.nama||x.kode,id:x.id,detail:x.kode||""});});
    (d.sos||[]).forEach(x=>{if([x.no,x.sup,x.id].some(v=>String(v||"").toLowerCase().includes(q)))rows.push({type:"Sesi SO",name:x.no||x.id,id:x.id,detail:x.done?"Selesai":"Berjalan"});});
    (d.snaps||[]).forEach(x=>{if([x.nomor,x.file,x.at].some(v=>String(v||"").toLowerCase().includes(q)))rows.push({type:"Snapshot",name:x.nomor||x.file||x.id,id:x.id,detail:x.at||""});});
    (d.notes||[]).forEach(x=>{if([x.nama,x.kode,x.sku,x.catatan,x.status,x.jenis].some(v=>String(v||"").toLowerCase().includes(q)))rows.push({type:"Catatan",name:x.nama||x.kode||x.id,id:x.id,detail:x.status||x.jenis||""});});
    (d.scans||[]).slice(-5000).forEach(x=>{if([x.code,x.outcome,x.sessionNo,x.mode].some(v=>String(v||"").toLowerCase().includes(q)))rows.push({type:"Pemindaian",name:x.code||"Scan",id:x.id,sessionId:x.sessionId,detail:[x.outcome,x.sessionNo,x.mode,x.at].filter(Boolean).join(" · ")});});
    globalSearchRows=rows.slice(0,100);
    el.innerHTML=globalSearchRows.map((x,i)=>'<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--edge);padding:8px 0"><span><b>'+safe(x.name)+'</b><small class="mu" style="display:block">'+safe(x.type)+' · '+safe(x.detail)+'</small></span><button class="g" onclick="sm96OpenSearchResultByIndex('+i+')">Buka</button></div>').join("")||"<p class='mu'>Tidak ditemukan.</p>";
  };
  window.sm96OpenSearchResultByIndex=function(index){
    const row=globalSearchRows[Number(index)];if(!row)return;
    const {type,id}=row;
    if(type==="Barang"){if(typeof riwayat==="function")return riwayat(id);go("Data Barang");}
    else if(type==="Sesi SO"){
      const i=(data().sos||[]).findIndex(x=>x&&x.id===id);
      if(i<0)return alert("Sesi tidak ditemukan.");
      const s=data().sos[i];
      if(s.done){go("Arsip Opname");if(typeof ui!=="undefined")ui.arc=id;render();}
      else{if(typeof ui!=="undefined")ui.so=i;go("Stock Opname");}
    }
    else if(type==="Lokasi")go("Lokasi dan Rak");
    else if(type==="Supplier")go("Supplier");
    else if(type==="Kategori")go("Kategori");
    else if(type==="Snapshot")go("Snapshot Stok");
    else if(type==="Catatan")go("Penanganan Barang");
    else if(type==="Pemindaian"){const i=(data().sos||[]).findIndex(x=>x&&x.id===row.sessionId);if(i>=0){const s=data().sos[i];if(s.done){go("Arsip Opname");if(typeof ui!=="undefined")ui.arc=s.id;render();}else{if(typeof ui!=="undefined")ui.so=i;go("Stock Opname");}}else go("Scanner");}
  };
  window.sm96FilterPhotos=function(){
    const type=$x("sm96-photo-type")?.value||"",q=String($x("sm96-photo-q")?.value||"").toLocaleLowerCase("id-ID"),rows=(data().photos||[]).filter(x=>!x.del&&(!type||(x.type||"Tanpa kategori")===type)&&(!q||[x.item,x.id,x.type,x.at].some(v=>String(v||"").toLocaleLowerCase("id-ID").includes(q)))),el=$x("sm96-photo-list");if(el)el.innerHTML=photoRows(rows);
  };
  window.sm96PreviewPhotoByIndex=async function(index){
    const p=photoRowsCache[Number(index)],box=$x("sm96-photo-preview");if(!p||!box)return;
    box.textContent="Memuat foto…";let src=null;try{src=await getK("th:"+p.id)||await getK("ph:"+p.id)}catch(e){}
    box.innerHTML="";const title=document.createElement("b");title.textContent=(p.item||p.id)+" · "+(p.type||"Foto");const close=document.createElement("button");close.className="g";close.textContent="Tutup pratinjau";close.onclick=()=>{box.innerHTML=""};box.append(title,close);
    if(!src){const msg=document.createElement("p");msg.className="mu";msg.textContent="File foto belum tersedia secara lokal pada perangkat ini. Metadata tetap tersimpan; coba buka setelah foto tersinkron dan termuat.";box.append(msg);return;}
    const img=document.createElement("img");img.src=src;img.alt="Pratinjau "+(p.item||p.id);img.loading="lazy";img.style.cssText="display:block;max-width:100%;max-height:420px;object-fit:contain;margin-top:8px;border-radius:10px";box.append(img);
  };

  function healthPanel(d){
    const pending=(data().queue||[]).filter(q=>q.status!=="Tersinkronisasi").length,offline=!navigator.onLine;
    const photoMissing=(d.photos||[]).filter(p=>!p.del).length;
    const issues=typeof valid==="function"?valid(d):[];
    const deeper=issues.length?issues:(typeof integ==="function"?integ(d):[]);
    return card("Dashboard kondisi kesehatan aplikasi","Status dihitung saat panel dibuka; tidak menggantikan pemeriksaan browser langsung.",'<div class="dash-stats"><div class="tile"><span>Koneksi</span><b>'+(offline?"Offline":"Online")+'</b></div><div class="tile"><span>Perubahan menunggu sinkron</span><b>'+pending+'</b></div><div class="tile"><span>Metadata foto aktif</span><b>'+photoMissing+'</b></div><div class="tile"><span>Temuan integritas</span><b>'+deeper.length+'</b></div></div><p class="mu">Akun: '+safe(typeof AU!=="undefined"&&AU?AU.role:"Lokal / belum masuk")+' · IndexedDB: '+(typeof persist!=="undefined"?safe(persist):"status tidak tersedia")+'</p>');
  }
  function problemsPanel(d){
    const a=typeof valid==="function"?valid(d):[],b=a.length?a:(typeof integ==="function"?integ(d):[]);
    return card("Pusat pemeriksaan data bermasalah","Pemeriksaan baca-saja atas struktur data dan konsistensi referensi. Tidak melakukan perbaikan otomatis.",'<p><b>'+b.length+'</b> temuan</p><div style="max-height:420px;overflow:auto"><ul>'+b.slice(0,200).map(x=>'<li>'+safe(x)+'</li>').join("")+'</ul></div><button onclick="sm96RefreshProblems()">Periksa ulang</button><span id="sm96-problem-status" class="mu"></span>');
  }
  function recountPanel(d){
    const rows=[];
    (d.sos||[]).forEach((s,i)=>{
      if(!s||s.done||s.del)return;
      (s.lines||[]).forEach((l,j)=>{
        if(!l||l.batal)return;
        const state=typeof stat==="function"?stat(l)[0]:"";
        if(l.recount||state==="Perlu Recount")rows.push({s,i,l,j,state});
      });
    });
    const body=rows.length?rows.map(x=>'<tr><td><b>'+safe(x.l.nama||x.l.sku||x.l.kode||"Barang")+'</b><small class="mu" style="display:block">'+safe(x.s.no||x.s.id)+'</small></td><td>'+safe(typeof supOf==="function"?supOf(x.s,x.l)||"-":x.l.supplier||"-")+'</td><td>'+safe(typeof phys==="function"?(phys(x.l)??"Belum ada"):"Belum ada")+'</td><td><button class="g" onclick="sm96OpenRecountByIndex('+x.i+')">Buka sesi</button></td></tr>').join(""):"<tr><td colspan='4'>Tidak ada barang yang menunggu hitung ulang pada sesi aktif.</td></tr>";
    return card("Mode pemeriksaan ulang terarah","Daftar ini hanya menampilkan barang pada sesi aktif yang ditandai Perlu Recount. Membuka sesi tidak mengubah hasil hitung atau status barang.",'<p>Barang menunggu hitung ulang: <b>'+rows.length+'</b></p><div style="overflow:auto;max-height:440px"><table><thead><tr><th>Barang / Sesi</th><th>Supplier</th><th>Fisik terakhir</th><th>Aksi</th></tr></thead><tbody>'+body+'</tbody></table></div>');
  }
  window.sm96ReviewUnknownByIndex=function(sessionIndex,queueIndex){
    if(!admin())return alert("Hanya Admin yang dapat meninjau barcode.");
    const s=(data().sos||[])[Number(sessionIndex)],q=s?.scanReviewQueue?.[Number(queueIndex)];
    if(!s||s.done||s.del||!q)return alert("Antrean barcode sudah berubah atau sesi tidak tersedia.");
    if(typeof reviewUnknownScan!=="function")return alert("Form tinjauan barcode belum tersedia.");
    reviewUnknownScan(Number(sessionIndex),q.id);
  };
  window.sm96OpenRecountByIndex=function(i){
    const s=(data().sos||[])[Number(i)];
    if(!s||s.done||s.del)return alert("Sesi tidak lagi aktif atau tidak ditemukan.");
    if(typeof ui!=="undefined")ui.so=Number(i);
    go("Stock Opname");
  };

  function displayPanel(){
    const compact=(()=>{try{return localStorage.getItem("stockmaster-display-density")==="compact"}catch(e){return false}})();
    return card("Pengaturan tampilan dan kepadatan informasi","Preferensi tampilan lokal untuk mengatur ruang antarbaris.",'<label class="row"><input type="radio" name="sm96-density" value="comfortable" '+(!compact?"checked":"")+' style="width:auto"> Nyaman</label><label class="row"><input type="radio" name="sm96-density" value="compact" '+(compact?"checked":"")+' style="width:auto"> Ringkas</label><button onclick="sm96SaveDensity()">Terapkan tampilan</button><span id="sm96-density-status" class="mu"></span>');
  }
  window.sm96RefreshProblems=function(){const e=$x("sm96-problem-status");if(e){const a=typeof valid==="function"?valid(data()):[],b=a.length?a:(typeof integ==="function"?integ(data()):[]);e.textContent=" Pemeriksaan ulang selesai: "+b.length+" temuan."; } };
  window.sm96SaveDensity=function(){const v=document.querySelector('input[name="sm96-density"]:checked')?.value||"comfortable";try{localStorage.setItem("stockmaster-display-density",v)}catch(e){}document.body.classList.toggle("sm96-compact",v==="compact");const e=$x("sm96-density-status");if(e)e.textContent="Preferensi tampilan lokal disimpan.";};
  document.body.classList.toggle("sm96-compact",(()=>{try{return localStorage.getItem("stockmaster-display-density")==="compact"}catch(e){return false}})());

  function auditRows(rows){return rows.length?`<table><thead><tr><th>Waktu</th><th>Pelaku</th><th>Tindakan</th><th>Jenis</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${safe(x.at||"")}</td><td>${safe(x.who||"")}</td><td>${safe(x.act||"")}</td><td>${safe(x.k||"")}</td></tr>`).join("")}</tbody></table>`:"<p class='mu'>Belum ada catatan audit.</p>";}
  window.sm96RenderHighValue=function(){
    const q=String($x("sm96-highvalue-q")?.value||"").toLowerCase(),el=$x("sm96-highvalue-list");if(!el)return;
    const rows=(data().items||[]).filter(x=>!x.del&&(!q||[x.nama,x.sku,x.kode].some(v=>String(v||"").toLowerCase().includes(q)))).slice(0,100);
    el.innerHTML=rows.map(x=>`<label class="row" style="justify-content:space-between;border-bottom:1px solid var(--edge);padding:8px 0"><span>${safe(x.nama)} <small class="mu">${safe(x.sku||x.kode||"")}</small></span><input type="checkbox" style="width:auto" ${x.highValue?"checked":""} onchange="sm96SetHighValue('${safe(x.id)}',this.checked)"></label>`).join("")||"<p class='mu'>Barang tidak ditemukan.</p>";
  };
  window.sm96SetHighValue=function(id,value){
    if(!admin())return alert("Hanya Admin.");const it=(data().items||[]).find(x=>x.id===id);if(!it)return;
    const old=!!it.highValue;it.highValue=!!value;if(typeof audit==="function")audit("ubah penanda barang bernilai tinggi","items",id,{highValue:old},{highValue:it.highValue});if(typeof save==="function")save();sm96RenderHighValue();
  };

  window.sm96SaveUnitConversion=function(){
    if(!admin())return alert("Hanya Admin.");
    const id=$x("sm96-unit-item")?.value,it=(data().items||[]).find(x=>x.id===id),base=String($x("sm96-base-unit")?.value||"").trim(),unit=String($x("sm96-alt-unit")?.value||"").trim(),factor=Number($x("sm96-factor")?.value);
    if(!it||!base||!unit||!Number.isFinite(factor)||factor<=0)return alert("Lengkapi barang, satuan dasar, satuan kemasan, dan faktor positif.");
    it.baseUnit=base;it.unitConversions=Array.isArray(it.unitConversions)?it.unitConversions:[];const old=it.unitConversions.find(x=>String(x.unit||"").toLowerCase()===unit.toLowerCase());
    if(old)old.factor=factor;else it.unitConversions.push({unit,factor});
    if(typeof audit==="function")audit("atur konversi satuan","items",id,null,{baseUnit:base,unit,factor});if(typeof save==="function")save();
    const e=$x("sm96-unit-status");if(e)e.textContent="Konversi disimpan: 1 "+unit+" = "+factor+" "+base+".";
  };

  window.sm96RenderSerialAudit=function(){
    const q=String($x("sm96-serial-q")?.value||"").toLocaleLowerCase("id-ID"),el=$x("sm96-serial-list");if(!el)return;
    const rows=[];
    (data().sos||[]).filter(s=>s&&!s.del).forEach(s=>(s.lines||[]).forEach(l=>{
      if(!l||l.batal)return;
      (l.serialNumbers||[]).forEach(raw=>{const serial=String(raw||"").trim();if(serial)rows.push({serial,key:serial.toLocaleUpperCase("id-ID"),item:l.nama||l.sku||l.kode||"Barang",sku:l.sku||l.kode||"",session:s.no||s.id,supplier:typeof supOf==="function"?supOf(s,l)||s.sup||"-":l.supplier||s.sup||"-",status:s.done?"Arsip selesai":"Sesi aktif",physical:typeof phys==="function"?(phys(l)??"Belum dihitung"):"Belum dihitung"});});
    }));
    const counts=new Map();rows.forEach(x=>counts.set(x.key,(counts.get(x.key)||0)+1));
    const filtered=rows.filter(x=>[x.serial,x.item,x.sku,x.session,x.supplier].some(v=>String(v||"").toLocaleLowerCase("id-ID").includes(q))).sort((a,b)=>(counts.get(b.key)>1)-(counts.get(a.key)>1)||a.serial.localeCompare(b.serial,"id"));
    el.innerHTML=filtered.length?'<table><thead><tr><th>Nomor seri / IMEI</th><th>Barang</th><th>Supplier</th><th>Sesi</th><th>Status</th><th>Fisik</th></tr></thead><tbody>'+filtered.slice(0,500).map(x=>'<tr><td><b>'+safe(x.serial)+'</b>'+(counts.get(x.key)>1?' <span class="tg wa">Duplikat · '+counts.get(x.key)+' catatan</span>':'')+'</td><td>'+safe(x.item)+'<small class="mu" style="display:block">'+safe(x.sku)+'</small></td><td>'+safe(x.supplier)+'</td><td>'+safe(x.session)+'</td><td>'+safe(x.status)+'</td><td>'+safe(x.physical)+'</td></tr>').join("")+'</tbody></table><p class="mu">Menampilkan '+Math.min(filtered.length,500)+' dari '+filtered.length+' catatan. Duplikasi ditandai berdasarkan nomor seri tanpa membedakan huruf besar/kecil.</p>':"<p class='mu'>Belum ada nomor seri yang cocok atau belum ada nomor seri tercatat.</p>";
  };
  window.sm96FilterAudit=function(){
    const q=String($x("sm96-audit-q")?.value||"").toLowerCase(),rows=(data().audit||[]).slice().reverse().filter(x=>[x.who,x.act,x.k,x.ref].some(v=>String(v||"").toLowerCase().includes(q))).slice(0,250);
    const el=$x("sm96-audit-list");if(el)el.innerHTML=auditRows(rows);
  };
  window.sm96ConvertUnit=function(itemId,qty,unit){
    const it=(data().items||[]).find(x=>x.id===itemId);if(!it)return null;
    const row=(it.unitConversions||[]).find(x=>String(x.unit||"").toLowerCase()===String(unit||"").toLowerCase());
    return row?Number(qty)*Number(row.factor):Number(qty);
  };
  if(typeof exp==="function"){
    const originalExport=exp;
    exp=async function(){
      if(!admin())return alert("Hanya Admin yang dapat membuat backup.");
      const errors=typeof valid==="function"?valid(S):[];
      const integrity=errors.length?errors:(typeof integ==="function"?integ(S):[]);
      if(integrity.length){alert("Backup diblokir karena integritas data perlu diperbaiki terlebih dahulu:\n"+integrity.slice(0,10).join("\n"));return;}
      return originalExport();
    };
  }


  async function sm96AutoCleanupSyncedPhotos(){
    try{
      if(!navigator.storage?.estimate||!db||typeof SY==="undefined"||!SY?.up)return;
      const est=await navigator.storage.estimate(),quota=Number(est.quota||0),usage=Number(est.usage||0);
      if(!quota||usage/quota<0.9)return;
      const cutoff=Date.now()-30*86400000,d=data();let removed=0,kept=0;
      for(const photo of (d.photos||[])){
        if(!photo||photo.del||photo.localCleanedAt)continue;
        const stamp=Date.parse(photo.at||photo.createdAt||photo.updatedAt||"");
        if(!stamp||stamp>cutoff)continue;
        const keys=["ph:"+photo.id,"th:"+photo.id];
        if(!keys.every(k=>!!SY.up[k])){kept++;continue;}
        try{
          const tx=db.transaction("kv","readwrite"),store=tx.objectStore("kv");
          keys.forEach(k=>store.delete(storageKey(k)));
          await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=tx.onabort=reject;});
          photo.localCleanedAt=new Date().toISOString();removed++;
        }catch(e){kept++;}
      }
      if(removed){
        if(typeof audit==="function")audit("pembersihan otomatis foto tersinkron","photos",null,null,{removed,kept,usage,quota});
        if(typeof save==="function")save();
        if(typeof logB==="function")logB("Pembersihan foto lokal","Selesai",removed+" foto lama yang sudah tersinkron dibersihkan; "+kept+" dipertahankan.");
      }
    }catch(e){/* cleanup is best-effort and must never interrupt SO or sync */}
  }
  if(typeof photoSync==="function"){
    const originalPhotoSync=photoSync;
    photoSync=async function(){const failures=await originalPhotoSync();await sm96AutoCleanupSyncedPhotos();return failures;};
  }

  if(typeof soPositionRecord==="function"){const originalPositionRecord=soPositionRecord;soPositionRecord=function(s,locationId){const r=originalPositionRecord(s,locationId);r.history=r.history||[];r.updatedAt=new Date().toISOString();return r;};}
  document.head.insertAdjacentHTML("beforeend","<style>body.sm96-compact .card{padding:10px}body.sm96-compact table td,body.sm96-compact table th{padding:5px}body.sm96-compact .row{gap:5px}</style>");

  if(typeof buktiBox==="function"&&typeof saveLocationCount==="function"){
    const baseBuktiBox=buktiBox,baseSaveLocationCount=saveLocationCount;
    buktiBox=function(i,j){
      baseBuktiBox(i,j);
      const line=data().sos?.[i]?.lines?.[j],item=(data().items||[]).find(x=>x.id===line?.itemId),qty=$x("bk_loc_qty");
      if(!line||!qty||!item)return;
      const conversions=Array.isArray(item.unitConversions)?item.unitConversions:[];
      if(!conversions.length&&!item.highValue)return;
      const base=String(item.baseUnit||"unit");
      const options='<option value="'+safe(base)+'">'+safe(base)+' (satuan dasar)</option>'+conversions.map(x=>'<option value="'+safe(x.unit)+'">'+safe(x.unit)+' (× '+safe(x.factor)+')</option>').join("");
      const label=qty.closest("label");
      if(label&&!$x("sm96-location-unit"))label.insertAdjacentHTML("afterend",'<label style="display:block;margin-top:7px">Satuan hitung<select id="sm96-location-unit" style="width:100%">'+options+'</select></label><small class="mu">Jumlah akan dikonversi otomatis ke satuan dasar sebelum disimpan.</small>');
      if(item.highValue){
        const panel=$x("bk_loc_qty")?.closest(".card");if(panel&&!panel.querySelector(".sm96-highvalue-badge"))panel.insertAdjacentHTML("afterbegin",'<span class="tg wa sm96-highvalue-badge">Pemeriksaan barang bernilai tinggi</span>');
        const body=$x("bk_note")?.closest(".pb"),details=body?.querySelector("details");
        if(details){details.open=true;details.insertAdjacentHTML("afterend",'<section class="card sm96-highvalue-check" style="margin:8px 0;padding:10px;border:1px solid var(--edge)"><b>Checklist barang bernilai tinggi</b><p class="mu" style="margin:4px 0">Pilih hasil pemeriksaan khusus sebelum menyimpan bukti barang ini.</p><label>Hasil pemeriksaan<select id="sm96-hv-status" style="width:100%"><option value="">Pilih hasil pemeriksaan</option><option value="Lengkap">Lengkap</option><option value="Perlu tindak lanjut">Perlu tindak lanjut</option></select></label><label style="display:block;margin-top:6px">Catatan pemeriksaan khusus<textarea id="sm96-hv-note" rows="2" style="width:100%" placeholder="Catat kondisi, kelengkapan, atau alasan tindak lanjut">'+safe(line.highValueInspection?.note||"")+'</textarea></label><small class="mu">Nomor seri dan aksesori tetap dicatat pada bagian pemeriksaan di bawah.</small></section>');
          const select=$x("sm96-hv-status");if(select)select.value=line.highValueInspection?.status||"";
        }
      }
    };
    if(typeof saveBukti==="function"){
      const baseSaveBukti=saveBukti;
      saveBukti=function(i,j){
        const line=data().sos?.[i]?.lines?.[j],item=(data().items||[]).find(x=>x.id===line?.itemId);
        if(item?.highValue){
          const state=String($x("sm96-hv-status")?.value||""),note=String($x("sm96-hv-note")?.value||"").trim();
          if(!state)return alert("Pilih hasil checklist barang bernilai tinggi sebelum menyimpan.");
          const before=line.highValueInspection?JSON.parse(JSON.stringify(line.highValueInspection)):null;
          line.highValueInspection={status:state,note,checkedAt:new Date().toISOString()};
          if(typeof audit==="function")audit("pemeriksaan barang bernilai tinggi","sos",soKey(data().sos[i],j),before,line.highValueInspection);
          if(typeof save==="function")save("pemeriksaan_nilai_tinggi");
        }
        return baseSaveBukti(i,j);
      };
    }
    saveLocationCount=function(i,j){
      const item=(data().items||[]).find(x=>x.id===data().sos?.[i]?.lines?.[j]?.itemId),unit=$x("sm96-location-unit")?.value,qty=$x("bk_loc_qty");
      if(item&&unit&&qty&&unit!==String(item.baseUnit||"unit")){
        const conv=(item.unitConversions||[]).find(x=>String(x.unit||"")===unit),factor=Number(conv?.factor);
        if(!Number.isFinite(factor)||factor<=0)return alert("Faktor konversi satuan tidak valid.");
        const raw=Number(qty.value);if(!Number.isFinite(raw)||raw<0)return alert("Jumlah harus angka nol atau lebih.");
        const original=qty.value;qty.value=String(raw*factor);
        try{
          const result=baseSaveLocationCount(i,j);
          const refreshedQty=$x("bk_loc_qty"),refreshedUnit=$x("sm96-location-unit");
          if(refreshedQty&&refreshedUnit){refreshedUnit.value=unit;refreshedQty.value=original;}
          return result;
        }finally{if(qty.isConnected)qty.value=original;}
      }
      return baseSaveLocationCount(i,j);
    };
  }

  if(typeof arcDetail==="function"){
    const baseArcDetail=arcDetail;
    arcDetail=function(i){
      const html=baseArcDetail(i),s=data().sos?.[i];if(!s)return html;
      const rows=(s.lines||[]).filter(l=>l&&!l.batal&&((data().items||[]).find(x=>x.id===l.itemId)?.highValue||l.highValueInspection)).map(l=>{
        const item=(data().items||[]).find(x=>x.id===l.itemId),check=l.highValueInspection||{};
        return '<tr><td>'+safe(l.nama||l.sku||l.kode||"Barang")+'</td><td>'+safe(check.status||"Belum tercatat")+'</td><td>'+safe(check.note||"-")+'</td><td>'+safe(check.checkedAt||"-")+'</td></tr>';
      });
      if(!rows.length)return html;
      return html+card("Riwayat checklist barang bernilai tinggi","Catatan pemeriksaan khusus disimpan bersama hasil SO dan ditampilkan pada arsip.",'<div style="overflow:auto"><table><thead><tr><th>Barang</th><th>Hasil</th><th>Catatan</th><th>Waktu</th></tr></thead><tbody>'+rows.join("")+'</tbody></table></div>');
    };
  }

  if(typeof useCode==="function"){
    const baseUseCode=useCode;
    useCode=function(mode,rawCode){
      const code=String(rawCode||"").trim();if(!code)return baseUseCode.apply(this,arguments);
      const d=data(),at=new Date().toISOString(),q=typeof skey==="function"?skey(code):code.toLowerCase();
      let outcome="Dipindai",itemId=null,locationId=null,session=null;
      const locationMode=["loc","lokpage","soLoc"].includes(mode);
      if(locationMode){
        const loc=(d.locs||[]).find(x=>(typeof skey==="function"?skey(x.kode):String(x.kode||"").toLowerCase())===q);
        outcome=loc?"Lokasi ditemukan":"Lokasi tidak dikenali";locationId=loc?.id||null;
        if(!locationId&&mode!=="lokpage"){session=d.sos?.[ui.so];locationId=session?.currentLocationId||null;}
      }else if(mode==="so"){
        session=d.sos?.[ui.so];
        const same=x=>x&&[...(typeof itemBarcodes==="function"?itemBarcodes(x):[]),x.sku,x.kode].some(v=>(typeof skey==="function"?skey(v):String(v||"").toLowerCase())===q);
        const line=(session?.lines||[]).find(l=>!l.batal&&(same(l)||(d.items||[]).some(it=>it.id===l.itemId&&same(it))));
        const item=line?(d.items||[]).find(it=>it.id===line.itemId):(d.items||[]).find(same);
        itemId=item?.id||line?.itemId||null;locationId=session?.currentLocationId||null;
        outcome=line?"Barang ada dalam daftar SO":item?"Barang katalog di luar daftar SO":"Belum teridentifikasi";
      }else if(mode==="data"||mode==="edit"){
        const item=(d.items||[]).find(x=>[...(typeof itemBarcodes==="function"?itemBarcodes(x):[]),x.sku,x.kode].some(v=>(typeof skey==="function"?skey(v):String(v||"").toLowerCase())===q));
        itemId=item?.id||null;outcome=item?"Barang katalog ditemukan":"Barang belum ditemukan";
      }
      let result;
      try{result=baseUseCode.apply(this,arguments);return result;}
      finally{
        d.scans=Array.isArray(d.scans)?d.scans:[];
        d.scans.push({id:typeof uid==="function"?uid():"scan-"+Date.now(),at,mode:String(mode||""),code,sessionId:session?.id||null,sessionNo:session?.no||null,itemId,locationId,outcome});
        if(d.scans.length>50000)d.scans.splice(0,d.scans.length-50000);
        if(typeof save==="function")save("scanner_scan");
      }
    };
  }

  nav=navWithCenter;go=goWithCenter;render=renderWithCenter;
  nav();
})();
