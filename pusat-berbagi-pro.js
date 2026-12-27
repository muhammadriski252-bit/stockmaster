/* Pusat Berbagi PRO — batch 01 (fitur 1–10).
 * Read-only dashboard. Tidak mengubah token, izin, link, atau data sumber.
 */
(function(){
  if (window.__PB_DASH_BATCH01__) return;
  window.__PB_DASH_BATCH01__ = true;
  let cache = null, loadedAt = 0, busy = false, errorText = "";
  const escPB = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const datePB = v => { const d = new Date(v); return Number.isNaN(+d) ? "—" : d.toLocaleString("id-ID"); };
  const activePB = l => !!l.is_active && !l.revoked_at && (!l.expires_at || new Date(l.expires_at) > new Date());
  const statusPB = l => l.revoked_at || l.is_active === false ? "Dicabut" : l.expires_at && new Date(l.expires_at) <= new Date() ? "Kedaluwarsa" : "Aktif";
  const dayKey = v => { const d = new Date(v); return Number.isNaN(+d) ? "" : d.toLocaleDateString("sv-SE"); };
  const monthKey = v => { const d = new Date(v); return Number.isNaN(+d) ? "" : d.toLocaleDateString("sv-SE",{year:"numeric",month:"2-digit"}); };
  function card(label,value,sub){return '<div class="pb-dash-stat"><span>'+escPB(label)+'</span><b>'+escPB(value)+'</b><small>'+escPB(sub||"")+'</small></div>'}
  function bars(data, labelFn){
    const vals = [...data.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-7), max = Math.max(1,...vals.map(x=>x[1]));
    if(!vals.length) return '<p class="mu">Belum ada data akses.</p>';
    return '<div class="pb-dash-bars">'+vals.map(([k,v])=>'<div class="pb-dash-barrow"><span>'+escPB(labelFn(k))+'</span><div><i style="width:'+Math.max(2,Math.round(v/max*100))+'%"></i></div><b>'+v+'</b></div>').join("")+'</div>';
  }
  function dashboardHTML(){
    const links = Array.isArray(PB.links) ? PB.links : [];
    const active = links.filter(activePB).length, revoked = links.filter(l=>!!l.revoked_at || l.is_active===false).length;
    const expired = links.filter(l=>!l.revoked_at && l.is_active!==false && l.expires_at && new Date(l.expires_at)<=new Date()).length;
    const ready = !!cache, rows = ready ? cache.rows : [];
    const views = rows.filter(x=>x.event==="view");
    const byLink = new Map();
    for(const x of views) byLink.set(x.id,(byLink.get(x.id)||0)+1);
    const top = [...byLink.entries()].sort((a,b)=>b[1]-a[1])[0];
    const topLink = top && links.find(l=>l.id===top[0]);
    const days = new Map(), months = new Map(), sections = new Map();
    for(const x of views){const d=dayKey(x.created_at),m=monthKey(x.created_at);if(d)days.set(d,(days.get(d)||0)+1);if(m)months.set(m,(months.get(m)||0)+1);if(x.section)sections.set(x.section,(sections.get(x.section)||0)+1)}
    const recent = [...rows].sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))).slice(0,8);
    const menuNames = {katalog:"Katalog Foto",opname:"Stock Opname",penanganan:"Penanganan Barang",lokasi:"Lokasi dan Rak"};
    return '<section class="card pb-dash-card"><div class="pb-dash-head"><div><b>Dashboard Pusat Berbagi</b><p class="mu">Ringkasan link dan aktivitas akses baca-saja.</p></div><button class="g" onclick="pbDashboardLoad()" '+(busy?'disabled':'')+'>'+(busy?'Memuat…':'Perbarui statistik')+'</button></div>'+
      '<div class="pb-dash-grid">'+card("Link aktif",active,"Dari "+links.length+" link")+
      card("Link kedaluwarsa",expired,"Tidak termasuk link dicabut")+
      card("Link dicabut",revoked,"Akses sudah dinonaktifkan")+
      card("Total akses berhasil",ready?views.length:"—",ready?"Dari log yang berhasil dimuat":"Muat statistik untuk melihat")+
      card("Link paling sering dibuka",topLink?topLink.title:"—",top?top[1]+" akses berhasil":"Belum ada data")+
      card("Bagian paling sering dibuka",ready&&sections.size?[...sections.entries()].sort((a,b)=>b[1]-a[1]).map(x=>menuNames[x[0]]||x[0])[0]:"—","Berdasarkan log akses")+
      card("Link tanpa kedaluwarsa",links.filter(l=>activePB(l)&&!l.expires_at).length,"Link aktif tanpa tanggal akhir")+
      card("Link dengan PIN",links.filter(l=>!!l.pin).length,"Perlindungan PIN aktif")+'</div>'+
      '<div class="pb-dash-two"><div><b>Aktivitas harian</b>'+ (ready?bars(days,k=>k.slice(5)):'<p class="mu">Muat statistik untuk melihat grafik.</p>')+'</div>'+
      '<div><b>Aktivitas bulanan</b>'+ (ready?bars(months,k=>k):'<p class="mu">Muat statistik untuk melihat grafik.</p>')+'</div></div>'+
      '<div class="pb-dash-two"><div><b>Akses berdasarkan bagian</b>'+(ready&&sections.size?bars(sections,k=>menuNames[k]||k):'<p class="mu">Belum ada data akses.</p>')+'</div>'+
      '<div><b>Aktivitas terbaru</b><div class="pb-dash-recent">'+(ready&&recent.length?recent.map(x=>'<div><span>'+escPB(x.event==="pin"?"Percobaan PIN":"Link dibuka")+' · '+escPB(menuNames[x.section]||x.section||"—")+'</span><small>'+datePB(x.created_at)+'</small></div>').join(""):'<p class="mu">Belum ada aktivitas.</p>')+'</div></div></div>'+
      '<p class="mu pb-dash-foot">'+(ready?'Statistik dihitung dari maksimal 50 catatan terbaru per link. Terakhir dimuat: '+datePB(loadedAt):'Statistik akses belum dimuat. Daftar link tetap dapat digunakan seperti biasa.')+(errorText?' · '+escPB(errorText):'')+'</p></section>';
  }
  window.pbDashboardLoad = async function(){
    if(busy) return;
    if(!Array.isArray(PB.links)){toast("Daftar link belum tersedia.");return}
    busy=true; errorText=""; render();
    const links=PB.links.slice(0,100), all=[];
    try{
      for(let i=0;i<links.length;i+=8){
        const group=links.slice(i,i+8);
        const got=await Promise.all(group.map(async l=>{
          try{const r=await pbCall({action:"logs",id:l.id});return (r.logs||[]).map(x=>({...x,id:l.id,title:l.title}));}
          catch(e){return []}
        }));
        got.forEach(x=>all.push(...x));
      }
      cache={rows:all}; loadedAt=new Date().toISOString();
    }catch(e){errorText="Statistik belum dapat dimuat."}
    busy=false; render();
  };
  const oldPBPage = pbPage;
  pbPage = function(){
    const html = oldPBPage();
    if(!AU || pendamping()) return html;
    return dashboardHTML()+html;
  };
  const style=document.createElement("style");
  style.id="pb-dashboard-batch01-style";
  style.textContent='.pb-dash-card{border-color:rgba(111,174,255,.35)}.pb-dash-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.pb-dash-head p{margin:5px 0 0}.pb-dash-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:14px 0}.pb-dash-stat{min-width:0;padding:12px;border:1px solid var(--edge);border-radius:13px;background:rgba(8,18,40,.38);display:flex;flex-direction:column;gap:5px}.pb-dash-stat span,.pb-dash-stat small{font-size:11px;color:var(--mu)}.pb-dash-stat b{font-size:20px;overflow-wrap:anywhere}.pb-dash-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}.pb-dash-two>div{min-width:0;padding:12px;border:1px solid var(--edge);border-radius:13px}.pb-dash-bars{display:flex;flex-direction:column;gap:8px;margin-top:10px}.pb-dash-barrow{display:grid;grid-template-columns:minmax(65px,auto) 1fr 24px;gap:8px;align-items:center;font-size:11px}.pb-dash-barrow>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pb-dash-barrow>div{height:8px;background:rgba(130,160,200,.16);border-radius:9px;overflow:hidden}.pb-dash-barrow i{display:block;height:100%;background:linear-gradient(90deg,#3b82f6,#22d3ee);border-radius:9px}.pb-dash-recent{display:flex;flex-direction:column;gap:8px;margin-top:10px}.pb-dash-recent>div{display:flex;justify-content:space-between;gap:8px;font-size:11px;border-bottom:1px solid var(--edge);padding-bottom:7px}.pb-dash-recent small{color:var(--mu);text-align:right}.pb-dash-foot{font-size:11px;margin-top:12px}@media(max-width:760px){.pb-dash-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pb-dash-two{grid-template-columns:1fr}.pb-dash-stat b{font-size:18px}}';
  document.head.appendChild(style);
})();
