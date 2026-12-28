/* STOCKMASTER PRO · Pusat pemeriksaan lanjutan Stock Opname.
   Seluruh panel bersifat baca-saja; tidak menyimpan atau mengubah hasil SO. */
function so100Panel(i,so){
 const lines=aktif(so);
 const meta=l=>{const it=itemForSnap(l)||{},places=(l.locationCounts||[]).filter(x=>Number(x.quantity)>0).map(x=>[x.locationCode,x.locationName].filter(Boolean).join(" · ")).filter(Boolean);return{
  supplier:supOf(so,l)||"Tanpa supplier",
  category:S.cats.find(c=>c.id===it.kategoriId)?.nama||it.kategori||"Tanpa kategori",
  brand:it.merek||it.brand||it.namaMerek||it.merk||l.merek||l.brand||l.merk||"Tanpa merek",
  barcode:[...(itemBarcodes(it)||[]),it.sku,it.kode,it.barcode].filter(Boolean).join(" "),
  location:[...new Set(places.length?places:[l.temuNama||l.lokasi||l.locationName||l.rak||shouldLoc(so,l)||"Tanpa informasi lokasi"])].join(" / ")
 }};
 const data=lines.map((l,j)=>{const m=meta(l),p=phys(l),d=p==null||l.sys==null?null:rnd(p-l.sys),rounds=(l.rounds||[]).filter(r=>!r.void);return{l,j,...m,p,d,rounds,st:stat(l)[0]}});
 const filters=ui.so100|| (ui.so100={});
 const suppliers=[...new Set(data.map(x=>x.supplier))].sort(),cats=[...new Set(data.filter(x=>!filters.supplier||x.supplier===filters.supplier).map(x=>x.category))].sort();if(filters.category&&!cats.includes(filters.category))filters.category="";const brands=[...new Set(data.map(x=>x.brand))].sort(),locations=[...new Set(data.map(x=>x.location))].sort();
 const q=String(filters.q||"").trim().toLowerCase();
 const rows=data.filter(x=>(!filters.supplier||x.supplier===filters.supplier)&&(!filters.category||x.category===filters.category)&&(!filters.brand||x.brand===filters.brand)&&(!filters.location||x.location===filters.location)&&(!filters.status||filters.status==="open"&&x.p==null||filters.status==="minus"&&Number(x.l.sys)<0||filters.status==="diff"&&x.d!==null&&x.d!==0||filters.status==="missing"&&!!(x.l.nf||x.l.notFound||x.l.status==="Tidak ditemukan"))&&(!q||[x.l.nama,x.l.kode,x.l.sku,x.barcode,x.supplier,x.category,x.brand,x.location].some(v=>String(v||"").toLowerCase().includes(q))));
 const group=(key)=>{const map=new Map();for(const x of data){const k=x[key]||"Tanpa data";if(!map.has(k))map.set(k,{name:k,total:0,checked:0,diff:0,minus:0});const a=map.get(k);a.total++;if(x.p!=null)a.checked++;if(x.d!==null&&x.d!==0)a.diff++;if(Number(x.l.sys)<0)a.minus++}return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name,"id"))};
 const n=v=>Number(v||0).toLocaleString("id-ID"), pct=(a,b)=>b?Math.round(a/b*100):0;
 const summary=(title,items)=>`<details><summary style="cursor:pointer;font-weight:700">${title} (${items.length})</summary>${table(["Kelompok","Diperiksa","Progres","Selisih","Saldo minus"],items.map(x=>`<tr><td>${esc(x.name)}</td><td>${n(x.checked)} / ${n(x.total)}</td><td>${pct(x.checked,x.total)}%</td><td>${n(x.diff)}</td><td>${n(x.minus)}</td></tr>`).join(""))}</details>`;
 const options=(label,key,values)=>`<select aria-label="Filter ${label}" onchange="(ui.so100||(ui.so100={})).${key}=this.value;${key==="supplier"?"(ui.so100||(ui.so100={})).category=\"\";":""}render()"><option value="">Semua ${label}</option>${values.map(v=>`<option value="${esc(v)}" ${filters[key]===v?"selected":""}>${esc(v)}</option>`).join("")}</select>`;
 const roundRows=rows.filter(x=>x.rounds.length>1).flatMap(x=>x.rounds.map((r,k)=>({name:x.l.nama,round:r.n||k+1,value:r.nf?"Tidak ditemukan":r.v,selected:x.l.final===k,at:r.at||r.updatedAt||""})));
 const count=rows.filter(x=>x.p!=null).length,not=rows.filter(x=>x.p==null).length,diff=rows.filter(x=>x.d!==null&&x.d!==0).length,minus=rows.filter(x=>Number(x.l.sys)<0).length;
 const plus=rows.filter(x=>x.d>0),less=rows.filter(x=>x.d<0),missing=rows.filter(x=>!!(x.l.nf||x.l.notFound||x.l.status==="Tidak ditemukan"));
 const large=rows.filter(x=>x.d!==null&&Math.abs(x.d)>=Math.max(5,Math.abs(Number(x.l.sys)||0)*.25));
 const changing=rows.filter(x=>{const vals=x.rounds.filter(r=>!r.nf&&Number.isFinite(Number(r.v))).map(r=>Number(r.v));return vals.length>1&&new Set(vals).size>1});
 const review=rows.filter(x=>x.p==null||x.d!==0||Number(x.l.sys)<0||x.l.nf||x.l.notFound||changing.includes(x));
 const nrows=rows.map(x=>({name:x.l.nama||"",code:x.l.kode||x.l.sku||"",supplier:x.supplier,category:x.category,brand:x.brand,location:x.location,system:x.l.sys??"",physical:x.p??"",difference:x.d??"",status:x.st||""}));
 return `<section class="card" id="so-100-center">
 <div class="row" style="justify-content:space-between"><div><b>Pusat Pemeriksaan Stock Opname</b><div class="mu" style="font-size:12px">Filter dan analisis lanjutan dari data sesi ini.</div></div><span class="tg">PEMANTAUAN BACA-SAJA</span></div>
 <div class="dash-stats"><div class="tile"><span>Sudah diperiksa</span><b>${n(count)}</b><small>${pct(count,rows.length)}% dari hasil filter</small></div><div class="tile"><span>Belum diperiksa</span><b>${n(not)}</b><small>Belum ada hasil fisik</small></div><div class="tile"><span>Memiliki selisih</span><b>${n(diff)}</b><small>Fisik tidak sama dengan sistem</small></div><div class="tile"><span>Saldo sistem minus</span><b>${n(minus)}</b><small>Termasuk nilai di bawah nol</small></div></div>
 <div class="row">
 <input aria-label="Cari barang SO" placeholder="Cari nama, SKU, kode, barcode..." value="${esc(filters.q||"")}" oninput="(ui.so100||(ui.so100={})).q=this.value;render()">
 ${options("supplier","supplier",suppliers)}${options("kategori","category",cats)}${options("merek","brand",brands)}${options("lokasi/rak","location",locations)}
 <select aria-label="Filter status pemeriksaan" onchange="(ui.so100||(ui.so100={})).status=this.value;render()"><option value="">Semua status</option><option value="open" ${filters.status==="open"?"selected":""}>Belum diperiksa</option><option value="minus" ${filters.status==="minus"?"selected":""}>Barang minus</option><option value="diff" ${filters.status==="diff"?"selected":""}>Ada selisih</option><option value="missing" ${filters.status==="missing"?"selected":""}>Tidak ditemukan</option></select>
 <button class="g" onclick="ui.so100={};render()">Reset filter</button></div>
 ${summary("Progres per supplier",group("supplier"))}${summary("Progres per kategori",group("category"))}${summary("Progres per merek",group("brand"))}${summary("Progres per lokasi/rak",group("location"))}
 <div class="dash-stats"><div class="tile"><span>Fisik lebih banyak</span><b>${n(plus.length)}</b><small>Fisik di atas sistem</small></div><div class="tile"><span>Fisik lebih sedikit</span><b>${n(less.length)}</b><small>Fisik di bawah sistem</small></div><div class="tile"><span>Selisih besar</span><b>${n(large.length)}</b><small>Indikasi untuk ditinjau; bukan keputusan otomatis</small></div><div class="tile"><span>Hasil berubah antar recount</span><b>${n(changing.length)}</b><small>Lebih dari satu hasil hitung</small></div><div class="tile"><span>Perlu ditinjau</span><b>${n(review.length)}</b><small>Gabungan kondisi pemeriksaan</small></div></div>
 <div class="row"><button class="g" onclick="so100Export(${i})">Ekspor laporan hasil filter (CSV)</button><span class="mu">Ekspor hanya membaca data sesi ini.</span></div>
 <details><summary style="cursor:pointer;font-weight:700">Pusat deteksi kesalahan (${n(review.length)} barang)</summary>
 ${table(["Jenis pemeriksaan","Jumlah"],[
 ["Fisik lebih banyak dari sistem",plus.length],["Fisik lebih sedikit dari sistem",less.length],["Barang tidak ditemukan",missing.length],["Belum memiliki hasil fisik",not],["Saldo sistem minus",minus],["Selisih besar (indikator)",large.length],["Hasil berubah antar putaran",changing.length]
 ].map(x=>`<tr><td>${esc(x[0])}</td><td>${n(x[1])}</td></tr>`).join(""))}
 <p class="mu" style="font-size:11px">Indikator selisih besar memakai batas penapisan awal 5 unit atau 25% dari saldo sistem (mana yang lebih besar). Ini hanya penanda untuk pemeriksaan ulang, bukan penetapan barang tertukar.</p></details>
 <details><summary style="cursor:pointer;font-weight:700">Daftar rekomendasi Recount (${n(review.length)} barang)</summary>
 ${review.length?table(["Barang","Supplier","Sistem","Fisik","Selisih","Alasan"],review.slice(0,200).map(x=>`<tr><td>${esc(x.l.nama)}</td><td>${esc(x.supplier)}</td><td>${x.l.sys??"-"}</td><td>${x.p??"-"}</td><td>${x.d??"-"}</td><td>${esc(x.p==null?"Belum diperiksa":Number(x.l.sys)<0?"Saldo sistem minus":x.d!==0?"Ada selisih":"Perlu ditinjau")}</td></tr>`).join("")):'<p class="mu">Tidak ada rekomendasi berdasarkan data sesi dan filter saat ini.</p>'}
 </details>
 <details><summary style="cursor:pointer;font-weight:700">Validasi sebelum finalisasi (baca-saja)</summary>
 ${table(["Pemeriksaan","Hasil"],[
 ["Semua barang memiliki hasil fisik",not===0?"Lulus":"Perlu ditinjau: "+not+" belum diperiksa"],
 ["Tidak ada saldo sistem minus",minus===0?"Lulus":"Perlu ditinjau: "+minus+" minus"],
 ["Tidak ada selisih",diff===0?"Lulus":"Perlu keputusan: "+diff+" selisih"],
 ["Tidak ada barang tidak ditemukan",missing.length===0?"Lulus":"Perlu konfirmasi: "+missing.length],
 ["Hasil Recount konsisten",changing.length===0?"Lulus":"Perlu tinjau: "+changing.length+" berubah"]
 ].map(x=>`<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join(""))}
 <p class="mu" style="font-size:11px">Daftar ini tidak mengunci atau menyelesaikan sesi secara otomatis.</p></details>
 <details><summary style="cursor:pointer;font-weight:700">Riwayat putaran Recount (${roundRows.length} catatan)</summary>${roundRows.length?table(["Barang","Putaran","Hasil","Hasil final","Waktu"],roundRows.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.round)}</td><td>${esc(x.value)}</td><td>${x.selected?"Ya":"Tidak"}</td><td>${esc(x.at||"-")}</td></tr>`).join("")):'<p class="mu">Belum ada riwayat putaran Recount pada baris yang difilter.</p>'}</details>
 <details open><summary style="cursor:pointer;font-weight:700">Daftar barang hasil filter (${n(rows.length)})</summary>${rows.length?table(["Barang","Supplier","Kategori","Merek","Lokasi/rak","Sistem","Fisik","Selisih","Status"],rows.slice(0,150).map(x=>`<tr><td>${esc(x.l.nama)}<div class="mu">${esc(x.l.kode||x.l.sku||"")}</div></td><td>${esc(x.supplier)}</td><td>${esc(x.category)}</td><td>${esc(x.brand)}</td><td>${esc(x.location)}</td><td>${x.l.sys??"-"}</td><td>${x.p??"-"}</td><td>${x.d==null?"-":x.d>0?"+"+x.d:x.d}</td><td>${esc(x.st)}</td></tr>`).join("")):'<p class="mu">Tidak ada barang sesuai filter.</p>'}${rows.length>150?'<p class="mu">Tampilan dibatasi 150 baris. Gunakan filter untuk mempersempit daftar.</p>':""}</details>
 <p class="mu" style="font-size:11px">Panel ini tidak menulis ke stok utama, Snapshot, antrean sinkronisasi, atau hasil sesi. Status lokasi mengikuti informasi yang tersedia pada baris SO; lokasi yang tidak terekam tidak ditebak.</p>
 </section>`;
}

