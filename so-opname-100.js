/* STOCKMASTER PRO · Pusat pemeriksaan lanjutan Stock Opname.
   Seluruh panel bersifat baca-saja; tidak menyimpan atau mengubah hasil SO. */
function so100Panel(i,so){
 const lines=aktif(so);
 const meta=l=>{const it=itemForSnap(l)||{};return{
  supplier:supOf(so,l)||"Tanpa supplier",
  category:S.cats.find(c=>c.id===it.kategoriId)?.nama||it.kategori||"Tanpa kategori",
  brand:it.merek||it.brand||it.namaMerek||l.merek||l.brand||"Tanpa merek",
  barcode:[...(itemBarcodes(it)||[]),it.sku,it.kode].filter(Boolean).join(" "),
  location:l.temuNama||l.lokasi||l.locationName||l.rak||shouldLoc(so,l)||"Tanpa informasi lokasi"
 }};
 const data=lines.map((l,j)=>{const m=meta(l),p=phys(l),d=p==null||l.sys==null?null:rnd(p-l.sys),rounds=(l.rounds||[]).filter(r=>!r.void);return{l,j,...m,p,d,rounds,st:stat(l)[0]}});
 const filters=ui.so100|| (ui.so100={});
 const suppliers=[...new Set(data.map(x=>x.supplier))].sort(),cats=[...new Set(data.map(x=>x.category))].sort(),brands=[...new Set(data.map(x=>x.brand))].sort(),locations=[...new Set(data.map(x=>x.location))].sort();
 const q=String(filters.q||"").trim().toLowerCase();
 const rows=data.filter(x=>(!filters.supplier||x.supplier===filters.supplier)&&(!filters.category||x.category===filters.category)&&(!filters.brand||x.brand===filters.brand)&&(!filters.location||x.location===filters.location)&&(!filters.status||filters.status==="open"&&x.p==null||filters.status==="minus"&&Number(x.l.sys)<0||filters.status==="diff"&&x.d!==null&&x.d!==0||filters.status==="missing"&&!!(x.l.nf||x.l.notFound||x.l.status==="Tidak ditemukan"))&&(!q||[x.l.nama,x.l.kode,x.l.sku,x.barcode,x.supplier,x.category,x.brand,x.location].some(v=>String(v||"").toLowerCase().includes(q))));
 const group=(key)=>{const map=new Map();for(const x of data){const k=x[key]||"Tanpa data";if(!map.has(k))map.set(k,{name:k,total:0,checked:0,diff:0,minus:0});const a=map.get(k);a.total++;if(x.p!=null)a.checked++;if(x.d!==null&&x.d!==0)a.diff++;if(Number(x.l.sys)<0)a.minus++}return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name,"id"))};
 const n=v=>Number(v||0).toLocaleString("id-ID"), pct=(a,b)=>b?Math.round(a/b*100):0;
 const summary=(title,items)=>`<details><summary style="cursor:pointer;font-weight:700">${title} (${items.length})</summary>${table(["Kelompok","Diperiksa","Progres","Selisih","Saldo minus"],items.map(x=>`<tr><td>${esc(x.name)}</td><td>${n(x.checked)} / ${n(x.total)}</td><td>${pct(x.checked,x.total)}%</td><td>${n(x.diff)}</td><td>${n(x.minus)}</td></tr>`).join(""))}</details>`;
 const options=(label,key,values)=>`<select aria-label="Filter ${label}" onchange="(ui.so100||(ui.so100={})).${key}=this.value;render()"><option value="">Semua ${label}</option>${values.map(v=>`<option value="${esc(v)}" ${filters[key]===v?"selected":""}>${esc(v)}</option>`).join("")}</select>`;
 const roundRows=rows.filter(x=>x.rounds.length>1).flatMap(x=>x.rounds.map((r,k)=>({name:x.l.nama,round:r.n||k+1,value:r.nf?"Tidak ditemukan":r.v,selected:x.l.final===k,at:r.at||r.updatedAt||""})));
 const count=rows.filter(x=>x.p!=null).length,not=rows.filter(x=>x.p==null).length,diff=rows.filter(x=>x.d!==null&&x.d!==0).length,minus=rows.filter(x=>Number(x.l.sys)<0).length;
 return `<section class="card" id="so-100-center">
 <div class="row" style="justify-content:space-between"><div><b>Pusat Pemeriksaan Stock Opname</b><div class="mu" style="font-size:12px">Filter dan analisis lanjutan dari data sesi ini.</div></div><span class="tg">PEMANTAUAN BACA-SAJA</span></div>
 <div class="dash-stats"><div class="tile"><span>Sudah diperiksa</span><b>${n(count)}</b><small>${pct(count,rows.length)}% dari hasil filter</small></div><div class="tile"><span>Belum diperiksa</span><b>${n(not)}</b><small>Belum ada hasil fisik</small></div><div class="tile"><span>Memiliki selisih</span><b>${n(diff)}</b><small>Fisik tidak sama dengan sistem</small></div><div class="tile"><span>Saldo sistem minus</span><b>${n(minus)}</b><small>Termasuk nilai di bawah nol</small></div></div>
 <div class="row">
 <input aria-label="Cari barang SO" placeholder="Cari nama, SKU, kode, barcode..." value="${esc(filters.q||"")}" oninput="(ui.so100||(ui.so100={})).q=this.value;render()">
 ${options("supplier","supplier",suppliers)}${options("kategori","category",cats)}${options("merek","brand",brands)}${options("lokasi/rak","location",locations)}
 <select aria-label="Filter status pemeriksaan" onchange="(ui.so100||(ui.so100={})).status=this.value;render()"><option value="">Semua status</option><option value="open" ${filters.status==="open"?"selected":""}>Belum diperiksa</option><option value="minus" ${filters.status==="minus"?"selected":""}>Barang minus</option><option value="diff" ${filters.status==="diff"?"selected":""}>Ada selisih</option><option value="missing" ${filters.status==="missing"?"selected":""}>Tidak ditemukan</option></select>
 <button class="g" onclick="ui.so100={};render()">Reset filter</button></div>
 ${summary("Progres per supplier",group("supplier"))}${summary("Progres per kategori",group("category"))}${summary("Progres per merek",group("brand"))}${summary("Progres per lokasi/rak",group("location"))}
 <details><summary style="cursor:pointer;font-weight:700">Riwayat putaran Recount (${roundRows.length} catatan)</summary>${roundRows.length?table(["Barang","Putaran","Hasil","Hasil final","Waktu"],roundRows.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.round)}</td><td>${esc(x.value)}</td><td>${x.selected?"Ya":"Tidak"}</td><td>${esc(x.at||"-")}</td></tr>`).join("")):'<p class="mu">Belum ada riwayat putaran Recount pada baris yang difilter.</p>'}</details>
 <details open><summary style="cursor:pointer;font-weight:700">Daftar barang hasil filter (${n(rows.length)})</summary>${rows.length?table(["Barang","Supplier","Kategori","Merek","Lokasi/rak","Sistem","Fisik","Selisih","Status"],rows.slice(0,150).map(x=>`<tr><td>${esc(x.l.nama)}<div class="mu">${esc(x.l.kode||x.l.sku||"")}</div></td><td>${esc(x.supplier)}</td><td>${esc(x.category)}</td><td>${esc(x.brand)}</td><td>${esc(x.location)}</td><td>${x.l.sys??"-"}</td><td>${x.p??"-"}</td><td>${x.d==null?"-":x.d>0?"+"+x.d:x.d}</td><td>${esc(x.st)}</td></tr>`).join("")):'<p class="mu">Tidak ada barang sesuai filter.</p>'}${rows.length>150?'<p class="mu">Tampilan dibatasi 150 baris. Gunakan filter untuk mempersempit daftar.</p>':""}</details>
 <p class="mu" style="font-size:11px">Panel ini tidak menulis ke stok utama, Snapshot, antrean sinkronisasi, atau hasil sesi. Status lokasi mengikuti informasi yang tersedia pada baris SO; lokasi yang tidak terekam tidak ditebak.</p>
 </section>`;
}
