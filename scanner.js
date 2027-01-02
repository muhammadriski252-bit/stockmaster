let scannerSearchTimer=0;
function queueScannerSearch(input){
 scannerUI.q=input.value;
 clearTimeout(scannerSearchTimer);
 const start=input.selectionStart,end=input.selectionEnd;
 scannerSearchTimer=setTimeout(()=>{
  scannerRerender();
  const el=document.getElementById("sc_q");
  if(el){el.focus({preventScroll:true});try{el.setSelectionRange(start,end)}catch(e){}}
 },180);
}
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
  const rows=[["No SO","Lokasi","SKU/Kode","Nama Barang","Qty Fisik","Service/Retur","Di luar gudang","Kondisi","Status","Catatan","Petugas"]];
  (S.scans||[]).filter(r=>r.soId===so.id).forEach(r=>(r.entries||[]).forEach(e=>{
    if(e.deletedAt)return;
    rows.push([so.no||"",r.locationCode||"",e.sku||e.code||"",e.name||"",e.quantity??"",
      e.serviceQty||0,e.outsideWarehouse?"Ya":"Tidak",e.condition||"",e.status||"",e.note||"",e.by||""]);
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
function loadZX(){
 if(window.ZXing?.BrowserMultiFormatReader)return Promise.resolve(window.ZXing);
 if(window.__stockmasterZXPromise)return window.__stockmasterZXPromise;
 window.__stockmasterZXPromise=new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  script.src="https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
  script.async=true;
  script.onload=()=>window.ZXing?.BrowserMultiFormatReader?resolve(window.ZXing):reject(new Error("Library barcode tidak tersedia"));
  script.onerror=()=>reject(new Error("Library barcode gagal dimuat"));
  document.head.appendChild(script);
 });
 return window.__stockmasterZXPromise;
}
async function scannerStartCamera(mode){
 if(scannerCameraState)return;
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)
  return toast("Kamera perlu HTTPS dan izin kamera browser. Buka link aplikasi melalui Chrome.");
 const box=document.createElement("div");box.id="scanner-camera";
 box.style.cssText="position:fixed;inset:0;z-index:100000;background:#07101f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;overscroll-behavior:contain";
 box.innerHTML='<video playsinline autoplay muted disablepictureinpicture style="width:min(100%,720px);max-height:72vh;object-fit:contain;border-radius:16px;background:#000"></video><p style="color:#fff;margin:0;text-align:center">Arahkan kamera ke label '+(mode==="location"?"lokasi":"barcode barang")+'.</p><button type="button" style="width:min(100%,360px);padding:13px;border:0;border-radius:12px;background:#1769c2;color:#fff;font-weight:700" onclick="scannerStopCamera()">Tutup kamera</button>';
 document.body.appendChild(box);
 const state=scannerCameraState={box,stop:false,mode,stream:null,controls:null,raf:0,detectorBusy:false,locked:false};
 const video=box.querySelector("video");
 try{
  state.stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}}});
  if(state.stop){state.stream.getTracks().forEach(t=>t.stop());return;}
  video.srcObject=state.stream;
  await video.play();
  const handle=value=>{
   if(!value||state.stop||state.locked)return;
   state.locked=true;
   scannerStopCamera();
   scannerHandleCode(mode,value);
  };
  if("BarcodeDetector" in window){
   let detector=null;
   try{
    const supported=await BarcodeDetector.getSupportedFormats();
    const wanted=["qr_code","ean_13","ean_8","code_128","code_39","upc_a","upc_e","itf","codabar","data_matrix"];
    const formats=wanted.filter(x=>supported.includes(x));
    detector=new BarcodeDetector(formats.length?{formats}:undefined);
   }catch(e){}
   if(detector){
    let last=0;
    const tick=async now=>{
     if(state.stop)return;
     if(!state.detectorBusy&&now-last>260&&video.readyState>=2){
      last=now;state.detectorBusy=true;
      try{const hits=await detector.detect(video);if(hits.length)handle(hits[0].rawValue)}catch(e){}
      finally{state.detectorBusy=false;}
     }
     if(!state.stop)state.raf=requestAnimationFrame(tick);
    };
    state.raf=requestAnimationFrame(tick);
    return;
   }
  }
  const z=await loadZX();
  if(state.stop)return;
  const reader=new z.BrowserMultiFormatReader();
  state.controls=await reader.decodeFromVideoDevice(undefined,video,(result,error)=>{
   if(result)handle(result.getText());
  });
  if(state.stop)state.controls?.stop?.();
 }catch(e){
  scannerStopCamera();
  const reason=e?.name==="NotAllowedError"?"Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan Chrome.":
   e?.name==="NotFoundError"?"Kamera tidak ditemukan pada perangkat.":
   e?.name==="NotReadableError"?"Kamera sedang dipakai aplikasi lain. Tutup aplikasi kamera lain lalu coba lagi.":
   e?.message||"akses kamera gagal";
  toast("Kamera tidak dapat dibuka: "+reason);
 }
}

