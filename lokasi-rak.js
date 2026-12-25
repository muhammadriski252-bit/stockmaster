/* STOCKMASTER PRO · Lokasi & Rak workspace */
(function(){
 const LR=window.LOKASI_RAK={tab:"scan",q:"",supplier:"",period:"",session:"",location:"",moveQ:"",moveItem:""};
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
  (S.audit||[]).filter(a=>!a.del&&a.act==="pindah lokasi barang"&&a.neu).forEach(a=>{
   const n=a.neu||{},old=a.old||{},item=(S.items||[]).find(i=>i.id===a.ref)||{};
   out.push({soId:"",no:"Pindah lokasi",date:String(a.at||"").slice(0,10),supplier:n.supplier||old.supplier||item.supplier||"Tanpa supplier",itemId:a.ref||"",sku:n.sku||item.sku||item.kode||"",name:n.nama||item.nama||"Barang",locId:n.toId||"",code:n.toCode||"",loc:n.toName||"",qty:Number(n.quantity)||0,status:"Perpindahan tercatat",move:true});
  });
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
 function locationBalance(itemId,locationId){
  let known=false,balance=0;
  const events=(S.audit||[]).filter(a=>!a.del&&a.ref===itemId&&a.at&&(
   a.act==="saldo awal lokasi"||a.act==="pindah lokasi barang"
  )).slice().sort((a,b)=>String(a.at).localeCompare(String(b.at)));
  for(const a of events){
   const o=a.old||{},n=a.neu||{};
   if(a.act==="saldo awal lokasi"&&n.locationId===locationId){known=true;balance=Number(n.quantity)||0;}
   if(a.act==="pindah lokasi barang"){
    const qty=Number(n.quantity)||0;
    if(o.fromId===locationId){if(!known)return null;balance-=qty;}
    if(n.toId===locationId){if(!known){known=true;balance=0;}balance+=qty;}
   }
  }
  return known?Number(balance.toFixed(3)):null;
 }
 function setOpeningBalance(){
  const it=(S.items||[]).find(x=>x.id===LR.moveItem&&!x.del),loc=document.getElementById("lr-opening-loc")?.value,raw=document.getElementById("lr-opening-qty")?.value;
  if(!it)return alert("Pilih barang terlebih dahulu.");
  if(!loc)return alert("Pilih lokasi untuk saldo awal.");
  if(raw===""||!Number.isFinite(Number(raw))||Number(raw)<0)return alert("Saldo awal harus angka 0 atau lebih.");
  const l=(S.locs||[]).find(x=>x.id===loc&&(x.status||"Aktif")==="Aktif");if(!l)return alert("Lokasi tidak aktif.");
  const current=locationBalance(it.id,loc);
  if(current!==null&&!confirm("Lokasi ini sudah memiliki saldo terverifikasi "+current+" unit. Buat saldo awal baru akan menjadi titik awal baru untuk perhitungan berikutnya. Lanjutkan?"))return;
  const qty=Number(raw),supplier=(S.suppliers||[]).find(x=>x.id===it.supplierId)?.nama||it.supplier||"";
  audit("saldo awal lokasi","items",it.id,{},{itemId:it.id,nama:it.nama,sku:it.sku||it.kode||"",supplier,locationId:loc,locationCode:l.kode,locationName:l.nama,quantity:qty,verified:true});
  save("saldo_awal_lokasi");render();toast("Saldo awal lokasi tersimpan sebagai dasar pelacakan. Total stok utama tidak berubah.");
 }
 window.lokasiRakSetOpeningBalance=setOpeningBalance;
 window.lokasiRakExport=()=>{
  const a=filtered(rows()),head=["Tanggal","Sesi","Supplier","Barang","SKU","Kode Lokasi","Nama Lokasi","Jumlah","Status"];
  const data=[head,...a.map(x=>[x.date,x.no,x.supplier,x.name,x.sku,x.code,x.loc,x.qty,x.status])];
  const csv=data.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const blob=new Blob(["\\uFEFF"+csv],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(blob),el=document.createElement("a");el.href=u;el.download="laporan-posisi-lokasi.csv";el.click();URL.revokeObjectURL(u);
 };
 function moveCandidates(){
  const q=String(LR.moveQ||"").trim().toLowerCase();if(q.length<2)return '<div class="mu">Ketik minimal 2 karakter untuk mencari barang.</div>';
  const hits=(S.items||[]).filter(i=>!i.del&&(i.status||"Aktif")!=="Nonaktif"&&[i.nama,i.sku,i.kode,i.barcode,i.alias,i.merek,...(i.barcodes||[]),(S.suppliers||[]).find(s=>s.id===i.supplierId)?.nama].some(v=>String(v||"").toLowerCase().includes(q))).slice(0,8);
  return hits.length?hits.map(i=>'<button class="g" style="display:block;text-align:left;width:100%;margin:4px 0" onclick="lokasiRakPickMoveItem(this.dataset.id)" data-id="'+E(i.id)+'"><b>'+E(i.nama)+'</b><small class="mu" style="display:block">'+E(i.sku||i.kode||"Tanpa SKU")+' · '+E((S.suppliers||[]).find(s=>s.id===i.supplierId)?.nama||"Tanpa supplier")+'</small></button>').join(""):'<div class="mu">Barang tidak ditemukan.</div>';
 }
 window.lokasiRakMoveCandidates=()=>{const e=document.getElementById("lr-move-candidates");if(e)e.innerHTML=moveCandidates()};
 window.lokasiRakPickMoveItem=id=>{const i=(S.items||[]).find(x=>x.id===id);if(!i)return;LR.moveItem=id;LR.moveQ=i.nama||i.sku||"";lokasiRakRefresh()};
 window.lokasiRakSaveMove=()=>{
  const it=(S.items||[]).find(x=>x.id===LR.moveItem&&!x.del),from=document.getElementById("lr-move-from")?.value,to=document.getElementById("lr-move-to")?.value,qtyRaw=document.getElementById("lr-move-qty")?.value,reason=document.getElementById("lr-move-reason")?.value.trim();
  if(!it)return alert("Pilih barang dari hasil pencarian terlebih dahulu.");
  if(!from||!to||from===to)return alert("Pilih lokasi asal dan tujuan yang berbeda.");
  if(qtyRaw===""||!Number.isInteger(Number(qtyRaw))||Number(qtyRaw)<=0)return alert("Jumlah pindah harus bilangan bulat lebih dari 0.");
  if(!reason)return alert("Alasan perpindahan wajib diisi.");
  const a=(S.locs||[]).find(x=>x.id===from&&(x.status||"Aktif")==="Aktif"),b=(S.locs||[]).find(x=>x.id===to&&(x.status||"Aktif")==="Aktif");
  if(!a||!b)return alert("Lokasi asal atau tujuan tidak aktif. Periksa kembali sebelum menyimpan.");
  const qty=Number(qtyRaw),fromBalance=locationBalance(it.id,from),toBalance=locationBalance(it.id,to);
  if(fromBalance===null)return alert("Saldo barang di lokasi asal belum memiliki saldo awal terverifikasi. Tetapkan saldo awal lokasi terlebih dahulu agar sistem tidak mengira-ngira jumlah.");
  if(fromBalance<qty)return alert("Jumlah di lokasi asal tidak cukup. Saldo terverifikasi: "+fromBalance+" unit.");
  const supplier=(S.suppliers||[]).find(x=>x.id===it.supplierId)?.nama||it.supplier||"";
  audit("pindah lokasi barang","items",it.id,{fromId:a.id,fromCode:a.kode,fromName:a.nama,fromQtyBefore:fromBalance,fromQtyAfter:Number((fromBalance-qty).toFixed(3)),nama:it.nama,sku:it.sku||it.kode||"",supplier},{toId:b.id,toCode:b.kode,toName:b.nama,toQtyBefore:toBalance===null?0:toBalance,toQtyAfter:Number(((toBalance===null?0:toBalance)+qty).toFixed(3)),nama:it.nama,sku:it.sku||it.kode||"",supplier,quantity:qty,reason});
  save("pindah_lokasi_barang");LR.moveItem="";LR.moveQ="";render();toast("Perpindahan tersimpan. Saldo lokasi asal dan tujuan diperbarui; total stok utama tidak berubah.");
 };
 function saveInspection(){
  const it=(S.items||[]).find(x=>x.id===document.getElementById("lr-ins-item")?.value&&!x.del);
  const locId=document.getElementById("lr-ins-loc")?.value,raw=document.getElementById("lr-ins-qty")?.value,note=document.getElementById("lr-ins-note")?.value.trim();
  if(!it)return alert("Pilih barang yang diperiksa.");
  if(!locId)return alert("Pilih lokasi pemeriksaan.");
  if(raw===""||!Number.isInteger(Number(raw))||Number(raw)<0)return alert("Jumlah hasil pemeriksaan harus bilangan bulat 0 atau lebih.");
  const loc=(S.locs||[]).find(x=>x.id===locId&&(x.status||"Aktif")==="Aktif");if(!loc)return alert("Lokasi tidak aktif.");
  const qty=Number(raw),expected=locationBalance(it.id,locId);
  if(loc.kapasitas!=null&&loc.kapasitas!==""&&qty>Number(loc.kapasitas))return alert("Jumlah barang melebihi kapasitas lokasi "+loc.kapasitas+" unit.");
  const at=new Date().toISOString(),supplier=(S.suppliers||[]).find(x=>x.id===it.supplierId)?.nama||it.supplier||"";
  audit("pemeriksaan lokasi berkala","items",it.id,{locationId:locId,locationCode:loc.kode,locationName:loc.nama,expected,verified:expected!==null},{itemId:it.id,nama:it.nama,sku:it.sku||it.kode||"",supplier,locationId:locId,locationCode:loc.kode,locationName:loc.nama,quantity:qty,expected,variance:expected===null?null:qty-expected,note,verifiedAt:at,verifiedBy:typeof AU!=="undefined"&&AU?.email?AU.email:"Lokal"});
  save("pemeriksaan_lokasi");render();toast(expected===null?"Hasil pemeriksaan tersimpan sebagai catatan awal. Saldo lokasi belum diverifikasi.":"Hasil pemeriksaan tersimpan. Stok utama dan hasil Stock Opname tidak diubah.");
 }
 window.lokasiRakSaveInspection=saveInspection;
 function scan(){const locs=(S.locs||[]).filter(x=>(x.status||"Aktif")==="Aktif"),selected=(S.items||[]).find(x=>x.id===LR.moveItem),moves=(S.audit||[]).filter(a=>!a.del&&a.act==="pindah lokasi barang").length;
  return '<div class="card"><b>Ringkasan Lokasi & Rak</b><div class="dash-stats" style="margin:12px 0"><div class="tile"><span>Lokasi aktif</span><b>'+locs.length+'</b><small>Siap digunakan</small></div><div class="tile"><span>Lokasi nonaktif</span><b>'+(S.locs||[]).filter(x=>(x.status||"Aktif")!=="Aktif"&&!x.del).length+'</b><small>Riwayat tetap dipertahankan</small></div><div class="tile"><span>Lokasi tercatat</span><b>'+new Set(rows().map(x=>x.locId).filter(Boolean)).size+'</b><small>Pernah memiliki catatan posisi</small></div><div class="tile"><span>Perpindahan</span><b>'+moves+'</b><small>Jejak perpindahan barang</small></div></div><p class="mu">Ringkasan hanya membaca data lokasi dan riwayat. Tidak mengubah stok, Snapshot, atau hasil Stock Opname.</p></div>'+
  '<div class="card"><b>Catat perpindahan barang</b><p class="mu">Perpindahan memakai saldo lokasi terverifikasi. Jika belum ada saldo, tetapkan saldo awal berdasarkan pemeriksaan fisik terlebih dahulu. Perpindahan mengurangi lokasi asal dan menambah tujuan; total stok utama tidak berubah.</p><div class="row"><select id="lr-opening-loc" style="flex:1;min-width:180px"><option value="">Lokasi saldo awal</option>'+locs.map(x=>'<option value="'+E(x.id)+'">'+E(x.kode)+' · '+E(x.nama)+'</option>').join("")+'</select><input id="lr-opening-qty" type="number" min="0" step="1" placeholder="Saldo terverifikasi" style="width:150px"><button class="g" onclick="lokasiRakSetOpeningBalance()">Tetapkan saldo awal</button></div><div class="row"><input style="flex:1;min-width:220px" placeholder="Cari nama, SKU, barcode, supplier" value="'+E(LR.moveQ)+'" oninput="LOKASI_RAK.moveQ=this.value;lokasiRakMoveCandidates()"><span class="tg">'+(selected?E(selected.nama):"Belum memilih barang")+'</span></div><div id="lr-move-candidates">'+moveCandidates()+'</div><div class="row"><select id="lr-move-from" style="flex:1;min-width:180px"><option value="">Lokasi asal</option>'+locs.map(x=>'<option value="'+E(x.id)+'">'+E(x.kode)+' · '+E(x.nama)+'</option>').join("")+'</select><select id="lr-move-to" style="flex:1;min-width:180px"><option value="">Lokasi tujuan</option>'+locs.map(x=>'<option value="'+E(x.id)+'">'+E(x.kode)+' · '+E(x.nama)+'</option>').join("")+'</select><input id="lr-move-qty" type="number" min="1" step="1" placeholder="Jumlah unit" style="width:130px"></div><div class="row"><input id="lr-move-reason" style="flex:1;min-width:220px" placeholder="Alasan perpindahan (wajib)"><button onclick="lokasiRakSaveMove()">Simpan perpindahan</button></div></div>'+
  '<div class="card"><b>Pemeriksaan lokasi berkala</b><p class="mu">Catat hasil pemeriksaan fisik per barang dan lokasi. Hasil disimpan sebagai riwayat pemeriksaan dan tidak mengubah stok utama, Snapshot, atau hasil Stock Opname.</p><div class="row"><select id="lr-ins-item" style="flex:1;min-width:200px"><option value="">Pilih barang</option>'+(S.items||[]).filter(x=>!x.del&&(x.status||"Aktif")!=="Nonaktif").map(x=>'<option value="'+E(x.id)+'">'+E(x.nama)+' · '+E(x.sku||x.kode||"")+'</option>').join("")+'</select><select id="lr-ins-loc" style="flex:1;min-width:180px"><option value="">Pilih lokasi</option>'+locs.map(x=>'<option value="'+E(x.id)+'">'+E(x.kode)+' · '+E(x.nama)+'</option>').join("")+'</select><input id="lr-ins-qty" type="number" min="0" step="1" placeholder="Jumlah fisik" style="width:130px"></div><div class="row"><input id="lr-ins-note" placeholder="Catatan pemeriksaan (opsional)" style="flex:1;min-width:200px"><button onclick="lokasiRakSaveInspection()">Simpan pemeriksaan</button></div><div class="mu">Catatan pemeriksaan: '+(S.audit||[]).filter(a=>a.act==="pemeriksaan lokasi berkala").length+' rekaman.</div></div>'+
  '<div class="card"><b>Posisi barang saat Stock Opname</b><p class="mu">Tidak perlu mengisi riwayat lokasi secara manual. Untuk pencatatan hasil pemeriksaan, pilih atau scan barcode lokasi terlebih dahulu, lalu scan/pilih barang, isi jumlah fisik, dan simpan hitungan lokasi. Jika barang berada di beberapa rak, catat setiap lokasi secara terpisah. Jumlah lokasi akan digabung ke hasil SO sesuai alur yang sudah ada.</p></div><div class="card"><b>Scan lokasi dan barang</b>'+scannerPage()+'</div>';
 }
 function map(){
  const a=rows(),g=new Map(),q=String(LR.q||"").toLowerCase();active().forEach(l=>{const k=l.area||"Area belum ditentukan";if(!g.has(k))g.set(k,[]);g.get(k).push(l)});
  const recorded=new Set(a.map(x=>x.locId).filter(Boolean)),locCount=active().length,used=recorded.size;
  return '<div class="card"><b>Peta Lokasi</b><p class="mu">Peta dikelompokkan berdasarkan area dan lokasi. Pilih lokasi untuk membuka riwayat posisi.</p><div class="dash-stats"><div class="tile"><span>Total lokasi aktif</span><b>'+locCount+'</b><small>Semua area</small></div><div class="tile"><span>Pernah tercatat</span><b>'+used+'</b><small>Memiliki catatan posisi</small></div><div class="tile"><span>Belum tercatat</span><b>'+Math.max(0,locCount-used)+'</b><small>Belum ada catatan posisi</small></div></div><div class="row"><input placeholder="Cari barang, kode, area, rak, tingkat, sekat" value="'+E(LR.q)+'" oninput="LOKASI_RAK.q=this.value;lokasiRakRefresh()"><button class="g" onclick="LOKASI_RAK.q=\'\';lokasiRakRefresh()">Reset</button></div>'+[...g.entries()].map(([n,ls])=>'<section style="margin:14px 0;border:1px solid var(--edge);border-radius:12px;padding:10px"><div style="display:flex;justify-content:space-between"><b>'+E(n)+'</b><span class="tg">'+ls.length+' lokasi</span></div><div class="row">'+ls.filter(l=>!q||[l.kode,l.nama,l.area,l.rak,l.tingkat,l.ket].some(v=>String(v||"").toLowerCase().includes(q))||a.some(x=>x.locId===l.id&&[x.name,x.sku,x.supplier].some(v=>String(v||"").toLowerCase().includes(q)))).map(l=>'<button class="g" style="text-align:left;min-width:150px;flex:1" onclick="lokasiRakOpenLocation(this.dataset.id)" data-id="'+E(l.id)+'"><b>'+E(l.kode)+'</b><div class="mu">'+E(l.nama)+'</div><small>'+(a.filter(x=>x.locId===l.id).length)+' catatan posisi · '+E(l.status||"Aktif")+'</small></button>').join("")+'</div></section>').join("")+'</div>';
 }
 function manage(){
  return '<div class="card"><b>Kelola Lokasi</b><p class="mu">Atur lokasi yang sudah ada. Tambahkan atau ubah tingkat, sekat, dan bagian tanpa menghapus riwayat lokasi.</p>'+locGenSettingsHtml()+'<div id="lt">'+locRows()+'</div><div class="row"><button class="g" onclick="cetakLabel()">Cetak barcode lokasi</button></div></div>';
 }
 function search(){const a=rows(),r=filtered(a);return '<div class="card"><b>Cari Posisi Barang</b><p class="mu">Satu barang dapat memiliki beberapa posisi. Hasil menampilkan seluruh lokasi yang tercatat.</p>'+filters(a)+'<p class="mu">'+r.length+' catatan ditemukan.</p>'+tableRows(r)+'</div>'}
 function history(){const a=rows(),r=filtered(a),moves=(S.audit||[]).filter(x=>!x.del&&x.act==="pindah lokasi barang").filter(x=>{const n=x.neu||{},o=x.old||{},q=String(LR.q||"").toLowerCase(),d=String(x.at||"").slice(0,7);return (!LR.period||d===LR.period)&&(!LR.supplier||String(n.supplier||o.supplier||"").toLowerCase()===LR.supplier)&&(!LR.location||n.toId===LR.location||o.fromId===LR.location)&&(!q||[n.nama,n.sku,n.toCode,n.toName,o.fromCode,o.fromName,n.supplier,n.reason].some(v=>String(v||"").toLowerCase().includes(q)))});
  const moveTable=moves.length?table(["Waktu","Barang","Jumlah","Dari","Ke","Alasan","Petugas"],moves.slice().sort((a,b)=>String(b.at).localeCompare(String(a.at))).map(x=>{const n=x.neu||{},o=x.old||{};return '<tr><td>'+new Date(x.at).toLocaleString("id-ID")+'</td><td><b>'+E(n.nama||o.nama)+'</b><div class="mu">'+E(n.sku||o.sku||"")+'</div></td><td>'+Number(n.quantity||0)+'</td><td>'+E(o.fromCode||"-")+' · '+E(o.fromName||"")+'</td><td>'+E(n.toCode||"-")+' · '+E(n.toName||"")+'</td><td>'+E(n.reason||"-")+'</td><td>'+E(x.who||"-")+'</td></tr>'}).join("")):'<div class="em">Belum ada riwayat perpindahan yang dicatat melalui formulir ini.</div>';
  return '<div class="card"><b>Riwayat Posisi · '+r.length+' catatan</b>'+filters(a)+'<div class="row"><button class="g" onclick="lokasiRakExport()">Ekspor laporan posisi CSV</button></div>'+tableRows(r)+'</div><div class="card"><b>Riwayat Perpindahan Barang · '+moves.length+' catatan</b><p class="mu">Riwayat ini mencatat perpindahan yang dimasukkan petugas. Tidak mengubah stok atau hasil Stock Opname.</p>'+moveTable+'</div>';
 }
 const tabs=[["scan","Scan Lokasi"],["map","Peta Lokasi"],["search","Cari Posisi Barang"],["history","Riwayat Posisi"],["manage","Kelola Lokasi"]];
 function body(){return LR.tab==="scan"?scan():LR.tab==="map"?map():LR.tab==="search"?search():LR.tab==="manage"?manage():history()}
 window.lokasiRakReset=()=>{Object.assign(LR,{q:"",supplier:"",period:"",session:"",location:""});lokasiRakRefresh()};
 window.lokasiRakRefresh=()=>{const e=document.getElementById("lr-body");if(e)e.innerHTML=body()};
 window.lokasiRakTab=k=>{if(!tabs.some(x=>x[0]===k))return;LR.tab=k;render()};
 window.lokasiRakOpenLocation=id=>{LR.tab="history";LR.location=id;render()};
 window.lokasiRakSelectLocation=id=>{LR.location=id;if(scannerActiveSO&&scannerActiveSO())scannerSetLocation(id);else lokasiRakRefresh()};
 window.lokasiRakPage=function(){
  return '<div style="margin:4px 0 16px"><h2>Lokasi & Rak</h2><div class="sub">Catat dan cari posisi barang tanpa memenuhi layar Stock Opname.</div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">'+tabs.map(([k,n])=>'<button class="'+(LR.tab===k?"":"g")+'" data-tab="'+k+'" onclick="lokasiRakTab(this.dataset.tab)">'+n+'</button>').join("")+'</div><div id="lr-body">'+body()+'</div>';
 };
})();