function so100Export(i){
 const so=S.sos?.[i];if(!so)return;
 const state=ui.so100||{},lines=aktif(so),rows=lines.map((l,j)=>{
  const it=itemForSnap(l)||{},p=phys(l),d=p==null||l.sys==null?"":rnd(p-l.sys),
   supplier=supOf(so,l)||"Tanpa supplier",
   category=S.cats.find(c=>c.id===it.kategoriId)?.nama||it.kategori||"Tanpa kategori",
   brand=it.merek||it.brand||it.namaMerek||it.merk||l.merek||l.brand||"Tanpa merek",
   places=[...new Set((l.locationCounts||[]).filter(x=>Number(x.quantity)>0).map(x=>[x.locationCode,x.locationName].filter(Boolean).join(" · ")).filter(Boolean))],
   loc=places.length?places.join(" / "):l.temuNama||l.lokasi||l.locationName||l.rak||shouldLoc(so,l)||"Tanpa informasi lokasi",
   barcode=[...(itemBarcodes(it)||[]),it.sku,it.kode,it.barcode].filter(Boolean).join(" "),
   roundCount=(l.rounds||[]).filter(r=>!r.void).length,
   photoCount=photos(soKey(so,j)).length,
   status=typeof stat==="function"?stat(l)[0]:(l.status||"");
  return{l,p,d,supplier,category,brand,loc,barcode,it,roundCount,photoCount,status};
 }).filter(x=>(!state.supplier||x.supplier===state.supplier)&&(!state.category||x.category===state.category)&&(!state.brand||x.brand===state.brand)&&(!state.location||x.loc===state.location)&&(!state.status||state.status==="open"&&x.p==null||state.status==="minus"&&Number(x.l.sys)<0||state.status==="diff"&&x.d!==""&&x.d!==0||state.status==="missing"&&!!(x.l.nf||x.l.notFound||x.l.status==="Tidak ditemukan"))&&(!state.q||[x.l.nama,x.l.kode,x.l.sku,x.barcode,x.supplier,x.category,x.brand,x.loc].some(v=>String(v||"").toLowerCase().includes(state.q.toLowerCase()))));
 const head=["Barang","SKU/Kode","Supplier","Kategori","Merek","Lokasi/Rak","Sistem","Fisik","Selisih","Status","Jumlah Putaran Recount","Jumlah Foto Bukti","Catatan"];
 const csv=[head,...rows.map(x=>[x.l.nama,x.l.sku||x.l.kode,x.supplier,x.category,x.brand,x.loc,x.l.sys??"",x.p??"",x.d,x.status||"",x.roundCount,x.photoCount,x.l.note||""])].map(row=>row.map(v=>{let s=String(v??"");if("=+-@\t\r".includes(s[0]))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(",")).join("\r\n");
 const blob=new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="laporan-so-"+(so.no||so.id)+".csv";a.click();URL.revokeObjectURL(url);
}