function scannerStopCamera(){
 const s=scannerCameraState;if(!s)return;
 s.stop=true;
 try{if(s.raf)cancelAnimationFrame(s.raf)}catch(e){}
 try{s.controls?.stop?.()}catch(e){}
 try{s.stream?.getTracks().forEach(t=>t.stop())}catch(e){}
 try{const v=s.box?.querySelector("video");if(v){v.pause();v.srcObject=null}}catch(e){}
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
/* Bagian Scanner yang jarang dipakai dilipat memakai lipatan yang sama dengan rincian SO. */
const scLipat=(k,judul,isi,buka)=>typeof lipat==="function"?lipat("sc_"+k,judul,isi,buka):isi;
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
  return '<div class="card"><div class="row" style="justify-content:space-between"><div><b>Sesi Stock Opname</b><div class="mu" style="font-size:12px">Progres dapat dilanjutkan kapan saja selama sesi belum disahkan.</div></div><span class="tg ok">'+esc(so.no||"Sesi aktif")+'</span></div><div class="row"><select style="flex:1" onchange="scannerSetSession(this.value)">'+sessions.map(s=>'<option value="'+esc(s.id)+'"'+(s.id===so.id?" selected":"")+'>'+esc(s.no||s.sup||"Sesi SO")+' · '+esc(s.sup||"Semua supplier")+'</option>').join("")+'</select><button class="g" onclick="go(\'Stock Opname\');ui.so=S.sos.findIndex(x=>x.id===\''+esc(so.id)+'\');render()">Buka rincian SO</button></div><div class="row"><select style="flex:1" onchange="scannerSetLocation(this.value)">'+locs.map(l=>'<option value="'+esc(l.id)+'"'+(l.id===loc.id?" selected":"")+'>'+esc(l.kode||"")+' · '+esc(l.nama||"")+'</option>').join("")+'</select><button onclick="scannerStartCamera(\'location\')">Scan lokasi</button><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">Foto barcode lokasi<input type="file" accept="image/*" hidden onchange="scannerReadBarcodeFile(this,\'location\')"></label></div><div class="row" style="margin-top:4px"><span class="tg">'+esc(loc.kode||"")+'</span><span class="mu">'+esc(loc.nama||"")+'</span><span class="mu">Barcode: '+esc(loc.barcode||loc.kode||"belum diisi")+'</span></div></div>'+
  scLipat('peta','Peta progres lokasi · '+locs.filter(l=>scannerRecord(so,l,false)?.status==="Selesai diperiksa").length+'/'+locs.length+' selesai','<div class="card"><div class="row" style="justify-content:space-between"><b>Peta progres lokasi</b><span class="tg">'+locs.filter(l=>scannerRecord(so,l,false)?.status==="Selesai diperiksa").length+'/'+locs.length+' posisi selesai</span></div><div class="row" style="flex-wrap:wrap">'+locProgress+'</div></div>')+
  scLipat('angka','Angka posisi '+esc(loc.kode||'')+' · '+summary.done+' barang, '+summary.qty.toLocaleString('id-ID')+' unit','<div class="dash-stats" style="margin-bottom:14px"><div class="tile"><span>Barang dicatat</span><b>'+summary.done+'</b><small>Posisi '+esc(loc.kode)+'</small></div><div class="tile"><span>Total fisik</span><b>'+summary.qty.toLocaleString("id-ID")+'</b><small>Unit pada posisi ini</small></div><div class="tile"><span>Service / Retur</span><b>'+summary.service.toLocaleString("id-ID")+'</b><small>Termasuk dalam fisik</small></div><div class="tile"><span>Perlu perhatian</span><b>'+(summary.issue+summary.zero+summary.unknown+summary.partial)+'</b><small>Rusak, nol, belum tuntas</small></div></div>')+
  '<div class="card"><div class="row" style="justify-content:space-between"><div><b>Identifikasi barang</b><div class="mu" style="font-size:12px">Barcode, OCR sebagai petunjuk, kandidat foto katalog, atau pencarian manual.</div></div><span class="tg">LOKASI '+esc(loc.kode||"")+'</span></div><div class="row"><input id="sc_q" style="flex:1" placeholder="Cari nama, SKU, barcode, merek..." value="'+esc(scannerUI.q)+'" oninput="queueScannerSearch(this)"><button onclick="scannerStartCamera(\'item\')">Scan barcode</button><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">Foto barcode<input type="file" accept="image/*" hidden onchange="scannerReadBarcodeFile(this,\'item\')"></label><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">OCR label<input type="file" accept="image/*" hidden onchange="scannerReadOCR(this)"></label></div>'+
  (q?'<div style="margin-top:8px"><b class="mu">Kandidat yang cocok</b>'+(candidateHtml||'<p class="mu">Tidak ada kandidat katalog yang cocok.</p>')+'</div>':"")+
  scLipat('temuan','Barang tidak ada di katalog','<div class="row" style="margin-top:8px"><input id="sc_new_code" placeholder="Kode / barcode temuan (opsional)" value="'+esc(scannerUI.code)+'"><input id="sc_new_name" placeholder="Nama barang temuan tambahan" value="'+esc(scannerUI.name)+'"><button class="g" onclick="scannerMarkAdditional()">Pilih temuan tambahan</button></div>',scannerUI.code||scannerUI.name)+'</div>'+
  '<div class="card"><div class="row" style="justify-content:space-between"><b>Input jumlah fisik</b><span class="tg">'+(old?"Data tersimpan · dapat diperbarui":"Barang belum dicatat pada posisi ini")+'</span></div>'+
  '<div class="mu" style="font-size:12px;margin-bottom:8px">'+(selectedItem?esc(selectedItem.nama):old?esc(old.name):"Pilih barang dari kandidat atau isi nama temuan tambahan.")+'</div>'+
  '<div class="row"><label style="flex:1">Jumlah fisik total<input id="sc_qty" type="number" min="0" step="1" value="'+esc(qty)+'" placeholder="0" style="width:100%;font-size:22px"></label><label style="flex:1">Di antaranya Service/Retur<input id="sc_service" type="number" min="0" step="1" value="'+esc(service)+'" style="width:100%"></label></div>'+
  '<div class="row"><label style="flex:1">Kondisi barang<select id="sc_condition" style="width:100%">'+["Normal","Kemasan rusak","Barang rusak","Tidak lengkap","Perlu pemeriksaan lebih lanjut"].map(x=>'<option'+(x===condition?" selected":"")+'>'+x+'</option>').join("")+'</select></label><label class="g" style="display:flex;align-items:center;gap:8px"><input id="sc_outside" type="checkbox" '+(old?.outsideWarehouse?"checked":"")+' style="width:auto"> Service/Retur di luar gudang</label></div>'+
  '<label>Catatan / bukti pengecualian<textarea id="sc_note" rows="2" style="width:100%;margin-top:5px">'+esc(old?.note||"")+'</textarea></label>'+
  '<label class="g" style="display:flex;align-items:center;gap:8px;margin-top:8px"><input id="sc_partial" type="checkbox" '+(old?.partial?"checked":"")+' style="width:auto"> Jumlah belum tuntas dihitung (posisi belum boleh selesai)</label>'+
  '<div class="row" style="margin-top:10px"><button onclick="scannerSaveEntry()">Simpan hitungan lokasi</button><button class="g" onclick="scannerNotFound()">Tandai tidak ditemukan (fisik 0)</button><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">Tambah foto bukti<input type="file" accept="image/*" capture="environment" hidden onchange="scannerAttachPhoto(this)"></label><select id="sc_photo_type" aria-label="Jenis foto"><option>Identifikasi</option><option>Dokumentasi lokasi</option><option>Bukti kondisi</option></select></div>'+
  '<p class="mu" style="font-size:11px;margin:8px 0 0">Foto diperiksa kualitasnya. Foto yang kurang baik tetap dapat disimpan untuk pemeriksaan manual. Foto identifikasi, dokumentasi lokasi, dan bukti kondisi dibedakan.</p></div>'+
  '<div class="card"><div class="row" style="justify-content:space-between"><b>Ringkasan barang pada posisi '+esc(loc.kode||"")+'</b><span class="tg">'+entries.length+' catatan</span></div>'+
  scLipat('dok','Foto posisi '+esc(loc.kode||'')+' · '+locationPhotos.length,'<div class="card"><div class="row" style="justify-content:space-between"><b>Dokumentasi posisi '+esc(loc.kode||"")+'</b><span class="tg">'+locationPhotos.length+' foto</span></div><div class="row"><label class="g" style="padding:10px 14px;border-radius:10px;cursor:pointer">Ambil foto lokasi<input type="file" accept="image/*" capture="environment" hidden onchange="document.getElementById(\'sc_photo_type\').value=\'Dokumentasi lokasi\';scannerAttachPhoto(this)"></label>'+locationPhotos.map(p=>'<img data-k="th:'+esc(p.id)+'" alt="Dokumentasi lokasi" style="width:64px;height:64px;object-fit:cover;border-radius:8px">').join("")+'</div></div>')+
  (entries.length?table(["Barang","Fisik","Kondisi","Status","Foto","Aksi"],entryRows):'<div class="em">Belum ada barang dicatat pada posisi ini. Mulai dengan scan barcode atau cari barang.</div>')+
  '<div class="row" style="justify-content:flex-end"><button class="g" onclick="scannerExport()">Ekspor CSV</button><button onclick="scannerFinishLocation()">Selesaikan posisi</button></div></div>'+
  scLipat('aturan','Aturan hitung Scanner','<section class="dash-hero" style="margin-bottom:14px"><div class="dash-hero-copy"><div class="dash-eyebrow">WAREHOUSE SCANNER · STOCK OPNAME</div><h2>Scanner Gudang</h2><p>Petugas memilih sesi, memindai label lokasi satu kali, lalu memeriksa barang pada posisi tersebut. Hitungan berulang pada lokasi yang sama memperbarui angka tersimpan, bukan menambah hitungan ganda.</p></div><div class="dash-hero-mark">'+ico("camera")+'</div></section>'+'<div class="card"><b>Aturan hitung Scanner</b><ul class="mu"><li>Barang sama pada posisi yang sama disimpan satu catatan; scan ulang membuka jumlah tersimpan.</li><li>Barang sama di beberapa lokasi dicatat per lokasi dan dijumlahkan ke hasil SO.</li><li>Service/Retur tetap termasuk jumlah fisik. Jika di luar gudang, tandai lokasinya.</li><li>Barang rusak/tidak lengkap tetap dihitung; kondisi dicatat terpisah.</li><li>Barang tambahan tidak mengubah katalog atau Snapshot.</li><li>Progres tersimpan dan dapat dilanjutkan tanpa mengulang posisi yang selesai.</li></ul></div>');
}

