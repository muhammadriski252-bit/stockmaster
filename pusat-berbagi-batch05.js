/* Pusat Berbagi PRO — batch 05 (fitur 41–50). */
(function(){
 if(window.__PB_SECURITY_BATCH05__)return;window.__PB_SECURITY_BATCH05__=true;
 const state={rows:[],checkedAt:null,busy:false,error:""};
 const esc5=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const meta=l=>l.pb_meta||{};
 const links=()=>Array.isArray(PB.links)?PB.links:[];
 window.pbWatermark5=async id=>{
  const l=links().find(x=>x.id===id);if(!l)return;
  const v=prompt("Teks watermark yang tampil di halaman penerima (maksimal 80 karakter):",meta(l).watermark||"");
  if(v===null)return;
  try{const r=await pbCall({action:"update",id,meta:{watermark:v.slice(0,80)}});if(!r?.ok)throw new Error(r.message||"Gagal");await pbLoad();toast(v?"Watermark disimpan.":"Watermark dihapus.")}catch(e){toast(e.message||"Gagal menyimpan watermark.")}
 };
 window.pbSecurityCheck5=async()=>{
  if(state.busy)return;state.busy=true;state.error="";render();
  try{
   const seen=await getK("pb_security_seen")||{first:{},last:{}};
   seen.first=seen.first||{};seen.last=seen.last||{};
   const results=[];
   for(let i=0;i<links().length;i+=8){
    const batch=links().slice(i,i+8);
    const got=await Promise.all(batch.map(async l=>{
     try{return {link:l,stats:await pbCall({action:"stats",id:l.id,timezoneOffset:-new Date().getTimezoneOffset()})}}
     catch(e){return {link:l,stats:null,error:e.message||"Statistik gagal dimuat"}}
    }));
    results.push(...got);
   }
   const notices=[];
   for(const row of results){
    const {link,stats}=row;if(!stats?.ok)continue;
    if(stats.firstAccess&&!seen.first[link.id]){
      notices.push("Link pertama kali dibuka: "+link.title);
      seen.first[link.id]=true;
    }
    const events=stats.recentEvents||[];
    if(seen.last[link.id]){
      const fresh=events.filter(e=>e.event==="download"&&new Date(e.created_at)>new Date(seen.last[link.id]));
      if(fresh.length)notices.push(fresh.length+" unduhan baru pada "+link.title);
    }
    const latest=events.map(e=>e.created_at).sort().at(-1);
    if(latest)seen.last[link.id]=latest;
   }
   await put("pb_security_seen",seen);
   state.rows=results;state.checkedAt=new Date().toISOString();
   notices.slice(0,5).forEach(x=>toast(x));
  }catch(e){state.error=e.message||"Pemeriksaan keamanan gagal"}
  state.busy=false;render();
 };
 window.pbSecurity5=function(){
  const L=links(),warnings=[];
  for(const l of L){
   const m=meta(l),w=[];
   if(!l.pin)w.push("Tanpa PIN");
   if(!l.expires_at)w.push("Tanpa kedaluwarsa");
   if(l.download)w.push("Unduhan diizinkan");
   if((l.menus||[]).length>=4)w.push("Semua menu dibagikan");
   if(!m.watermark)w.push("Tanpa watermark");
   if(w.length)warnings.push({title:l.title,items:w});
  }
  const events=state.rows.flatMap(r=>(r.stats?.recentEvents||[]).map(e=>({...e,title:r.link.title})))
   .sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))).slice(0,30);
  const anomalies=state.rows.flatMap(r=>(r.stats?.anomalies||[]).map(a=>({title:r.link.title,text:a})));
  const escList=arr=>arr.map(x=>"<li>"+esc5(x)+"</li>").join("");
  return '<section class="card pb-security5"><div class="pb-security5-head"><div><b>Pemeriksaan keamanan & aktivitas</b><p class="mu">Pemeriksaan hanya membaca log dan konfigurasi link.</p></div><button class="g" onclick="pbSecurityCheck5()" '+(state.busy?"disabled":"")+'>'+(state.busy?"Memeriksa…":"Periksa sekarang")+'</button></div>'+
   '<div class="pb-security5-note"><b>Proteksi PIN aktif:</b> maksimal 5 percobaan gagal dalam 15 menit; percobaan berikutnya ditahan sampai jendela 15 menit berakhir.</div>'+
   (state.error?'<p class="er">'+esc5(state.error)+'</p>':"")+
   '<div class="pb-security5-section"><b>Konfigurasi yang perlu ditinjau ('+warnings.length+')</b>'+(warnings.length?warnings.map(w=>'<div><b>'+esc5(w.title)+'</b><ul>'+escList(w.items)+'</ul></div>').join(""):'<p class="ok">Tidak ditemukan konfigurasi berisiko pada daftar link.</p>')+'</div>'+
   '<div class="pb-security5-section"><b>Pola akses tidak biasa</b>'+(anomalies.length?anomalies.map(a=>'<p class="wa"><b>'+esc5(a.title)+':</b> '+esc5(a.text)+'</p>').join(""):'<p class="mu">Belum ada pola tidak biasa yang terdeteksi pada log yang tersedia.</p>')+'</div>'+
   '<div class="pb-security5-section"><b>Log keamanan terbaru</b>'+(events.length?events.map(e=>'<div class="pb-security5-event"><span><b>'+esc5(e.title)+'</b> · '+esc5(e.event==="pin"?"PIN":e.event==="download"?"Unduhan":"Akses")+' · '+esc5(e.result||"success")+'</span><small>'+esc5(new Date(e.created_at).toLocaleString("id-ID"))+'</small></div>').join(""):'<p class="mu">Belum ada log yang dimuat. Tekan Periksa sekarang.</p>')+'</div>'+
   '<p class="mu" style="font-size:11px">Notifikasi akses pertama dan unduhan baru muncul saat Admin menjalankan pemeriksaan. Terakhir diperiksa: '+esc5(state.checkedAt?new Date(state.checkedAt).toLocaleString("id-ID"):"Belum pernah")+'</p></section>';
 };
 const oldPage=pbPage;
 pbPage=function(){
  if(!AU||pendamping())return oldPage();
  const buttons=links().map(l=>'<div class="pb-security5-link"><b>'+esc5(l.title)+'</b><small>'+esc5(meta(l).watermark?"Watermark: "+meta(l).watermark:"Watermark belum diatur")+'</small><button class="g" onclick="pbWatermark5(\''+l.id+'\')">Atur watermark</button></div>').join("");
  return oldPage()+'<section class="card pb-security5"><b>Watermark halaman penerima</b><p class="mu">Watermark tampil pada halaman publik; label internal penerima tetap rahasia.</p>'+(buttons||'<p class="mu">Belum ada link.</p>')+'</section>'+window.pbSecurity5();
 };
 const st=document.createElement("style");st.id="pb-security-batch05-style";st.textContent='.pb-security5{border-color:rgba(242,184,75,.3)}.pb-security5-head{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}.pb-security5-head p{margin:4px 0 10px}.pb-security5-note{padding:10px;border-radius:10px;background:rgba(242,184,75,.1);font-size:12px;margin:10px 0}.pb-security5-section{padding:10px 0;border-top:1px solid var(--edge)}.pb-security5-section ul{margin:5px 0}.pb-security5-event{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid var(--edge);font-size:12px}.pb-security5-event small{color:var(--mu);text-align:right}.pb-security5-link{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--edge);flex-wrap:wrap}.pb-security5-link small{color:var(--mu);flex:1;min-width:140px}@media(max-width:760px){.pb-security5-event{display:block}.pb-security5-event small{display:block;text-align:left}}';
 document.head.appendChild(st);
})();
