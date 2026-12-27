/* Pusat Berbagi PRO — batch 09 (fitur 81–90). */
(function(){
 if(window.__PB_AUTOMATION_BATCH09__)return;window.__PB_AUTOMATION_BATCH09__=true;
 const state={stats:[],templates:[],checkedAt:null,busy:false,syncState:"menunggu",syncAt:null,syncError:"",autoArchive:false};
 let ready=Promise.resolve();
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const links=()=>Array.isArray(PB.links)?PB.links:[];
 const meta=l=>l.pb_meta||{};
 const expired=l=>!!l.expires_at&&new Date(l.expires_at)<=new Date();
 const expiring=l=>!!l.expires_at&&!expired(l)&&new Date(l.expires_at)-Date.now()<=7*86400000;
 const old=l=>!!l.created_at&&Date.now()-new Date(l.created_at).getTime()>86400000;
 const fmt=v=>v?new Date(v).toLocaleString("id-ID"):"—";
 async function loadTemplates(){state.templates=await getK("pb_share_templates")||[]}
 async function saveTemplates(){await put("pb_share_templates",state.templates)}
 const oldLoad=pbLoad;
 async function archiveExpired(){
  if(state.archiving)return;state.archiving=true;
  try{
   const due=links().filter(l=>l.is_active!==false&&!l.revoked_at&&expired(l)&&!meta(l).archived);
   for(let i=0;i<due.length;i+=8)await Promise.all(due.slice(i,i+8).map(l=>pbCall({action:"update",id:l.id,meta:{archived:true}})));
   if(due.length){await oldLoad();toast(due.length+" link kedaluwarsa diarsipkan. Link dan riwayat tidak dihapus.")}
  }catch(e){state.syncError="Pengarsipan otomatis gagal. "+(e.message||"")}
  state.archiving=false;
 }
 pbLoad=async function(){
  await ready;
  state.syncState="menyinkronkan";state.syncError="";render();
  try{
   await oldLoad();
   state.syncAt=new Date().toISOString();
   state.syncState=PB.msg?"gagal":"tersinkron";
   state.syncError=PB.msg||"";
   if(state.autoArchive&&!PB.msg)await archiveExpired();
  }catch(e){state.syncState="gagal";state.syncError=e.message||"Sinkronisasi gagal"}
  render();
 };
 window.pbAutoCheck9=async()=>{
  await ready;
  if(state.busy)return;state.busy=true;render();
  try{
   await loadTemplates();const out=[];
   for(let i=0;i<links().length;i+=8){
    const group=links().slice(i,i+8);
    const got=await Promise.all(group.map(async l=>{try{return {link:l,stats:await pbCall({action:"stats",id:l.id})}}catch(e){return {link:l,stats:null,error:e.message}}}));
    out.push(...got);
   }
   state.stats=out;state.checkedAt=new Date().toISOString();
  }catch(e){state.syncError=e.message||"Pemeriksaan pengingat gagal"}
  state.busy=false;render();
 };
 window.pbToggleAutoArchive9=async()=>{
  await ready;
  if(!state.autoArchive&&!confirm("Aktifkan arsip otomatis untuk link yang sudah kedaluwarsa? Link, token, dan riwayat akses tidak dihapus; hanya ditandai sebagai arsip."))return;
  state.autoArchive=!state.autoArchive;await put("pb_auto_archive_expired",state.autoArchive);
  if(state.autoArchive)await archiveExpired();
  toast(state.autoArchive?"Arsip otomatis aktif.":"Arsip otomatis dimatikan.");render();
 };
 window.pbSaveTemplate9=async id=>{
  await ready;
  const l=links().find(x=>x.id===id);if(!l)return;
  const name=prompt("Nama template:",l.title||"Template");if(name===null||!name.trim())return;
  await loadTemplates();
  state.templates.push({id:"tpl-"+Date.now().toString(36),name:name.trim().slice(0,60),title:l.title,permissions:l.permissions||{},download:!!l.download,days:l.expires_at?Math.max(1,Math.ceil((new Date(l.expires_at)-Date.now())/86400000)):0,repeatDays:0,nextDue:null});
  await saveTemplates();toast("Template disimpan di perangkat ini. PIN tidak disimpan.");render();
 };
 window.pbCreateTemplate9=async id=>{
  await ready;
  await loadTemplates();const t=state.templates.find(x=>x.id===id);if(!t)return;
  const title=prompt("Judul link baru:",t.title||t.name);if(title===null||!title.trim())return;
  const raw=prompt("Masa berlaku (hari, 0 = tanpa batas):",String(t.days||0));if(raw===null)return;
  const days=Number(raw);if(!Number.isInteger(days)||days<0||days>365){toast("Masa berlaku harus 0–365 hari.");return}
  const pin=prompt("PIN baru (kosong = tanpa PIN):","");if(pin===null)return;
  if(pin&&!/^[0-9A-Za-z]{4,20}$/.test(pin)){toast("PIN harus 4–20 huruf/angka.");return}
  try{
   const r=await pbCall({action:"create",title:title.trim(),days,pin,download:t.download,permissions:t.permissions});
   PB.local=await getK("sharelinks")||{};PB.local[r.id]=r.token;await put("sharelinks",PB.local);
   await pbLoad();toast("Link baru dibuat dari template.");
  }catch(e){toast(e.message||"Gagal membuat link dari template.")}
 };
 window.pbRepeatTemplate9=async id=>{
  await ready;
  await loadTemplates();const t=state.templates.find(x=>x.id===id);if(!t)return;
  const raw=prompt("Ulangi pembuatan link setiap berapa hari? (1–365)","30");if(raw===null)return;
  const days=Number(raw);if(!Number.isInteger(days)||days<1||days>365){toast("Interval harus 1–365 hari.");return}
  t.repeatDays=days;t.nextDue=new Date(Date.now()+days*86400000).toISOString();await saveTemplates();toast("Pengingat link berkala disimpan.");render();
 };
 window.pbCreateDueTemplate9=async id=>{
  await ready;
  await loadTemplates();const t=state.templates.find(x=>x.id===id);if(!t||!t.repeatDays)return;
  await window.pbCreateTemplate9(id);
  t.nextDue=new Date(Date.now()+t.repeatDays*86400000).toISOString();await saveTemplates();render();
 };
 window.pbDeleteTemplate9=async id=>{
  await ready;
  await loadTemplates();state.templates=state.templates.filter(x=>x.id!==id);await saveTemplates();render();
 };
 window.pbAutomation9=function(){
  const L=links(),now=Date.now();
  const soon=L.filter(expiring),never=state.stats.filter(x=>x.stats?.ok&&!x.stats.firstAccess&&old(x.link));
  const frequent=state.stats.filter(x=>(x.stats?.recentEvents||[]).filter(e=>e.event==="view"&&now-new Date(e.created_at).getTime()<86400000).length>=20);
  const dueTemplates=state.templates.filter(t=>t.repeatDays&&t.nextDue&&new Date(t.nextDue)<=new Date());
  return '<section class="card pb-auto9"><div class="pb-auto9-head"><div><b>Pengingat, otomatisasi & sinkronisasi</b><small>Pengelolaan tambahan tanpa menghapus link atau riwayat.</small></div><span class="tg '+(state.syncState==="tersinkron"?"ok":"wa")+'">'+esc(state.syncState)+'</span></div>'+
   '<div class="pb-auto9-sync"><b>Status sinkronisasi server</b><p>'+esc(state.syncError||("Terakhir sinkron: "+fmt(state.syncAt)))+'</p><button class="g" onclick="pbLoad()">Sinkronkan ulang</button><button class="g" onclick="pbAutoCheck9()" '+(state.busy?"disabled":"")+'>'+(state.busy?"Memeriksa…":"Periksa pengingat")+'</button></div>'+
   '<div class="pb-auto9-grid"><div><b>Link segera kedaluwarsa ('+soon.length+')</b>'+(soon.length?soon.map(l=>'<p>'+esc(l.title)+'<small>'+esc(fmt(l.expires_at))+'</small></p>').join(""):'<p class="mu">Tidak ada link yang habis dalam 7 hari.</p>')+'</div>'+
   '<div><b>Belum pernah dibuka ('+never.length+')</b>'+(never.length?never.map(x=>'<p>'+esc(x.link.title)+'<small>Dibuat '+esc(fmt(x.link.created_at))+'</small></p>').join(""):'<p class="mu">Tidak ada link lama yang belum pernah dibuka pada log tersedia.</p>')+'</div>'+
   '<div><b>Sering diakses ('+frequent.length+')</b>'+(frequent.length?frequent.map(x=>'<p>'+esc(x.link.title)+'<small>20+ akses dalam 24 jam terakhir.</small></p>').join(""):'<p class="mu">Belum ada lonjakan akses tinggi.</p>')+'</div></div>'+
   '<div class="pb-auto9-archive"><label><input type="checkbox" '+(state.autoArchive?"checked":"")+' onchange="pbToggleAutoArchive9()"> Arsipkan otomatis link yang kedaluwarsa (tanpa menghapus data)</label></div>'+
   '<div class="pb-auto9-templates"><b>Template link (tersimpan di perangkat ini)</b><div class="pb-auto9-links">'+L.map(l=>'<div><span>'+esc(l.title)+'</span><button class="g" onclick="pbSaveTemplate9(\''+l.id+'\')">Simpan template</button></div>').join("")+'</div>'+
   (state.templates.length?state.templates.map(t=>'<div class="pb-auto9-template"><b>'+esc(t.name)+'</b><small>'+(t.repeatDays?'Berkala setiap '+t.repeatDays+' hari · berikutnya '+esc(fmt(t.nextDue)):'Template biasa')+'</small><button class="g" onclick="pbCreateTemplate9(\''+t.id+'\')">Buat link</button><button class="g" onclick="pbRepeatTemplate9(\''+t.id+'\')">Atur berkala</button>'+(t.repeatDays&&t.nextDue&&new Date(t.nextDue)<=new Date()?'<button class="g" onclick="pbCreateDueTemplate9(\''+t.id+'\')">Buat link terjadwal</button>':'')+'<button class="g" onclick="pbDeleteTemplate9(\''+t.id+'\')">Hapus template</button></div>').join(""):'<p class="mu">Belum ada template.</p>')+'</div>'+
   '<p class="mu" style="font-size:11px">Terakhir diperiksa: '+esc(fmt(state.checkedAt))+' · Pengingat dievaluasi saat Admin membuka menu atau menekan tombol pemeriksaan.</p></section>';
 };
 const oldPage=pbPage;
 pbPage=function(){const html=oldPage();if(!AU||pendamping())return html;return html+window.pbAutomation9()};
 ready=(async()=>{state.autoArchive=!!(await getK("pb_auto_archive_expired"));await loadTemplates();render()})();
 const st=document.createElement("style");st.id="pb-automation-batch09-style";st.textContent='.pb-auto9{border-color:rgba(25,199,160,.3)}.pb-auto9-head{display:flex;justify-content:space-between;gap:10px;align-items:center}.pb-auto9-head small{color:var(--mu)}.pb-auto9-sync,.pb-auto9-grid>div,.pb-auto9-templates{padding:11px;border:1px solid var(--edge);border-radius:12px;margin-top:10px}.pb-auto9-sync p{margin:5px 0;color:var(--mu);font-size:12px}.pb-auto9-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:10px}.pb-auto9-grid p,.pb-auto9-template{padding:8px 0;border-top:1px solid var(--edge);margin:6px 0}.pb-auto9-grid small,.pb-auto9-template small{display:block;color:var(--mu);font-size:11px}.pb-auto9-archive{padding:12px 0}.pb-auto9-archive label{display:flex;gap:8px;align-items:center}.pb-auto9-archive input{min-height:0}.pb-auto9-links>div{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:6px 0;border-top:1px solid var(--edge)}.pb-auto9-links span{font-size:12px}.pb-auto9-template button{margin:6px 6px 0 0;font-size:12px}@media(max-width:760px){.pb-auto9-grid{grid-template-columns:1fr}.pb-auto9-links>div{flex-wrap:wrap}}';
 document.head.appendChild(st);
})();