/* Scanner tambahan: daftar kerja, mode +1, batalkan, selisih, sambung kode. */
const scannerPlus={plus:false,diff:false,last:null,unknown:""};
const scannerBasePage=scannerPage,scannerBaseSave=scannerSaveEntry,scannerBaseHandle=scannerHandleCode;
function scannerNow(){
  const so=scannerActiveSO(),loc=scannerActiveLocations().find(x=>x.id===scannerUI.locationId);
  return {so,loc,rec:so&&loc?scannerRecord(so,loc,false):null};
}
function scannerBeep(){
  try{navigator.vibrate?.(80);const a=scannerPlus.audio||(scannerPlus.audio=new AudioContext()),o=a.createOscillator();o.connect(a.destination);o.frequency.value=880;o.start();o.stop(a.currentTime+0.1);}catch(e){}
}
scannerSaveEntry=function(){
  const before=scannerNow().rec,copy=before?JSON.parse(JSON.stringify(before.entries)):[];
  const stamps=new Map(copy.map(e=>[e.id,JSON.stringify(e)]));
  scannerBaseSave();
  const {so,loc,rec}=scannerNow(),e=rec&&rec.entries.find(x=>x.id===scannerUI.entryId);
  if(!e||stamps.get(e.id)===JSON.stringify(e))return false;
  scannerPlus.last={soId:so.id,locId:loc.id,id:e.id,prev:copy.find(x=>x.id===e.id)||null};
  scannerBeep();render();return true;
};
function scannerUndo(){
  const u=scannerPlus.last,so=scannerActiveSO();if(!u||!so||so.id!==u.soId)return;
  const rec=(S.scans||[]).find(r=>r.soId===u.soId&&r.locationId===u.locId),e=rec?.entries.find(x=>x.id===u.id);if(!e)return;
  if(u.prev){delete e.notFoundAt;Object.assign(e,u.prev);}else e.deletedAt=new Date().toISOString();
  e.updatedAt=rec.updatedAt=new Date().toISOString();
  scannerSyncSoLine(so,e);
  audit("scanner batalkan hitungan","scans",rec.id,{},{barang:e.name});
  scannerPlus.last=null;save("scanner_batal");scannerUI.entryId="";scannerUI.itemId="";toast("Hitungan terakhir dibatalkan.");render();
}
scannerHandleCode=function(mode,code){
  const v=String(code||"").trim();
  const item=mode==="item"&&v&&(S.items||[]).find(x=>!x.del&&[...itemBarcodes(x),x.sku,x.kode].some(c=>skey(c)===skey(v)));
  if(mode==="item"&&v)scannerPlus.unknown=item?"":v;
  scannerBaseHandle(mode,code);
  if(!item||!scannerPlus.plus||scannerUI.itemId!==item.id)return;
  const el=document.getElementById("sc_qty");if(!el)return;
  el.value=(Number(el.value)||0)+1;scannerSaveEntry();
};
function scannerLinkCode(){
  const code=scannerPlus.unknown,it=(S.items||[]).find(x=>x.id===scannerUI.itemId&&!x.del);
  if(pendamping()||!code||!it||!confirm("Sambung kode "+code+" ke "+it.nama+"?"))return;
  it.barcodes=[...new Set([...(it.barcodes||[]),code])];
  (scannerActiveSO()?.scanReviewQueue||[]).forEach(q=>{if(skey(q.code)===skey(code))q.status="Identitas ditemukan";});
  audit("sambung barcode","items",it.id,{},{barcode:code});
  scannerPlus.unknown="";scannerUI.q="";save("scanner_barcode");toast("Kode tersambung.");render();
}
scannerPage=function(){
  const html=scannerBasePage(),{so,loc,rec}=scannerNow();
  if(!so||!loc)return html;
  const lines=(so.lines||[]).filter(l=>!l.batal&&l.itemId),counted=new Set();
  (S.scans||[]).filter(r=>r.soId===so.id).forEach(r=>(r.entries||[]).forEach(e=>{if(!e.deletedAt&&e.itemId)counted.add(e.itemId);}));
  const todo=lines.filter(l=>!counted.has(l.itemId)),again=lines.filter(l=>l.recount||(typeof stat==="function"&&stat(l)[0]==="Perlu Recount"));
  const list=(title,rows)=>'<details style="margin-top:8px"><summary><b>'+title+' ('+rows.length+')</b></summary><div style="max-height:220px;overflow:auto">'+rows.slice(0,200).map(l=>'<button class="g" style="display:block;width:100%;text-align:left;margin:3px 0" onclick="scannerPickItem(\''+esc(l.itemId)+'\')">'+esc(l.nama||l.sku||l.kode)+'</button>').join("")+'</div></details>';
  const locs=scannerActiveLocations(),done=locs.filter(l=>scannerRecord(so,l,false)?.status==="Selesai diperiksa").length;
  const it=(S.items||[]).find(x=>x.id===scannerUI.itemId),line=it&&(so.lines||[]).find(l=>l.itemId===it.id);
  let info="";
  if(it&&(!line||line.luar))info+='<p class="tg wa">Barang ini tidak ada di daftar Snapshot sesi ini</p>';
  if(scannerPlus.diff&&!pendamping()&&line&&typeof phys==="function"&&phys(line)!==null){const d=Number(phys(line))-(Number(line.sys)||0);info+='<p class="tg '+(d?"wa":"ok")+'">Selisih total: '+(d>0?"+":"")+d+'</p>';}
  if(it&&scannerPlus.unknown&&!pendamping())info+='<button onclick="scannerLinkCode()">Sambung kode '+esc(scannerPlus.unknown)+' ke '+esc(it.nama)+'</button>';
  const check=(key,label)=>'<label class="row" style="margin:0"><input type="checkbox" style="width:auto" '+(scannerPlus[key]?"checked":"")+' onchange="scannerPlus.'+key+'=this.checked;scannerRerender()"> '+label+'</label>';
  return '<div class="card"><div class="row">'+check("plus","Mode +1 tiap scan")+(pendamping()?"":check("diff","Lihat selisih"))+(scannerPlus.last?'<button class="g" onclick="scannerUndo()">Batalkan hitungan terakhir</button>':"")+'<span class="tg">Rak selesai '+Math.round(done/(locs.length||1)*100)+'%</span></div>'+
    '<input placeholder="Alat scanner: tembak barcode di sini lalu Enter" style="width:100%;margin-top:8px" id="sc_gun" onkeydown="if(event.key===\'Enter\'){scannerHandleCode(\'item\',this.value);document.getElementById(\'sc_gun\')?.focus()}">'+
    info+list("Belum di-scan",todo)+list("Perlu hitung ulang",again)+'</div>'+html;
};

