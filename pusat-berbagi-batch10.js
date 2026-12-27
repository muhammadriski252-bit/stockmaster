/* Pusat Berbagi PRO — batch 10 (fitur 91–100). */
(function(){
 if(window.__PB_AUDIT_BATCH10__)return;window.__PB_AUDIT_BATCH10__=true;
 const state={audit:[],health:{},busy:false,pageOk:null,error:"",checkedAt:null};
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const links=()=>Array.isArray(PB.links)?PB.links:[];
 const token=id=>(PB.local||{})[id]||"";
 const label=e=>({created:"Dibuat",updated:"Diubah",revoked:"Dicabut"}[e]||e);
 const fmt=v=>v?new Date(v).toLocaleString("id-ID"):"—";
 async function checkPage(){
  try{const r=await fetch("katalog.html",{method:"HEAD",cache:"no-store"});state.pageOk=r.ok;return r.ok}
  catch(_){state.pageOk=false;return false}
 }
 window.pbCheck10=async id=>{
  const l=links().find(x=>x.id===id);if(!l)return;
  try{
   const r=await pbCall({action:"check",id,token:token(id)});
   state.health[id]={...r,pageOk:state.pageOk,checkedAt:new Date().toISOString()};
   render();return state.health[id];
  }catch(e){state.health[id]={ok:false,warnings:[e.message||"Pemeriksaan gagal"],pageOk:state.pageOk};render();return state.health[id]}
 };
 window.pbCheckAll10=async()=>{
  if(state.busy)return;state.busy=true;state.error="";render();
  try{
   await checkPage();
   for(let i=0;i<links().length;i+=8){
    const group=links().slice(i,i+8);
    await Promise.all(group.map(async l=>{
     try{const r=await pbCall({action:"check",id:l.id,token:token(l.id)});state.health[l.id]={...r,pageOk:state.pageOk,checkedAt:new Date().toISOString()}}
     catch(e){state.health[l.id]={ok:false,warnings:[e.message||"Pemeriksaan gagal"],pageOk:state.pageOk}}
    }));
   }
   state.checkedAt=new Date().toISOString();
  }catch(e){state.error=e.message||"Pemeriksaan link gagal"}
  state.busy=false;render();
 };
 window.pbAudit10=async()=>{
  if(state.busy)return;state.busy=true;state.error="";render();
  try{const r=await pbCall({action:"audit"});if(!r?.ok)throw new Error(r?.message||"Audit gagal");state.audit=r.logs||[];state.checkedAt=new Date().toISOString()}
  catch(e){state.error=e.message||"Audit gagal dimuat"}
  state.busy=false;render();
 };
 window.pbAuditLink10=async id=>{
  if(state.busy)return;state.busy=true;render();
  try{const r=await pbCall({action:"logs",id});if(!r?.ok)throw new Error(r?.message||"Riwayat gagal");state.audit=r.logs||[]}
  catch(e){state.error=e.message||"Riwayat link gagal dimuat"}
  state.busy=false;render();
 };
 function snapshot(x){return x?'<pre>'+esc(JSON.stringify(x,null,2))+'</pre>':'<span class="mu">—</span>'}
 function auditHtml(){
  return state.audit.length?state.audit.map(e=>'<details class="pb-audit10-row"><summary><b>'+esc(label(e.event))+'</b> · '+esc(e.actor_name||"Admin")+' · '+esc(fmt(e.created_at))+'<small>'+esc(e.link_id||"")+'</small></summary><div><b>Sebelum</b>'+snapshot(e.before_data)+'<b>Sesudah</b>'+snapshot(e.after_data)+'</div></details>').join(""):'<p class="mu">Belum ada catatan audit yang dimuat.</p>';
 }
 window.pbMonitoring10=function(){
  const L=links(),H=Object.values(state.health);
  const active=L.filter(x=>x.is_active&&!x.revoked_at&&!x.expires_at||x.is_active&&!x.revoked_at&&new Date(x.expires_at)>new Date()).length;
  const expired=L.filter(x=>x.expires_at&&new Date(x.expires_at)<=new Date()).length;
  const revoked=L.filter(x=>!!x.revoked_at||!x.is_active).length;
  const warnings=H.reduce((n,x)=>n+(x.warnings||[]).length+(x.tokenMatches?0:1)+(x.pageOk===false?1:0),0);
  const broken=H.filter(x=>!x.exists||!x.tokenMatches||x.pageOk===false||x.canView===false).length;
  return '<section class="card pb-audit10"><div class="pb-audit10-head"><div><b>Pusat Pemantauan & Audit</b><small>Audit perubahan, validasi token, izin, masa berlaku, dan kesehatan halaman penerima.</small></div><span class="tg '+(warnings?"wa":"ok")+'">'+warnings+' temuan</span></div>'+
   '<div class="pb-audit10-stats"><div><b>'+L.length+'</b><small>Total link</small></div><div><b>'+active+'</b><small>Aktif</small></div><div><b>'+expired+'</b><small>Kedaluwarsa</small></div><div><b>'+revoked+'</b><small>Dicabut</small></div><div><b>'+broken+'</b><small>Perlu diperiksa</small></div></div>'+
   '<div class="pb-audit10-actions"><button class="g" onclick="pbCheckAll10()" '+(state.busy?"disabled":"")+'>'+(state.busy?"Memeriksa…":"Periksa semua link")+'</button><button class="g" onclick="pbAudit10()" '+(state.busy?"disabled":"")+' >Muat audit semua link</button><span class="mu">Halaman penerima: '+(state.pageOk===null?"Belum diperiksa":state.pageOk?"Dapat diakses":"Tidak dapat diakses")+'</span></div>'+
   (state.error?'<p class="er">'+esc(state.error)+'</p>':"")+
   '<div class="pb-audit10-links"><b>Status kesehatan per link</b>'+L.map(l=>{const h=state.health[l.id];return '<div><span><b>'+esc(l.title)+'</b><small>'+(h?(h.canView?"Dapat dibuka":"Perlu perhatian")+" · "+(h.tokenMatches?"Token cocok":"Token tidak cocok"):"Belum diperiksa")+'</small></span><button class="g" onclick="pbCheck10(\''+l.id+'\')">Periksa</button><button class="g" onclick="pbAuditLink10(\''+l.id+'\')">Riwayat</button></div>'}).join("")+'</div>'+
   '<div class="pb-audit10-report"><b>Laporan keamanan</b>'+(H.length?H.flatMap(h=>[...(h.warnings||[]),...(h.pageOk===false?["Halaman penerima katalog.html tidak dapat diakses dari perangkat ini."]:[])].map(w=>'<p class="wa">'+esc(w)+'</p>')).join(""):'<p class="mu">Jalankan pemeriksaan semua link untuk membuat laporan.</p>')+'</div>'+
   '<div class="pb-audit10-history"><b>Audit perubahan link (maksimal 500 catatan)</b>'+auditHtml()+'</div>'+
   '<p class="mu" style="font-size:11px">Pemeriksaan terakhir: '+esc(fmt(state.checkedAt))+' · Snapshot audit menyimpan judul, izin, unduhan, PIN aktif/tidak, dan metadata; hash token tidak pernah dicatat.</p></section>';
 };
 const oldPage=pbPage;
 pbPage=function(){const html=oldPage();if(!AU||pendamping())return html;return html+window.pbMonitoring10()};
 const st=document.createElement("style");st.id="pb-audit-batch10-style";st.textContent='.pb-audit10{border-color:rgba(58,150,255,.35)}.pb-audit10-head{display:flex;justify-content:space-between;gap:10px;align-items:center}.pb-audit10-head small{display:block;color:var(--mu);font-size:11px;margin-top:4px}.pb-audit10-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:12px 0}.pb-audit10-stats>div{padding:10px;border-radius:10px;background:rgba(59,156,255,.08)}.pb-audit10-stats b{display:block;font-size:20px}.pb-audit10-stats small{color:var(--mu);font-size:11px}.pb-audit10-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 0;border-top:1px solid var(--edge)}.pb-audit10-links>div{display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--edge)}.pb-audit10-links span{flex:1}.pb-audit10-links small{display:block;color:var(--mu);font-size:11px}.pb-audit10-report,.pb-audit10-history{padding:12px 0;border-top:1px solid var(--edge)}.pb-audit10-row{padding:8px 0;border-top:1px solid var(--edge);font-size:12px}.pb-audit10-row summary{cursor:pointer}.pb-audit10-row summary small{display:block;color:var(--mu)}.pb-audit10-row pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto;background:rgba(0,0,0,.12);padding:8px;border-radius:8px;font-size:10px}@media(max-width:760px){.pb-audit10-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.pb-audit10-links>div{flex-wrap:wrap}}';
 document.head.appendChild(st);
})();
