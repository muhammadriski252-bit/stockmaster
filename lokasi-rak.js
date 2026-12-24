/* STOCKMASTER PRO · Lokasi & Rak workspace */
(function(){
 const LR=window.LOKASI_RAK={tab:"scan",q:"",supplier:"",period:"",session:"",location:""};
 const E=v=>esc(String(v??"")),D=v=>v?new Date(v).toLocaleDateString("id-ID"):"-";
 const active=()=> (S.locs||[]).filter(x=>(x.status||"Aktif")==="Aktif");
 function rows(){
  const out=[],seen=new Set(),sessions=new Map((S.sos||[]).map(s=>[s.id,s]));
  (S.scans||[]).filter(r=>Array.isArray(r.entries)&&r.locationId).forEach(r=>{
   const so=sessions.get(r.soId);if(!so||so.del||so.purged)return;
   (r.entries||[]).filter(e=>!e.deletedAt).forEach(e=>{
    const key=[so.id,r.locationId,e.itemKey||e.itemId||e.code||e.name].join("|");if(seen.has(key))return;seen.add(key);
    const it=(S.items||[]).find(x=>x.id===e.itemId),sup=e.supplierName||(S.suppliers||[]).find(x=>x.id===it?.supplierId)?.nama||so.sup||"Tanpa supplier";
    out.push({soId:so.id,no:so.no||so.id,date:String(so.doneAt||so.endedAt||so.at||e.updatedAt||"").slice(0,10),supplier:sup,itemId:e.itemId||"",sku:e.sku||e.code||"",name:e.name||"Barang tanpa nama",locId:r.locationId,code:r.locationCode||"",loc:r.locationName||"",qty:Number(e.quantity)||0,status:e.status||"Dihitung"});
   });
  });
  (S.sos||[]).filter(s=>s&&!s.del&&!s.purged).forEach(so=>(so.lines||[]).forEach(l=>(l.locationCounts||[]).forEach(p=>{
   const key=[so.id,p.locationId,l.itemId||l.sku||l.kode].join("|");if(seen.has(key))return;seen.add(key);
   const it=(S.items||[]).find(x=>x.id===l.itemId),sup=(S.suppliers||[]).find(x=>x.id===it?.supplierId)?.nama||so.sup||"Tanpa supplier";
   out.push({soId:so.id,no:so.no||so.id,date:String(so.doneAt||so.endedAt||so.at||"").slice(0,10),supplier:sup,itemId:l.itemId||"",sku:l.sku||l.kode||"",name:l.nama||"Barang tanpa nama",locId:p.locationId,code:p.locationCode||"",loc:p.locationName||"",qty:Number(p.quantity)||0,status:p.complete===false?"Belum selesai":"Tercatat"});
  })));
  return out.sort((a,b)=>b.date.localeCompare(a.date));
 }
 function filtered(a){const q=LR.q.toLowerCase();return a.filter(x=>(!LR.supplier||x.supplier.toLowerCase()===LR.supplier)&&(!LR.period||x.date.startsWith(LR.period))&&(!LR.session||x.soId===LR.session)&&(!LR.location||x.locId===LR.location)&&(!q||[x.name,x.sku,x.supplier,x.code,x.loc,x.no].some(v=>String(v||"").toLowerCase().includes(q))))}
 function filters(a){
  const ss=[...new Set(a.map(x=>x.supplier))].sort(),ps=[...new Set(a.map(x=>x.date.slice(0,7)).filter(x=>x.length===7))].sort().reverse(),ses=[...new Map(a.map(x=>[x.soId,{id:x.soId,no:x.no}])).values()];
  return '<div class="row"><input placeholder="Cari barang / kode / supplier / lokasi" value="'+E(LR.q)+'" oninput="LOKASI_RAK.q=this.value;lokasiRakRefresh()"><select onchange="LOKASI_RAK.supplier=this.value;lokasiRakRefresh()"><option value="">Semua supplier</option>'+ss.map(x=>'<option value="'+E(x.toLowerCase())+'"'+(LR.supplier===x.toLowerCase()?" selected":"")+'>'+E(x)+'</option>').join("")+'</select><select onchange="LOKASI_RAK.period=this.value;lokasiRakRefresh()"><option value="">Semua periode</option>'+ps.map(x=>'<option value="'+x+'"'+(LR.period===x?" selected":"")+'>'+x+'</option>').join("")+'</select><select onchange="LOKASI_RAK.session=this.value;lokasiRakRefresh()"><option value="">Semua sesi</option>'+ses.map(x=>'<option value="'+E(x.id)+'"'+(LR.session===x.id?" selected":"")+'>'+E(x.no)+'</option>').join("")+'</select><select onchange="LOKASI_RAK.location=this.value;lokasiRakRefresh()"><option value="">Semua lokasi</option>'+(S.locs||[]).map(x=>'<option value="'+E(x.id)+'"'+(LR.location===x.id?" selected":"")+'>'+E(x.kode)+' · '+E(x.nama)+'</option>').join("")+'</select><button class="g" onclick="lokasiRakReset()">Reset</button></div>';
 }
 function tableRows(a){
  if(!a.length)return '<div class="em">Belum ada catatan posisi. Riwayat muncul setelah barang dicatat melalui Scanner Gudang.</div>';
  const last=new Map();a.forEach(x=>{const k=(x.itemId||x.sku||x.name)+"|"+x.locId;if(!last.has(k)||last.get(k).date<x.date)last.set(k,x)});
  return table(["Tanggal SO","Sesi","Supplier","Barang","Lokasi","Qty","Status"],a.map(x=>{const k=(x.itemId||x.sku||x.name)+"|"+x.locId,latest=last.get(k)===x;return '<tr><td>'+D(x.date)+'</td><td>'+E(x.no)+'</td><td>'+E(x.supplier)+'</td><td><b>'+E(x.name)+'</b><div class="mu">'+E(x.sku)+'</div></td><td><b>'+E(x.code)+'</b><div class="mu">'+E(x.loc)+'</div></td><td>'+x.qty+'</td><td><span class="tg '+(latest?"ok":"mu")+'">'+(latest?"Terakhir tercatat":"Riwayat sebelumnya")+'</span><div class="mu">'+E(x.status)+'</div></td></tr>'}).join(""));
 }
 function scan(){
  const locsAll=S.locs||[],selected=LR.location||scannerUI.locationId||locsAll[0]?.id||"",hist=rows().filter(x=>x.locId===selected);
  const picker='<div class="card"><b>Isi lokasi yang dipindai / dipilih</b><p class="mu">Daftar ini menampilkan semua barang yang pernah tercatat di lokasi tersebut dari seluruh supplier dan sesi SO.</p><select style="width:100%" onchange="lokasiRakSelectLocation(this.value)"><option value="">Pilih lokasi</option>'+locsAll.map(l=>'<option value="'+E(l.id)+'"'+(selected===l.id?" selected":"")+'>'+E(l.kode)+' · '+E(l.nama)+'</option>').join("")+'</select>'+tableRows(hist)+'</div>';
  return picker+'<div class="card"><b>Catat posisi pada sesi SO aktif</b><p class="mu">Untuk menambahkan catatan baru, pilih sesi SO yang masih berjalan, scan barcode lokasi, lalu scan barcode barang.</p></div>'+scannerPage();
 }
 function map(){
  const a=rows(),g=new Map();active().forEach(l=>{const k=l.area||"Area belum ditentukan";if(!g.has(k))g.set(k,[]);g.get(k).push(l)});
  return '<div class="card"><b>Daftar Lokasi</b><p class="mu">Pilih lokasi untuk melihat barang yang pernah tercatat. Lokasi lama tetap dipertahankan.</p><div class="row"><input placeholder="Cari kode, nama, area, rak, tingkat" value="'+E(ui.q||"")+'" oninput="ui.q=this.value;lokasiRakRefresh()"><button class="g" onclick="cetakLabel()">Cetak barcode</button></div>'+[...g.entries()].map(([n,ls])=>'<div style="margin:14px 0 6px"><b>'+E(n)+'</b></div><div class="row">'+ls.filter(l=>!ui.q||[l.kode,l.nama,l.area,l.rak,l.tingkat].some(v=>String(v||"").toLowerCase().includes(ui.q.toLowerCase()))).map(l=>'<button class="g" onclick="lokasiRakOpenLocation(\''+E(l.id)+'\')"><b>'+E(l.kode)+'</b><div class="mu">'+E(l.nama)+'</div><small>'+a.filter(x=>x.locId===l.id).length+' catatan</small></button>').join("")+'</div>').join("")+'</div><div class="card"><b>Atur lokasi dan tambah bagian</b><p class="mu">Gunakan pengaturan ini untuk menambah tingkat, sekat, atau bagian pada lokasi yang sudah ada.</p>'+locGenSettingsHtml()+'<div id="lt">'+locRows()+'</div></div>';
 }
 function search(){const a=rows(),r=filtered(a);return '<div class="card"><b>Cari Posisi Barang</b><p class="mu">Satu barang dapat memiliki beberapa posisi. Hasil menampilkan seluruh lokasi yang tercatat.</p>'+filters(a)+'<p class="mu">'+r.length+' catatan ditemukan.</p>'+tableRows(r)+'</div>'}
 function history(){const a=rows(),r=filtered(a);return '<div class="card"><b>Riwayat Posisi · '+r.length+' catatan</b>'+filters(a)+tableRows(r)+'</div>'}
 const tabs=[["scan","Scan Lokasi"],["search","Cari Barang"],["map","Daftar Lokasi"],["history","Riwayat"]];
 function body(){return LR.tab==="scan"?scan():LR.tab==="search"?search():LR.tab==="map"?map():history()}
 window.lokasiRakReset=()=>{Object.assign(LR,{q:"",supplier:"",period:"",session:"",location:""});lokasiRakRefresh()};
 window.lokasiRakRefresh=()=>{const e=document.getElementById("lr-body");if(e)e.innerHTML=body()};
 window.lokasiRakTab=k=>{if(!tabs.some(x=>x[0]===k))return;LR.tab=k;render()};
 window.lokasiRakOpenLocation=id=>{LR.tab="history";LR.location=id;render()};
 window.lokasiRakSelectLocation=id=>{LR.location=id;if(scannerActiveSO&&scannerActiveSO())scannerSetLocation(id);else lokasiRakRefresh()};
 locPage=function(){
  return '<div style="margin:4px 0 16px"><h2>Lokasi & Rak</h2><div class="sub">Catat dan cari posisi barang tanpa memenuhi layar Stock Opname.</div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">'+tabs.map(([k,n])=>'<button class="'+(LR.tab===k?"":"g")+'" onclick="lokasiRakTab(\\''+k+'\\')">'+n+'</button>').join("")+'</div><div id="lr-body">'+body()+'</div>';
 };STOCKMASTER PRO · Lokasi & Rak workspace */
(function(){
 const LR=window.LOKASI_RAK={tab:"scan",q:"",supplier:"",period:"",session:"",location:""};
 const E=v=>esc(String(v??"")),D=v=>v?new Date(v).toLocaleDateString("id-ID"):"-";
 const active=()=> (S.locs||[]).filter(x=>(x.status||"Aktif")==="Aktif");
 function rows(){
  const out=[],seen=new Set(),sessions=new Map((S.sos||[]).map(s=>[s.id,s]));
  (S.scans||[]).filter(r=>Array.isArray(r.entries)&&r.locationId).forEach(r=>{
   const so=sessions.get(r.soId);if(!so||so.del||so.purged)return;
   (r.entries||[]).filter(e=>!e.deletedAt).forEach(e=>{
    const key=[so.id,r.locationId,e.itemKey||e.itemId||e.code||e.name].join("|");if(seen.has(key))return;seen.add(key);
    const it=(S.items||[]).find(x=>x.id===e.itemId),sup=e.supplierName||(S.suppliers||[]).find(x=>x.id===it?.supplierId)?.nama||so.sup||"Tanpa supplier";
    out.push({soId:so.id,no:so.no||so.id,date:String(so.doneAt||so.endedAt||so.at||e.updatedAt||"").slice(0,10),supplier:sup,itemId:e.itemId||"",sku:e.sku||e.code||"",name:e.name||"Barang tanpa nama",locId:r.locationId,code:r.locationCode||"",loc:r.locationName||"",qty:Number(e.quantity)||0,status:e.status||"Dihitung"});
   });
  });
  (S.sos||[]).filter(s=>s&&!s.del&&!s.purged).forEach(so=>(so.lines||[]).forEach(l=>(l.locationCounts||[]).forEach(p=>{
   const key=[so.id,p.locationId,l.itemId||l.sku||l.kode].join("|");if(seen.has(key))return;seen.add(key);
   const it=(S.items||[]).find(x=>x.id===l.itemId),sup=(S.suppliers||[]).find(x=>x.id===it?.supplierId)?.nama||so.sup||"Tanpa supplier";
   out.push({soId:so.id,no:so.no||so.id,date:String(so.doneAt||so.endedAt||so.at||"").slice(0,10),supplier:sup,itemId:l.itemId||"",sku:l.sku||l.kode||"",name:l.nama||"Barang tanpa nama",locId:p.locationId,code:p.locationCode||"",loc:p.locationName||"",qty:Number(p.quantity)||0,status:p.complete===false?"Belum selesai":"Tercatat"});
  })));
  return out.sort((a,b)=>b.date.localeCompare(a.date));
 }
 function filtered(a){const q=LR.q.toLowerCase();return a.filter(x=>(!LR.supplier||x.supplier.toLowerCase()===LR.supplier)&&(!LR.period||x.date.startsWith(LR.period))&&(!LR.session||x.soId===LR.session)&&(!LR.location||x.locId===LR.location)&&(!q||[x.name,x.sku,x.supplier,x.code,x.loc,x.no].some(v=>String(v||"").toLowerCase().includes(q))))}
 function filters(a){
  const ss=[...new Set(a.map(x=>x.supplier))].sort(),ps=[...new Set(a.map(x=>x.date.slice(0,7)).filter(x=>x.length===7))].sort().reverse(),ses=[...new Map(a.map(x=>[x.soId,{id:x.soId,no:x.no}])).values()];
  return '<div class="row"><input placeholder="Cari barang / kode / supplier / lokasi" value="'+E(LR.q)+'" oninput="LOKASI_RAK.q=this.value;lokasiRakRefresh()"><select onchange="LOKASI_RAK.supplier=this.value;lokasiRakRefresh()"><option value="">Semua supplier</option>'+ss.map(x=>'<option value="'+E(x.toLowerCase())+'"'+(LR.supplier===x.toLowerCase()?" selected":"")+'>'+E(x)+'</option>').join("")+'</select><select onchange="LOKASI_RAK.period=this.value;lokasiRakRefresh()"><option value="">Semua periode</option>'+ps.map(x=>'<option value="'+x+'"'+(LR.period===x?" selected":"")+'>'+x+'</option>').join("")+'</select><select onchange="LOKASI_RAK.session=this.value;lokasiRakRefresh()"><option value="">Semua sesi</option>'+ses.map(x=>'<option value="'+E(x.id)+'"'+(LR.session===x.id?" selected":"")+'>'+E(x.no)+'</option>').join("")+'</select><select onchange="LOKASI_RAK.location=this.value;lokasiRakRefresh()"><option value="">Semua lokasi</option>'+(S.locs||[]).map(x=>'<option value="'+E(x.id)+'"'+(LR.location===x.id?" selected":"")+'>'+E(x.kode)+' · '+E(x.nama)+'</option>').join("")+'</select><button class="g" onclick="lokasiRakReset()">Reset</button></div>';
 }
 function tableRows(a){
  if(!a.length)return '<div class="em">Belum ada catatan posisi. Riwayat muncul setelah barang dicatat melalui Scanner Gudang.</div>';
  const last=new Map();a.forEach(x=>{const k=(x.itemId||x.sku||x.name)+"|"+x.locId;if(!last.has(k)||last.get(k).date<x.date)last.set(k,x)});
  return table(["Tanggal SO","Sesi","Supplier","Barang","Lokasi","Qty","Status"],a.map(x=>{const k=(x.itemId||x.sku||x.name)+"|"+x.locId,latest=last.get(k)===x;return '<tr><td>'+D(x.date)+'</td><td>'+E(x.no)+'</td><td>'+E(x.supplier)+'</td><td><b>'+E(x.name)+'</b><div class="mu">'+E(x.sku)+'</div></td><td><b>'+E(x.code)+'</b><div class="mu">'+E(x.loc)+'</div></td><td>'+x.qty+'</td><td><span class="tg '+(latest?"ok":"mu")+'">'+(latest?"Terakhir tercatat":"Riwayat sebelumnya")+'</span><div class="mu">'+E(x.status)+'</div></td></tr>'}).join(""));
 }
 function scan(){
  const locsAll=S.locs||[],selected=LR.location||scannerUI.locationId||locsAll[0]?.id||"",hist=rows().filter(x=>x.locId===selected);
  const picker='<div class="card"><b>Isi lokasi yang dipindai / dipilih</b><p class="mu">Daftar ini menampilkan semua barang yang pernah tercatat di lokasi tersebut dari seluruh supplier dan sesi SO.</p><select style="width:100%" onchange="lokasiRakSelectLocation(this.value)"><option value="">Pilih lokasi</option>'+locsAll.map(l=>'<option value="'+E(l.id)+'"'+(selected===l.id?" selected":"")+'>'+E(l.kode)+' · '+E(l.nama)+'</option>').join("")+'</select>'+tableRows(hist)+'</div>';
  return picker+'<div class="card"><b>Catat posisi pada sesi SO aktif</b><p class="mu">Untuk menambahkan catatan baru, pilih sesi SO yang masih berjalan, scan barcode lokasi, lalu scan barcode barang.</p></div>'+scannerPage();
 }
 function map(){
  const a=rows(),g=new Map();active().forEach(l=>{const k=l.area||"Area belum ditentukan";if(!g.has(k))g.set(k,[]);g.get(k).push(l)});
  return '<div class="card"><b>Daftar Lokasi</b><p class="mu">Pilih lokasi untuk melihat barang yang pernah tercatat. Lokasi lama tetap dipertahankan.</p><div class="row"><input placeholder="Cari kode, nama, area, rak, tingkat" value="'+E(ui.q||"")+'" oninput="ui.q=this.value;lokasiRakRefresh()"><button class="g" onclick="cetakLabel()">Cetak barcode</button></div>'+[...g.entries()].map(([n,ls])=>'<div style="margin:14px 0 6px"><b>'+E(n)+'</b></div><div class="row">'+ls.filter(l=>!ui.q||[l.kode,l.nama,l.area,l.rak,l.tingkat].some(v=>String(v||"").toLowerCase().includes(ui.q.toLowerCase()))).map(l=>'<button class="g" onclick="lokasiRakOpenLocation(\''+E(l.id)+'\')"><b>'+E(l.kode)+'</b><div class="mu">'+E(l.nama)+'</div><small>'+a.filter(x=>x.locId===l.id).length+' catatan</small></button>').join("")+'</div>').join("")+'</div><div class="card"><b>Atur lokasi dan tambah bagian</b><p class="mu">Gunakan pengaturan ini untuk menambah tingkat, sekat, atau bagian pada lokasi yang sudah ada.</p>'+locGenSettingsHtml()+'<div id="lt">'+locRows()+'</div></div>';
 }
 function search(){const a=rows(),r=filtered(a);return '<div class="card"><b>Cari Posisi Barang</b><p class="mu">Satu barang dapat memiliki beberapa posisi. Hasil menampilkan seluruh lokasi yang tercatat.</p>'+filters(a)+'<p class="mu">'+r.length+' catatan ditemukan.</p>'+tableRows(r)+'</div>'}
 function history(){const a=rows(),r=filtered(a);return '<div class="card"><b>Riwayat Posisi · '+r.length+' catatan</b>'+filters(a)+tableRows(r)+'</div>'}
 const tabs=[["scan","Scan Lokasi"],["search","Cari Barang"],["map","Daftar Lokasi"],["history","Riwayat"]];
 function body(){return LR.tab==="scan"?scan():LR.tab==="search"?search():LR.tab==="map"?map():history()}
 window.lokasiRakReset=()=>{Object.assign(LR,{q:"",supplier:"",period:"",session:"",location:""});lokasiRakRefresh()};
 window.lokasiRakRefresh=()=>{const e=document.getElementById("lr-body");if(e)e.innerHTML=body()};
 window.lokasiRakTab=k=>{if(!tabs.some(x=>x[0]===k))return;LR.tab=k;render()};
 window.lokasiRakOpenLocation=id=>{LR.tab="history";LR.location=id;render()};
 window.lokasiRakSelectLocation=id=>{LR.location=id;if(scannerActiveSO&&scannerActiveSO())scannerSetLocation(id);else lokasiRakRefresh()};
 locPage=function(){
  const a=rows();
  return '<section class="dash-hero" style="margin-bottom:14px"><div class="dash-hero-copy"><div class="dash-eyebrow">PENGELOLAAN POSISI BARANG</div><h2>Lokasi & Rak</h2><p>Riwayat posisi dihimpun dari Scanner pada sesi Stock Opname. Master lokasi dan generator barcode yang sudah ada tetap digunakan.</p></div><div class="dash-hero-mark">'+ico("pin")+'</div></section><div class="dash-stats" style="margin-bottom:14px"><div class="tile"><span>Lokasi aktif</span><b>'+active().length+'</b><small>Master lokasi</small></div><div class="tile"><span>Catatan posisi</span><b>'+a.length+'</b><small>Riwayat tersimpan</small></div><div class="tile"><span>Supplier tercatat</span><b>'+new Set(a.map(x=>x.supplier)).size+'</b><small>Dalam riwayat posisi</small></div><div class="tile"><span>Sesi SO</span><b>'+new Set(a.map(x=>x.soId)).size+'</b><small>Memiliki posisi barang</small></div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">'+tabs.map(([k,n])=>'<button class="'+(LR.tab===k?"":"g")+'" onclick="lokasiRakTab(\''+k+'\')">'+n+'</button>').join("")+'</div><div id="lr-body">'+body()+'</div>';
 };
})();