/* Scanner lanjutan: petugas, catatan rusak, foto katalog, label QR, dus, seri/IMEI, barang mahal, arsip. */
const scannerEntries=so=>(S.scans||[]).filter(r=>r.soId===so.id).flatMap(r=>(r.entries||[]).filter(e=>!e.deletedAt).map(e=>({r,e})));
const scannerDamaged=e=>(e.condition==="Barang rusak"||e.condition==="Tidak lengkap")&&e.quantity>0;
function scannerWho(v){try{if(v!==undefined)localStorage.setItem("sm-petugas",v);return localStorage.getItem("sm-petugas")||""}catch(e){return ""}}
function scannerDamageNote(id){
  const so=scannerActiveSO(),x=so&&scannerEntries(so).find(x=>x.e.id===id),nid="scanrusak_"+id;
  if(!x||pendamping()||S.notes.some(n=>n.id===nid))return;
  const e=x.e,n=Number(prompt("Berapa unit "+e.name+" yang rusak / tidak lengkap?",Math.min(e.quantity,Number(/^(\d+) unit/.exec(e.note||"")?.[1])||e.quantity)));
  if(!Number.isInteger(n)||n<1||n>e.quantity)return;
  const at=new Date().toISOString();
  S.notes.push({id:nid,batchId:"SO:"+so.id,at,jenis:"Barang rusak",itemId:e.itemId,nama:e.name,sku:e.sku||"",supplier:e.supplierName||"",tanggal:at.slice(0,10),jumlah:n,alasan:e.condition+(e.note?": "+e.note:""),ref:so.no||"",sourceSOId:so.id,status:"Baru",riwayat:[{at,status:"Baru",ket:"Dari Scanner rak "+(x.r.locationCode||"")}]});
  audit("tambah","notes",nid,{},{barang:e.name,jumlah:n});save("scanner_rusak");toast("Masuk Penanganan Barang.");render();
}
const scannerSaveCore=scannerSaveEntry;
scannerSaveEntry=function(){
  if(!scannerSaveCore())return false;
  const so=scannerActiveSO(),x=scannerEntries(so).find(x=>x.e.id===scannerUI.entryId);
  if(x){x.e.by=scannerWho();save();if(scannerDamaged(x.e))scannerDamageNote(x.e.id);}
  return true;
};
async function scannerToCatalog(pid){
  const p=S.photos.find(x=>x.id===pid),itemId=scannerUI.itemId;
  if(pendamping()||!p||!itemId||!confirm("Setujui foto ini jadi foto katalog?"))return;
  const id=uid(),full=await getK("ph:"+pid),thumb=await getK("th:"+pid);
  if(!full||!thumb||!(await put("ph:"+id,full)&&await put("th:"+id,thumb)))return toast("File foto tidak tersedia.");
  S.photos.push({id,item:itemId,type:"Identifikasi",at:new Date().toISOString(),quality:p.quality,fromScan:pid});
  audit("foto scanner ke katalog","items",itemId,{},{photoId:id});save("scanner_katalog");toast("Foto masuk katalog.");render();
}
async function scannerPrintQR(list){
  const locations=list||scannerActiveLocations().filter(x=>x.id!=="loc_auto_belum_ada_rak");
  if(!locations.length)return toast("Belum ada lokasi aktif untuk dibuatkan label.");
  const w=window.open("","_blank");
  if(!w)return toast("Izinkan pop-up untuk mencetak label QR rak.");
  try{
    if(typeof qrcode!=="function")throw new Error("Generator QR bawaan belum tersedia.");
    const cards=locations.map(l=>{
      const value=String(l.barcode||l.kode||"").trim();
      if(!value)return "";
      const qr=qrcode(0,"M");qr.addData(value);qr.make();
      return '<div style="display:inline-block;border:1px solid #000;margin:6px;padding:10px;text-align:center;break-inside:avoid;width:190px">'+
        '<div style="width:160px;height:160px;margin:auto">'+qr.createSvgTag({scalable:true,margin:4})+'</div>'+
        '<br><b>'+esc(l.kode||"")+'</b><br>'+esc(l.nama||"")+'</div>';
    }).join("");
    if(!cards)throw new Error("Tidak ada kode lokasi yang bisa dicetak.");
    w.document.open();
    w.document.write('<!doctype html><html lang="id"><meta charset="utf-8"><title>Label Rak</title><body style="font-family:system-ui,sans-serif;padding:16px">'+cards+'</body></html>');
    w.document.close();w.focus();
    setTimeout(()=>{try{w.print();}catch(e){}},250);
  }catch(e){
    try{w.close();}catch(_){}
    toast("Label QR gagal dibuat: "+(e?.message||"coba muat ulang aplikasi."));
  }
}
function scannerAssign(name){
  const so=scannerActiveSO();if(!so||pendamping())return;
  (so.rackAssign||(so.rackAssign={}))[scannerUI.locationId]=name.trim();save("scanner_tugas");render();
}
function scannerAddUnit(){
  const it=S.items.find(x=>x.id===scannerUI.itemId),c=it?.unitConversions?.[document.getElementById("sc_unit").value],n=Number(document.getElementById("sc_unit_n").value),q=document.getElementById("sc_qty");
  if(!c||!(n>0))return toast("Isi jumlah kemasan.");
  q.value=(Number(q.value)||0)+n*Number(c.factor);toast("Ditambahkan. Tekan Simpan hitungan.");
}
function scannerAddSerial(v){
  const so=scannerActiveSO(),line=so?.lines.find(l=>l.itemId===scannerUI.itemId),s=String(v||"").trim();
  if(!s)return;if(!line)return toast("Simpan hitungan barang dulu.");
  const same=x=>String(x).toUpperCase()===s.toUpperCase();
  if(S.sos.some(o=>!o.del&&(o.lines||[]).some(l=>(l.serialNumbers||[]).some(same))))return alert("Nomor seri / IMEI "+s+" sudah tercatat.");
  line.serialNumbers=[...(line.serialNumbers||[]),s];audit("tambah nomor seri","sos",so.id,{},{serial:s,barang:line.nama});save("scanner_seri");render();
}
function scannerCheckValue(state){
  const so=scannerActiveSO(),line=so?.lines.find(l=>l.itemId===scannerUI.itemId);
  if(!line)return toast("Simpan hitungan barang dulu.");
  line.highValueInspection={status:state,note:document.getElementById("sc_note")?.value||"",checkedAt:new Date().toISOString()};
  audit("pemeriksaan barang bernilai tinggi","sos",so.id,{},line.highValueInspection);save("scanner_nilai");scannerRerender();
}
const scannerFinishCore=scannerFinishLocation;
scannerFinishLocation=function(){
  const {so,rec}=scannerNow();
  const miss=(rec?.entries||[]).find(e=>!e.deletedAt&&S.items.find(i=>i.id===e.itemId)?.highValue&&!so.lines.find(l=>l.itemId===e.itemId)?.highValueInspection);
  if(miss)return alert("Isi dulu checklist barang mahal: "+miss.name);
  scannerFinishCore();
};
const scannerPageCore=scannerPage;
scannerPage=function(){
  const html=scannerPageCore(),{so,loc,rec}=scannerNow();if(!so||!loc)return html;
  const it=S.items.find(x=>x.id===scannerUI.itemId),line=it&&so.lines.find(l=>l.itemId===it.id),admin=!pendamping(),all=scannerEntries(so);
  const by={};all.forEach(x=>{const k=x.e.by||"Tanpa nama";by[k]=(by[k]||0)+1;});
  let h='<div class="card">'+scLipat("petugas","Petugas: "+esc(scannerWho()||"belum diisi")+" · label QR rak",'<div class="row"><input placeholder="Nama petugas" value="'+esc(scannerWho())+'" onchange="scannerWho(this.value)">'+
    (admin?'<input placeholder="Petugas rak '+esc(loc.kode)+'" value="'+esc(so.rackAssign?.[loc.id]||"")+'" onchange="scannerAssign(this.value)">':'<span class="tg">Tugas rak: '+esc(so.rackAssign?.[loc.id]||"-")+'</span>')+
    '<button class="g" onclick="scannerPrintQR()">Cetak label QR rak</button></div><p class="mu">Catatan per petugas: '+(Object.entries(by).map(([k,n])=>esc(k)+" "+n).join(" · ")||"belum ada")+'</p>');
  if(it?.unitConversions?.length)h+='<div class="row"><input id="sc_unit_n" type="number" min="0" placeholder="Jumlah kemasan"><select id="sc_unit">'+it.unitConversions.map((c,i)=>'<option value="'+i+'">'+esc(c.unit)+' (isi '+esc(c.factor)+')</option>').join("")+'</select><button class="g" onclick="scannerAddUnit()">Tambah ke jumlah</button></div>';
  if(it)h+='<input placeholder="Scan nomor seri / IMEI lalu Enter" style="width:100%" onkeydown="if(event.key===\'Enter\')scannerAddSerial(this.value)"><p class="mu">'+esc((line?.serialNumbers||[]).join(", "))+'</p>';
  if(it?.highValue)h+='<div class="row"><b>Barang mahal: '+esc(line?.highValueInspection?.status||"belum dicek")+'</b><button class="g" onclick="scannerCheckValue(\'Lengkap\')">Lengkap</button><button class="g" onclick="scannerCheckValue(\'Perlu tindak lanjut\')">Perlu tindak lanjut</button></div>';
  if(it&&admin)h+=(rec?.entries||[]).filter(e=>e.itemId===it.id&&!e.deletedAt).flatMap(e=>S.photos.filter(p=>p.item==="scan:"+e.id&&!p.del)).map(p=>'<button class="g" onclick="scannerToCatalog(\''+esc(p.id)+'\')"><img data-k="th:'+esc(p.id)+'" alt="Foto scan" style="width:40px;height:40px;object-fit:cover"> Jadikan foto katalog</button>').join("");
  if(admin)h+=all.filter(x=>scannerDamaged(x.e)&&!S.notes.some(n=>n.id==="scanrusak_"+x.e.id)).map(x=>'<button class="g" onclick="scannerDamageNote(\''+esc(x.e.id)+'\')">Catat rusak: '+esc(x.e.name)+'</button>').join("");
  return h+'</div>'+html;
};
if(typeof arcDetail==="function"){
  const scannerArcCore=arcDetail;
  arcDetail=function(i){
    const html=scannerArcCore(i),so=S.sos[i],all=so?scannerEntries(so):[];if(!all.length)return html;
    return html+'<div class="card"><b>Hitungan Scanner per rak</b>'+table(["Rak","Barang","Fisik","Petugas","Kondisi","Foto"],all.sort((a,b)=>String(a.r.locationCode).localeCompare(String(b.r.locationCode),"id",{numeric:true})).map(({r,e})=>'<tr><td>'+esc(r.locationCode||"")+'</td><td>'+esc(e.name)+'</td><td>'+Number(e.quantity)+'</td><td>'+esc(e.by||"-")+'</td><td>'+esc(e.condition||"")+'</td><td>'+S.photos.filter(p=>p.item==="scan:"+e.id&&!p.del).map(p=>'<img data-k="th:'+esc(p.id)+'" alt="Foto" style="width:34px;height:34px;object-fit:cover">').join("")+'</td></tr>').join(""))+'</div>';
  };
}


