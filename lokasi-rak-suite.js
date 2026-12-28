/* STOCKMASTER PRO · Lokasi & Rak — 9 modul otomatis, hanya-baca. */
(function(){
 if(window.__LR_SUITE_V1)return; window.__LR_SUITE_V1=true;
 var originalPage=window.lokasiRakPage, st={tab:"dashboard",q:"",supplier:"",brand:"",category:"",period:""};
 var simState={group:"",dest:"",result:null};
 var esc=function(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
 var A=function(v){return Array.isArray(v)?v:[]}, V=function(){for(var i=0;i<arguments.length;i++)if(arguments[i]!=null&&String(arguments[i]).trim()!=="")return arguments[i];return ""};
 var sessions=function(){return A(window.S&&S.sos).filter(function(s){return s&&s.done===true&&!s.del&&!s.purged}).sort(function(a,b){return String(V(a.doneAt,a.endedAt,a.endAt,a.at,a.date)).localeCompare(String(V(b.doneAt,b.endedAt,b.endAt,b.at,b.date)))})};
 var date=function(s){return String(V(s.doneAt,s.endedAt,s.endAt,s.at,s.tanggal,s.tgl,s.date)).slice(0,10)};
 var item=function(l){var items=A(window.S&&S.items),direct=items.find(function(x){return x&&x.id===l.itemId});if(direct)return direct;var keys=[l.sku,l.kode,l.barcode].filter(Boolean),matches=items.filter(function(x){return keys.some(function(k){return [x.sku,x.kode,x.barcode].filter(Boolean).some(function(v){return String(v)===String(k)})})});return matches.length===1?matches[0]:{}};
 var supplier=function(s,l,it){var sid=V(l.supplierId,it.supplierId),sp=A(S.suppliers).find(function(x){return x&&x.id===sid});var resolved="";try{if(typeof window.supOf==="function")resolved=window.supOf(s,l)||""}catch(e){}return String(V(l.supplier,it.supplier,resolved,sp&&sp.nama,sp&&sp.name,s.sup,"Tanpa supplier"))};
 var brand=function(l,it){var bid=V(l.brandId,l.merekId,it.brandId,it.merekId),b=A(S.brands).find(function(x){return x&&(x.id===bid||x.kode===bid)});return String(V(l.merek,l.merk,l.brand,l.brandName,b&&b.nama,b&&b.name,it.merek,it.merk,it.brand,it.brandName,"Tanpa merek"))};
 var category=function(l,it){var id=V(l.categoryId,l.kategoriId,it.categoryId,it.kategoriId),c=A(S.cats).find(function(x){return x&&(x.id===id||x.kode===id)});return String(V(l.kategori,l.category,c&&c.nama,c&&c.name,it.kategori,it.category,"Tanpa kategori"))};
 var loc=function(p){var m=A(S.locs).find(function(x){return x&&(x.id===p.locationId||x.kode===p.locationCode)})||{};return {id:String(V(p.locationId,m.id)),code:String(V(p.locationCode,m.kode)),locName:String(V(p.locationName,m.nama)),area:String(V(p.locationArea,m.area)),rack:String(V(p.locationRack,m.rak)),tier:String(V(p.locationTier,m.tingkat)),section:String(V(p.locationSection,m.sekat,m.section,m.namaSekat))}};
 function rows(){var out=[];sessions().forEach(function(s){A(s.lines).filter(function(l){return l&&!l.batal}).forEach(function(l){var it=item(l),sup=supplier(s,l,it),id=String(V(l.itemId,it.id)),sku=String(V(l.sku,l.kode,it.sku,it.kode,it.barcode)),name=String(V(l.nama,l.name,it.nama,it.name,"Barang")),supplierIdentity=String(V(l.supplierId,it.supplierId,sup)).trim().toLowerCase(),key=supplierIdentity+"|"+(id||sku||name),round=A(l.rounds)[l.final],nf=!!l.auto||!!(round&&round.nf)||!!(round&&!round.nf&&Number(round.v)===0),barcodeValues=[l.barcode,l.barcodeAlias,l.aliasBarcode,it.barcode,it.barcodeAlias,it.aliasBarcode].concat(A(l.barcodes),A(l.barcodeAliases),A(l.aliasBarcodes),A(it.barcodes),A(it.barcodeAliases),A(it.aliasBarcodes),A(it.aliases)).map(function(v){return v&&typeof v==="object"?V(v.code,v.barcode,v.value):v}).filter(Boolean).map(String),barcodes=[...new Set(barcodeValues)],base={key:key,itemId:id,sku:sku,name:name,supplier:sup,brand:brand(l,it),category:category(l,it),barcodes:barcodes,soId:String(s.id),session:String(V(s.no,s.id)),date:date(s),time:String(V(s.doneAt,s.endedAt,s.endAt,s.at,s.date)),scope:String(V(s.sup,s.supplier,s.scope,"Sesi SO"))},lc=A(l.locationCounts);
 if(lc.length){var byPosition=new Map();lc.forEach(function(p){var z=loc(p||{}),pk=z.id||z.code||("unknown:"+String(p.locationName||""));if(!byPosition.has(pk))byPosition.set(pk,{position:z,qty:0,complete:true});var agg=byPosition.get(pk);agg.qty+=Math.max(0,Number(p.quantity)||0);if(p.complete===false)agg.complete=false});byPosition.forEach(function(agg){out.push(Object.assign({},base,agg.position,{qty:agg.qty,notFound:false,status:agg.complete?"Tercatat":"Belum selesai dihitung"}))})}
 else out.push(Object.assign({},base,{id:"",code:"",locName:nf?"Tidak ditemukan":"Lokasi belum dicatat",area:"",rack:"",tier:"",section:"",qty:nf?0:Number(round&&round.v)||0,notFound:nf,status:nf?"Tidak ditemukan pada SO":"Lokasi belum dicatat"}));
 })});return out}
 function observations(rs){var m=new Map();rs.forEach(function(r){if(!m.has(r.key))m.set(r.key,new Map());var x=m.get(r.key);if(!x.has(r.soId))x.set(r.soId,[]);x.get(r.soId).push(r)});var out=[];m.forEach(function(by,key){var obs=[];by.forEach(function(rr){obs.push({key:key,rows:rr,time:rr[0].time,date:rr[0].date,session:rr[0].session,soId:rr[0].soId,positions:[...new Set(rr.map(function(x){return x.id||x.code}).filter(Boolean))].sort(),notFound:rr.every(function(x){return x.notFound}),conflict:false})});obs.sort(function(a,b){return a.time.localeCompare(b.time)});var times=new Map();obs.forEach(function(o){if(!times.has(o.time))times.set(o.time,[]);times.get(o.time).push(o)});times.forEach(function(ties){var signatures=new Set(ties.map(function(x){return x.positions.join("|")+"#"+x.notFound}));if(signatures.size>1)ties.forEach(function(x){x.conflict=true})});out.push({key:key,obs:obs})});return out}
 function current(rs){var out=[];observations(rs).forEach(function(g){if(!g.obs.length)return;var last=g.obs[g.obs.length-1],ties=g.obs.filter(function(x){return x.time===last.time}),conflict=ties.some(function(x){return x.conflict});if(conflict){ties.forEach(function(o){o.rows.forEach(function(r){out.push(Object.assign({},r,{conflict:true}))})});return}var latest=ties[ties.length-1];if(latest.notFound){var prior=null;for(var i=g.obs.length-2;i>=0;i--){if(!g.obs[i].notFound&&!g.obs[i].conflict){prior=g.obs[i];break}}if(prior){prior.rows.forEach(function(p){out.push(Object.assign({},p,{soId:latest.soId,session:latest.session,date:latest.date,time:latest.time,qty:0,notFound:true,lastKnown:true,lastKnownDate:p.date,lastKnownSession:p.session,status:"Tidak ditemukan pada SO terbaru · posisi terakhir tercatat pada "+p.session+" ("+p.date+")"}))});return}}latest.rows.forEach(function(r){out.push(Object.assign({},r,{conflict:false}))})});return out}
 function moves(rs){var out=[];observations(rs).forEach(function(g){for(var i=1;i<g.obs.length;i++){var a=g.obs[i-1],b=g.obs[i];if(a.time!==b.time&&!a.conflict&&!b.conflict&&a.positions.join("|")!==b.positions.join("|")&&!a.notFound&&!b.notFound)out.push({from:a,to:b,row:b.rows[0]})}});return out}
 function uniq(xs){return [...new Set(xs.filter(Boolean))].sort(function(a,b){return a.localeCompare(b,"id")})}
 function filt(rs){var q=st.q.toLowerCase();return rs.filter(function(x){return (!st.supplier||x.supplier===st.supplier)&&(!st.brand||x.brand===st.brand)&&(!st.category||x.category===st.category)&&(!st.period||x.date.indexOf(st.period)===0)&&(!q||[x.name,x.sku,x.barcodes,x.supplier,x.brand,x.category,x.code,x.locName,x.area,x.rack,x.tier,x.section,x.session].some(function(v){return String(v||"").toLowerCase().indexOf(q)>=0}))})}
 function filters(rs){var ss=uniq(rs.map(function(x){return x.supplier})),bb=uniq(rs.map(function(x){return x.brand})),categoryRows=st.supplier?rs.filter(function(x){return x.supplier===st.supplier}):rs,cc=uniq(categoryRows.map(function(x){return x.category})),pp=uniq(rs.map(function(x){return x.date.slice(0,7)}).filter(function(x){return x.length===7}));function opts(xs,v){return xs.map(function(x){return '<option value="'+esc(x)+'" '+(v===x?"selected":"")+'>'+esc(x)+'</option>'}).join("")}return '<div class="row lr-suite-filters"><input placeholder="Cari barang / SKU / supplier / merek / lokasi" value="'+esc(st.q)+'" oninput="LR_SUITE_FILTER(\'q\',this.value)"><select onchange="LR_SUITE_FILTER(\'supplier\',this.value)"><option value="">Semua supplier</option>'+opts(ss,st.supplier)+'</select><select onchange="LR_SUITE_FILTER(\'brand\',this.value)"><option value="">Semua merek</option>'+opts(bb,st.brand)+'</select><select onchange="LR_SUITE_FILTER(\'category\',this.value)"><option value="">Semua kategori</option>'+opts(cc,st.category)+'</select><select onchange="LR_SUITE_FILTER(\'period\',this.value)"><option value="">Semua periode</option>'+opts(pp,st.period)+'</select><button class="g" onclick="LR_SUITE_RESET()">Reset</button></div>'}
 function tile(n,v,d){return '<div class="tile"><span>'+esc(n)+'</span><b>'+esc(v)+'</b><small>'+esc(d||"")+'</small></div>'}
 function table(rs,cols){if(!rs.length)return '<div class="em">Belum ada data yang cocok dari Stock Opname selesai.</div>';return '<div class="tw"><table><thead><tr>'+cols.map(function(c){return '<th>'+c[0]+'</th>'}).join("")+'</tr></thead><tbody>'+rs.map(function(r){return '<tr>'+cols.map(function(c){return '<td>'+c[1](r)+'</td>'}).join("")+'</tr>'}).join("")+'</tbody></table></div>'}
 function card(title,body,desc){return '<section class="card lr-suite-card"><b>'+esc(title)+'</b>'+(desc?'<p class="mu">'+esc(desc)+'</p>':"")+body+'</section>'}
 function distributionByLocation(rs,keyFn){
  var groups=new Map();
  rs.filter(function(x){return x&&x.id&&!x.notFound&&!x.conflict&&Number(x.qty)>0}).forEach(function(x){
   var name=String(keyFn(x)||"Belum tercatat");
   if(!groups.has(name))groups.set(name,{name:name,items:new Set(),locations:new Set(),suppliers:new Set(),qty:0});
   var g=groups.get(name);g.items.add(x.key);g.locations.add(x.id);g.suppliers.add(x.supplier||"Tanpa supplier");g.qty+=Number(x.qty)||0;
  });
  return [...groups.values()].map(function(g){return {name:g.name,items:g.items.size,locations:g.locations.size,suppliers:g.suppliers.size,qty:g.qty}}).sort(function(a,b){return b.qty-a.qty||a.name.localeCompare(b.name,"id")});
 }
 function physicalMapGeometry(nodes,settings){
  var width=Number(settings&&settings.width),depth=Number(settings&&settings.depth),scale=40,positions=settings&&settings.positions||{};
  if(!Number.isFinite(width)||!Number.isFinite(depth)||width<=0||depth<=0)return {valid:false,width:0,depth:0,scale:scale,items:[]};
  var items=[];
  nodes.forEach(function(n){var p=positions[n.id]||{},x=Number(p.x),y=Number(p.y),w=Number(p.w),d=Number(p.d);
   if(![x,y,w,d].every(Number.isFinite)||x<0||y<0||w<=0||d<=0||x+w>width||y+d>depth)return;
   items.push({id:n.id,code:n.code,x:x*scale,y:y*scale,w:w*scale,h:d*scale,meters:{x:x,y:y,w:w,d:d}});
  });
  return {valid:true,width:width,depth:depth,scale:scale,pixelWidth:width*scale,pixelHeight:depth*scale,items:items};
 }
 function dashboardData(rs,cur,mv,issues){
  var filtered=filt(rs),active=!!(st.q||st.supplier||st.brand||st.category||st.period),ids=new Set(filtered.map(function(x){return x.soId}));
  var ss=active?sessions().filter(function(s){return ids.has(String(s.id))}):sessions();
  var placed=filt(cur).filter(function(x){return x.id&&x.qty>0&&!x.notFound});
  var filteredMoves=mv.filter(function(x){return filt([x.row]).length>0});
  var filteredIssues=issues.filter(function(x){return filt([x.x]).length>0});
  return {sessions:ss,placed:placed,moves:filteredMoves,issues:filteredIssues};
 }
 function dashboard(rs,cur,mv,issues){
  var d=dashboardData(rs,cur,mv,issues),ss=d.sessions,placed=d.placed;
  var html='<section class="dash-hero"><div class="dash-hero-copy"><div class="dash-eyebrow">ARSIP STOCK OPNAME · READ ONLY</div><h2>Lokasi & Rak</h2><p>9 modul otomatis dari SO selesai. SO aktif tidak menggantikan posisi terakhir.</p><span class="tg ok">Sumber: SO selesai</span></div><div class="dash-hero-mark">⌖</div></section>';
  html+=filters(rs);
  html+='<div class="dash-stats">'+tile("Sesi SO selesai",ss.length,"Sesi yang sesuai filter")+tile("Barang terpetakan",new Set(placed.map(function(x){return x.key})).size,"Identitas barang + supplier")+tile("Lokasi terpakai",new Set(placed.map(function(x){return x.id})).size,"Dari hasil SO sesuai filter")+tile("Perubahan posisi",d.moves.length,"Antarobservasi sesuai filter")+tile("Temuan validasi",d.issues.length,"Sesuai filter")+'</div>';
  html+=card("SO terakhir selesai",ss.length?'<h3>'+esc(V(ss[ss.length-1].no,ss[ss.length-1].id))+'</h3><p class="mu">'+esc(date(ss[ss.length-1]))+' · '+A(ss[ss.length-1].lines).length+' baris</p>':'<div class="em">Tidak ada sesi SO yang cocok dengan filter.</div>');
  html+=card("Akses cepat",'<div class="row"><button onclick="LR_SUITE_TAB(\'map\')">Peta Gudang</button><button class="g" onclick="LR_SUITE_TAB(\'search\')">Cari Barang</button><button class="g" onclick="LR_SUITE_TAB(\'monitor\')">Pemantauan</button></div>');
  html+=card("Progres 100 Kemampuan",'<p class="mu">100 kemampuan tersedia penuh · 0 masih sebagian. Daftar 1–100 menampilkan status, bukti, dan pekerjaan yang belum selesai.</p><a class="g" href="https://github.com/muhammadriski252-bit/stockmaster/blob/main/docs/AUDIT_LOKASI_RAK_100.md" target="_blank" rel="noopener">Lihat status kemampuan 1–100</a>');
  html+='<p class="mu">Barang tidak ditemukan tidak otomatis dianggap berpindah. Perubahan jumlah tanpa perubahan lokasi bukan perpindahan.</p>';
  return html;
 }
 function mapPage(rs){
  var cur=filt(current(rs)).filter(function(x){return x.id&&x.qty>0&&!x.notFound&&!x.conflict}),locations=new Map();
  cur.forEach(function(x){var key=x.id||x.code;if(!locations.has(key))locations.set(key,{id:key,code:x.code||x.locName,area:x.area||"Area belum tercatat",rack:x.rack||"Rak belum tercatat",tier:x.tier||"Tingkat belum tercatat",section:x.section||"",items:[],qty:0,suppliers:new Set()});var n=locations.get(key);n.items.push(x);n.qty+=Number(x.qty)||0;n.suppliers.add(x.supplier)});
  var nodes=[...locations.values()].sort(function(a,b){return String(a.area+" "+a.code).localeCompare(String(b.area+" "+b.code),"id",{numeric:true})});
  var settings={width:0,depth:0,positions:{}};
  try{settings=Object.assign(settings,JSON.parse(window.localStorage.getItem("stockmaster_lr_physical_map_v1")||"{}"))}catch(e){}
  var geometry=physicalMapGeometry(nodes,settings),html=filters(rs);
  if(!nodes.length)return html+card("Peta Gudang Berskala",'<div class="em">Belum ada posisi barang dari Stock Opname selesai.</div>');
  var svg="";
  if(geometry.valid){
   svg='<svg class="lr-physical-map" role="img" aria-label="Denah gudang berskala" viewBox="0 0 '+geometry.pixelWidth+' '+geometry.pixelHeight+'" style="display:block;width:100%;height:auto;max-height:680px;background:#101d31;border:1px solid #52708e;border-radius:12px">';
   for(var gx=0;gx<=geometry.width;gx++)svg+='<line x1="'+(gx*geometry.scale)+'" y1="0" x2="'+(gx*geometry.scale)+'" y2="'+geometry.pixelHeight+'" stroke="#52657c" stroke-opacity=".35"/>';
   for(var gy=0;gy<=geometry.depth;gy++)svg+='<line x1="0" y1="'+(gy*geometry.scale)+'" x2="'+geometry.pixelWidth+'" y2="'+(gy*geometry.scale)+'" stroke="#52657c" stroke-opacity=".35"/>';
   geometry.items.forEach(function(p){var n=nodes.find(function(z){return z.id===p.id}),label=n?n.code:p.id,details=n?n.items.map(function(it){return it.name+" · "+it.supplier+" · "+it.qty+" unit"}).join("; "):"";svg+='<g class="lr-physical-node" data-location-id="'+esc(p.id)+'" data-location-code="'+esc(label)+'" data-map-x="'+p.meters.x+'" data-map-y="'+p.meters.y+'" tabindex="0" role="button" aria-label="Buka lokasi '+esc(label)+'" onclick="LR_SUITE_OPEN_LOCATION(this.dataset.locationCode)" style="cursor:pointer"><title>'+esc(label+" · "+details)+'</title><rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" rx="4" fill="#176b86" stroke="#8be5ff" stroke-width="1.5"/><text x="'+(p.x+4)+'" y="'+(p.y+15)+'" fill="#fff" font-size="10">'+esc(label)+'</text></g>'});
   svg+='</svg><p class="mu">'+geometry.items.length+' dari '+nodes.length+' lokasi sudah ditempatkan pada denah. Skala 40 piksel per meter.</p>';
  }else svg='<div class="em">Masukkan panjang dan lebar gudang untuk mengaktifkan denah berskala.</div>';
  var rowsHtml=nodes.map(function(n){var p=settings.positions[n.id]||{},detail=n.items.map(function(it){return esc(it.name)+" · "+esc(it.supplier)+" · "+it.qty+" unit"}).join("<br>");return '<tr><td><button type="button" class="g" data-location-code="'+esc(n.code)+'" data-map-x="'+(p.x==null?"belum-diatur":esc(p.x))+'" data-map-y="'+(p.y==null?"belum-diatur":esc(p.y))+'" onclick="LR_SUITE_OPEN_LOCATION(this.dataset.locationCode)">'+esc(n.code)+'<small>'+detail+'</small></button><div class="mu">'+esc(n.area)+' · '+esc(n.rack)+' · '+esc(n.tier)+' · '+esc(n.section)+'</div><small>'+n.qty+' unit · '+n.items.length+' baris · '+n.suppliers.size+' supplier</small><div class="mu">'+detail+'</div></td>'+
   '<td><input class="lr-map-pos" data-location-id="'+esc(n.id)+'" data-axis="x" type="number" min="0" step="0.1" placeholder="X (m)" value="'+(p.x==null?"":esc(p.x))+'"></td>'+
   '<td><input class="lr-map-pos" data-location-id="'+esc(n.id)+'" data-axis="y" type="number" min="0" step="0.1" placeholder="Y (m)" value="'+(p.y==null?"":esc(p.y))+'"></td>'+
   '<td><input class="lr-map-pos" data-location-id="'+esc(n.id)+'" data-axis="w" type="number" min="0.1" step="0.1" placeholder="Panjang (m)" value="'+(p.w==null?"":esc(p.w))+'"></td>'+
   '<td><input class="lr-map-pos" data-location-id="'+esc(n.id)+'" data-axis="d" type="number" min="0.1" step="0.1" placeholder="Lebar (m)" value="'+(p.d==null?"":esc(p.d))+'"></td></tr>'}).join("");
  var form='<div class="row"><label>Panjang gudang (meter)<input id="lr-map-width" type="number" min="0.1" step="0.1" value="'+(settings.width||"")+'" placeholder="Contoh: 12"></label><label>Lebar gudang (meter)<input id="lr-map-depth" type="number" min="0.1" step="0.1" value="'+(settings.depth||"")+'" placeholder="Contoh: 8"></label><button onclick="LR_SUITE_SAVE_MAP()">Simpan ukuran & posisi</button></div>'+
   '<p class="mu">Koordinat X/Y dihitung dari sudut kiri atas denah. Isi posisi dan ukuran fisik setiap rak/area. Hanya konfigurasi denah yang disimpan di browser; data Stock Opname dan stok tidak diubah. Ukuran belum diisi berarti denah belum dapat dianggap sesuai kondisi nyata.</p>'+
   '<div class="tw"><table><thead><tr><th>Lokasi dari SO</th><th>X (m)</th><th>Y (m)</th><th>Panjang (m)</th><th>Lebar (m)</th></tr></thead><tbody>'+rowsHtml+'</tbody></table></div>';
  return html+card("Denah Fisik Berskala",svg+form);
 }
 function searchPage(rs){
  var a=filt(current(rs));
  var cols=[
   ["Barang",function(x){return '<b>'+esc(x.name)+'</b><div class="mu">SKU: '+esc(x.sku)+'</div>'}],
   ["Barcode / Alias",function(x){return esc((x.barcodes||[]).join(", ")||"—")}],
   ["Supplier",function(x){return esc(x.supplier)}],
   ["Merek / Kategori",function(x){return esc(x.brand)+'<div class="mu">'+esc(x.category)+'</div>'}],
   ["Lokasi",function(x){return '<b>'+esc(x.code||"—")+'</b><div class="mu">'+esc([x.area,x.rack,x.tier,x.section].filter(Boolean).join(" · ")||x.locName)+'</div>'}],
   ["Qty",function(x){return x.qty}],
   ["Status",function(x){return '<span class="tg '+(x.conflict?"wa":x.notFound?"wa":"ok")+'">'+esc(x.conflict?"Konflik sesi":x.status)+'</span>'}]
  ];
  return filters(rs)+card("Pencarian & Pelacakan",'<p class="mu">'+a.length+' posisi terbaru. Supplier menjadi bagian identitas barang.</p>'+table(a,cols));
 }
 function historyPage(rs,mv){
  var a=filt(rs).sort(function(x,y){return y.time.localeCompare(x.time)}),q=st.q.toLowerCase();
  var changes=mv.filter(function(x){
   var row=x.row,common=(!st.supplier||row.supplier===st.supplier)&&(!st.brand||row.brand===st.brand)&&(!st.category||row.category===st.category)&&(!st.period||x.to.date.indexOf(st.period)===0);
   var search=[row.name,row.sku,row.supplier,row.brand,row.category,x.from.session,x.to.session,x.from.date,x.to.date].concat(x.from.rows.map(function(p){return [p.code,p.locName,p.area,p.rack,p.tier,p.section].join(" ")}),x.to.rows.map(function(p){return [p.code,p.locName,p.area,p.rack,p.tier,p.section].join(" ")}));
   return common&&(!q||search.some(function(v){return String(v||"").toLowerCase().indexOf(q)>=0}));
  });
  var changeCols=[
   ["Barang",function(x){return esc(x.row.name)}],
   ["Supplier",function(x){return esc(x.row.supplier)}],
   ["Dari",function(x){return esc(x.from.session+" · "+x.from.date)}],
   ["Ke",function(x){return esc(x.to.session+" · "+x.to.date)}],
   ["Posisi lama",function(x){return esc(x.from.rows.map(function(p){return p.code||p.locName||"Tanpa lokasi"}).join(", "))}],
   ["Posisi baru",function(x){return esc(x.to.rows.map(function(p){return p.code||p.locName||"Tanpa lokasi"}).join(", "))}]
  ];
  var historyCols=[
   ["Tanggal",function(x){return esc(x.date)}],["Sesi",function(x){return esc(x.session)}],
   ["Barang",function(x){return esc(x.name)}],["Supplier",function(x){return esc(x.supplier)}],
   ["Lokasi",function(x){return esc(x.code||x.locName)}],["Qty",function(x){return x.qty}]
  ];
  return filters(rs)+card("Riwayat & Pergerakan",'<p class="mu">'+changes.length+' perubahan posisi terdeteksi sesuai filter; jumlah tanpa perubahan lokasi tidak dihitung.</p>'+table(changes,changeCols)+'<details><summary>Semua riwayat ('+a.length+')</summary>'+table(a,historyCols)+'</details>');
 }
 function rackPage(rs,mv){
  var cur=filt(current(rs)).filter(function(x){return x.id&&!x.notFound&&x.qty>0}),g=new Map();
  cur.forEach(function(x){
   var key=x.id||x.code,master=A(S.locs).find(function(l){return l&&(String(l.id)===String(x.id)||String(l.kode)===String(x.code))})||{},cap=Number(V(master.kapasitas,master.capacity,master.kapasitasUnit,master.capacityUnits));
   if(!g.has(key))g.set(key,{key:[x.area||"Area belum tercatat",x.rack||"Rak belum tercatat",x.tier||"Tingkat belum tercatat",x.section||x.code||"Sekat belum tercatat"].join(" · "),items:new Set(),sup:new Set(),qty:0,capacity:Number.isFinite(cap)&&cap>0?cap:null});
   var z=g.get(key);z.items.add(x.key);z.sup.add(x.supplier);z.qty+=x.qty;
  });
  var data=[...g.values()].sort(function(a,b){return b.qty-a.qty});
  return filters(rs)+card("Analisis Rak & Area",'<p class="mu">Kepadatan menunjukkan jumlah dan variasi barang yang tercatat. Rasio kapasitas hanya dihitung bila Kapasitas fisik sudah tercatat pada master lokasi. Kapasitas tidak ditebak jika metadata fisik tidak tersedia.</p>'+table(data,[["Lokasi",function(x){return esc(x.key)}],["Barang unik",function(x){return x.items.size}],["Supplier",function(x){return x.sup.size}],["Jumlah unit",function(x){return x.qty}],["Kapasitas tercatat",function(x){return x.capacity===null?"Tidak tersedia":x.capacity}],["Rasio terpakai",function(x){return x.capacity===null?"—":(x.qty/x.capacity*100).toFixed(1)+"%"}]]));
 }
 function groupsPage(rs,mv){
  var a=filt(current(rs)).filter(function(x){return x.id&&!x.notFound&&!x.conflict&&x.qty>0}),html=filters(rs);
  var pairs=[["supplier","Distribusi Supplier"],["brand","Distribusi Merek"],["category","Distribusi Kategori"]];
  pairs.forEach(function(pair){var g=new Map();a.forEach(function(x){var k=x[pair[0]]||"Tidak diketahui";if(!g.has(k))g.set(k,{name:k,items:new Set(),locs:new Set(),qty:0});var z=g.get(k);z.items.add(x.key);z.locs.add(x.id);z.qty+=Number(x.qty)||0});html+=card(pair[1],table([...g.values()].map(function(x){return {name:x.name,items:x.items.size,locs:x.locs.size,qty:x.qty}}).sort(function(x,y){return y.items-x.items}),[["Kelompok",function(x){return esc(x.name)}],["Barang unik",function(x){return x.items}],["Lokasi",function(x){return x.locs}],["Jumlah unit",function(x){return x.qty}]]))});
  var cols=[["Tingkat / Sekat",function(x){return esc(x.name)}],["Barang unik",function(x){return x.items}],["Lokasi",function(x){return x.locations}],["Supplier",function(x){return x.suppliers}],["Jumlah unit",function(x){return x.qty}]];
  html+=card("Distribusi Barang per Tingkat",'<p class="mu">Rekap posisi terkini dari SO selesai. Barang yang sama dari supplier berbeda tetap dihitung sebagai identitas berbeda.</p>'+table(distributionByLocation(a,function(x){return x.tier||"Tingkat belum tercatat"}),cols));
  html+=card("Distribusi Barang per Sekat",table(distributionByLocation(a,function(x){return [x.area||"Area belum tercatat",x.rack||"Rak belum tercatat",x.tier||"Tingkat belum tercatat",x.section||x.code||"Sekat belum tercatat"].join(" · ")}),cols));
  html+=card("Distribusi Kombinasi Tingkat & Sekat",table(distributionByLocation(a,function(x){return [x.tier||"Tingkat belum tercatat",x.section||x.code||"Sekat belum tercatat"].join(" · ")}),cols));
  return html;
 }
 function issues(rs,cur){
  var out=[];
  rs.forEach(function(x){
   var master=x.id?A(S.locs).find(function(l){return l&&(String(l.id)===String(x.id)||String(l.kode)===String(x.code))}):null;
   if(x.notFound)out.push({kind:"Tidak ditemukan pada SO terbaru",x:x,why:"Posisi terakhir tercatat pada "+(x.lastKnownSession||"sesi sebelumnya")+" ("+(x.lastKnownDate||"tanggal tidak tersedia")+"). Lokasi ini hanya referensi historis, bukan posisi aktif."});
   if(!x.id&&!x.notFound)out.push({kind:"Lokasi belum tercatat",x:x,why:"Baris SO tidak memiliki rincian lokasi."});
   if(x.id&&!x.code)out.push({kind:"Kode lokasi kosong",x:x,why:"ID lokasi tersedia tetapi kode kosong."});
   if(x.id&&x.code&&!master)out.push({kind:"Kode lokasi tidak dikenal",x:x,why:"Kode/ID lokasi pada hasil SO tidak cocok dengan master lokasi."});
   if(x.id&&master&&!x.tier)out.push({kind:"Tingkat/lantai belum lengkap",x:x,why:"Lokasi belum memiliki informasi tingkat atau lantai."});
   if(x.id&&master&&!x.section)out.push({kind:"Sekat belum lengkap",x:x,why:"Lokasi belum memiliki informasi sekat."});
   if(x.id&&x.status==="Belum selesai dihitung")out.push({kind:"Lokasi belum selesai dihitung",x:x,why:"Rincian lokasi pada sesi SO belum ditandai selesai dihitung."});
   if(!x.itemId&&!x.sku)out.push({kind:"Identitas lemah",x:x,why:"Tidak ada itemId atau SKU."});
   if(x.supplier==="Tanpa supplier")out.push({kind:"Supplier belum terpetakan",x:x,why:"Supplier belum dapat dipastikan."});
   if(x.brand==="Tanpa merek")out.push({kind:"Merek belum tersedia",x:x,why:"Merek tidak ditemukan pada SO/katalog."});
  });
  var duplicateMap=new Map();
  rs.filter(function(x){return x.id&&!x.notFound}).forEach(function(x){
   var key=[x.soId,x.key,x.id].join("|");
   if(!duplicateMap.has(key))duplicateMap.set(key,[]);
   duplicateMap.get(key).push(x);
  });
  duplicateMap.forEach(function(list){
   if(list.length>1)out.push({kind:"Posisi berpotensi ganda",x:list[0],why:list.length+" baris identitas barang yang sama menunjuk lokasi yang sama dalam satu sesi SO. Periksa apakah baris tersebut memang duplikat atau pemecahan input."});
  });
  cur.filter(function(x){return x.conflict}).forEach(function(x){out.push({kind:"Konflik sesi terbaru",x:x,why:"Sesi dengan waktu terbaru memiliki posisi berbeda."})});
  return out;
 }
 function monitorPage(rs,cur,mv,iss){return card("Pusat Pemantauan & Validasi",'<div class="row"><button onclick="LR_SUITE_EXPORT_ISSUES()">Ekspor temuan CSV</button></div>'+'<div class="dash-stats">'+[...new Set(iss.map(function(x){return x.kind}))].map(function(k){return tile(k,iss.filter(function(x){return x.kind===k}).length,"Temuan")}).join("")+'</div>'+table(iss,[["Temuan",function(x){return '<span class="tg wa">'+esc(x.kind)+'</span>'}],["Barang",function(x){return esc(x.x.name)}],["Supplier",function(x){return esc(x.x.supplier)}],["Sesi",function(x){return esc(x.x.session)}],["Keterangan",function(x){return esc(x.why)}]])+'<p class="mu">Perubahan posisi tidak otomatis berarti salah penempatan. Sistem hanya menandai anomali data yang dapat dibuktikan.</p>')}
 function simulationGroups(rs){
  var a=filt(current(rs)).filter(function(x){return x.id&&!x.notFound&&!x.conflict&&x.qty>0}),groups=new Map();
  a.forEach(function(x){
   var name=[x.supplier,x.brand,x.category].join(" · "),key=[x.supplier,x.brand,x.category].join("|");
   if(!groups.has(key))groups.set(key,{key:key,name:name,supplier:x.supplier,brand:x.brand,category:x.category,items:new Map(),locations:new Set()});
   var g=groups.get(key);if(!g.items.has(x.key))g.items.set(x.key,{key:x.key,name:x.name,sku:x.sku,rows:[]});
   g.items.get(x.key).rows.push(x);g.locations.add(x.id);
  });
  return [...groups.values()].map(function(g){
   g.items=[...g.items.values()];
   g.spreadItems=g.items.filter(function(it){return new Set(it.rows.map(function(r){return r.id})).size>1}).length;
   g.benefitPoints=g.spreadItems*10+Math.max(0,g.locations.size-1)*2;
   g.riskFlags=[];
   if(g.supplier==="Tanpa supplier")g.riskFlags.push("Supplier belum terpetakan");
   if(g.items.some(function(it){return it.rows.some(function(r){return !r.code||!r.tier||!r.section})}))g.riskFlags.push("Metadata lokasi belum lengkap");
   g.riskPoints=g.riskFlags.length*10;
   g.score=Math.max(0,g.benefitPoints-g.riskPoints);
   return g;
  }).sort(function(a,b){return b.score-a.score||b.spreadItems-a.spreadItems||a.name.localeCompare(b.name,"id")});
 }
 function simulationResultHtml(r){
  if(!r)return "";
  var movementRows=r.movements.map(function(x){return {name:x.name,sku:x.sku,supplier:x.supplier,from:x.from,to:x.to,qty:x.qty}});
  return card("Hasil Simulasi & Rencana Perpindahan",'<div class="dash-stats">'+tile("Lokasi sebelum",r.beforeLocations,"Lokasi berbeda dalam kelompok")+tile("Lokasi sesudah",r.afterLocations,"Dalam skenario tujuan")+tile("Barang tersebar sebelum",r.beforeSpreadItems,"Barang pada lebih dari satu lokasi")+tile("Barang tersebar sesudah",r.afterSpreadItems,"Setelah skenario simulasi")+tile("Jumlah perpindahan",r.movements.length,"Tidak dijalankan ke data aktual")+tile("Skor prioritas",r.score,"Potensi konsolidasi dikurangi penalti data")+'</div><p><b>Tujuan:</b> '+esc(r.destinationCode)+' · '+esc(r.destinationName)+'</p><p><b>Status kapasitas:</b> <span class="tg '+(r.capacityStatus==="Dalam kapasitas tercatat"?"ok":"wa")+'">'+esc(r.capacityStatus)+'</span></p><p class="mu">Qty di tujuan sekarang: '+r.destinationCurrentQty+' · Qty rencana masuk: '+r.plannedQty+' · Kapasitas tercatat: '+(r.capacity===null?"Tidak tersedia":r.capacity)+' · Estimasi terpakai: '+(r.capacityPercent===null?"—":r.capacityPercent+"%")+'</p><p><b>Manfaat analisis:</b> '+r.benefitPoints+' · <b>Penalti data/kapasitas:</b> '+r.riskPoints+'</p><p class="mu">Catatan risiko: '+esc(r.risks.join("; ")||"Tidak ada kekurangan metadata yang terdeteksi.")+'</p>'+table(movementRows,[[ "Barang",function(x){return esc(x.name)}],["SKU",function(x){return esc(x.sku)}],["Supplier",function(x){return esc(x.supplier)}],["Dari",function(x){return esc(x.from)}],["Ke",function(x){return esc(x.to)}],["Qty",function(x){return x.qty}]])+'<div class="row"><button onclick="LR_SUITE_EXPORT_SIM()">Ekspor hasil simulasi CSV</button></div><p class="mu">Simulasi bersifat sementara. Tidak ada lokasi, stok, snapshot, atau hasil SO yang diubah.</p>');
 }
 function simulationPage(rs){
  var groups=simulationGroups(rs),destinations=A(S.locs).filter(function(x){return x&&!x.del&&(x.status||"Aktif")==="Aktif"&&x.id&&x.kode});
  var selected=groups.find(function(g){return g.key===simState.group})||groups[0];
  var groupOpts=groups.map(function(g){return '<option value="'+esc(encodeURIComponent(g.key))+'" '+(selected&&selected.key===g.key?"selected":"")+'>'+esc(g.name)+' · '+g.items.length+' barang · skor '+g.score+'</option>'}).join("");
  var destOpts=destinations.map(function(x){return '<option value="'+esc(x.id)+'" '+(simState.dest===x.id?"selected":"")+'>'+esc(x.kode)+' · '+esc(x.nama)+'</option>'}).join("");
  var ranked=groups.map(function(g){return {name:g.name,items:g.items.length,spread:g.spreadItems,locations:g.locations.size,benefit:g.benefitPoints,risk:g.riskPoints,score:g.score}});
  var html=filters(rs)+card("Simulasi & Rekomendasi",'<p class="mu">Pilih kelompok barang dan lokasi master sebagai tujuan alternatif. Rekomendasi hanya berdasarkan potensi penggabungan lokasi dan kelengkapan data; tidak mengasumsikan ukuran, berat, atau kapasitas. Simulasi tidak mengubah data aktual.</p><div class="row"><label>Kelompok barang<select id="lr-sim-group">'+(groupOpts||'<option value="">Belum ada kelompok</option>')+'</select></label><label>Lokasi tujuan alternatif<select id="lr-sim-dest"><option value="">Pilih lokasi tujuan</option>'+destOpts+'</select></label><button '+(groups.length&&destinations.length?'':'disabled')+' onclick="LR_SUITE_SIMULATE()">Buat simulasi rencana</button></div>'+table(ranked,[[ "Kelompok",function(x){return esc(x.name)}],["Barang unik",function(x){return x.items}],["Barang tersebar",function(x){return x.spread}],["Lokasi tersebar",function(x){return x.locations}],["Potensi",function(x){return x.benefit}],["Penalti data",function(x){return x.risk}],["Skor prioritas",function(x){return x.score}],["Saran",function(x){return x.spread>0?"Tinjau peluang pengelompokan":"Sudah terkonsentrasi"}]])+'<p class="mu">Skor prioritas = Potensi pengurangan sebaran dikurangi penalti data yang belum lengkap. Skor ini bukan penilaian keselamatan fisik atau instruksi pemindahan.</p>');
  if(simState.result)html+=simulationResultHtml(simState.result);
  return html;
 }
 function buildSimulationPlan(groupKey,destinationId){
  var group=simulationGroups(rows()).find(function(g){return g.key===groupKey}),dest=A(S.locs).find(function(x){return x&&x.id===destinationId&&!x.del&&(x.status||"Aktif")==="Aktif"});
  if(!group||!dest)return null;
  var movements=[];
  group.items.forEach(function(it){it.rows.filter(function(x){return x.id!==dest.id}).forEach(function(x){movements.push({key:it.key,name:it.name,sku:it.sku,supplier:x.supplier,from:x.code||x.locName,to:dest.kode,qty:x.qty})})});
  var allCurrent=current(rows()).filter(function(x){return x.id&&!x.notFound&&!x.conflict&&x.qty>0});
  var destinationCurrentQty=allCurrent.filter(function(x){return x.id===dest.id}).reduce(function(n,x){return n+x.qty},0);
  var plannedQty=movements.reduce(function(n,x){return n+x.qty},0);
  var rawCapacity=Number(V(dest.kapasitas,dest.capacity,dest.kapasitasUnit,dest.capacityUnits));
  var capacity=Number.isFinite(rawCapacity)&&rawCapacity>0?rawCapacity:null;
  var afterQty=destinationCurrentQty+plannedQty,capacityStatus=capacity===null?"Belum bisa diverifikasi · kapasitas tidak tersedia":afterQty>capacity?"Melebihi kapasitas tercatat":"Dalam kapasitas tercatat";
  var risks=group.riskFlags.slice(),riskPoints=group.riskPoints;
  if(capacity===null){risks.push("Kapasitas tujuan belum tercatat");riskPoints+=20}
  else if(afterQty>capacity){risks.push("Rencana melebihi kapasitas yang tercatat");riskPoints+=50}
  if(!dest.tingkat||!(dest.sekat||dest.section||dest.namaSekat)){risks.push("Metadata tingkat/sekat tujuan belum lengkap");riskPoints+=10}
  var benefitPoints=group.benefitPoints,score=Math.max(0,benefitPoints-riskPoints);
  return {group:group.name,destinationId:dest.id,destinationCode:dest.kode,destinationName:dest.nama,movements:movements,beforeLocations:group.locations.size,afterLocations:group.items.length?1:0,beforeSpreadItems:group.spreadItems,afterSpreadItems:0,plannedQty:plannedQty,destinationCurrentQty:destinationCurrentQty,capacity:capacity,capacityStatus:capacityStatus,capacityPercent:capacity===null?null:(afterQty/capacity*100).toFixed(1),benefitPoints:benefitPoints,riskPoints:riskPoints,score:score,risks:risks};
 }
 window.LR_SUITE_SAVE_MAP=function(){
  var width=Number(document.getElementById("lr-map-width")&&document.getElementById("lr-map-width").value),depth=Number(document.getElementById("lr-map-depth")&&document.getElementById("lr-map-depth").value);
  if(!Number.isFinite(width)||!Number.isFinite(depth)||width<=0||depth<=0)return alert("Masukkan panjang dan lebar gudang lebih dari 0 meter.");
  var positions={};
  document.querySelectorAll(".lr-map-pos").forEach(function(input){var id=input.dataset.locationId,axis=input.dataset.axis;if(!positions[id])positions[id]={};if(input.value.trim()!=="")positions[id][axis]=Number(input.value)});
  var invalid=Object.values(positions).filter(function(p){return Object.keys(p).length&&!(["x","y","w","d"].every(function(k){return Number.isFinite(p[k])})&&p.x>=0&&p.y>=0&&p.w>0&&p.d>0&&p.x+p.w<=width&&p.y+p.d<=depth)});
  if(invalid.length)return alert("Ada posisi/ukuran rak yang belum lengkap atau berada di luar batas denah. Periksa kembali X, Y, panjang, dan lebar.");
  try{window.localStorage.setItem("stockmaster_lr_physical_map_v1",JSON.stringify({width:width,depth:depth,positions:positions}))}catch(e){return alert("Pengaturan denah tidak dapat disimpan di browser ini.")};
  var e=document.getElementById("lr-suite-body");if(e)e.innerHTML=body();
 };
 window.LR_SUITE_SIMULATE=function(){
  var g=document.getElementById("lr-sim-group"),d=document.getElementById("lr-sim-dest");if(!g||!d||!g.value||!d.value)return alert("Pilih kelompok barang dan lokasi tujuan.");
  simState.group=decodeURIComponent(g.value);simState.dest=d.value;simState.result=buildSimulationPlan(simState.group,simState.dest);
  var e=document.getElementById("lr-suite-body");if(e)e.innerHTML=body();
 };
 window.LR_SUITE_EXPORT_SIM=function(){
  var r=simState.result;if(!r)return alert("Buat simulasi terlebih dahulu.");
  exportCSV("simulasi-lokasi-rak.csv",[["Kelompok","Tujuan","Lokasi sebelum","Lokasi sesudah","Barang tersebar sebelum","Barang tersebar sesudah","Jumlah perpindahan","Qty direncanakan","Kapasitas","Status kapasitas","Skor prioritas","Risiko"],[r.group,r.destinationCode,r.beforeLocations,r.afterLocations,r.beforeSpreadItems,r.afterSpreadItems,r.movements.length,r.plannedQty,r.capacity===null?"Tidak tersedia":r.capacity,r.capacityStatus,r.score,r.risks.join("; ")],["Barang","SKU","Supplier","Dari","Ke","Qty"],...r.movements.map(function(x){return [x.name,x.sku,x.supplier,x.from,x.to,x.qty]})]);
 };
 function exportCSV(name,data){var csv=data.map(function(r){return r.map(function(v){return '"'+String(v==null?"":v).replace(/"/g,'""')+'"'}).join(",")}).join("\r\n"),blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(url)},1000)}
 function reportsPage(rs,cur,mv,iss){var placed=cur.filter(function(x){return x.id&&!x.notFound}),data=[["Indikator","Nilai"],["Sesi SO selesai",sessions().length],["Barang terpetakan",new Set(placed.map(function(x){return x.key})).size],["Lokasi terpakai",new Set(placed.map(function(x){return x.id})).size],["Perubahan posisi",mv.length],["Temuan validasi",iss.length],["Tidak ditemukan",cur.filter(function(x){return x.notFound}).length]];return card("Dashboard & Laporan",'<div class="row"><button onclick="LR_SUITE_EXPORT()">Ekspor ringkasan CSV</button><button class="g" onclick="LR_SUITE_EXPORT_HISTORY()">Ekspor riwayat CSV</button></div>'+table(data.slice(1).map(function(x){return {name:x[0],value:x[1]}}),[["Indikator",function(x){return esc(x.name)}],["Nilai",function(x){return esc(x.value)}]])+'<p class="mu">Sesi gabungan beberapa supplier tetap dihitung satu sesi SO.</p>')}

 function analysisPage(rs,mv){
  rs=filt(rs);
  var obs=observations(rs),changes=[],classes=[],rackStats=new Map(),spread=[];
  function qty(o){return o.rows.reduce(function(n,r){return n+(Number(r.qty)||0)},0)}
  function racks(o){return [...new Set(o.rows.filter(function(r){return r.id&&!r.notFound}).map(function(r){return [r.area||"Area tidak tercatat",r.rack||"Rak belum tercatat"].join(" · ")}))]}
  obs.forEach(function(g){
   var seq=g.obs.filter(function(o){return !o.conflict});
   for(var i=1;i<seq.length;i++){
    var a=seq[i-1],b=seq[i];if(a.time===b.time)continue;
    var ap=a.positions.join("|"),bp=b.positions.join("|"),aq=qty(a),bq=qty(b),kind;
    if(a.notFound&&!b.notFound)kind="Baru ditemukan kembali";
    else if(!a.notFound&&b.notFound)kind="Tidak ditemukan";
    else if(a.notFound&&b.notFound)kind="Tetap tidak ditemukan";
    else if(ap!==bp)kind="Pindah lokasi";
    else if(aq!==bq)kind="Jumlah berubah";
    else kind="Tetap";
    classes.push({name:b.rows[0].name,supplier:b.rows[0].supplier,from:a.session,to:b.session,kind:kind,oldQty:aq,newQty:bq});
    if(!a.notFound&&!b.notFound){
     var before=racks(a),after=racks(b),all=new Set(before.concat(after));
     all.forEach(function(k){
      if(!rackStats.has(k))rackStats.set(k,{name:k,checks:0,changes:0});
      var z=rackStats.get(k);z.checks++;
      if(before.indexOf(k)!==-1!== (after.indexOf(k)!==-1))z.changes++;
     });
     if(ap!==bp)changes.push({key:g.key,name:b.rows[0].name,supplier:b.rows[0].supplier,from:a,to:b});
    }
   }
  });
  var latest=current(rs).filter(function(x){return x.id&&!x.notFound&&x.qty>0}),byItem=new Map();
  latest.forEach(function(x){if(!byItem.has(x.key))byItem.set(x.key,[]);byItem.get(x.key).push(x)});
  byItem.forEach(function(a){var locs=[...new Set(a.map(function(x){return x.id||x.code}))];if(locs.length>1)spread.push({name:a[0].name,supplier:a[0].supplier,sku:a[0].sku,locations:a.map(function(x){return x.code||x.locName}).join(", "),count:locs.length})});
  var byRack=new Map();
  latest.forEach(function(x){var k=[x.area||"Area tidak tercatat",x.rack||"Rak belum tercatat"].join(" · ");if(!byRack.has(k))byRack.set(k,{name:k,items:new Set(),qty:0});byRack.get(k).items.add(x.key);byRack.get(k).qty+=x.qty});
  var rowsRack=[...byRack.values()].map(function(x){var stat=rackStats.get(x.name)||{checks:0,changes:0};return {name:x.name,items:x.items.size,qty:x.qty,moves:stat.changes,stability:stat.checks?((stat.checks-stat.changes)/stat.checks*100).toFixed(1)+"%":"Belum cukup riwayat"}}).sort(function(a,b){return b.moves-a.moves||a.name.localeCompare(b.name,"id")});
  var active=!!(st.q||st.supplier||st.brand||st.category||st.period),trendSessions=sessions().filter(function(s){return !active||rs.some(function(x){return x.soId===String(s.id)})});
  var trends=trendSessions.map(function(s){var sr=rs.filter(function(x){return x.soId===String(s.id)&&x.id&&!x.notFound&&x.qty>0});return {session:String(V(s.no,s.id)),date:date(s),items:new Set(sr.map(function(x){return x.key})).size,locations:new Set(sr.map(function(x){return x.id})).size,qty:sr.reduce(function(n,x){return n+x.qty},0)}});
  return card("Perubahan Isi Rak",'<p class="mu">Kategori perubahan hanya dibandingkan antarobservasi SO selesai. Barang yang tidak tercatat tanpa penanda eksplisit tidak otomatis dianggap hilang.</p>'+table(classes,[[ "Barang",function(x){return esc(x.name)}],["Supplier",function(x){return esc(x.supplier)}],["Dari SO",function(x){return esc(x.from)}],["Ke SO",function(x){return esc(x.to)}],["Klasifikasi",function(x){return esc(x.kind)}],["Qty lama",function(x){return x.oldQty}],["Qty baru",function(x){return x.newQty}]]) )+
  card("Rak Paling Sering Berubah & Stabil",table(rowsRack,[[ "Area · Rak",function(x){return esc(x.name)}],["Barang unik",function(x){return x.items}],["Unit",function(x){return x.qty}],["Perubahan",function(x){return x.moves}],["Stabilitas",function(x){return esc(x.stability)}]]))+
  card("Barang Tersebar di Beberapa Lokasi",table(spread,[[ "Barang",function(x){return esc(x.name)}],["SKU",function(x){return esc(x.sku)}],["Supplier",function(x){return esc(x.supplier)}],["Jumlah lokasi",function(x){return x.count}],["Lokasi",function(x){return esc(x.locations)}]]))+
  card("Tren Kepadatan Lokasi per SO",'<p class="mu">Tren dihitung per sesi SO selesai. Sesi gabungan beberapa supplier tetap satu observasi.</p>'+table(trends,[[ "Sesi SO",function(x){return esc(x.session)}],["Tanggal",function(x){return esc(x.date)}],["Barang unik",function(x){return x.items}],["Lokasi terpakai",function(x){return x.locations}],["Jumlah unit",function(x){return x.qty}]]));
 }
 function comparePage(rs){
  var ss=sessions(),opts=ss.map(function(s){return '<option value="'+esc(s.id)+'">'+esc(V(s.no,s.id))+' · '+esc(date(s))+'</option>'}).join("");
  return card("Perbandingan Dua SO",'<p class="mu">Pilih dua sesi SO selesai untuk membandingkan identitas dan posisi barang. Tidak mengubah arsip.</p><div class="row"><select id="lr-compare-a">'+opts+'</select><select id="lr-compare-b">'+opts+'</select><button onclick="LR_SUITE_COMPARE()">Bandingkan</button></div><div id="lr-compare-result" class="mu">Pilih dua sesi lalu tekan Bandingkan.</div>');
 }
 function doCompare(aId,bId){
  var rs=rows(),a=rs.filter(function(x){return x.soId===aId}),b=rs.filter(function(x){return x.soId===bId}),map=function(xs){var m=new Map();xs.forEach(function(x){if(!m.has(x.key))m.set(x.key,[]);m.get(x.key).push(x)});return m},am=map(a),bm=map(b),keys=new Set([...am.keys(),...bm.keys()]),out=[];
  keys.forEach(function(k){var x=am.get(k)||[],y=bm.get(k)||[],pos=function(z){return [...new Set(z.map(function(t){return t.id||t.code}).filter(Boolean))].sort().join("|")},p=pos(x),q=pos(y),xm=x.length>0&&x.every(function(t){return t.notFound}),ym=y.length>0&&y.every(function(t){return t.notFound}),kind=!x.length?"Tidak tercatat di SO pertama (cakupan tidak diketahui)":!y.length?"Tidak tercatat di SO kedua (cakupan tidak diketahui)":xm&&!ym?"Baru ditemukan pada SO kedua":!xm&&ym?"Tidak ditemukan pada SO kedua":xm&&ym?"Tidak ditemukan pada kedua SO":p!==q?"Posisi berubah":x.reduce(function(n,t){return n+t.qty},0)!==y.reduce(function(n,t){return n+t.qty},0)?"Jumlah berubah":"Tetap";out.push({name:(y[0]||x[0]).name,supplier:(y[0]||x[0]).supplier,kind:kind,old:p||"—",next:q||"—"})});
  return out;
 }
 window.LR_SUITE_COMPARE=function(){var a=document.getElementById("lr-compare-a").value,b=document.getElementById("lr-compare-b").value,e=document.getElementById("lr-compare-result");if(!a||!b||a===b){e.textContent="Pilih dua sesi SO yang berbeda.";return}var data=doCompare(a,b);e.innerHTML=table(data,[["Barang",function(x){return esc(x.name)}],["Supplier",function(x){return esc(x.supplier)}],["Status",function(x){return esc(x.kind)}],["Posisi SO pertama",function(x){return esc(x.old)}],["Posisi SO kedua",function(x){return esc(x.next)}]])};
 window.LR_SUITE_EXPORT_ISSUES=function(){var rs=rows(),cur=current(rs),iss=issues(rs,cur);exportCSV("temuan-validasi-lokasi.csv",[["Temuan","Barang","Supplier","Sesi","Keterangan"],...iss.map(function(x){return [x.kind,x.x.name,x.x.supplier,x.x.session,x.why]})])};
 var mods=[["dashboard","Dashboard & Laporan"],["manage","Kelola Lokasi"],["map","Peta Gudang"],["search","Pencarian & Pelacakan"],["history","Riwayat & Pergerakan"],["racks","Analisis Rak & Area"],["groups","Supplier, Merek & Kategori"],["monitor","Pemantauan & Validasi"],["simulation","Simulasi & Rekomendasi"]];
 function legacyManagePage(){if(!originalPage)return "<div class=em>Kelola Lokasi tidak tersedia.</div>";var legacyState=window.LOKASI_RAK&&window.LOKASI_RAK.tab;try{if(window.LOKASI_RAK)window.LOKASI_RAK.tab="manage";var html=originalPage();try{var doc=new DOMParser().parseFromString(String(html||""),"text/html"),node=doc.getElementById("lr-body");if(node)return node.innerHTML}catch(e){}return String(html||"")}finally{if(window.LOKASI_RAK&&legacyState)window.LOKASI_RAK.tab=legacyState}}
 function body(){var rs=rows(),cur=current(rs),mv=moves(rs),iss=issues(rs,cur);switch(st.tab){case "manage":return legacyManagePage();case "map":return mapPage(rs);case "search":return searchPage(rs);case "history":return historyPage(rs,mv);case "racks":return rackPage(rs,mv)+analysisPage(rs,mv)+comparePage(rs);case "groups":return groupsPage(rs);case "monitor":return monitorPage(rs,cur,mv,iss);case "simulation":return simulationPage(rs);default:return dashboard(rs,cur,mv,iss)}}
 window.LR_SUITE_OPEN_LOCATION=function(code){st.q=String(code||"");st.tab="search";window.render()};
 window.LR_SUITE_TAB=function(k){if(k==="reports")k="dashboard";if(mods.some(function(x){return x[0]===k})){st.tab=k;window.render()}};
 window.LR_SUITE_FILTER=function(k,v){st[k]=v;if(k==="supplier")st.category="";var e=document.getElementById("lr-suite-body");if(e)e.innerHTML=body()};
 window.LR_SUITE_RESET=function(){st.q=st.supplier=st.brand=st.category=st.period="";var e=document.getElementById("lr-suite-body");if(e)e.innerHTML=body()};
 window.LR_SUITE_EXPORT=function(){var rs=rows(),cur=current(rs),mv=moves(rs),iss=issues(rs,cur),d=dashboardData(rs,cur,mv,iss);exportCSV("ringkasan-lokasi-rak.csv",[["Indikator","Nilai"],["Sesi SO selesai",d.sessions.length],["Barang terpetakan",new Set(d.placed.map(function(x){return x.key})).size],["Lokasi terpakai",new Set(d.placed.map(function(x){return x.id})).size],["Perubahan posisi",d.moves.length],["Temuan validasi",d.issues.length]])};
 window.LR_SUITE_EXPORT_HISTORY=function(){exportCSV("riwayat-lokasi-rak.csv",[["Tanggal","Sesi","Supplier","Merek","Kategori","Barang","SKU","Kode lokasi","Nama lokasi","Area","Rak","Tingkat","Sekat","Qty","Status"],...filt(rows()).map(function(x){return [x.date,x.session,x.supplier,x.brand,x.category,x.name,x.sku,x.code,x.locName,x.area,x.rack,x.tier,x.section,x.qty,x.status]})])};
 window.lokasiRakPage=function(){return '<div class="lr-suite-head"><div><h2>Lokasi & Rak</h2><div class="sub">9 modul terintegrasi · otomatis dari Stock Opname selesai</div></div><span class="tg ok">Hanya baca</span></div><div class="lr-suite-nav">'+mods.map(function(x){return '<button class="'+(st.tab===x[0]?"":"g")+'" onclick="LR_SUITE_TAB(\''+x[0]+'\')">'+esc(x[1])+'</button>'}).join("")+'</div><div id="lr-suite-body">'+body()+'</div>'};
})();