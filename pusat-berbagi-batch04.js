/* Pusat Berbagi PRO — batch 04 (fitur 31–40). */
(function(){
 if(window.__PB_ANALYTICS_BATCH04__)return;window.__PB_ANALYTICS_BATCH04__=true;
 const esc4=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const state={stats:{},compare:null,busy:false,error:""};
 const links=()=>Array.isArray(PB.links)?PB.links:[];
 const fmt=v=>v?new Date(v).toLocaleString("id-ID"):"Belum ada akses";
 const bar=(obj)=>{const entries=Object.entries(obj||{}).sort((a,b)=>a[0].localeCompare(b[0])).slice(-12),max=Math.max(1,...entries.map(x=>x[1]));return entries.length?'<div class="pb-analytics-bars">'+entries.map(([k,v])=>'<div><span>'+esc4(k)+'</span><i><b style="width:'+Math.max(2,Math.round(v/max*100))+'%"></b></i><strong>'+v+'</strong></div>').join("")+'</div>':'<p class="mu">Belum ada data.</p>'};
 async function getStats(id){
  const r=await pbCall({action:"stats",id,timezoneOffset:-new Date().getTimezoneOffset()});
  if(!r?.ok)throw new Error(r?.message||"Analitik belum tersedia");
  return r;
 }
 window.pbStats4=async id=>{
  if(state.busy)return;state.busy=true;state.error="";render();
  try{state.stats[id]=await getStats(id)}catch(e){state.error=e.message||"Gagal memuat analitik"}
  state.busy=false;render();
 };
 window.pbCompare4=async()=>{
  const a=document.getElementById("pb-compare-a")?.value,b=document.getElementById("pb-compare-b")?.value;
  if(!a||!b||a===b){toast("Pilih dua link yang berbeda.");return}
  state.busy=true;state.error="";state.compare=null;render();
  try{const [left,right]=await Promise.all([getStats(a),getStats(b)]);state.compare={a,b,left,right}}
  catch(e){state.error=e.message||"Perbandingan gagal dimuat"}
  state.busy=false;render();
 };
 function statBlock(id,s){
  const downloads=(s.recentEvents||[]).filter(e=>e.event==="download").slice(0,10);
  return '<div class="pb-analytics-detail"><b>'+esc4(links().find(l=>l.id===id)?.title||"Link")+'</b>'+
   '<div class="pb-analytics-grid">'+
   '<div><small>Total akses berhasil</small><strong>'+Number(s.totalViews||0).toLocaleString("id-ID")+'</strong></div>'+
   '<div><small>Perkiraan sesi pengunjung</small><strong>'+Number(s.uniqueVisitors||0).toLocaleString("id-ID")+'</strong></div>'+
   '<div><small>Unduhan tercatat</small><strong>'+Number(s.downloads||0).toLocaleString("id-ID")+'</strong></div>'+
   '<div><small>PIN gagal</small><strong>'+Number(s.failedPin||0).toLocaleString("id-ID")+'</strong></div></div>'+
   '<p class="mu">Akses pertama: '+esc4(fmt(s.firstAccess))+'<br>Akses terakhir: '+esc4(fmt(s.lastAccess))+'</p>'+
   '<div class="pb-analytics-two"><div><b>Akses per jam (waktu perangkat)</b>'+bar(s.byHour)+'</div><div><b>Akses per hari</b>'+bar(s.byDay)+'</div></div>'+
   '<div><b>Akses per bagian</b>'+bar(s.bySection)+'</div>'+
   '<div class="pb-download-history"><b>Riwayat unduhan terbaru</b>'+(downloads.length?downloads.map(e=>'<p><small>'+esc4(e.section||"Bagian")+' · '+esc4(fmt(e.created_at))+'</small></p>').join(""):'<p class="mu">Belum ada unduhan tercatat.</p>')+'</div></div>';
 }
 function comparison(){
  if(!state.compare)return "";
  const {a,b,left,right}=state.compare;
  const rows=[["Total akses",left.totalViews,right.totalViews],["Sesi pengunjung (perkiraan)",left.uniqueVisitors,right.uniqueVisitors],["Unduhan",left.downloads,right.downloads],["PIN gagal",left.failedPin,right.failedPin]];
  return '<div class="pb-analytics-detail"><b>Perbandingan aktivitas</b><div class="tw"><table><thead><tr><th>Ukuran</th><th>'+esc4(links().find(l=>l.id===a)?.title||"Link A")+'</th><th>'+esc4(links().find(l=>l.id===b)?.title||"Link B")+'</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+Number(r[1]||0).toLocaleString("id-ID")+'</td><td>'+Number(r[2]||0).toLocaleString("id-ID")+'</td></tr>').join("")+'</tbody></table></div></div>';
 }
 window.pbAnalytics4=function(){
  const L=links();
  return '<section class="card pb-analytics4"><div class="pb-analytics4-head"><div><b>Analitik aktivitas link</b><p class="mu">Statistik diambil dari log server; pengunjung unik adalah perkiraan sesi browser, bukan identitas orang.</p></div><span class="tg '+(state.busy?"wa":"ok")+'">'+(state.busy?"Memuat":"Siap")+'</span></div>'+
   '<div class="row"><select id="pb-compare-a"><option value="">Pilih link pertama</option>'+L.map(l=>'<option value="'+esc4(l.id)+'">'+esc4(l.title)+'</option>').join("")+'</select><select id="pb-compare-b"><option value="">Pilih link kedua</option>'+L.map(l=>'<option value="'+esc4(l.id)+'">'+esc4(l.title)+'</option>').join("")+'</select><button class="g" onclick="pbCompare4()" '+(state.busy?"disabled":"")+' >Bandingkan</button></div>'+
   (state.error?'<p class="er">'+esc4(state.error)+'</p>':"")+
   '<div class="pb-analytics-list">'+L.map(l=>{const s=state.stats[l.id];return '<div><div><b>'+esc4(l.title)+'</b><small>'+ (s?Number(s.totalViews||0).toLocaleString("id-ID")+' akses · '+Number(s.downloads||0).toLocaleString("id-ID")+' unduhan':'Statistik belum dimuat')+'</small></div><button class="g" onclick="pbStats4(\''+l.id+'\')" '+(state.busy?"disabled":"")+'>'+(s?"Perbarui":"Lihat analitik")+'</button></div>'}).join("")+'</div>'+
   L.filter(l=>state.stats[l.id]).map(l=>statBlock(l.id,state.stats[l.id])).join("")+comparison()+'</section>';
 };
 const oldPage=pbPage;
 pbPage=function(){if(!AU||pendamping())return oldPage();return oldPage()+window.pbAnalytics4()};
 const st=document.createElement("style");st.id="pb-analytics-batch04-style";st.textContent='.pb-analytics4{border-color:rgba(161,92,255,.3)}.pb-analytics4-head{display:flex;justify-content:space-between;gap:10px;align-items:center}.pb-analytics4-head p{margin:4px 0 12px}.pb-analytics-list>div{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--edge)}.pb-analytics-list small{display:block;color:var(--mu);font-size:11px}.pb-analytics-detail{margin-top:14px;padding:12px;border:1px solid var(--edge);border-radius:14px}.pb-analytics-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:10px 0}.pb-analytics-grid>div{padding:10px;border-radius:10px;background:rgba(59,156,255,.08)}.pb-analytics-grid small{display:block;color:var(--mu);font-size:11px}.pb-analytics-grid strong{font-size:20px}.pb-analytics-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.pb-analytics-bars{display:flex;flex-direction:column;gap:6px;margin:8px 0}.pb-analytics-bars>div{display:grid;grid-template-columns:55px 1fr 24px;gap:8px;align-items:center;font-size:11px}.pb-analytics-bars i{height:8px;background:rgba(130,160,200,.16);border-radius:8px;overflow:hidden}.pb-analytics-bars i b{display:block;height:100%;background:linear-gradient(90deg,#3b82f6,#22d3ee)}.pb-analytics-bars strong{text-align:right}@media(max-width:760px){.pb-analytics-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pb-analytics-two{grid-template-columns:1fr}.pb-analytics4 .row select{flex:1;min-width:120px}}';
 document.head.appendChild(st);
})();