/* Mode Scanner HP petugas tanpa akun: kode dibuat dan dicabut oleh Admin. */
async function scannerAdminAccessCall(payload){
  let accessToken="";
  try{
    if(typeof window.stockmasterScannerAccessToken!=="function")
      throw new Error("Penghubung sesi Scanner belum dimuat. Muat ulang aplikasi.");
    accessToken=await window.stockmasterScannerAccessToken();
  }catch(e){
    throw new Error("Sesi Admin gagal dibaca/diperbarui: "+(e?.message||"periksa koneksi lalu coba lagi."));
  }
  if(!accessToken)throw new Error("Sesi Admin tidak ditemukan di sesi aktif maupun penyimpanan akun aplikasi. Pastikan akun Admin sudah masuk, lalu coba lagi.");
  const res=await fetch("https://copeqjhyjlgemsjozkft.supabase.co/functions/v1/scanner-access",{
    method:"POST",headers:{"Content-Type":"application/json","apikey":"sb_publishable_3yb3sXltFGHLjBnkWbbsYA_sAVoX_LR","Authorization":"Bearer "+accessToken},
    body:JSON.stringify(payload)
  });
  const data=await res.json().catch(()=>({}));
  if(!res.ok||!data.ok)throw new Error(data.message||"Permintaan Scanner gagal.");
  return data;
}
/* link-so:mulai */
/* Kode SO hanya untuk dibaca orang; akses tetap ditentukan oleh code. */
function scannerTautan(so,code){const u=new URL("scanner-phone.html",location.href);if(so.no)u.searchParams.set("so",so.no);u.searchParams.set("code",code);return u.href}
function scannerPesan(so,url,sampai,teliti=[]){return ["Stock Opname "+(so.no||""),so.sup||"",(so.lines||[]).filter(l=>!l.batal).length.toLocaleString("id-ID")+" barang",sampai?"Berlaku sampai "+sampai:"",teliti.length?"Hitung lebih teliti:\n"+teliti.slice(0,10).map(x=>"- "+x).join("\n")+(teliti.length>10?"\ndan "+(teliti.length-10)+" barang lain":""):"",url].map(x=>x.trim()).filter(Boolean).join("\n")}
/* link-so:selesai */
async function scannerAdminCreateCode(soId){
  const so=soId?live("sos").find(x=>x.id===soId&&!x.done&&!x.del):scannerActiveSO();
  if(!so)return alert("Pilih sesi Stock Opname aktif.");
  try{
    const d=await scannerAdminAccessCall({action:"create",soId:so.id});
    if(d.existingActive){
      const expiry=d.expiresAt?new Date(d.expiresAt).toLocaleString("id-ID"):"belum diketahui";
      const box=document.getElementById("scanner-so-share-result");
      if(box){
        box.hidden=false;
        box.innerHTML='<div class="notice" style="padding:12px;border-radius:10px;border:1px solid var(--edge)"><b>Kode Scanner untuk sesi ini masih aktif</b><p class="mu" style="font-size:12px;margin:6px 0 0">Berlaku sampai '+esc(expiry)+'. Kode aktif tidak dibuat ulang dan riwayat tidak dibuka otomatis. Gunakan tautan yang sebelumnya sudah dibagikan kepada petugas.</p></div>';
        box.scrollIntoView({behavior:"smooth",block:"nearest"});
      }else{
        alert("Sesi "+(so.no||so.id)+" masih memiliki kode Scanner yang aktif sampai "+expiry+". Kode lama tetap dipertahankan. Riwayat kode tidak dibuka otomatis.");
      }
      return;
    }
    const url={href:scannerTautan(so,d.code)},sampai=new Date(d.expiresAt).toLocaleString("id-ID");
    const box=document.getElementById("scanner-so-share-result");
    if(box){
      box.hidden=false;
      box.innerHTML='<b>Link Scanner '+esc(so.no||so.id)+' siap dibagikan</b><p class="mu" style="font-size:12px">'+esc(so.sup||"")+' · Berlaku sampai '+esc(sampai)+'.</p><input id="scanner-so-share-url" readonly value="'+esc(url.href)+'" style="width:100%;margin:6px 0"><div class="row"><button type="button" onclick="scannerCopySOShareLink()">Salin Tautan</button><a class="g" style="display:inline-flex;align-items:center;padding:9px 14px;border-radius:10px" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(scannerPesan(so,url.href,sampai,rsNamaTeliti(so)))+'">Kirim WhatsApp</a><a class="g" style="display:inline-flex;align-items:center;padding:9px 14px;border-radius:10px" target="_blank" rel="noopener" href="'+esc(url.href)+'">Buka Scanner</a></div>';
    }else alert("Tautan Scanner: "+url.href);
    // Jangan buka modal riwayat otomatis; biarkan tautan tetap terlihat untuk disalin/dibagikan.
  }catch(e){alert(e.message);}
}
async function scannerCopySOShareLink(){
  const input=document.getElementById("scanner-so-share-url");if(!input)return;
  try{await navigator.clipboard.writeText(input.value);toast("Tautan Scanner berhasil disalin.");}
  catch(e){input.focus();input.select();document.execCommand("copy");toast("Tautan Scanner disalin.");}
}
function scannerAdminCreateCodeFromSO(button){scannerAdminCreateCode(button?.getAttribute("data-so-id")||"");}
async function scannerAdminLoadSOReview(soId){
  const target=document.getElementById("scanner-so-review-results");if(!target)return;
  target.innerHTML='<p class="mu">Memuat hasil kiriman petugas...</p>';
  try{
    const d=await scannerAdminAccessCall({action:"admin_review",soId}),entries=Array.isArray(d.entries)?d.entries:[],finalized=new Set(d.finalizedAccessIds||[]);
    if(!entries.length){target.innerHTML='<p class="mu">Belum ada hasil Scanner HP yang terkirim.</p>';return;}
    const isApplied=e=>!!e.accessId&&finalized.has(e.accessId);
    const appliedCount=entries.filter(isApplied).length,editableCount=entries.length-appliedCount;
    target.innerHTML='<div class="row"><span class="tg ok">'+entries.length+' catatan diterima</span><span class="tg '+(appliedCount?'ok':'')+'">'+appliedCount+' sudah diterapkan</span><span class="tg">'+editableCount+' menunggu koreksi/penerapan</span></div><p class="mu" style="font-size:12px">Hasil yang sudah diterapkan hanya ditampilkan sebagai riwayat. Koreksi hanya tersedia untuk hasil yang belum diterapkan.</p>'+
      entries.map(e=>{
        const applied=isApplied(e);
        return '<div style="border-top:1px solid var(--edge);padding:10px 0"><div class="row" style="justify-content:space-between"><div><b>'+esc(e.name||"Barang temuan")+'</b><div class="mu" style="font-size:12px">'+esc(e.sku||e.code||"-")+' · '+esc(e.locationCode||e.locationName||"Lokasi")+' · '+esc(e.supplierName||"Supplier tidak tercatat")+'</div></div><span class="tg '+(applied?'ok':'')+'">'+(applied?'Sudah diterapkan':esc(e.status||"Dihitung"))+'</span></div>'+
        '<div class="row"><label>Fisik petugas<input type="number" value="'+Number(e.quantity||0)+'" disabled style="max-width:110px"></label>'+
        (applied?'<span class="mu" style="font-size:12px">Hasil sudah masuk ke SO Utama. Koreksi dikunci.</span>':'<label>Koreksi Admin<input type="number" min="0" step="1" id="scan-admin-qty-'+esc(e.id)+'" value="'+Number(e.quantity||0)+'" style="max-width:110px"></label><input id="scan-admin-note-'+esc(e.id)+'" placeholder="Alasan koreksi (opsional)" style="flex:1"><button type="button" class="g" data-scan-correct="'+esc(e.id)+'" data-location-id="'+esc(e.locationId||"")+'">Simpan koreksi</button>')+
        '</div><div class="mu" style="font-size:11px">Petugas: '+esc(e.by||"Tidak tercatat")+' · '+esc(e.condition||"Normal")+(e.corrections?.length?' · '+e.corrections.length+' riwayat koreksi':'')+'</div>'+
        (e.photos||[]).map(p=>'<a href="'+esc(p.previewUrl||"")+'" target="_blank" rel="noopener"><img src="'+esc(p.previewUrl||"")+'" alt="Foto bukti" style="width:58px;height:58px;object-fit:cover;border-radius:8px;margin:5px 5px 0 0"></a>').join("")+'</div>';
      }).join("");
    target.querySelectorAll("[data-scan-correct]").forEach(btn=>btn.addEventListener("click",async()=>{
      const id=btn.getAttribute("data-scan-correct"),locationId=btn.getAttribute("data-location-id"),qty=Number(document.getElementById("scan-admin-qty-"+id)?.value),note=document.getElementById("scan-admin-note-"+id)?.value||"";
      if(!Number.isSafeInteger(qty)||qty<0)return alert("Jumlah koreksi harus angka bulat 0 atau lebih.");
      if(!confirm("Simpan koreksi Admin? Jumlah asli petugas tetap tercatat di riwayat koreksi."))return;
      btn.disabled=true;try{await scannerAdminAccessCall({action:"admin_correct",soId,locationId,entryId:id,quantity:qty,note});toast("Koreksi Admin tersimpan. Stok belum berubah.");await scannerAdminLoadSOReview(soId);}catch(err){btn.disabled=false;alert(err.message||"Koreksi gagal.");}
    }));
  }catch(e){target.innerHTML='<p class="mu">'+esc(e.message||"Hasil Scanner gagal dimuat.")+'</p>';}
}
/* terapkan-proses:mulai */
/* Sekali klik: tombol terkunci dan menulis langkahnya sampai selesai, jadi tidak terlihat macet dan tidak terkirim dua kali. */
let terapJalan=false;
function terapKabar(teks){
  document.querySelectorAll("[data-terapkan]").forEach(b=>{b.disabled=!!teks;b.textContent=teks||"Terapkan ke SO Utama";b.setAttribute("aria-busy",String(!!teks));});
}
async function scannerAdminTerapkan(soId){
  if(terapJalan)return false;
  terapJalan=true;terapKabar("Memeriksa kiriman…");
  try{
    const hasil=await scannerAdminApplySOReview(soId,terapKabar);
    if(hasil){terapKabar("Memuat hasil ke aplikasi…");if(typeof sync==="function")await sync();if(typeof kerjaHP==="function")kerjaHP(true);}
    return hasil;
  }finally{terapJalan=false;terapKabar("");}
}
/* terapkan-proses:selesai */
async function scannerAdminApplySOReview(soId,kabar=()=>{}){
  try{
    const status=await scannerAdminAccessCall({action:"sync_status",soId});
    const sessions=status.sessions||[];
    if(!sessions.length)return alert("Belum ada kode Scanner untuk sesi ini.");
    const d=await scannerAdminAccessCall({action:"admin_review",soId});
    const finalized=new Set(d.finalizedAccessIds||[]);
    const ready=sessions.filter(x=>x.sync_confirmed&&Number(x.pending_count)===0&&!finalized.has(x.id));
    if(!ready.length){
      const waiting=sessions.filter(x=>!x.sync_confirmed||Number(x.pending_count)>0).length;
      return alert(waiting?"Belum ada perangkat baru yang selesai sinkronisasi. Hasil perangkat yang sudah selesai tetap aman.":"Semua hasil perangkat yang selesai sinkronisasi sudah diterapkan.");
    }
    if(!confirm("Terapkan hasil dari "+ready.length+" perangkat yang sudah selesai sinkronisasi? Perangkat yang masih mengirim data akan menyusul setelah selesai. Stok toko belum berubah sampai SO ditetapkan."))return;
    let applied=0,items=0,failed=[];
    for(const access of ready){
      kabar("Menerapkan perangkat "+(applied+failed.length+1)+" dari "+ready.length+"…");
      try{
        const result=await scannerAdminAccessCall({action:"admin_finalize",soId,accessId:access.id});
        applied++;items=Math.max(items,Number(result.itemsApplied)||0);
      }catch(err){failed.push(err.message||"Gagal menerapkan satu perangkat");}
    }
    await scannerAdminLoadSOReview(soId);
    if(failed.length)alert("Berhasil menerapkan "+applied+" perangkat. "+failed.length+" perangkat gagal dan bisa dicoba lagi.\n"+failed.join("\n"));
    else toast("Hasil "+applied+" perangkat diterapkan ke SO Utama. "+items+" barang terproses. Perangkat lain dapat menyusul setelah sinkron.");
    return applied?{applied,items,gagal:failed.length}:false;
  }catch(e){alert(e.message||"Hasil Scanner gagal diterapkan.");}
}
function scannerAdminSOCard(so){
  if(!so||so.done||so.del||pendamping())return "";
  return '<section class="card" id="scanner-so-share-card"><div class="row" style="justify-content:space-between;align-items:center"><div><b>Scanner HP · Pemeriksaan SO Utama</b><div class="mu" style="font-size:12px">Petugas mengirim hasil. Admin memeriksa dan mengoreksi di sini.</div></div><span class="tg ok">SO AKTIF</span></div><div class="row"><button type="button" data-so-id="'+esc(so.id)+'" onclick="scannerAdminCreateCodeFromSO(this)">Buat & Bagikan Link Scanner</button><button type="button" class="g" onclick="scannerAdminLoadSOReview(\''+esc(so.id)+'\')">Muat hasil petugas</button><button type="button" data-terapkan onclick="scannerAdminTerapkan(\''+esc(so.id)+'\')">Terapkan ke SO Utama</button></div><div id="scanner-so-share-result" hidden style="margin-top:12px"></div><div id="scanner-so-review-results" aria-live="polite"><p class="mu">Tekan Muat hasil petugas untuk memeriksa kiriman Scanner HP.</p></div><p class="mu" style="font-size:11px;margin-bottom:0">Hasil baru memengaruhi daftar pemeriksaan SO setelah diterapkan Admin. Stok toko baru berubah saat SO ditetapkan.</p></section>';
}

