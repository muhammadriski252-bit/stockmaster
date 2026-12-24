/* Lokasi & Rak — lima tampilan terpadu, memakai master lokasi dan jejak posisi dari sesi SO. */
(() => {
  if (typeof locPage !== "function" || typeof render !== "function") return;
  const baseLocPage = locPage;
  const UI = window.LOKASI_RAK_UI = { tab:"scan", q:"", supplier:"", period:"", session:"", location:"" };
  const $ = id => document.getElementById(id);
  const escx = v => typeof esc === "function" ? esc(String(v ?? "")) : String(v ?? "");
  const data = () => typeof S === "object" && S ? S : {};
  const locs = () => (data().locs || []).filter(x => (x.status || "Aktif") === "Aktif");
  const suppliers = () => data().suppliers || [];
  const supName = id => suppliers().find(x => x.id === id)?.nama || (id ? "Supplier tidak ditemukan" : "Tanpa supplier");
  const dateOf = so => String(so.doneAt || so.endedAt || so.at || "").slice(0,10);
  const fmt = d => d ? new Date(d).toLocaleDateString("id-ID") : "-";
  function positionRows(){
    const out=[], d=data(), seen=new Set();
    (d.sos||[]).filter(s=>s && !s.del && !s.purged).forEach(so=>{
      (so.lines||[]).forEach(line=>{
        (line.locationCounts||[]).forEach(p=>{
          const key=[so.id,p.locationId,line.itemId||line.sku||line.kode].join("|");
          if(seen.has(key))return; seen.add(key);
          out.push({soId:so.id,soNo:so.no||so.id,at:dateOf(so),supplierId:line.supplierId||so.sup||"",supplier:supName(line.supplierId||so.sup||""),itemId:line.itemId||"",sku:line.sku||line.kode||"",name:line.nama||line.name||"",locationId:p.locationId||"",code:p.locationCode||"",location:p.locationName||"",qty:Number(p.quantity)||0,source:"Hasil SO"});
        });
      });
    });
    (d.scans||[]).forEach(rec=>{
      const so=(d.sos||[]).find(x=>x.id===rec.soId); if(!so)return;
      (rec.entries||[]).filter(e=>!e.deletedAt).forEach(e=>{
        const key=[so.id,rec.locationId,e.itemId||e.itemKey].join("|");
        if(seen.has(key))return; seen.add(key);
        out.push({soId:so.id,soNo:so.no||rec.soNo||so.id,at:dateOf(so)||String(e.updatedAt||e.createdAt||"").slice(0,10),supplierId:(so.sup||""),supplier:supName(so.sup||""),itemId:e.itemId||"",sku:e.sku||e.code||"",name:e.name||"",locationId:rec.locationId||"",code:rec.locationCode||"",location:rec.locationName||"",qty:Number(e.quantity)||0,source:"Scanner"});
      });
    });
    return out.sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  }
  function filtered(rows){
    const q=UI.q.trim().toLowerCase();
    return rows.filter(x=>(!UI.supplier||x.supplierId===UI.supplier)&&(!UI.period||x.at.startsWith(UI.period))&&(!UI.session||x.soId===UI.session)&&(!UI.location||x.locationId===UI.location)&&(!q||[x.name,x.sku,x.supplier,x.code,x.location,x.soNo].some(v=>String(v||"").toLowerCase().includes(q))));
  }
  function filterBar(rows, placeholder){
    const ss=[...new Set(rows.map(x=>x.supplierId).filter(Boolean))];
    const sessions=[...new Map(rows.map(x=>[x.soId,{id:x.soId,no:x.soNo,at:x.at}])).values()];
    const months=[...new Set(rows.map(x=>String(x.at||"").slice(0,7)).filter(x=>/^\d{4}-\d{2}$/.test(x)))].sort().reverse();
    return '<div class="row" style="gap:8px;flex-wrap:wrap"><input style="flex:1;min-width:190px" placeholder="'+placeholder+'" value="'+escx(UI.q)+'" oninput="LOKASI_RAK_UI.q=this.value;lokasiRakRefresh()"><select aria-label="Filter supplier" onchange="LOKASI_RAK_UI.supplier=this.value;lokasiRakRefresh()"><option value="">Semua supplier</option>'+ss.map(id=>'<option value="'+escx(id)+'" '+(UI.supplier===id?'selected':'')+'>'+escx(supName(id))+'</option>').join('')+'</select><select aria-label="Filter periode SO" onchange="LOKASI_RAK_UI.period=this.value;lokasiRakRefresh()"><option value="">Semua periode</option>'+months.map(m=>'<option value="'+m+'" '+(UI.period===m?'selected':'')+'>'+m+'</option>').join('')+'</select><select aria-label="Filter sesi SO" onchange="LOKASI_RAK_UI.session=this.value;lokasiRakRefresh()"><option value="">Semua sesi SO</option>'+sessions.map(s=>'<option value="'+escx(s.id)+'" '+(UI.session===s.id?'selected':'')+'>'+escx(s.no)+' · '+fmt(s.at)+'</option>').join('')+'</select><select aria-label="Filter lokasi" onchange="LOKASI_RAK_UI.location=this.value;lokasiRakRefresh()"><option value="">Semua lokasi</option>'+locs().map(l=>'<option value="'+escx(l.id)+'" '+(UI.location===l.id?'selected':'')+'>'+escx(l.kode+' · '+l.nama)+'</option>').join('')+'</select><button class="g" onclick="Object.assign(LOKASI_RAK_UI,{q:'',supplier:'',period:'',session:'',location:''});lokasiRakRefresh()">Reset</button></div>';
  }
  function rowsTable(rows){
    if(!rows.length)return '<div class="em">Belum ada catatan posisi yang cocok dengan filter ini.</div>';
    return table(["Tanggal SO","Sesi","Supplier","Kode Barang","Nama Barang","Lokasi","Qty","Sumber"],rows.map(x=>'<tr><td>'+fmt(x.at)+'</td><td>'+escx(x.soNo)+'</td><td>'+escx(x.supplier)+'</td><td>'+escx(x.sku||"-")+'</td><td><b>'+escx(x.name||"-")+'</b></td><td>'+escx(x.code||x.location||"-")+'<div class="mu" style="font-size:11px">'+escx(x.location)+'</div></td><td><b>'+x.qty.toLocaleString("id-ID")+'</b></td><td>'+escx(x.source)+'</td></tr>').join(""));
  }
  function scanBody(){
    return (typeof scannerPage==="function" ? scannerPage() : '<div class="card">Fitur pemindaian belum tersedia pada versi ini.</div>');
  }
  function mapBody(){
    const all=locs(), rows=positionRows(), groups=new Map();
    all.forEach(l=>{const area=l.area||"Area belum ditentukan";if(!groups.has(area))groups.set(area,[]);groups.get(area).push(l)});
    const cards=[...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0],"id")).map(([area,list])=>'<section class="card"><b>'+escx(area)+'</b><div class="row" style="margin-top:10px">'+list.sort((a,b)=>String(a.kode).localeCompare(String(b.kode),"id",{numeric:true})).map(l=>{const n=rows.filter(x=>x.locationId===l.id).length;return '<button class="g" style="min-width:145px;justify-content:space-between;text-align:left" onclick="LOKASI_RAK_UI.tab=\'scan\';LOKASI_RAK_UI.location=\''+escx(l.id)+'\';render()"><span><b>'+escx(l.kode)+'</b><small style="display:block;color:var(--mu)">'+escx(l.nama)+'</small></span><span class="tg">'+n+' riwayat</span></button>'}).join("")+'</div></section>').join("");
    return '<div class="card"><b>Peta Lokasi Gudang</b><p class="mu">Susunan area dan lokasi aktif. Pilih lokasi untuk melihat riwayat barang yang pernah tercatat di sana.</p><div class="tg">'+all.length+' lokasi aktif</div></div>'+(cards||'<div class="em">Belum ada lokasi aktif.</div>');
  }
  function searchBody(){
    const rows=filtered(positionRows());
    return '<section class="card"><b>Cari Posisi Barang</b><p class="mu">Cari nama, SKU, barcode/kode, supplier, atau kode lokasi. Hasil menampilkan seluruh posisi yang tercatat pada sesi SO.</p>'+filterBar(positionRows(),"Cari nama barang, SKU, supplier, atau barcode…")+'<div class="mu" style="margin:8px 0">Ditemukan '+rows.length+' catatan posisi.</div>'+rowsTable(rows)+'</section>';
  }
  function historyBody(){
    const all=positionRows(), rows=filtered(all);
    return '<section class="card"><div class="row" style="justify-content:space-between"><div><b>Riwayat Posisi</b><div class="mu">Seluruh catatan posisi dari semua supplier dan sesi SO yang tersedia.</div></div><span class="tg">'+rows.length+' catatan</span></div>'+filterBar(all,"Cari barang, supplier, lokasi, atau nomor SO…")+rowsTable(rows)+'</section>';
  }
  function manageBody(){
    const all=locs(),used=new Set(positionRows().map(x=>x.locationId));
    return '<div class="card"><div class="row" style="justify-content:space-between"><div><b>Kelola Lokasi</b><div class="mu">Pertahankan lokasi yang sudah ada. Tambah sekat/tingkat dan cetak label tanpa membuat ulang master lama.</div></div><span class="tg">'+all.length+' lokasi aktif</span></div></div>'+locGenSettingsHtml()+'<section class="card"><div class="row" style="justify-content:space-between"><b>Daftar lokasi</b><span class="tg">'+all.length+' aktif · '+used.size+' pernah tercatat dalam SO</span></div><div class="row"><input id="locQ" placeholder="Cari kode, nama, area, rak, tingkat" value="'+escx(ui.q||"")+'" oninput="ui.q=this.value;$(\'lt\').innerHTML=locRows()"><select aria-label="Filter jenis lokasi" onchange="ui.locType=this.value;$(\'lt\').innerHTML=locRows()"><option value="">Semua jenis</option>'+JNL.map(j=>'<option value="'+j+'" '+((ui.locType||"")===j?'selected':'')+'>'+j+'</option>').join('')+'</select><select aria-label="Filter status lokasi" onchange="ui.locStatus=this.value;$(\'lt\').innerHTML=locRows()"><option value="">Semua status</option><option value="Aktif">Aktif</option><option value="Nonaktif">Nonaktif</option></select><button class="g" onclick="ui.q='';ui.locType='';ui.locStatus='';render()">Reset filter</button><button class="g" onclick="cetakLabel()">Cetak semua label</button></div><div id="lt">'+locRows()+'</div></section>';
  }
  function body(){
    if(UI.tab==="scan")return scanBody();
    if(UI.tab==="map")return mapBody();
    if(UI.tab==="search")return searchBody();
    if(UI.tab==="history")return historyBody();
    return manageBody();
  }
  const tabs=[["scan","Scan Lokasi"],["map","Peta Lokasi"],["search","Cari Posisi Barang"],["history","Riwayat Posisi"],["manage","Kelola Lokasi"]];
  function page(){
    const total=locs().length,records=positionRows();
    return '<section class="dash-hero" style="margin-bottom:14px"><div class="dash-hero-copy"><div class="dash-eyebrow">PENGELOLAAN POSISI BARANG</div><h2>Lokasi & Rak</h2><p>Semua posisi barang dihimpun dari sesi Stock Opname. Riwayat lama tetap tersedia dan tidak mengubah saldo stok atau hasil selisih.</p></div><div class="dash-hero-mark">'+(typeof ico==="function"?ico("pin"):"")+'</div></section><div class="dash-stats" style="margin-bottom:14px"><div class="tile"><span>Lokasi aktif</span><b>'+total+'</b><small>Master lokasi</small></div><div class="tile"><span>Catatan posisi</span><b>'+records.length+'</b><small>Gabungan hasil SO dan Scanner</small></div><div class="tile"><span>Supplier tercatat</span><b>'+new Set(records.map(x=>x.supplierId).filter(Boolean)).size+'</b><small>Dalam riwayat posisi</small></div><div class="tile"><span>Sesi SO</span><b>'+new Set(records.map(x=>x.soId)).size+'</b><small>Memiliki catatan posisi</small></div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">'+tabs.map(([k,label])=>'<button class="'+(UI.tab===k?'':'g')+'" onclick="lokasiRakTab(\''+k+'\')">'+label+'</button>').join('')+'</div><div id="lokasi-rak-body">'+body()+'</div>';
  }
  window.lokasiRakTab = k => { if(!tabs.some(x=>x[0]===k))return; UI.tab=k; render(); };
  window.lokasiRakRefresh = () => { const el=$("lokasi-rak-body"); if(el)el.innerHTML=body(); };
  locPage = function(){ return page(); };
  const oldRender = render;
  render = function(){ oldRender(); if(typeof loadImgs==="function")loadImgs(); };
})();