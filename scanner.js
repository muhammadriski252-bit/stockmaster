/* STOCKMASTER PRO — Scanner Gudang khusus.
   Penyimpanan lokal dan sinkronisasi memakai records/scans yang sudah ada.
   Tidak menulis ke katalog, Snapshot, atau saldo stok toko. */
const scannerUI = { soId:"", locationId:"", q:"", itemId:"", entryId:"", code:"", name:"", supplierId:"", categoryId:"", mode:"item" };
let scannerCameraState = null;

function scannerActiveSO(){
  const list = live("sos").filter(s => !s.done && !s.del);
  let s = list.find(x => x.id === scannerUI.soId);
  if (!s && list.length) { s = list[0]; scannerUI.soId = s.id; }
  return s || null;
}
function scannerActiveLocations(){
  return live("locs").filter(x => (x.status || "Aktif") === "Aktif")
    .slice().sort((a,b)=>String(a.kode||"").localeCompare(String(b.kode||""),"id",{numeric:true}));
}
function scannerRecord(so, loc, create){
  if (!so || !loc) return null;
  if (!Array.isArray(S.scans)) S.scans = [];
  let r = S.scans.find(x => x.soId === so.id && x.locationId === loc.id);
  if (!r && create !== false) {
    r = { id:"scan_"+so.id+"_"+loc.id, soId:so.id, soNo:so.no||"", locationId:loc.id,
      locationCode:loc.kode||"", locationName:loc.nama||"", entries:[], status:"Sedang diperiksa",
      startedAt:new Date().toISOString(), updatedAt:new Date().toISOString(), history:[] };
    S.scans.push(r);
  }
  if (r && !Array.isArray(r.entries)) r.entries = [];
  return r;
}
function scannerItemKey(item, code, name){
  if (item) return "item:"+item.id;
  const c = String(code||"").trim().toLowerCase();
  return "temp:"+(c || String(name||"").trim().toLowerCase().replace(/\s+/g," "));
}
function scannerGetEntry(so, loc, key){
  const r = scannerRecord(so,loc,false);
  return r && r.entries.find(x => x.itemKey === key && !x.deletedAt);
}
function scannerSetSession(id){
  scannerUI.soId=id;scannerUI.locationId="";scannerUI.itemId="";scannerUI.entryId="";scannerUI.q="";scannerUI.code="";scannerUI.name="";
  const s=scannerActiveSO(),loc=scannerActiveLocations();
  if(s&&s.currentLocationId)scannerUI.locationId=s.currentLocationId;
  if(!scannerUI.locationId&&loc.length)scannerUI.locationId=loc[0].id;
  render();
}
function scannerSetLocation(id){
  const so=scannerActiveSO(),loc=scannerActiveLocations().find(x=>x.id===id);
  if(!so||!loc)return;
  scannerUI.locationId=id;scannerUI.itemId="";scannerUI.entryId="";scannerUI.q="";scannerUI.code="";scannerUI.name="";
  if(!pendamping() || (so.currentLocationId!==id)) {
    try { soSetCurrentLocation(S.sos.findIndex(x=>x.id===so.id),id); } catch(e) {}
  }
  render();
}
function scannerRerender(){
  const ids=["sc_qty","sc_service","sc_condition","sc_outside","sc_note","sc_partial","sc_photo_type","sc_new_code","sc_new_name"];
  const prop=el=>el.type==="checkbox"?"checked":"value";
  const saved=ids.map(id=>{const el=document.getElementById(id);return el?[id,el[prop(el)]]:null}).filter(Boolean);
  const a=document.activeElement,focus=a&&a.id,pos=a&&a.selectionStart;
  render();
  saved.forEach(([id,v])=>{const el=document.getElementById(id);if(el)el[prop(el)]=v});
  const el=focus&&document.getElementById(focus);
  if(el){el.focus();try{el.setSelectionRange(pos,pos)}catch(e){}}
}
function scannerCandidates(){
  const so=scannerActiveSO(),q=String(scannerUI.q||"").trim().toLowerCase();
  if(!so||!q)return [];
  const rows=(S.items||[]).filter(x=>!x.del&&(x.status||"Aktif")!=="Nonaktif");
  const lines=(so.lines||[]).map(l=>{
    const it=(S.items||[]).find(x=>x.id===l.itemId);
    return it || {id:l.itemId||("so-line:"+l.kode),sku:l.sku||l.kode,kode:l.kode,nama:l.nama,
      barcode:l.barcode||"",supplierId:"",kategoriId:"",_soLine:true};
  });
  const map=new Map();[...rows,...lines].forEach(x=>{if(x&&x.id)map.set(x.id,x)});
  return [...map.values()].filter(x=>{
    const vals=[x.nama,x.sku,x.kode,x.barcode,x.alias,x.merek,x.varian,...(typeof itemBarcodes==="function"?itemBarcodes(x):x.barcodes||[]),
      (S.suppliers||[]).find(s=>s.id===x.supplierId)?.nama,
      (S.cats||[]).find(c=>c.id===x.kategoriId)?.nama];
    return vals.some(v=>String(v||"").toLowerCase().includes(q));
  }).slice(0,12);
}
function scannerPickItem(id){
  const it=(S.items||[]).find(x=>x.id===id&&!x.del);
  const so=scannerActiveSO(),loc=scannerActiveLocations().find(x=>x.id===scannerUI.locationId);
  if(!so||!loc)return alert("Pilih sesi SO dan lokasi terlebih dahulu.");
  if(!it){
    const line=(so.lines||[]).find(x=>x.itemId===id || ("so-line:"+x.kode)===id);
    if(!line)return;
    scannerUI.itemId="";scannerUI.code=line.sku||line.kode||"";scannerUI.name=line.nama||"";
  }else{
    scannerUI.itemId=it.id;scannerUI.code=it.barcode||it.sku||it.kode||"";scannerUI.name=it.nama||"";
  }
  const key=scannerItemKey(it,scannerUI.code,scannerUI.name),old=scannerGetEntry(so,loc,key);
  scannerUI.entryId=old?.id||"";
  render();
}
function scannerSelectEntry(id){
  const so=scannerActiveSO(),loc=scannerActiveLocations().find(x=>x.id===scannerUI.locationId),r=so&&loc&&scannerRecord(so,loc,false);
  const e=r&&r.entries.find(x=>x.id===id);if(!e)return;
  scannerUI.entryId=e.id;scannerUI.itemId=e.itemId||"";scannerUI.code=e.code||e.sku||"";scannerUI.name=e.name||"";
  scannerUI.q=e.name||e.code||"";
  render();
}
function scannerEnsureSoLine(so, entry){
  if(!so||!entry)return null;
  let line=(so.lines||[]).find(l=>(entry.itemId&&l.itemId===entry.itemId)||(!entry.itemId&&(l.scannerKey===entry.itemKey||(entry.code&&skey(l.sku||l.kode)===skey(entry.code))||(!entry.code&&skey(l.nama)===skey(entry.name)))));
  if(line)return line;
  if(entry.itemId){
    const ix=S.sos.findIndex(x=>x.id===so.id);
    if(ix>=0 && typeof addOut==="function") {
      try { addOut(ix,entry.itemId); } catch(e) {}
      line=so.lines.find(l=>l.itemId===entry.itemId);
    }
  }
  if(!line){
    line={kode:entry.sku||entry.code||("TEMUAN-"+String(so.lines.length+1).padStart(3,"0")),
      nama:entry.name||"Barang temuan tambahan",sys:0,rounds:[],final:null,auto:false,
      itemId:entry.itemId||null,sku:entry.sku||entry.code||"",luar:true,
      unregistered:!entry.itemId,scannerKey:entry.itemKey,
      snapshotSource:"Temuan tambahan melalui Scanner · tidak mengubah Snapshot",
      supplier:entry.supplierName||"",merek:entry.brand||"",addedAt:new Date().toISOString()};
    so.lines.push(line);
  }
  return line;
}
function scannerSyncSoLine(so, entry){
  const line=scannerEnsureSoLine(so,entry);if(!line)return;
  const records=(S.scans||[]).filter(x=>x.soId===so.id);
  const matching=records.flatMap(r=>(r.entries||[]).filter(e=>!e.deletedAt&&e.itemKey===entry.itemKey).map(e=>({r,e})));
  const total=matching.reduce((n,x)=>n+Math.max(0,Number(x.e.quantity)||0),0);
  const byLoc=records.map(r=>{
    const es=(r.entries||[]).filter(e=>!e.deletedAt&&e.itemKey===entry.itemKey);
    if(!es.length)return null;
    return {locationId:r.locationId,locationCode:r.locationCode,locationName:r.locationName,
      quantity:es.reduce((n,e)=>n+Math.max(0,Number(e.quantity)||0),0),
      complete:!es.some(e=>e.partial||e.status==="Belum Teridentifikasi")};
  }).filter(Boolean);
  line.locationCounts=byLoc;
  line.scannerLastTotal=total;
  line.scannerCondition=matching.map(x=>x.e.condition).filter(Boolean);
  if(!Array.isArray(line.rounds))line.rounds=[];
  const current=typeof phys==="function"?phys(line):null;
  if(current===null || Number(current)!==total){
    line.rounds.push({n:line.rounds.length+1,v:total,at:new Date().toISOString(),
      source:"Scanner",locationId:entry.locationId,
      nf:total===0&&matching.some(x=>x.e.status==="Tidak ditemukan"),
      note:matching.map(x=>x.e.note).filter(Boolean).join(" | ")});
    if(!pendamping())line.auto=false;
  }
  if(matching.some(x=>x.e.status==="Tidak ditemukan"))line.notFoundNote=matching.map(x=>x.e.note).filter(Boolean).join(" | ");
}
function scannerSaveEntry(){
  const so=scannerActiveSO(),loc=scannerActiveLocations().find(x=>x.id===scannerUI.locationId);
  if(!so||so.done)return alert("Sesi SO tidak aktif atau sudah selesai.");
  if(!loc)return alert("Pilih lokasi penyimpanan.");
  const item=(S.items||[]).find(x=>x.id===scannerUI.itemId&&!x.del);
  const code=String(document.getElementById("sc_code")?.value||scannerUI.code||"").trim();
  const name=String(document.getElementById("sc_name")?.value||scannerUI.name||"").trim();
  if(!item&&!name)return alert("Pilih barang dari katalog atau isi nama barang temuan.");
  const qtyRaw=String(document.getElementById("sc_qty")?.value??"").trim();
  const qty=Number(qtyRaw);
  if(qtyRaw===""||!Number.isInteger(qty)||qty<0)return alert("Jumlah fisik wajib angka bulat 0 atau lebih.");
  const service=Number(document.getElementById("sc_service")?.value||0);
  if(!Number.isInteger(service)||service<0||service>qty)return alert("Jumlah Service/Retur harus 0 sampai jumlah fisik.");
  const outside=!!document.getElementById("sc_outside")?.checked;
  const note=String(document.getElementById("sc_note")?.value||"").trim();
  const partial=!!document.getElementById("sc_partial")?.checked;
  const status=qty===0?"Tidak ditemukan":partial?"Belum selesai dihitung":"Dihitung";
  if(qty===0&&!note)return alert("Catatan wajib diisi untuk barang yang tidak ditemukan.");
  const key=scannerItemKey(item,code,name),r=scannerRecord(so,loc,true),at=new Date().toISOString();
  let e=r.entries.find(x=>x.itemKey===key&&!x.deletedAt);
  if(!e){e={id:scannerUI.entryId||uid(),itemKey:key,itemId:item?.id||null,createdAt:at,photoIds:[]};r.entries.push(e)}
  Object.assign(e,{itemId:item?.id||null,code,sku:item?.sku||item?.kode||code,name:item?.nama||name,
    supplierName:(S.suppliers||[]).find(x=>x.id===item?.supplierId)?.nama||"",
    brand:item?.merek||"",quantity:qty,serviceQty:service,outsideWarehouse:outside,
    condition:document.getElementById("sc_condition")?.value||"Normal",note,status,partial,
    source:item?"Katalog / barcode":"Temuan tambahan manual",updatedAt:at,locationId:loc.id});
  if(qty===0)e.notFoundAt=at;else delete e.notFoundAt;
  if(!Array.isArray(e.photoIds))e.photoIds=[];
  e.photoIds=(S.photos||[]).filter(p=>p.item==="scan:"+e.id&&!p.del).map(p=>p.id);
  r.status="Sedang diperiksa";r.updatedAt=at;r.history=r.history||[];r.history.push({at,action:"Simpan hitungan",entryId:e.id,quantity:qty});
  if(!item&&code&&typeof recordUnknownScan==="function")recordUnknownScan(so,code);
  scannerSyncSoLine(so,e);
  so.scannerUpdatedAt=at;
  audit("scanner simpan hitungan","scans",r.id,{},{barang:e.name,sku:e.sku,location:loc.kode,quantity:qty,condition:e.condition});
  save("scanner_simpan");
  scannerUI.entryId=e.id;scannerUI.itemId=e.itemId||"";scannerUI.code=e.code||"";scannerUI.name=e.name||"";
  toast("Hitungan tersimpan untuk "+e.name+". Jumlah lokasi ini menggantikan nilai sebelumnya, bukan menambah hitungan ganda.");
  render();
}
function scannerNotFound(){
  const q=document.getElementById("sc_q")?.value||scannerUI.q||scannerUI.name||scannerUI.code;
  if(!String(q||"").trim()&&!scannerUI.itemId)return alert("Cari atau pilih barang yang tidak ditemukan terlebih dahulu.");
  scannerUI.q=String(q||"");
  const found=scannerCandidates();
  const exact=found.find(x=>[...itemBarcodes(x),x.sku,x.kode].some(v=>skey(v)===skey(q)));
  if(!scannerUI.itemId && exact)scannerPickItem(exact.id);
  else if(!scannerUI.itemId && found.length)return alert("Pilih barang yang benar dari daftar kandidat terlebih dahulu agar tidak salah menandai barang.");
  else if(!scannerUI.itemId){scannerUI.name=String(q||"");scannerUI.code="";}
  render();
  const qty=document.getElementById("sc_qty");if(qty)qty.value="0";
  const note=document.getElementById("sc_note");if(note&&!note.value)note.value="Tidak ditemukan pada posisi ini.";
  toast("Isi catatan bila perlu, lalu simpan jumlah fisik 0.");
}
function scannerMarkAdditional(){
  scannerUI.itemId="";
  scannerUI.code=String(document.getElementById("sc_new_code")?.value||"").trim();
  scannerUI.name=String(document.getElementById("sc_new_name")?.value||"").trim();
  if(!scannerUI.name)return alert("Nama barang temuan wajib diisi.");
  scannerUI.entryId="";
  render();
}
function scannerFinishLocation(){
  const so=scannerActiveSO(),loc=scannerActiveLocations().find(x=>x.id===scannerUI.locationId),r=so&&loc&&scannerRecord(so,loc,false);
  if(!so||!loc||!r||!r.entries.length)return alert("Belum ada barang yang dicatat pada posisi ini.");
  if(r.entries.some(e=>e.partial||e.status==="Belum Teridentifikasi"))return alert("Posisi belum dapat diselesaikan. Masih ada barang yang belum tuntas atau belum teridentifikasi.");
  if(!confirm("Pastikan semua barang dalam cakupan SO pada "+loc.kode+" sudah diperiksa, termasuk barang yang tidak ditemukan (fisik 0). Selesaikan posisi?"))return;
  const at=new Date().toISOString();
  if(typeof soPositionRecord==="function"){
    const p=soPositionRecord(so,loc.id),before=p.status;
    p.status="Selesai diperiksa";p.completedAt=at;p.updatedAt=at;p.history=p.history||[];
    p.history.push({at,status:"Selesai diperiksa"});
    so.currentLocationId=loc.id;so.currentLocationAt=at;
    audit("selesaikan pemeriksaan posisi","sos",so.id,{lokasi:loc.kode,status:before},{lokasi:loc.kode,status:p.status});
  }
  r.status="Selesai diperiksa";r.completedAt=at;r.updatedAt=at;
  r.history=r.history||[];r.history.push({at,action:"Posisi selesai"});
  save("scanner_selesai_lokasi");render();
}
function scannerExport(){
  const so=scannerActiveSO();if(!so)return;
  const rows=[["No SO","Lokasi","SKU/Kode","Nama Barang","Qty Fisik","Service/Retur","Di luar gudang","Kondisi","Status","Catatan"]];
  (S.scans||[]).filter(r=>r.soId===so.id).forEach(r=>(r.entries||[]).forEach(e=>{
    if(e.deletedAt)return;
    rows.push([so.no||"",r.locationCode||"",e.sku||e.code||"",e.name||"",e.quantity??"",
      e.serviceQty||0,e.outsideWarehouse?"Ya":"Tidak",e.condition||"",e.status||"",e.note||""]);
  }));
  const csv=rows.map(row=>row.map(v=>{let s=String(v??"");if(typeof v==="string"&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}).join(",")).join("\r\n");
  const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="scanner-"+(so.no||"stock-opname")+".csv";a.click();URL.revokeObjectURL(url);
}
function scannerHandleCode(mode, code){
  const value=String(code||"").trim();if(!value)return;
  if(mode==="location"){
    const loc=scannerActiveLocations().find(x=>[x.kode,x.barcode,x.barcodeLokasi,x.qr].some(v=>skey(v)===skey(value)));
    if(!loc)return toast("Barcode lokasi "+value+" belum cocok dengan Lokasi dan Rak.");
    scannerSetLocation(loc.id);toast("Lokasi aktif: "+loc.kode+" "+(loc.nama||""));return;
  }
  const item=(S.items||[]).find(x=>!x.del&&[...itemBarcodes(x),x.sku,x.kode].some(v=>skey(v)===skey(value)));
  if(item){scannerUI.q="";scannerPickItem(item.id);toast("Barang ditemukan: "+item.nama);return;}
  scannerUI.q=value;scannerUI.code=value;scannerUI.itemId="";scannerUI.entryId="";scannerUI.name="";
  const so=scannerActiveSO();if(so&&typeof recordUnknownScan==="function")recordUnknownScan(so,value);
  render();toast("Kode belum teridentifikasi. Cari kandidat atau catat sebagai temuan tambahan.");
}
async function scannerStartCamera(mode){
  if(scannerCameraState)return;
  if(!navigator.mediaDevices?.getUserMedia)return toast("Browser tidak menyediakan akses kamera. Gunakan input barcode atau foto.");
  const box=document.createElement("div");box.id="scanner-camera";
  box.style.cssText="position:fixed;inset:0;z-index:100;background:#07101f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px";
  box.innerHTML='<video playsinline muted style="width:min(100%,720px);max-height:72vh;border-radius:16px;background:#000"></video><p style="color:#fff;margin:0">Arahkan kamera ke label '+(mode==="location"?"lokasi":"barcode barang")+'.</p><button onclick="scannerStopCamera()">Tutup kamera</button>';
  document.body.appendChild(box);const state=scannerCameraState={box,stop:false,mode};
  try{state.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280}},audio:false});
    if(state.stop){state.stream.getTracks().forEach(t=>t.stop());return;}
    const video=box.querySelector("video");video.srcObject=state.stream;await video.play();
    let detector=null,zx=null;
    if("BarcodeDetector" in window){try{const f=await BarcodeDetector.getSupportedFormats();if(f.length)detector=new BarcodeDetector()}catch(e){}}
    if(!detector){try{await loadZX();zx=new ZXing.BrowserMultiFormatReader(new Map([[ZXing.DecodeHintType.TRY_HARDER,true]]));}catch(e){scannerStopCamera();return toast("Pembaca barcode belum termuat. Gunakan foto atau input manual.");}}
    const canvas=document.createElement("canvas");
    while(!state.stop){
      await new Promise(resolve=>setTimeout(resolve,300));if(state.stop||!video.videoWidth)continue;
      canvas.width=video.videoWidth;canvas.height=video.videoHeight;canvas.getContext("2d").drawImage(video,0,0);
      let code="";
      try{if(detector){const hits=await detector.detect(canvas);code=hits[0]?.rawValue||"";}
        else code=(await zx.decodeFromImageUrl(canvas.toDataURL("image/png"))).getText();}catch(e){}
      if(code&&!state.stop){scannerStopCamera();scannerHandleCode(mode,code);break;}
    }
  }catch(e){scannerStopCamera();toast("Kamera tidak dapat dibuka. Izinkan akses kamera atau gunakan foto.");}
}
function scannerStopCamera(){
  const s=scannerCameraState;if(!s)return;s.stop=true;
  try{s.stream?.getTracks().forEach(t=>t.stop());}catch(e){}
  s.box?.remove();scannerCameraState=null;
}
async function scannerReadBarcodeFile(input,mode){
  const file=input.files?.[0];if(!file)return;
  try{
    const url=URL.createObjectURL(file);let code="";
    if("BarcodeDetector" in window){try{const detector=new BarcodeDetector();const bitmap=await createImageBitmap(file);const hits=await detector.detect(bitmap);code=hits[0]?.rawValue||"";bitmap.close?.();}catch(e){}}
    if(!code){await loadZX();const reader=new ZXing.BrowserMultiFormatReader(new Map([[ZXing.DecodeHintType.TRY_HARDER,true]]));try{code=(await reader.decodeFromImageUrl(url)).getText();}catch(e){}}
    URL.revokeObjectURL(url);
    if(code)scannerHandleCode(mode,code);else toast("Barcode tidak terbaca. Coba foto lebih dekat atau input manual.");
  }catch(e){toast("Tidak dapat membaca foto barcode. Gunakan input manual.");}
  input.value="";
}
async function scannerReadOCR(input){
  const file=input.files?.[0];if(!file)return;
  if(!("TextDetector" in window)){toast("OCR otomatis belum didukung browser ini. Gunakan pencarian manual atau barcode.");input.value="";return;}
  try{
    const bitmap=await createImageBitmap(file),detector=new TextDetector(),rows=await detector.detect(bitmap);bitmap.close?.();
    const text=rows.map(x=>x.rawValue||"").filter(Boolean).join(" ").trim();
    if(text){scannerUI.q=text;scannerUI.code=text;scannerUI.itemId="";scannerUI.entryId="";scannerUI.name="";render();toast("Teks terbaca sebagai petunjuk. Cocokkan kandidat secara manual.");}
    else toast("Teks belum terbaca. Coba foto label lebih jelas.");
  }catch(e){toast("OCR gagal pada browser ini. Lanjutkan dengan pencarian manual.");}
  input.value="";
}
async function scannerAttachPhoto(input){
  const file=input.files?.[0];if(!file)return;
  if(!db||lock)return alert("Penyimpanan lokal tidak aktif. Foto tidak disimpan.");
  const so=scannerActiveSO(),loc=scannerActiveLocations().find(x=>x.id===scannerUI.locationId);
  if(!so||!loc)return alert("Pilih sesi dan lokasi terlebih dahulu.");
  const type=document.getElementById("sc_photo_type")?.value||"Identifikasi",url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    const quality=assessPhotoQuality(img);
    if(quality.status!=="Layak"&&!confirm("Kualitas foto: "+quality.status+" ("+quality.issues.join(", ")+"). Tetap simpan untuk pemeriksaan manual?"))return;
    const visual=confirm("Konfirmasi visual: objek/label terlihat utuh dan tidak tertutup? OK = sudah diperiksa, Batal = perlu ditinjau.");
    quality.visualStatus=visual?"Layak":"Perlu ditinjau";quality.visualCheckedAt=new Date().toISOString();
    if(!visual){quality.status="Perlu ditinjau";quality.issues=[...new Set([...quality.issues,"belum dikonfirmasi secara visual"])];}
    const pid=uid(),rec=scannerRecord(so,loc,true);
    if(!(await put("ph:"+pid,shrink(img,1280))&&await put("th:"+pid,shrink(img,120))))throw new Error("Penyimpanan foto penuh atau ditolak.");
    if(type==="Dokumentasi lokasi"){
      S.photos.push({id:pid,item:"scanloc:"+rec.id,type,at:new Date().toISOString(),quality,locationId:loc.id,locationName:loc.kode+" "+(loc.nama||""),scanner:true});
      rec.photoIds=rec.photoIds||[];rec.photoIds.push(pid);
    }else{
      const entryId=scannerUI.entryId||uid();
      S.photos.push({id:pid,item:"scan:"+entryId,type,at:new Date().toISOString(),quality,locationId:loc.id,locationName:loc.kode+" "+(loc.nama||""),scanner:true});
      const entry=rec.entries.find(x=>x.id===entryId);
      if(entry){entry.photoIds=entry.photoIds||[];entry.photoIds.push(pid);}
      scannerUI.entryId=entryId;
    }
    audit("tambah foto scanner","scans",rec.id,{},{foto:type,photoId:pid});
    save("scanner_foto");toast("Foto "+type+" tersimpan.");
  }catch(e){toast("Foto gagal disimpan: "+(e.message||"file tidak dapat dibaca."));}
  finally{URL.revokeObjectURL(url);input.value="";scannerRerender();}
}
function scannerPage(){
  const so=scannerActiveSO(),sessions=live("sos").filter(s=>!s.done&&!s.del),locs=scannerActiveLocations();
  if(!so)return '<section class="dash-hero"><div class="dash-hero-copy"><div class="dash-eyebrow">PEMERIKSAAN GUDANG</div><h2>Scanner Gudang</h2><p>Mulai dari sesi Stock Opname yang masih berjalan. Scanner tidak membuat Snapshot atau mengubah stok toko.</p><button onclick="go(\'Stock Opname\')">Buka Stock Opname</button></div></section><div class="card">Belum ada sesi SO aktif. Buat sesi terlebih dahulu, lalu buka Scanner.</div>';
  if(!locs.length)return '<div class="card"><b>Lokasi belum tersedia</b><p class="mu">Tambahkan rak, sekat, dan tingkat melalui menu Lokasi dan Rak sebelum mulai scan.</p><button class="g" onclick="go(\'Lokasi dan Rak\')">Buka Lokasi dan Rak</button></div>';
  if(!scannerUI.locationId||!locs.some(x=>x.id===scannerUI.locationId))scannerUI.locationId=so.currentLocationId&&locs.some(x=>x.id===so.currentLocationId)?so.currentLocationId:locs[0].id;
  const loc=locs.find(x=>x.id===scannerUI.locationId),rec=scannerRecord(so,loc,false),entries=(rec?.entries||[]).filter(x=>!x.deletedAt);
  const q=String(scannerUI.q||"").trim(),candidates=scannerCandidates();
  const selected=entries.find(x=>x.id===scannerUI.entryId)||null;
  const selectedItem=(S.items||[]).find(x=>x.id===scannerUI.itemId);
  const key=selectedItem?scannerItemKey(selectedItem,selectedItem.barcode,selectedItem.nama):scannerItemKey(null,scannerUI.code,scannerUI.name);
  const old=selected||scannerGetEntry(so,loc,key);
  const qty=old?.quantity??"",service=old?.serviceQty??0,condition=old?.condition||"Normal";
  const summary=entries.reduce((a,e)=>{a.qty+=Number(e.quantity)||0;a.service+=Number(e.serviceQty)||0;a.done++;if(e.quantity===0)a.zero++;if(e.condition&&e.condition!=="Normal")a.issue++;if(e.status==="Belum Teridentifikasi")a.unknown++;if(e.status==="Belum selesai dihitung")a.partial++;return a;},{qty:0,service:0,done:0,zero:0,issue:0,unknown:0,partial:0});
  const locationPhotos=(S.photos||[]).filter(p=>p.item==="scanloc:"+(rec?.id||"")&&!p.del);
  const locProgress=locs.map(l=>{
    const r=scannerRecord(so,l,false),es=(r?.entries||[]).filter(x=>!x.deletedAt);
    const st=r?.status==="Selesai diperiksa"?"Selesai diperiksa":es.length?"Sedang diperiksa":"Belum diperiksa";
    return '<button class="g" style="text-align:left;min-width:130px;flex:1;border-color:'+(l.id===loc.id?"#38bdf8":"var(--edge)")+'" onclick="scannerSetLocation(\''+esc(l.id)+'\')"><b>'+esc(l.kode||l.nama)+'</b><div class="mu" style="font-size:11px">'+esc(st)+' · '+es.length+' barang</div></button>';
  }).join("");
  const candidateHtml=candidates.map(x=>{
    const p=(S.photos||[]).find(z=>z.item===x.id&&!z.del);
    return '<button class="g" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;margin:4px 0" onclick="scannerPickItem(\''+esc(x.id)+'\')">'+(p?'<img data-k="ph:'+esc(p.id)+'" alt="Foto referensi" style="width:48px;height:48px;object-fit:cover;border-radius:8px">':'')+'<span><b>'+esc(x.nama||"Tanpa nama")+'</b><small class="mu" style="display:block">'+esc(x.sku||x.kode||"")+" · "+esc((S.suppliers||[]).find(s=>s.id===x.supplierId)?.nama||"Tanpa supplier")+'</small></span><span class="tg">Pilih</span></button>';
  }).join("");
  const entryRows=entries.slice().sort((a,b)=>String(b.updatedAt||b.createdAt||"").localeCompare(String(a.updatedAt||a.createdAt||""))).map(e=>{
    const status=e.status||"Dihitung",cl=status==="Dihitung"?"ok":status==="Tidak ditemukan"?"er":"wa";
    const p=(S.photos||[]).filter(x=>x.item==="scan:"+e.id&&!x.del);
    return '<tr><td><b>'+esc(e.name||"Barang temuan")+'</b><div class="mu" style="font-size:11px">'+esc(e.sku||e.code||"Tanpa kode")+'</div></td><td><b>'+Number(e.quantity||0).toLocaleString("id-ID")+'</b>'+(e.serviceQty?' <small class="mu">('+e.serviceQty+' service/retur)</small>':"")+'</td><td>'+esc(e.condition||"Normal")+'</td><td><span class="tg '+cl+'">'+esc(status)+'</span></td><td>'+p.map(x=>'<img data-k="th:'+esc(x.id)+'" alt="Foto bukti" style="width:34px;height:34px;object-fit:cover;border-radius:6px;margin-right:3px">').join("")+'</td><td><button class="g" onclick="scannerSelectEntry(\''+esc(e.id)+'\')">Buka / Ubah</button></td></tr>';
  }).join("");
  return '<section class="dash-hero" style="margin-bottom:14px"><div class="dash-hero-copy"><div class="dash-eyebrow">WAREHOUSE SCANNER · STOCK OPNAME</div><h2>Scanner Gudang</h2><p>Petugas memilih sesi, memindai label lokasi satu kali, lalu memeriksa barang pada posisi tersebut. Hitungan berulang pada lokasi yang sama memperbarui angka tersimpan, bukan menambah hitungan ganda.</p></div><div class="dash-hero-mark">'+ico("camera")+'</div></section>'+
  '<div class="card"><div class="row" style="justify-content:space-between"><div><b>Sesi Stock Opname</b><div class="mu" style="font-size:12px">Progres dapat dilanjutkan kapan saja selama sesi belum disahkan.</div></div><span class="tg ok">'+esc(so.no||"Sesi aktif")+'</span></div><div class="row"><select style="flex:1" onchange="scannerSetSession(this.value)">'+sessions.map(s=>'<option value="'+esc(s.id)+'"'+(s.id===so.id?" selected":"")+'>'+esc(s.no||s.sup||"Sesi SO")+' · '+esc(s.sup||"Semua supplier")+'</option>').join("")+'</select><button class="g" onclick="go(\'Stock Opname\');ui.so=S.sos.findIndex(x=>x.id===\''+esc(so.id)+'\');render()">Buka rincian SO</button></div><div class="row"><select style="flex:1" onchange="scannerSetLocation(this.value)">'+locs.map(l=>'<option value="'+esc(l.id)+'"'+(l.id===loc.id?" selected":"")+'>'+esc(l.kode||"")+' · '+esc(l.nama||"")+'</option>').join("")+'</select><button onclick="scannerStartCamera(\'location\')">Scan lokasi</button><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">Foto barcode lokasi<input type="file" accept="image/*" hidden onchange="scannerReadBarcodeFile(this,\'location\')"></label></div><div class="row" style="margin-top:4px"><span class="tg">'+esc(loc.kode||"")+'</span><span class="mu">'+esc(loc.nama||"")+'</span><span class="mu">Barcode: '+esc(loc.barcode||loc.kode||"belum diisi")+'</span></div></div>'+
  '<div class="card"><div class="row" style="justify-content:space-between"><b>Peta progres lokasi</b><span class="tg">'+locs.filter(l=>scannerRecord(so,l,false)?.status==="Selesai diperiksa").length+'/'+locs.length+' posisi selesai</span></div><div class="row" style="flex-wrap:wrap">'+locProgress+'</div></div>'+
  '<div class="dash-stats" style="margin-bottom:14px"><div class="tile"><span>Barang dicatat</span><b>'+summary.done+'</b><small>Posisi '+esc(loc.kode)+'</small></div><div class="tile"><span>Total fisik</span><b>'+summary.qty.toLocaleString("id-ID")+'</b><small>Unit pada posisi ini</small></div><div class="tile"><span>Service / Retur</span><b>'+summary.service.toLocaleString("id-ID")+'</b><small>Termasuk dalam fisik</small></div><div class="tile"><span>Perlu perhatian</span><b>'+(summary.issue+summary.zero+summary.unknown+summary.partial)+'</b><small>Rusak, nol, belum tuntas</small></div></div>'+
  '<div class="card"><div class="row" style="justify-content:space-between"><div><b>Identifikasi barang</b><div class="mu" style="font-size:12px">Barcode, OCR sebagai petunjuk, kandidat foto katalog, atau pencarian manual.</div></div><span class="tg">LOKASI '+esc(loc.kode||"")+'</span></div><div class="row"><input id="sc_q" style="flex:1" placeholder="Cari nama, SKU, barcode, merek..." value="'+esc(scannerUI.q)+'" oninput="scannerUI.q=this.value;scannerRerender()"><button onclick="scannerStartCamera(\'item\')">Scan barcode</button><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">Foto barcode<input type="file" accept="image/*" hidden onchange="scannerReadBarcodeFile(this,\'item\')"></label><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">OCR label<input type="file" accept="image/*" hidden onchange="scannerReadOCR(this)"></label></div>'+
  (q?'<div style="margin-top:8px"><b class="mu">Kandidat yang cocok</b>'+(candidateHtml||'<p class="mu">Tidak ada kandidat katalog yang cocok.</p>')+'</div>':"")+
  '<div class="row" style="margin-top:8px"><input id="sc_new_code" placeholder="Kode / barcode temuan (opsional)" value="'+esc(scannerUI.code)+'"><input id="sc_new_name" placeholder="Nama barang temuan tambahan" value="'+esc(scannerUI.name)+'"><button class="g" onclick="scannerMarkAdditional()">Pilih temuan tambahan</button></div></div>'+
  '<div class="card"><div class="row" style="justify-content:space-between"><b>Input jumlah fisik</b><span class="tg">'+(old?"Data tersimpan · dapat diperbarui":"Barang belum dicatat pada posisi ini")+'</span></div>'+
  '<div class="mu" style="font-size:12px;margin-bottom:8px">'+(selectedItem?esc(selectedItem.nama):old?esc(old.name):"Pilih barang dari kandidat atau isi nama temuan tambahan.")+'</div>'+
  '<div class="row"><label style="flex:1">Jumlah fisik total<input id="sc_qty" type="number" min="0" step="1" value="'+esc(qty)+'" placeholder="0" style="width:100%;font-size:22px"></label><label style="flex:1">Di antaranya Service/Retur<input id="sc_service" type="number" min="0" step="1" value="'+esc(service)+'" style="width:100%"></label></div>'+
  '<div class="row"><label style="flex:1">Kondisi barang<select id="sc_condition" style="width:100%">'+["Normal","Kemasan rusak","Barang rusak","Tidak lengkap","Perlu pemeriksaan lebih lanjut"].map(x=>'<option'+(x===condition?" selected":"")+'>'+x+'</option>').join("")+'</select></label><label class="g" style="display:flex;align-items:center;gap:8px"><input id="sc_outside" type="checkbox" '+(old?.outsideWarehouse?"checked":"")+' style="width:auto"> Service/Retur di luar gudang</label></div>'+
  '<label>Catatan / bukti pengecualian<textarea id="sc_note" rows="2" style="width:100%;margin-top:5px">'+esc(old?.note||"")+'</textarea></label>'+
  '<label class="g" style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="sc_partial" type="checkbox" '+(old?.partial?"checked":"")+' style="width:auto"> Jumlah belum tuntas dihitung (posisi belum boleh selesai)</label>'+
  '<div class="row" style="margin-top:10px"><button onclick="scannerSaveEntry()">Simpan hitungan lokasi</button><button class="g" onclick="scannerNotFound()">Tandai tidak ditemukan (fisik 0)</button><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">Tambah foto bukti<input type="file" accept="image/*" capture="environment" hidden onchange="scannerAttachPhoto(this)"></label><select id="sc_photo_type" aria-label="Jenis foto"><option>Identifikasi</option><option>Dokumentasi lokasi</option><option>Bukti kondisi</option></select></div>'+
  '<p class="mu" style="font-size:11px;margin:8px 0 0">Foto diperiksa kualitasnya. Foto yang kurang baik tetap dapat disimpan untuk pemeriksaan manual. Foto identifikasi, dokumentasi lokasi, dan bukti kondisi dibedakan.</p></div>'+
  '<div class="card"><div class="row" style="justify-content:space-between"><b>Ringkasan barang pada posisi '+esc(loc.kode||"")+'</b><span class="tg">'+entries.length+' catatan</span></div>'+
  '<div class="card"><div class="row" style="justify-content:space-between"><b>Dokumentasi posisi '+esc(loc.kode||"")+'</b><span class="tg">'+locationPhotos.length+' foto</span></div><div class="row"><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">Ambil foto lokasi<input type="file" accept="image/*" capture="environment" hidden onchange="document.getElementById(\'sc_photo_type\').value=\'Dokumentasi lokasi\';scannerAttachPhoto(this)"></label>'+locationPhotos.map(p=>'<img data-k="th:'+esc(p.id)+'" alt="Dokumentasi lokasi" style="width:64px;height:64px;object-fit:cover;border-radius:8px">').join("")+'</div></div>'+
  (entries.length?table(["Barang","Fisik","Kondisi","Status","Foto","Aksi"],entryRows):'<div class="em">Belum ada barang dicatat pada posisi ini. Mulai dengan scan barcode atau cari barang.</div>')+
  '<div class="row" style="justify-content:flex-end"><button class="g" onclick="scannerExport()">Ekspor CSV</button><button onclick="scannerFinishLocation()">Selesaikan posisi</button></div></div>'+
  '<div class="card"><b>Aturan hitung Scanner</b><ul class="mu"><li>Barang sama pada posisi yang sama disimpan satu catatan; scan ulang membuka jumlah tersimpan.</li><li>Barang sama di beberapa lokasi dicatat per lokasi dan dijumlahkan ke hasil SO.</li><li>Service/Retur tetap termasuk jumlah fisik. Jika di luar gudang, tandai lokasinya.</li><li>Barang rusak/tidak lengkap tetap dihitung; kondisi dicatat terpisah.</li><li>Barang tambahan tidak mengubah katalog atau Snapshot.</li><li>Progres tersimpan dan dapat dilanjutkan tanpa mengulang posisi yang selesai.</li></ul></div>';
}