async function scannerAdminListCodes(){
  try{
    const d=await scannerAdminAccessCall({action:"list"});
    const rows=d.sessions||[];
    const html=rows.length?rows.map(x=>{
      const id=String(x.id||"");
      const expiry=x.expires_at?new Date(x.expires_at).toLocaleString("id-ID"):"-";
      const active=!!x.is_active;
      const sync=x.sync_confirmed?'Sinkronisasi dikonfirmasi':x.connected_at?'Pernah terhubung · belum konfirmasi':'Belum pernah terhubung';
      const pending=Number(x.pending_count)||0;
      const last=x.last_used_at?new Date(x.last_used_at).toLocaleString("id-ID"):"-";
      return '<tr data-code-row="'+esc(id)+'"><td>'+esc(x.so_no||x.so_id||"-")+'</td><td data-status>'+(active?'Aktif':'Dicabut')+'</td><td>'+esc(sync)+'</td><td>'+pending+'</td><td>'+esc(last)+'</td><td>'+esc(expiry)+'</td><td>'+(active?'<button type="button" data-revoke="'+esc(id)+'">Cabut</button>':'-')+'</td></tr>';
    }).join(""):'<tr><td colspan="7">Belum ada riwayat kode Scanner.</td></tr>';
    document.getElementById("scanner-code-history-overlay")?.remove();
    const overlay=document.createElement("div");
    overlay.id="scanner-code-history-overlay";
    overlay.style.cssText="position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px";
    overlay.innerHTML='<section role="dialog" aria-modal="true" aria-label="Riwayat Kode Scanner" style="background:rgba(12,21,48,.98);color:#eaf0fb;width:min(1100px,100%);max-height:90vh;overflow:auto;border:1px solid var(--edge,#ccc);border-radius:14px;padding:18px;box-shadow:0 18px 60px #0008"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2 style="margin:0">Riwayat Kode Scanner</h2><button type="button" data-close-history>Tutup</button></div><p class="mu">Status sinkronisasi berasal dari server. Kode yang pernah terhubung wajib menyelesaikan antrean dan mengonfirmasi dari HP sebelum Admin dapat mengarsipkan SO. Mencabut kode yang pernah terhubung tidak menghapus kewajiban konfirmasi.</p><div style="overflow:auto"><table class="tbl" style="width:100%;min-width:760px"><thead><tr><th>Sesi SO</th><th>Akses</th><th>Status sinkronisasi</th><th>Antrean</th><th>Terakhir aktif</th><th>Kedaluwarsa</th><th>Aksi</th></tr></thead><tbody>'+html+'</tbody></table></div></section>';
    document.body.appendChild(overlay);
    overlay.querySelector("[data-close-history]")?.addEventListener("click",()=>overlay.remove());
    overlay.addEventListener("click",e=>{if(e.target===overlay)overlay.remove();});
    overlay.querySelectorAll("[data-revoke]").forEach(btn=>btn.addEventListener("click",async()=>{
      const id=btn.getAttribute("data-revoke");
      if(!confirm("Cabut kode akses ini? HP petugas tidak bisa mengirim hitungan lagi."))return;
      btn.disabled=true;
      try{
        await scannerAdminAccessCall({action:"revoke",id});
        const row=btn.closest("tr");
        if(row){row.querySelector("[data-status]").textContent="Dicabut";btn.remove();}
        toast("Kode Scanner berhasil dicabut.");
      }catch(e){btn.disabled=false;alert(e.message||"Gagal mencabut kode.");}
    }));
  }catch(e){alert(e.message);}
}
async function scannerAdminRevoke(id){
  if(!confirm("Cabut kode akses ini? HP petugas tidak bisa mengirim hitungan lagi."))return;
  try{await scannerAdminAccessCall({action:"revoke",id});toast("Kode Scanner berhasil dicabut.");scannerAdminListCodes();}
  catch(e){alert(e.message);}
}
const scannerPhoneAdminBase=scannerPage;
scannerPage=function(){
  const html=scannerPhoneAdminBase();
  if(pendamping())return html;
  const panel='<div class="card"><div class="row" style="justify-content:space-between"><div><b>Scanner HP Petugas</b><div class="mu" style="font-size:12px">Buat kode sementara untuk petugas tanpa akun. Terhubung ke sesi SO aktif.</div></div><span class="tg ok">Admin</span></div><div class="row"><button onclick="scannerAdminCreateCode()">Aktifkan Scanner & Buat Kode</button><button class="g" onclick="scannerAdminListCodes()">Riwayat / Cabut Kode</button></div><p class="mu" style="font-size:11px">Kode berlaku 12 jam dan hanya untuk sesi SO yang dipilih. Petugas memilih supplier, kategori, barang, lokasi/sekat, lalu mengisi jumlah fisik dari HP.</p></div>';
  return panel+html;
};


/* Bukti foto Scanner HP — hanya Admin, URL ditandatangani server dan berumur pendek. */
async function scannerAdminLoadPhotos(){
  if(pendamping())return;
  const so=scannerActiveSO();
  const target=document.getElementById("scanner-admin-photo-results");
  if(!so||!target)return;
  target.textContent="Memuat foto bukti dari penyimpanan...";
  try{
    const data=await scannerAdminAccessCall({action:"photos",soId:so.id});
    const photos=Array.isArray(data.photos)?data.photos:[];
    if(!photos.length){target.innerHTML='<p class="mu">Belum ada foto bukti HP pada sesi ini.</p>';return;}
    target.innerHTML=photos.map(p=>{
      const url=esc(p.signedUrl||"");
      return '<div style="display:flex;gap:12px;align-items:flex-start;border-top:1px solid var(--edge);padding:12px 0">'+
        '<a href="'+url+'" target="_blank" rel="noopener noreferrer"><img src="'+url+'" alt="Foto bukti '+esc(p.itemName||"barang")+'" loading="lazy" style="width:112px;height:112px;object-fit:cover;border-radius:10px"></a>'+
        '<div style="min-width:0"><b>'+esc(p.itemName||"Barang")+'</b><div class="mu" style="font-size:12px">'+esc(p.sku||"Tanpa SKU")+' · '+esc(p.locationCode||p.locationName||"Lokasi")+'</div>'+
        '<div class="mu" style="font-size:12px">'+esc(p.kind||"Bukti kondisi")+' · '+esc(p.at?new Date(p.at).toLocaleString("id-ID"):"")+'</div>'+
        '<div class="mu" style="font-size:12px">Jumlah fisik: '+Number(p.quantity||0).toLocaleString("id-ID")+' · Petugas: '+esc(p.by||"Scanner HP")+'</div>'+
        '<a href="'+url+'" target="_blank" rel="noopener noreferrer">Buka foto ukuran penuh</a></div></div>';
    }).join("");
  }catch(e){target.textContent=e.message||"Foto bukti gagal dimuat. Coba lagi.";}
}
const scannerAdminPhotoPageBase=scannerPage;
scannerPage=function(){
  const html=scannerAdminPhotoPageBase();
  if(pendamping()||!scannerActiveSO())return html;
  const panel='<div class="card"><div class="row" style="justify-content:space-between"><div><b>Bukti Foto dari HP Petugas</b><div class="mu" style="font-size:12px">Foto tersimpan di bucket privat. Admin meminta tautan sementara saat dibutuhkan.</div></div><span class="tg">ADMIN</span></div><button class="g" onclick="scannerAdminLoadPhotos()">Muat foto bukti sesi ini</button><div id="scanner-admin-photo-results" aria-live="polite"><p class="mu">Tekan tombol untuk melihat foto dari semua lokasi pada sesi SO aktif.</p></div></div>';
  return html+scLipat("foto","Bukti foto dari HP petugas",panel);
};


