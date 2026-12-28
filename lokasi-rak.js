/* STOCKMASTER PRO · Lokasi & Rak: seluruh data posisi dibaca dari arsip Stock Opname selesai.
   Modul hanya-baca; tidak membuat lokasi, saldo awal, mutasi, atau pemeriksaan manual. */
(function(){
 const LR=window.LOKASI_RAK={tab:"dashboard",q:"",supplier:"",category:"",period:"",session:"",location:"",area:"",rack:"",tier:"",section:"",chart:"barang",sessions:[]};
 window.__lrAction=function(name,args){
  try{switch(name){
   case "label": if(typeof window.cetakLabel!=="function")throw Error("Fungsi cetakLabel tidak ditemukan");return window.cetakLabel.apply(window,args||[]);
   case "edit": return locEdit.apply(null,args||[]);
   case "delete": return locDelete.apply(null,args||[]);
   case "add-sections": return locAddSections.apply(null,args||[]);
   case "add-tier": return locAddTier.apply(null,args||[]);
   case "print-so": if(typeof window.printLocationBarcodes!=="function")throw Error("Fungsi cetak barcode SO tidak ditemukan");return window.printLocationBarcodes();
   default: throw Error("Aksi lokasi tidak dikenal: "+name);
  }}catch(e){alert("Aksi lokasi gagal: "+(e.message||e));console.error("STOCKMASTER location action",name,e)}
 };
 const E=v=>esc(String(v??"")),D=v=>v?new Date(v).toLocaleDateString("id-ID"):"-";
 const SO=()=> (S.sos||[]).filter(s=>s&&!s.del&&!s.purged&&s.done===true).sort((a,b)=>String(b.doneAt||b.endedAt||b.at||"").localeCompare(String(a.doneAt||a.endedAt||a.at||"")));
 const DATE=s=>String(s.doneAt||s.endedAt||s.at||s.tanggal||s.tgl||s.date||"").slice(0,10);
 const ITEM=l=>(S.items||[]).find(i=>i.id===l.itemId)||{};
 const SUP=(s,l)=>String(l.supplier||(typeof supOf==="function"?supOf(s,l):"")||ITEM(l).supplier||(S.suppliers||[]).find(x=>x.id===ITEM(l).supplierId)?.nama||s.sup||"Tanpa supplier");
 const CAT=l=>{const it=ITEM(l),id=l.categoryId||l.kategoriId||it.kategoriId;return String((S.cats||[]).find(x=>x.id===id)?.nama||l.kategori||it.kategori||"Tanpa kategori")};
 const META=id=>(S.locs||[]).find(x=>x.id===id)||{};
 const sessions=SO();
 function rows(){
  const out=[];
  sessions.forEach(s=>(s.lines||[]).filter(l=>l&&!l.batal).forEach(l=>{
   const lc=Array.isArray(l.locationCounts)?l.locationCounts:[];
   if(lc.length)lc.forEach(p=>out.push({soId:s.id,no:s.no||s.id,date:DATE(s),supplier:SUP(s,l),category:CAT(l),itemId:l.itemId||"",sku:l.sku||l.kode||ITEM(l).sku||"",name:l.nama||ITEM(l).nama||"Barang",locId:p.locationId||"",code:p.locationCode||"",loc:p.locationName||"",area:p.locationArea||"",rack:p.locationRack||"",tier:p.locationTier||"",section:p.locationSection||"",qty:Number(p.quantity)||0,status:p.complete===false?"Belum selesai dihitung":"Tercatat",notFound:false}));
   else {const r=Array.isArray(l.rounds)?l.rounds[l.final]:null,nf=!!l.auto||!!r?.nf||(r&&!r.nf&&Number(r.v)===0);out.push({soId:s.id,no:s.no||s.id,date:DATE(s),supplier:SUP(s,l),category:CAT(l),itemId:l.itemId||"",sku:l.sku||l.kode||ITEM(l).sku||"",name:l.nama||ITEM(l).nama||"Barang",locId:"",code:"",loc:nf?"Tidak ditemukan":"Lokasi belum dicatat",qty:nf?0:Number(r?.v)||0,status:nf?"Tidak ditemukan pada SO":"Lokasi belum dicatat",notFound:nf})}
  }));
  return out.sort((a,b)=>b.date.localeCompare(a.date));
 }
 const ALL=()=>rows();
 const suppliers=a=>[...new Set(a.map(x=>x.supplier).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"id"));
 const latestMap=a=>{const m=new Map();a.forEach(x=>{const k=x.itemId||x.sku||x.name;if(!m.has(k)||m.get(k).date<x.date)m.set(k,x)});return m};
 const CURRENT=()=>{const a=ALL(),m=latestMap(a);return a.filter(x=>m.get(x.itemId||x.sku||x.name)?.soId===x.soId)};
 const filtered=a=>{const q=String(LR.q||"").toLowerCase();return a.filter(x=>(!LR.supplier||x.supplier===LR.supplier)&&(!LR.category||x.category===LR.category)&&(!LR.period||x.date.startsWith(LR.period))&&(!LR.session||x.soId===LR.session)&&(!LR.location||x.locId===LR.location)&&(!LR.area||x.area===LR.area)&&(!LR.rack||x.rack===LR.rack)&&(!LR.tier||x.tier===LR.tier)&&(!LR.section||x.section===LR.section)&&(!q||[x.name,x.sku,x.supplier,x.category,x.code,x.loc,x.no].some(v=>String(v||"").toLowerCase().includes(q))))};
 function filters(a){
  const ss=suppliers(a),categoryRows=LR.supplier?a.filter(x=>x.supplier===LR.supplier):a,cats=[...new Set(categoryRows.map(x=>x.category||"Tanpa kategori"))].sort((x,y)=>x.localeCompare(y,"id")),ps=[...new Set(a.map(x=>x.date.slice(0,7)).filter(x=>x.length===7))].sort().reverse(),se=[...new Map(a.map(x=>[x.soId,{id:x.soId,no:x.no}])).values()],lo=[...new Map(a.filter(x=>x.locId).map(x=>[x.locId,x])).values()],areas=[...new Set(a.map(x=>x.area).filter(Boolean))].sort(),racks=[...new Set(a.map(x=>x.rack).filter(Boolean))].sort(),tiers=[...new Set(a.map(x=>x.tier).filter(Boolean))].sort(),sections=[...new Set(a.map(x=>x.section).filter(Boolean))].sort();
  const opts=(xs,v)=>xs.map(x=>'<option value="'+E(x)+'"'+(v===x?' selected':'')+'>'+E(x)+'</option>').join('');
  return '<div class="row"><input style="flex:1;min-width:180px" placeholder="Cari barang / SKU / supplier / lokasi" value="'+E(LR.q)+'" oninput="LOKASI_RAK.q=this.value;lokasiRakRefresh()"><select onchange="LOKASI_RAK.supplier=this.value;LOKASI_RAK.category=\'\';LOKASI_RAK.session=\'\';lokasiRakRefresh()"><option value="">Semua supplier</option>'+opts(ss,LR.supplier)+'</select><select onchange="LOKASI_RAK.category=this.value;lokasiRakRefresh()"><option value="">Semua kategori</option>'+opts(cats,LR.category)+'</select><select onchange="LOKASI_RAK.period=this.value;lokasiRakRefresh()"><option value="">Semua periode</option>'+opts(ps,LR.period)+'</select><select onchange="LOKASI_RAK.session=this.value;lokasiRakRefresh()"><option value="">Semua sesi SO</option>'+se.map(x=>'<option value="'+E(x.id)+'"'+(LR.session===x.id?' selected':'')+'>'+E(x.no)+'</option>').join('')+'</select><select onchange="LOKASI_RAK.location=this.value;lokasiRakRefresh()"><option value="">Semua lokasi</option>'+lo.map(x=>'<option value="'+E(x.locId)+'"'+(LR.location===x.locId?' selected':'')+'>'+E(x.code||x.loc)+'</option>').join('')+'</select><select onchange="LOKASI_RAK.area=this.value;lokasiRakRefresh()"><option value="">Semua area</option>'+opts(areas,LR.area)+'</select><select onchange="LOKASI_RAK.rack=this.value;lokasiRakRefresh()"><option value="">Semua rak</option>'+opts(racks,LR.rack)+'</select><select onchange="LOKASI_RAK.tier=this.value;lokasiRakRefresh()"><option value="">Semua tingkat</option>'+opts(tiers,LR.tier)+'</select><select onchange="LOKASI_RAK.section=this.value;lokasiRakRefresh()"><option value="">Semua sekat</option>'+opts(sections,LR.section)+'</select><button class="g" onclick="lokasiRakReset()">Reset</button></div>';
 }
 function tableRows(a){
  if(!a.length)return '<div class="em">Belum ada posisi dari Stock Opname selesai yang cocok dengan filter.</div>';
  return '<div class="tw"><table><thead><tr>'+["Tanggal SO","Sesi","Supplier","Barang","Lokasi","Jumlah","Status"].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+a.map(x=>'<tr><td>'+D(x.date)+'</td><td>'+E(x.no)+'</td><td>'+E(x.supplier)+'</td><td><b>'+E(x.name)+'</b><div class="mu">'+E(x.sku)+'</div></td><td><b>'+E(x.code||"-")+'</b><div class="mu">'+E(x.loc||"-")+'</div><div class="mu">'+E([x.area,x.rack,x.tier,x.section].filter(Boolean).join(" · ")||"Struktur lokasi belum tercatat") +'</div></td><td>'+x.qty+'</td><td><span class="tg '+(x.notFound?'wa':x.locId?'ok':'mu')+'">'+E(x.status)+'</span></td></tr>').join('')+'</tbody></table></div>';
 }
 const tile=(n,v,d)=>'<div class="tile"><span>'+n+'</span><b>'+v+'</b><small>'+d+'</small></div>';
 function dashboard(){
  const a=CURRENT(),p=a.filter(x=>x.locId&&x.qty>0),nf=a.filter(x=>x.notFound),last=sessions[0];
  return '<section class="dash-hero" style="margin-bottom:14px"><div class="dash-hero-copy"><div class="dash-eyebrow">POSISI BARANG · ARSIP SO</div><h2>Lokasi & Rak</h2><p>Posisi barang berdasarkan Stock Opname selesai terbaru. Riwayat setiap sesi dipertahankan dan tidak ditimpa.</p><span class="tg ok">Sumber: Stock Opname selesai</span></div><div class="dash-hero-mark">⌖</div></section><div class="dash-stats">'+tile("Supplier tercatat",suppliers(a).length,"Pada posisi terbaru")+tile("Barang berposisi",new Set(p.map(x=>x.itemId||x.sku||x.name)).size,"Barang dengan lokasi terdata")+tile("Lokasi terpakai",new Set(p.map(x=>x.locId)).size,"Lokasi dari hasil SO")+tile("Tidak ditemukan",nf.length,"Dari baris SO terakhir yang mencatat barang")+'</div><div class="card"><b>Stock Opname terakhir selesai</b>'+(last?'<h3 style="margin:8px 0">'+E(last.no||last.id)+'</h3><p class="mu" style="margin:0">'+D(DATE(last))+' · '+(last.lines||[]).length+' baris barang · '+E(last.sup||"Beberapa supplier")+'</p>':'<div class="em">Belum ada arsip SO selesai. Selesaikan sesi SO untuk membentuk data posisi otomatis.</div>')+'</div><div class="card"><b>Akses cepat</b><div class="row" style="margin:12px 0 0"><button onclick="lokasiRakTab(\'search\')">Cari Posisi Barang</button><button class="g" onclick="lokasiRakTab(\'map\')">Peta Lokasi</button><button class="g" onclick="lokasiRakTab(\'charts\')">Grafik & Statistik</button></div></div><p class="mu" style="font-size:12px">SO aktif tidak menggantikan posisi dari SO selesai. Halaman ini hanya membaca data; tidak mengubah stok, Snapshot, atau hasil SO.</p>';
 }
 function scanPage(){
  return '<div class="card"><b>Scan Lokasi saat Stock Opname</b><p class="mu">Tidak perlu mengisi riwayat lokasi secara manual. Pemindaian lokasi dilakukan melalui proses Stock Opname aktif. Pilih sesi, scan barcode lokasi terlebih dahulu, lalu scan barang dan simpan jumlah per lokasi. Data posisi otomatis tampil di sini setelah sesi diselesaikan.</p><div class="row"><button onclick="go(\'Stock Opname\')">Buka Stock Opname</button><button class="g" onclick="go(\'Scanner\')">Buka Scanner</button></div></div><div class="card"><b>Aturan pencatatan</b><p class="mu">Tidak ada input lokasi, saldo awal, atau perpindahan manual di menu ini. Jika barang berada di beberapa lokasi, catat masing-masing lokasi pada sesi SO yang sama.</p></div>';
 }
 function meta(x){return {area:x.area||"Area belum tercatat",rack:x.rack||"Rak belum tercatat",level:x.tier||"Tingkat belum tercatat",section:x.section||x.code||x.loc||"Sekat belum tercatat"}}
 function mapPage(){
  const a=filtered(LR.session?ALL():CURRENT()).filter(x=>x.locId),g=new Map();
  a.forEach(x=>{const z=meta(x);if(!g.has(z.area))g.set(z.area,new Map());const r=g.get(z.area);if(!r.has(z.rack))r.set(z.rack,new Map());const l=r.get(z.rack);if(!l.has(z.level))l.set(z.level,[]);l.get(z.level).push(x)});
  return '<div class="card"><b>Peta Lokasi</b><p class="mu">Susunan area, rak, tingkat, dan sekat mengikuti posisi hasil SO. Detail struktur yang tidak tersimpan akan ditandai, bukan ditebak.</p>'+filters(ALL())+'</div>'+([...g.entries()].map(([area,racks])=>'<div class="card"><b>'+E(area)+'</b>'+[...racks.entries()].map(([rack,levels])=>'<details style="margin:8px 0;border:1px solid var(--edge);border-radius:12px;padding:10px"><summary><b>'+E(rack)+'</b></summary>'+[...levels.entries()].map(([level,items])=>'<div style="margin:10px 0"><b>'+E(level)+'</b><div class="row">'+items.map(x=>'<div class="tile" style="flex:1;min-width:170px"><b>'+E(x.code||x.loc)+'</b><div>'+E(x.name)+'</div><small>'+x.qty+' unit · '+E(x.supplier)+'</small></div>').join('')+'</div></div>').join('')+'</details>').join('')+'</div>').join('')||'<div class="card em">Belum ada posisi untuk dipetakan.</div>');
 }
 function searchPage(){const a=filtered(LR.session?ALL():CURRENT());return '<div class="card"><b>Cari Posisi Barang</b><p class="mu">Satu barang dapat berada di beberapa lokasi. Hasil menampilkan posisi pada sesi selesai terbaru untuk barang tersebut.</p>'+filters(ALL())+'<p class="mu">'+a.length+' baris posisi cocok.</p>'+tableRows(a)+'</div>'}
 function historyPage(){const a=filtered(ALL());return '<div class="card"><div class="row" style="justify-content:space-between"><div><b>Riwayat Posisi per Sesi SO</b><div class="mu">'+a.length+' catatan · arsip lama tidak ditimpa</div></div><button class="g" onclick="lokasiRakExport()">Ekspor CSV</button></div>'+filters(ALL())+tableRows(a)+'</div>'}
 function moves(){
  const m=new Map();
  sessions.slice().reverse().forEach(s=>{
   const grouped=new Map();
   (s.lines||[]).filter(l=>l&&!l.batal).forEach(l=>{const id=l.itemId||l.sku||l.kode||l.nama,ps=(l.locationCounts||[]).filter(p=>p.locationId&&Number(p.quantity)>0),ids=[...new Set(ps.map(p=>p.locationId))].sort();if(id&&ids.length)grouped.set(id,{id,name:l.nama||ITEM(l).nama||"Barang",sku:l.sku||l.kode||"",supplier:SUP(s,l),category:CAT(l),soId:s.id,no:s.no||s.id,date:DATE(s),ids,places:ps.map(p=>(p.locationCode||"")+" "+(p.locationName||"")+" ("+(Number(p.quantity)||0)+")")})});
   grouped.forEach((x,id)=>{if(!m.has(id))m.set(id,{...x,count:0,history:[],transitions:[],prev:null});const z=m.get(id);if(z.prev&&z.prev.ids.join("|")!==x.ids.join("|")){z.count++;z.transitions.push({fromSO:z.prev.soId,toSO:x.soId,fromNo:z.prev.no,toNo:x.no})}z.prev=x;z.latest=x;z.history.push(x)});
  });
  return [...m.values()].filter(x=>x.count>0).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,"id"));
 }
 function frequentPage(){
  const all=ALL(),cats=[...new Set(all.map(x=>x.category||"Tanpa kategori"))].sort(),periods=[...new Set(all.map(x=>x.date.slice(0,7)).filter(x=>x.length===7))].sort().reverse();
  const a=moves().filter(x=>(!LR.supplier||x.supplier===LR.supplier)&&(!LR.category||x.category===LR.category)&&(!LR.period||x.history.some(h=>h.date.startsWith(LR.period)))&&(!LR.q||[x.name,x.sku,x.supplier,x.category].some(v=>String(v||"").toLowerCase().includes(LR.q.toLowerCase()))));
  return '<div class="card"><b>Barang Sering Berpindah</b><p class="mu">Perpindahan dihitung jika lokasi berbeda di antara sesi SO selesai yang mencatat barang tersebut. Perubahan jumlah tanpa perubahan lokasi tidak dihitung.</p><div class="row"><input placeholder="Cari barang / SKU / supplier" value="'+E(LR.q)+'" oninput="LOKASI_RAK.q=this.value;lokasiRakRefresh()"><select onchange="LOKASI_RAK.supplier=this.value;lokasiRakRefresh()"><option value="">Semua supplier</option>'+suppliers(all).map(x=>'<option value="'+E(x)+'"'+(LR.supplier===x?' selected':'')+'>'+E(x)+'</option>').join('')+'</select><select onchange="LOKASI_RAK.category=this.value;lokasiRakRefresh()"><option value="">Semua kategori</option>'+cats.map(x=>'<option value="'+E(x)+'"'+(LR.category===x?' selected':'')+'>'+E(x)+'</option>').join('')+'</select><select onchange="LOKASI_RAK.period=this.value;lokasiRakRefresh()"><option value="">Semua periode</option>'+periods.map(x=>'<option value="'+x+'"'+(LR.period===x?' selected':'')+'>'+x+'</option>').join('')+'</select></div>'+(a.length?'<div class="tw"><table><thead><tr><th>Barang</th><th>Supplier</th><th>Perpindahan</th><th>Posisi terakhir</th><th>Riwayat sesi</th></tr></thead><tbody>'+a.map(x=>'<tr><td><b>'+E(x.name)+'</b><div class="mu">'+E(x.sku)+'</div></td><td>'+E(x.supplier)+'</td><td><span class="tg wa">'+x.count+' kali</span></td><td>'+E(x.latest.places.join(" · "))+'</td><td>'+E(x.history.map(h=>h.no).join(" → "))+'</td></tr>').join('')+'</tbody></table></div>':'<div class="em">Belum ada perpindahan posisi yang terdeteksi.</div>')+'<p class="mu" style="font-size:12px">Batas kategori Stable/Perlu Dipantau/Sering Berpindah belum ditetapkan, jadi halaman menampilkan jumlah perpindahan saja.</p></div>';
 }
 function chartSVG(a){
  if(!a.length)return '<div class="em">Belum ada data untuk grafik.</div>';
  const max=Math.max(1,...a.map(x=>x.v)),w=680,h=230,L=38,T=18,P=150,step=(w-L-10)/a.length,bw=Math.min(46,step*.58);
  const bars=a.map((x,i)=>{const bh=x.v/max*(P-8),xx=L+i*step+(step-bw)/2,yy=T+P-bh;return '<rect x="'+xx+'" y="'+yy+'" width="'+bw+'" height="'+bh+'" rx="5" fill="#3b9cff"/><text x="'+(xx+bw/2)+'" y="'+(yy-5)+'" text-anchor="middle" fill="#eaf0fb" font-size="11">'+x.v+'</text><text x="'+(xx+bw/2)+'" y="'+(T+P+17)+'" text-anchor="middle" fill="#9db0cc" font-size="10">'+E(x.label).slice(0,12)+'</text>'}).join('');
  return '<svg viewBox="0 0 '+w+' '+h+'" style="width:100%;height:auto"><line x1="'+L+'" y1="'+(T+P)+'" x2="'+(w-8)+'" y2="'+(T+P)+'" stroke="#34445f"/>'+bars+'</svg>';
 }
 function chartPage(){
  const sup=LR.supplier,cat=LR.category,period=LR.period,all=ALL(),categoryRows=sup?all.filter(x=>x.supplier===sup):all,cats=[...new Set(categoryRows.map(x=>x.category||"Tanpa kategori"))].sort(),periods=[...new Set(all.map(x=>x.date.slice(0,7)).filter(x=>x.length===7))].sort().reverse();
  const available=sessions.filter(s=>(!period||DATE(s).startsWith(period))&&(!sup||(s.lines||[]).some(l=>SUP(s,l)===sup))&&(!cat||(s.lines||[]).some(l=>CAT(l)===cat))),chosen=LR.sessions.length?available.filter(s=>LR.sessions.includes(s.id)):available;
  const moved=moves().filter(x=>(!sup||x.supplier===sup)&&(!cat||x.category===cat));
  const values=chosen.slice().reverse().map(s=>{const ls=(s.lines||[]).filter(l=>!l.batal&&(!sup||SUP(s,l)===sup)&&(!cat||CAT(l)===cat)),loc=ls.flatMap(l=>(l.locationCounts||[]).filter(p=>p.locationId&&Number(p.quantity)>0)),nf=ls.filter(l=>l.auto||(!l.locationCounts?.length&&l.rounds?.[l.final]?.nf)).length;let v=LR.chart==="lokasi"?new Set(loc.map(x=>x.locationId)).size:LR.chart==="notfound"?nf:LR.chart==="pindah"?moved.reduce((n,x)=>n+x.transitions.filter(t=>t.toSO===s.id).length,0):new Set(ls.map(l=>l.itemId||l.sku||l.kode||l.nama)).size;return {label:s.no||s.id,v}});
  return '<div class="card"><b>Grafik & Statistik</b><p class="mu">Bandingkan data per supplier, kategori, periode, dan sesi SO yang telah selesai.</p><div class="row"><select onchange="LOKASI_RAK.supplier=this.value;LOKASI_RAK.category="";LOKASI_RAK.sessions=[];lokasiRakRefresh()"><option value="">Semua supplier</option>'+suppliers(all).map(x=>'<option value="'+E(x)+'"'+(sup===x?' selected':'')+'>'+E(x)+'</option>').join('')+'</select><select onchange="LOKASI_RAK.category=this.value;LOKASI_RAK.sessions=[];lokasiRakRefresh()"><option value="">Semua kategori</option>'+cats.map(x=>'<option value="'+E(x)+'"'+(cat===x?' selected':'')+'>'+E(x)+'</option>').join('')+'</select><select onchange="LOKASI_RAK.period=this.value;LOKASI_RAK.sessions=[];lokasiRakRefresh()"><option value="">Semua periode</option>'+periods.map(x=>'<option value="'+x+'"'+(period===x?' selected':'')+'>'+x+'</option>').join('')+'</select><select onchange="LOKASI_RAK.chart=this.value;lokasiRakRefresh()"><option value="barang"'+(LR.chart==="barang"?' selected':'')+'>Jumlah barang per SO</option><option value="lokasi"'+(LR.chart==="lokasi"?' selected':'')+'>Lokasi terpakai per SO</option><option value="notfound"'+(LR.chart==="notfound"?' selected':'')+'>Barang tidak ditemukan</option><option value="pindah"'+(LR.chart==="pindah"?' selected':'')+'>Perubahan posisi</option></select></div><details style="border:1px solid var(--edge);border-radius:12px;padding:10px;margin:10px 0"><summary><b>Pilih sesi pembanding</b> · '+(LR.sessions.length?LR.sessions.length:available.length)+' dari '+available.length+'</summary><div class="row"><button class="g" onclick="LOKASI_RAK.sessions=[];lokasiRakRefresh()">Semua sesi</button></div>'+available.map(s=>'<label style="display:flex;gap:8px;padding:5px 0"><input class="lr-session-check" type="checkbox" value="'+E(s.id)+'" '+((!LR.sessions.length||LR.sessions.includes(s.id))?'checked':'')+' onchange="lokasiRakSetSessions()"><span>'+E(s.no||s.id)+' · '+D(DATE(s))+'</span></label>').join('')+'</details><div class="card" style="margin:0;background:#0b1428"><b>'+({barang:"Jumlah barang per sesi",lokasi:"Lokasi terpakai per sesi",notfound:"Barang tidak ditemukan per sesi",pindah:"Perubahan posisi per sesi"}[LR.chart])+'</b>'+chartSVG(values)+'</div><p class="mu" style="font-size:12px">Pilih satu supplier/kategori untuk melihat seluruh sesi yang sesuai, atau pilih beberapa sesi sebagai pembanding.</p></div>';
 }
 function locationBarcodeData(){
  const m=new Map();
  CURRENT().filter(x=>x.locId&&x.code&&x.qty>0).forEach(x=>{
   const key=String(x.locId||x.code);
   if(!m.has(key))m.set(key,{id:x.locId,code:String(x.code),loc:x.loc||"",area:x.area||"",rack:x.rack||"",tier:x.tier||"",section:x.section||""});
  });
  return [...m.values()].sort((a,b)=>a.code.localeCompare(b.code,"id",{numeric:true,sensitivity:"base"}));
 }
 function printLocationBarcodes(){
  const labels=locationBarcodeData();
  if(!labels.length)return alert("Belum ada barcode lokasi yang dapat dicetak. Kode lokasi harus tercatat pada Stock Opname selesai.");
  if(typeof c128!=="function")return alert("Fitur barcode Code 128 belum siap. Muat ulang aplikasi lalu coba lagi.");
  const bad=labels.filter(x=>!c128(x.code));
  if(bad.length)return alert("Ada kode lokasi yang tidak didukung Code 128: "+bad.map(x=>x.code).join(", "));
  const w=window.open("","_blank");
  if(!w)return alert("Jendela cetak diblokir. Izinkan pop-up untuk situs ini, lalu coba lagi.");
  const cards=labels.map(x=>'<article><div class="barcode">'+c128(x.code)+'</div><b>'+E(x.code)+'</b><div>'+E(x.loc)+'</div><small>'+E([x.area,x.rack,x.tier,x.section].filter(Boolean).join(" · "))+'</small></article>').join("");
  w.document.open();
  w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Barcode Lokasi STOCKMASTER PRO</title><style>*{box-sizing:border-box}body{font:12px Arial,sans-serif;margin:12mm;color:#111}.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10mm}.top button{padding:8px 14px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7mm}article{border:1px solid #bbb;border-radius:5px;padding:5mm;break-inside:avoid;text-align:center;min-height:34mm}.barcode svg{width:100%;height:16mm;display:block;margin:0 auto 2mm}article b{font-size:14px;letter-spacing:.4px}article small{display:block;margin-top:2mm;color:#444}@media print{.top button{display:none}body{margin:7mm}.grid{gap:5mm}}</style></head><body><div class="top"><div><b>STOCKMASTER PRO · LABEL BARCODE LOKASI</b><div>'+labels.length+' lokasi dari Stock Opname selesai</div></div><button onclick="window.print()">Cetak</button></div><main class="grid">'+cards+'</main></body></html>');
  w.document.close();w.focus();
 }
 window.printLocationBarcodes=printLocationBarcodes;
 function rootSpecs(){
  return [
   {title:"Rak 1",prefix:"R1",area:"Rak 1",rack:"1",test:x=>String(x.rak||"").replace(/^Rak\s*/i,"")==="1"||String(x.area||"").toLowerCase()==="rak 1"||/^R1-/i.test(x.kode||"")},
   {title:"Rak 2",prefix:"R2",area:"Rak 2",rack:"2",test:x=>String(x.rak||"").replace(/^Rak\s*/i,"")==="2"||String(x.area||"").toLowerCase()==="rak 2"||/^R2-/i.test(x.kode||"")},
   {title:"Rak 3",prefix:"R3",area:"Rak 3",rack:"3",test:x=>String(x.rak||"").replace(/^Rak\s*/i,"")==="3"||String(x.area||"").toLowerCase()==="rak 3"||/^R3-/i.test(x.kode||"")},
   {title:"Rak 4",prefix:"R4",area:"Rak 4",rack:"4",test:x=>String(x.rak||"").replace(/^Rak\s*/i,"")==="4"||String(x.area||"").toLowerCase()==="rak 4"||/^R4-/i.test(x.kode||"")},
   {title:"Rak 5",prefix:"R5",area:"Rak 5",rack:"5",test:x=>String(x.rak||"").replace(/^Rak\s*/i,"")==="5"||String(x.area||"").toLowerCase()==="rak 5"||/^R5-/i.test(x.kode||"")},
   {title:"Area Kasur",prefix:"KASUR",area:"Area Kasur",rack:"",test:x=>/kasur/i.test([x.kode,x.nama,x.area].join(" "))},
   {title:"Area Kulkas",prefix:"KULKAS",area:"Area Kulkas",rack:"",test:x=>/kulkas/i.test([x.kode,x.nama,x.area].join(" "))},
   {title:"Area Mesin Cuci",prefix:"MESIN-CUCI",area:"Area Mesin Cuci",rack:"",test:x=>/^MESIN-?CUCI-/i.test(x.kode||"")||/mesin.?cuci/i.test([x.kode,x.nama,x.area].join(" "))},
   {title:"Area Display",prefix:"DISPLAY",area:"Area Display",rack:"",test:x=>/^DISPLAY-/i.test(x.kode||"")||/area display|display/i.test([x.nama,x.area].join(" "))},
   {title:"Area Perakit",prefix:"PERAKIT",area:"Area Perakit",rack:"",test:x=>/^PERAKIT-/i.test(x.kode||"")||/area perakit|perakit/i.test([x.nama,x.area].join(" "))}
  ];
 }
 function locUsed(id){
  const item=(S.items||[]).some(x=>!x.del&&x.lokasiId===id);
  const so=(S.sos||[]).some(s=>(s.lines||[]).some(l=>(l.locationCounts||[]).some(p=>p.locationId===id))||(s.positionChecks||[]).some(p=>p.locationId===id));
  return {item,so,used:item||so};
 }
 function locEdit(id){
  if(!AU||AU.role!=="admin")return alert("Hanya Admin yang dapat mengedit lokasi.");
  const x=(S.locs||[]).find(z=>z.id===id);if(!x)return alert("Lokasi tidak ditemukan.");
  const name=prompt("Nama sekat/lokasi:",x.nama||"");if(name===null)return;
  const clean=name.trim();if(!clean)return alert("Nama lokasi wajib diisi.");
  const note=prompt("Keterangan (boleh kosong):",x.ket||"");if(note===null)return;
  const before={nama:x.nama,ket:x.ket,tingkat:x.tingkat};
  x.nama=clean;x.ket=note.trim();
  if(typeof audit==="function")audit("edit","locs",id,before,{nama:x.nama,ket:x.ket,tingkat:x.tingkat});
  if(typeof save==="function")save("edit_lokasi");
  lokasiRakRefresh();if(typeof toast==="function")toast("Nama lokasi diperbarui. Kode lokasi tetap.");
 }
 window.locEdit=locEdit;
 function locDelete(id){
  if(!AU||AU.role!=="admin")return alert("Hanya Admin yang dapat menghapus lokasi.");
  const x=(S.locs||[]).find(z=>z.id===id);if(!x)return alert("Lokasi tidak ditemukan.");
  const used=locUsed(id);
  if(used.used)return alert("Lokasi tidak dapat dihapus karena masih dipakai."+(used.item?"\nMasih terhubung ke barang katalog.":"")+(used.so?"\nMasih tercatat pada riwayat Stock Opname.":"")+"\nRiwayat dan hubungan data harus dipertahankan.");
  if(!confirm("Hapus lokasi "+(x.kode||"")+" · "+(x.nama||"")+"?\nTindakan ini hanya menghapus master lokasi yang belum pernah dipakai."))return;
  const before={kode:x.kode,nama:x.nama,tingkat:x.tingkat,status:x.status};
  if(typeof buang==="function")buang("locs",id);else S.locs=S.locs.filter(z=>z.id!==id);
  if(typeof audit==="function")audit("hapus","locs",id,before,{dihapus:true});
  if(typeof save==="function")save("hapus_lokasi");
  lokasiRakRefresh();if(typeof toast==="function")toast("Lokasi dihapus.");
 }
 window.locDelete=locDelete;
 function locAddSections(prefix,title,tier,area,rack,jenis){
  if(!AU||AU.role!=="admin")return alert("Hanya Admin yang dapat menambah sekat.");
  const raw=prompt("Jumlah sekat baru untuk "+title+" · "+tier+" (1–50):","1");
  if(raw===null)return;const count=Number(raw);
  if(!Number.isInteger(count)||count<1||count>50)return alert("Masukkan jumlah 1 sampai 50.");
  const tierCode=/^Lantai(?:\s*1)?$/i.test(tier)?"LANTAI":"T"+((tier.match(/\d+/)||[])[0]||"1");
  const used=new Set((S.locs||[]).map(x=>String(x.kode||"").toLowerCase()));
  let last=0;
  const re=new RegExp("^"+prefix+"-S(\\d+)-"+tierCode+"$","i");
  (S.locs||[]).forEach(x=>{const m=re.exec(String(x.kode||""));if(m)last=Math.max(last,Number(m[1]))});
  const added=[];
  for(let i=last+1;i<=last+count;i++){
   const sn=String(i).padStart(2,"0"),code=prefix+"-S"+sn+"-"+tierCode;
   if(used.has(code.toLowerCase()))continue;
   added.push({id:uid(),kode:code,nama:"Sekat "+i,jenis:jenis||"Rak",area:area,rak:rack||"",tingkat:tier,ket:"Sekat "+i,status:"Aktif",createdAt:new Date().toISOString()});
  }
  if(!added.length)return alert("Tidak ada kode baru yang dapat dibuat.");
  S.locs.push.apply(S.locs,added);
  if(typeof audit==="function")added.forEach(x=>audit("tambah","locs",x.id,{}, {kode:x.kode,nama:x.nama,tingkat:x.tingkat}));
  if(typeof save==="function")save("tambah_sekat_lokasi");
  lokasiRakRefresh();if(typeof toast==="function")toast(added.length+" sekat ditambahkan ke "+title+" · "+tier+".");
 }
 window.locAddSections=locAddSections;
 function tierOf(x){
  const code=String(x.kode||"").toUpperCase(),raw=String(x.tingkat||""),name=String(x.nama||"");
  const tm=code.match(/-T(\d+)$/);if(tm)return "Tingkat "+Number(tm[1]);
  const rm=raw.match(/Tingkat\s*(\d+)/i)||name.match(/Tingkat\s*(\d+)/i);if(rm)return "Tingkat "+Number(rm[1]);
  if(/LANTAI$/.test(code)||/Lantai/i.test(raw)||/Lantai/i.test(name)||/^Sekat\s*\d+$/i.test(raw))return "Lantai 1";
  return raw.trim()||"Lantai 1";
 }
 function sectionOf(x){
  const code=String(x.kode||""),raw=String(x.nama||"");
  const a=code.match(/-S(\d+)/i)||raw.match(/Sekat\s*0*(\d+)/i)||String(x.tingkat||"").match(/Sekat\s*0*(\d+)/i);
  return a?"Sekat "+Number(a[1]):(raw||"Lokasi");
 }
 function locAddTier(prefix,title,area,rack,jenis){
  if(!AU||AU.role!=="admin")return alert("Hanya Admin yang dapat menambah tingkat.");
  const current=(S.locs||[]).filter(x=>String(x.kode||"").toUpperCase().startsWith(prefix+"-S")&&/^Tingkat\s*\d+$/i.test(tierOf(x)));
  const next=current.reduce((m,x)=>Math.max(m,Number((tierOf(x).match(/\d+/)||[])[0])||0),0)+1;
  const tier="Tingkat "+next;
  if(!confirm("Tambahkan "+tier+" pada "+title+"? Setelah itu Anda dapat menambahkan sekat di tingkat ini."))return;
  locAddSections(prefix,title,tier,area,rack,jenis);
 }
 window.locAddTier=locAddTier;
 function manage(){
  const a=CURRENT().filter(x=>x.locId&&x.qty>0),barcodeCount=locationBarcodeData().length,master=(S.locs||[]).filter(x=>!x.del&&(x.status||"Aktif")==="Aktif");
  const generator=typeof locGenSettingsHtml==="function"?locGenSettingsHtml():'<div class="card em">Generator lokasi belum siap. Muat ulang aplikasi.</div>';
  const arg=v=>Array.isArray(v)?JSON.stringify(v).replace(/"/g,"&quot;"):"'"+String(v==null?"":v).replace(/\\/g,"\\\\").replace(/'/g,"\\'").replace(/[\r\n]/g," ")+"'";
  const roots=rootSpecs();
  const hierarchy=roots.map(root=>{
   const locs=master.filter(root.test),tiers=new Map();
   ["Lantai 1","Tingkat 1","Tingkat 2"].forEach(t=>tiers.set(t,[]));
   locs.forEach(x=>{const t=tierOf(x);if(!tiers.has(t))tiers.set(t,[]);tiers.get(t).push(x)});
   const ids=locs.map(x=>x.id);
   const tierHtml=[...tiers.entries()].sort((a,b)=>{const rank=t=>/^lantai/i.test(t)?0:(Number((t.match(/\d+/)||[])[0])||99);return rank(a[0])-rank(b[0])||a[0].localeCompare(b[0],"id",{numeric:true})}).map(([tier,items])=>{
    items.sort((x,y)=>String(x.kode||"").localeCompare(String(y.kode||""),"id",{numeric:true}));
    const rows=items.map(x=>{
     const sec=sectionOf(x);
     return '<div class="row" style="justify-content:space-between;gap:8px;padding:8px 4px;border-top:1px solid var(--line)"><div style="min-width:0;flex:1"><b>'+E(sec)+'</b><div class="mu" style="font-size:12px">'+E(x.kode)+' · '+E(x.nama)+'</div></div><button class="g" onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="label" data-lr-args="'+encodeURIComponent(JSON.stringify([x.id]))+'">Label</button><button class="g" onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="edit" data-lr-args="'+encodeURIComponent(JSON.stringify([x.id]))+'">Edit</button><button class="g" onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="delete" data-lr-args="'+encodeURIComponent(JSON.stringify([x.id]))+'">Hapus</button></div>';
    }).join("");
    const tierIds=items.map(x=>x.id);
    return '<details style="margin:6px 0;border:1px solid var(--line);border-radius:9px"><summary style="cursor:pointer;padding:9px 11px;display:flex;justify-content:space-between;gap:8px"><b>'+E(tier)+'</b><span class="mu">'+items.length+' sekat · buka/tutup</span></summary><div style="padding:0 9px 8px">'+(rows||'<div class="em">Belum ada sekat.</div>')+'<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="g" onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="add-sections" data-lr-args="'+encodeURIComponent(JSON.stringify([root.prefix,root.title,tier,root.area,root.rack,root.rack?"Rak":"Lantai"]))+'">+ Tambah sekat</button><button class="g" '+(tierIds.length?'':'disabled')+' onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="label" data-lr-args="'+encodeURIComponent(JSON.stringify(tierIds))+'">Cetak semua sekat tingkat ini</button></div></div></details>';
   }).join("");
   const addButtons='<div class="row" style="justify-content:flex-end;flex-wrap:wrap;margin:8px 0"><button class="g" onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="add-tier" data-lr-args="'+encodeURIComponent(JSON.stringify([root.prefix,root.title,root.area,root.rack,root.rack?"Rak":"Lantai"]))+'">+ Tambah tingkat</button><button class="g" onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="add-sections" data-lr-args="'+encodeURIComponent(JSON.stringify([root.prefix,root.title,"Lantai 1",root.area,root.rack,root.rack?"Rak":"Lantai"]))+'">+ Tambah sekat Lantai</button><button class="g" '+(ids.length?'':'disabled')+' onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="label" data-lr-args="'+encodeURIComponent(JSON.stringify(ids))+'">Cetak semua</button></div>';
   return '<details style="border:1px solid var(--line);border-radius:11px;margin:7px 0"><summary style="cursor:pointer;padding:12px;display:flex;justify-content:space-between;gap:8px;align-items:center"><b>'+E(root.title)+'</b><span class="mu">'+locs.length+' lokasi ▾</span></summary><div style="padding:0 10px 10px">'+(tierHtml||'<div class="em">Belum ada lokasi tersimpan untuk kelompok ini.</div>')+addButtons+'</div></details>';
  }).join("");
  return '<div class="card"><b>Kelola Lokasi</b><p class="mu">Kelompok utama selalu ditampilkan ringkas dan tertutup. Urutan setiap kelompok: Lantai 1, lalu Tingkat 1, Tingkat 2, dan seterusnya. Setiap tingkat berisi Sekat 1, 2, 3, dan seterusnya.</p><div class="row" style="margin:10px 0"><button onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="label" data-lr-args="%5B%5D">Cetak semua label master ('+master.length+')</button><button class="g" onclick="window.__lrAction(this.dataset.lrAction,JSON.parse(decodeURIComponent(this.dataset.lrArgs)))" data-lr-action="print-so" data-lr-args="%5B%5D">Cetak barcode dari SO ('+barcodeCount+')</button></div><div class="dash-stats">'+tile("Lokasi master aktif",master.length,"Semua kelompok lokasi")+tile("Lokasi dari SO",new Set(a.map(x=>x.locId)).size,"Lokasi terpakai pada SO terbaru")+tile("Barang berposisi",new Set(a.map(x=>x.itemId||x.sku||x.name)).size,"Identitas unik dari SO")+'</div></div>'+generator+'<div class="card"><b>Susunan Rak & Area</b><p class="mu">Edit hanya memperbarui nama/keterangan, kode lokasi tidak berubah. Hapus ditolak jika lokasi sudah terhubung ke barang atau riwayat SO. Penambahan tingkat/sekat tidak mengubah stok atau hasil SO.</p>'+hierarchy+'</div>';
 }
 const tabs=[["dashboard","Dashboard"],["scan","Scan Lokasi"],["map","Peta Lokasi"],["search","Cari Posisi Barang"],["history","Riwayat Posisi"],["frequent","Barang Sering Berpindah"],["charts","Grafik & Statistik"],["manage","Kelola Lokasi"]];
 function body(){return ({dashboard,scan:scanPage,map:mapPage,search:searchPage,history:historyPage,frequent:frequentPage,charts:chartPage,manage})[LR.tab]?.()||dashboard()}
 window.lokasiRakReset=()=>{Object.assign(LR,{q:"",supplier:"",category:"",period:"",session:"",location:"",area:"",rack:"",tier:"",section:"",sessions:[]});lokasiRakRefresh()};
 window.lokasiRakRefresh=()=>{const e=document.getElementById("lr-body");if(e)e.innerHTML=body()};
 window.lokasiRakTab=k=>{if(tabs.some(x=>x[0]===k)){LR.tab=k;render()}};
 window.lokasiRakSetSessions=()=>{LR.sessions=[...document.querySelectorAll(".lr-session-check:checked")].map(x=>x.value);lokasiRakRefresh()};
 window.lokasiRakExport=()=>{const a=filtered(ALL()),head=["Tanggal SO","Sesi","Supplier","Kategori","Barang","SKU","Kode Lokasi","Nama Lokasi","Area","Rak","Tingkat","Sekat","Jumlah","Status"],data=[head,...a.map(x=>[x.date,x.no,x.supplier,x.category,x.name,x.sku,x.code,x.loc,x.area,x.rack,x.tier,x.section,x.qty,x.status])],csv=data.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n"),blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(blob),el=document.createElement("a");el.href=u;el.download="riwayat-lokasi-rak-stockmaster.csv";el.click();URL.revokeObjectURL(u)};
 window.lokasiRakPage=function(){return'<div style="margin:4px 0 16px"><h2>Lokasi & Rak</h2><div class="sub">Dashboard, peta, pencarian, riwayat, dan statistik berdasarkan Stock Opname selesai.</div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">'+tabs.map(([k,n])=>'<button class="'+(LR.tab===k?'':'g')+'" data-tab="'+k+'" onclick="lokasiRakTab(this.dataset.tab)">'+n+'</button>').join('')+'</div><div id="lr-body">'+body()+'</div>';};
})();