/* Dashboard aktivitas petugas Scanner — agregasi dari catatan yang benar-benar tersimpan pada sesi aktif. */
const scannerPageWithOperatorDashboard=scannerPage;
scannerPage=function(){
 const html=scannerPageWithOperatorDashboard(),so=scannerActiveSO();
 if(!so)return html;
 const entries=scannerEntries(so).filter(x=>!x.e.deletedAt);
 const groups=new Map();
 for(const x of entries){
  const who=String(x.e.by||x.e.device||x.r.by||"Petugas tidak tercatat");
  if(!groups.has(who))groups.set(who,{who,count:0,qty:0,service:0,issues:0,last:""});
  const g=groups.get(who),at=String(x.e.updatedAt||x.e.createdAt||x.r.updatedAt||x.r.createdAt||"");
  g.count++;g.qty+=Math.max(0,Number(x.e.quantity)||0);g.service+=Math.max(0,Number(x.e.serviceQty)||0);
  if((x.e.condition&&x.e.condition!=="Normal")||x.e.status==="Tidak ditemukan"||x.e.status==="Belum Teridentifikasi")g.issues++;
  if(at>g.last)g.last=at;
 }
 const activity=[...groups.values()].sort((a,b)=>b.last.localeCompare(a.last));
 const unknown=(so.scanReviewQueue||[]).filter(x=>!["Identitas ditemukan","Selesai"].includes(x.status||""));
 const rows=activity.map(g=>'<tr><td><b>'+esc(g.who)+'</b></td><td>'+g.count+'</td><td>'+g.qty.toLocaleString("id-ID")+'</td><td>'+g.service.toLocaleString("id-ID")+'</td><td>'+g.issues+'</td><td>'+(g.last?new Date(g.last).toLocaleString("id-ID"):"-")+'</td></tr>').join("");
 const panel='<section class="card" id="scanner-operator-dashboard"><div class="row" style="justify-content:space-between"><b>Aktivitas Petugas Scanner HP</b><span class="tg">DARI CATATAN TERSIMPAN</span></div><p class="mu" style="font-size:12px">Rekap berdasarkan identitas petugas pada catatan sesi ini. Ini bukan bukti bahwa semua perangkat sudah tersinkron.</p><div class="dash-stats"><div class="tile"><span>Petugas tercatat</span><b>'+activity.length+'</b></div><div class="tile"><span>Barang dicatat</span><b>'+entries.length+'</b></div><div class="tile"><span>Total fisik</span><b>'+entries.reduce((n,x)=>n+Math.max(0,Number(x.e.quantity)||0),0).toLocaleString("id-ID")+'</b></div><div class="tile"><span>Kode belum dikenali</span><b>'+unknown.length+'</b></div></div>'+(activity.length?table(["Petugas","Catatan barang","Jumlah fisik","Service/Retur","Perlu perhatian","Aktivitas terakhir"],rows):'<p class="mu">Belum ada catatan dengan identitas petugas pada sesi ini.</p>')+(unknown.length?'<details><summary>Kode perlu identifikasi ('+unknown.length+')</summary>'+table(["Kode","Status","Waktu"],unknown.slice(0,100).map(x=>'<tr><td>'+esc(x.code||"-")+'</td><td>'+esc(x.status||"Menunggu identifikasi")+'</td><td>'+esc(x.at?new Date(x.at).toLocaleString("id-ID"):"-")+'</td></tr>').join(""))+'</details>':"")+'</section>';
 return html+scLipat("aktivitas","Aktivitas petugas · "+activity.length+" orang, "+entries.length+" catatan",panel);
};

/* Laporan petugas di HP: kondisi, servis, dan barang temuan. */
function cekMasalah(r){
  const t=r.entries.map(e=>{const q=Number(e.quantity)||0,sv=Number(e.serviceQty)||0,k=e.condition&&e.condition!=="Normal"?e.condition:sv?"Servis / retur":"";if(!k||!q)return"";const rinci=/^\d+ unit · (\d+× [^]*)$/.exec(e.note||"");if(rinci)return rinci[1];const m=/^(\d+) unit/.exec(e.note||"");return k+" "+Math.min(q,k==="Servis / retur"?sv:m?Number(m[1]):q)+" unit"}).filter(Boolean);
  if(r.entries.some(e=>e.additional))t.unshift("Barang temuan, tidak ada di daftar SO");
  return t.join(" · ");
}
/* Cek Hasil: satu baris per barang, layar penuh, untuk tab dan komputer. */
function cekHasilKelompok(entries,lines){
  const peta=new Map();
  for(const e of entries){
    const k=String(e.itemId||e.itemKey||e.name||e.id);
    let r=peta.get(k);
    if(!r){
      const l=(lines||[]).find(x=>!x.batal&&e.itemId&&String(x.itemId||x.kode)===String(e.itemId));
      r={k,nama:e.name||"Barang temuan",kode:e.sku||e.code||"",sistem:l?.sys??null,fisik:0,entries:[]};
      peta.set(k,r);
    }
    r.fisik+=Number(e.quantity)||0;r.entries.push(e);
  }
  const rows=[...peta.values()];
  rows.forEach(r=>r.selisih=r.sistem==null?null:r.fisik-Number(r.sistem));
  const urut=r=>r.selisih===0?2:r.selisih==null?1:0;
  return rows.sort((a,b)=>urut(a)-urut(b)||a.nama.localeCompare(b.nama,"id",{numeric:true}));
}
/* Semua barang SO ikut tampil: dari HP, diisi di laptop, atau belum dihitung. isi(l) = jumlah di SO Utama, null bila belum ada. */
function cekHasilSemua(rows,lines,isi){
  const hp=new Set(rows.map(r=>r.k)),L=(lines||[]).filter(l=>!l.batal),semua=rows.map(r=>{
    const l=L.find(x=>String(x.itemId||x.kode)===r.k),v=l?isi(l):null;
    return {...r,asal:"hp",utama:v==null?null:Number(v)};
  });
  for(const l of L){
    const k=String(l.itemId||l.kode);if(hp.has(k))continue;hp.add(k);
    const v=isi(l),sistem=l.sys??null,fisik=v==null?null:Number(v);
    semua.push({k,nama:l.nama||"Barang",kode:l.sku||l.kode||"",sistem,fisik,entries:[],selisih:fisik==null||sistem==null?null:fisik-Number(sistem),asal:fisik==null?"belum":"laptop",nol:!!l.auto});
  }
  const urut=r=>r.selisih?0:r.asal==="belum"?1:r.selisih==null?2:3;
  return semua.sort((a,b)=>urut(a)-urut(b)||a.nama.localeCompare(b.nama,"id",{numeric:true}));
}
/* HP yang sudah menekan Kirim Hasil tetapi belum diterapkan, termasuk yang tidak berisi hitungan. */
const cekHasilSiap=d=>{const f=new Set(d.finalizedAccessIds||[]);return(d.access||[]).filter(x=>x.sync_confirmed&&!(Number(x.pending_count)>0)&&!f.has(x.id)).length};
const CEK_ASAL={hp:"Dari HP petugas",laptop:"Diisi di laptop",belum:"Belum dihitung"};
const cekHasilUI={soId:"",rows:[],kunci:new Set(),selisih:false,asal:"",q:"",buka:""};
function cekHasilTutup(){document.getElementById("cek-hasil")?.remove();document.body.style.overflow="";}
async function cekHasil(soId){
  if(cekHasilUI.soId!==soId)Object.assign(cekHasilUI,{soId,selisih:false,asal:"",q:"",buka:""});
  cekHasilTutup();
  const o=document.createElement("div");o.id="cek-hasil";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.setAttribute("aria-label","Cek hasil Scanner");
  o.innerHTML='<header><div class="ch-atas"><b>Cek Hasil Scanner</b><span><button type="button" class="g" data-muat>Muat ulang</button> <button type="button" data-tutup>Tutup</button></span></div><div class="ch-saring"><input type="search" placeholder="Cari nama, kode, rak, petugas" aria-label="Cari barang" value="'+esc(cekHasilUI.q)+'"><select aria-label="Tampilkan barang"><option value="">Semua barang</option>'+Object.entries(CEK_ASAL).map(([k,t])=>'<option value="'+k+'"'+(cekHasilUI.asal===k?" selected":"")+'>'+t+'</option>').join("")+'<option value="masalah"'+(cekHasilUI.asal==="masalah"?" selected":"")+'>Ada masalah atau temuan</option>'+'</select><label><input type="checkbox"'+(cekHasilUI.selisih?" checked":"")+'> Selisih saja</label></div><div class="ch-jumlah" aria-live="polite"></div></header><div class="ch-isi"><p>Memuat hasil petugas…</p></div><footer hidden><span class="ch-berhasil" role="status"></span><button type="button" data-terapkan>Terapkan ke SO Utama</button></footer>';
  document.body.appendChild(o);document.body.style.overflow="hidden";
  o.querySelector("[data-tutup]").onclick=cekHasilTutup;
  o.querySelector("[data-muat]").onclick=()=>cekHasil(soId);
  o.querySelector('input[type="search"]').oninput=e=>{cekHasilUI.q=e.target.value;cekHasilGambar();};
  o.querySelector(".ch-saring select").onchange=e=>{cekHasilUI.asal=e.target.value;cekHasilGambar();};
  o.querySelector('input[type="checkbox"]').onchange=e=>{cekHasilUI.selisih=e.target.checked;cekHasilGambar();};
  o.querySelector("[data-terapkan]").onclick=async()=>{
    const h=await scannerAdminTerapkan(soId);if(!h||!document.getElementById("cek-hasil"))return;
    await cekHasil(soId);
    const t=document.querySelector("#cek-hasil .ch-berhasil"),k=t?.parentElement;if(k?.hidden){k.hidden=false;k.querySelector("[data-terapkan]").style.display="none";}if(t)t.textContent=(h.items?"✓ Berhasil. "+h.items+" barang masuk ke SO Utama.":"✓ Selesai. Tidak ada hitungan HP, jadi isian laptop yang dipakai.")+(h.gagal?" "+h.gagal+" perangkat gagal, coba lagi.":"")+" ";
  };
  o.querySelector(".ch-isi").onclick=e=>{
    const baris=e.target.closest("[data-baris]"),simpan=e.target.closest("[data-simpan]");
    if(simpan)return cekHasilKoreksi(simpan);
    if(baris){cekHasilUI.buka=cekHasilUI.buka===baris.dataset.baris?"":baris.dataset.baris;cekHasilGambar();}
  };
  try{
    const d=await scannerAdminAccessCall({action:"admin_review",soId});
    if(!o.isConnected)return;
    const so=live("sos").find(x=>x.id===soId);
    cekHasilUI.rows=cekHasilSemua(cekHasilKelompok(Array.isArray(d.entries)?d.entries:[],so?.lines),so?.lines,phys);
    cekHasilUI.kunci=new Set(d.finalizedAccessIds||[]);
    const adaHP=cekHasilUI.rows.some(r=>r.asal==="hp"),kosong=!adaHP&&cekHasilSiap(d)>0;
    o.querySelector("footer").hidden=!adaHP&&!kosong;
    if(kosong){o.querySelector(".ch-berhasil").textContent="HP petugas sudah mengirim, tetapi tidak ada barang yang dihitung di HP. ";o.querySelector("[data-terapkan]").textContent="Lanjut tanpa hasil HP";}
    cekHasilGambar();
  }catch(e){o.querySelector(".ch-isi").innerHTML='<p>'+esc(e.message||"Hasil Scanner gagal dimuat.")+'</p>';}
}
function cekHasilGambar(){
  const o=document.getElementById("cek-hasil");if(!o)return;
  const q=cekHasilUI.q.trim().toLowerCase(),semua=cekHasilUI.rows;
  const rows=semua.filter(r=>(!cekHasilUI.selisih||!!r.selisih)&&(!cekHasilUI.asal||(cekHasilUI.asal==="masalah"?!!cekMasalah(r):r.asal===cekHasilUI.asal))&&(!q||[r.nama,r.kode,...r.entries.flatMap(e=>[e.locationCode,e.by])].join(" ").toLowerCase().includes(q)));
  const n=f=>semua.filter(f).length,tanpa=n(r=>r.sistem==null);
  o.querySelector(".ch-jumlah").textContent=semua.length+" barang: "+n(r=>r.asal==="hp")+" dari HP · "+n(r=>r.asal==="laptop")+" diisi di laptop · "+n(r=>r.asal==="belum")+" belum dihitung | "+n(r=>r.selisih)+" selisih · "+n(r=>r.selisih===0)+" sesuai"+(tanpa?" · "+tanpa+" tanpa stok sistem":"")+(n(cekMasalah)?" | "+n(cekMasalah)+" ada masalah atau temuan":"");
  const angka=n=>Number(n).toLocaleString("id-ID");
  o.querySelector(".ch-isi").innerHTML=rows.length?'<div class="ch-judul"><span>Barang</span><span>Sistem</span><span>Fisik</span><span>Selisih</span></div>'+rows.map(r=>{
    const s=r.selisih,kelas=s==null?"":s<0?"kurang":s>0?"lebih":"sesuai",buka=cekHasilUI.buka===r.k;
    const rinci=buka&&r.asal!=="hp"?'<div class="ch-rinci"><div>'+(r.asal==="belum"?"Belum ada hitungan dari HP atau laptop.":r.nol?"Dianggap nol oleh Admin. Tidak ada hitungan dari HP.":"Diisi langsung di SO Utama. Tidak ada hitungan dari HP.")+' Ubah jumlahnya di halaman SO.</div></div>':buka?'<div class="ch-rinci">'+(r.utama!=null&&r.utama!==r.fisik?'<div><b>Di SO Utama sekarang: '+angka(r.utama)+'</b>, beda dengan hitungan HP.</div>':"")+r.entries.map(e=>'<div><b>'+esc(e.locationCode||e.locationName||"Lokasi")+'</b> · '+angka(e.quantity||0)+' unit · '+esc(e.condition||"Normal")+(Number(e.serviceQty)?" · "+angka(e.serviceQty)+" servis / retur":"")+' · Petugas: '+esc(e.by||"Tidak tercatat")+(e.note?'<div>Catatan: '+esc(e.note)+'</div>':"")+
      (e.photos||[]).map(p=>' <a href="'+esc(p.previewUrl||"")+'" target="_blank" rel="noopener"><img src="'+esc(p.previewUrl||"")+'" alt="Foto bukti"></a>').join("")+
      (e.accessId&&cekHasilUI.kunci.has(e.accessId)?'<div class="ch-kunci">Sudah masuk SO Utama. Koreksi dikunci.</div>':'<div class="ch-koreksi"><input type="number" min="0" step="1" inputmode="numeric" aria-label="Koreksi jumlah" value="'+Number(e.quantity||0)+'"><button type="button" data-simpan="'+esc(e.id)+'" data-lokasi="'+esc(e.locationId)+'">Simpan koreksi</button></div>')+'</div>').join("")+'</div>':"";
    return '<div class="ch-barang '+kelas+'"><button type="button" class="ch-baris" data-baris="'+esc(r.k)+'" aria-expanded="'+buka+'"><span><b>'+esc(r.nama)+'</b><small>'+esc(r.kode)+(r.entries.length>1?" · "+r.entries.length+" lokasi":"")+'</small><small class="ch-asal" data-asal="'+r.asal+'">'+CEK_ASAL[r.asal]+(r.asal==="hp"&&r.utama!=null&&r.utama!==r.fisik?" · di SO Utama "+angka(r.utama):"")+'</small>'+(cekMasalah(r)?'<small class="ch-asal" data-asal="belum">⚠ '+esc(cekMasalah(r))+'</small>':"")+'</span><span>'+(r.sistem==null?"–":angka(r.sistem))+'</span><span>'+(r.fisik==null?"–":angka(r.fisik))+'</span><span class="ch-selisih">'+(s==null?"–":(s>0?"+":"")+angka(s))+'</span></button>'+rinci+'</div>';
  }).join(""):'<p>'+(semua.length?"Tidak ada barang yang cocok.":"Belum ada barang di SO ini.")+'</p>';
}
async function cekHasilKoreksi(btn){
  const soId=cekHasilUI.soId,qty=Number(btn.parentElement.querySelector("input").value);
  if(!Number.isSafeInteger(qty)||qty<0)return alert("Jumlah koreksi harus angka bulat 0 atau lebih.");
  if(!confirm("Simpan koreksi Admin? Jumlah asli petugas tetap tercatat di riwayat koreksi."))return;
  btn.disabled=true;
  try{await scannerAdminAccessCall({action:"admin_correct",soId,locationId:btn.dataset.lokasi,entryId:btn.dataset.simpan,quantity:qty,note:""});toast("Koreksi Admin tersimpan. Stok belum berubah.");await cekHasil(soId);}
  catch(e){btn.disabled=false;alert(e.message||"Koreksi gagal.");}
}
