/* Pusat Berbagi PRO — batch 03 (fitur 21–30). */
(function(){
 if(window.__PB_RECIPIENT_BATCH03__)return;window.__PB_RECIPIENT_BATCH03__=true;
 const esc3=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const m3=l=>l.pb_meta||{};
 const ask3=(q,v="")=>{const x=prompt(q,v);return x===null?null:x.trim()};
 const update3=async(id,meta)=>{const r=await pbCall({action:"update",id,meta});if(!r?.ok)throw new Error(r?.message||"Gagal menyimpan");await pbLoad()};
 const sameRecipient3=(a,b)=>String(a||"").trim().toLocaleLowerCase("id")===String(b||"").trim().toLocaleLowerCase("id");
 const links3=()=>Array.isArray(PB.links)?PB.links:[];
 window.pbRecipient3=async id=>{
  const l=links3().find(x=>x.id===id);if(!l)return;
  const recipient=ask3("Nama penerima:",m3(l).recipient||"");if(recipient===null)return;
  if(!recipient){toast("Nama penerima wajib diisi.");return}
  const purpose=ask3("Tujuan pembagian:",m3(l).purpose||"");if(purpose===null)return;
  const duplicate=links3().filter(x=>x.id!==id&&sameRecipient3(m3(x).recipient,recipient)&&String(m3(x).purpose||"").toLowerCase()===purpose.toLowerCase()&&JSON.stringify(x.menus||[])===JSON.stringify(l.menus||[]));
  if(duplicate.length&&!confirm("Ada "+duplicate.length+" link dengan penerima, tujuan, dan cakupan menu yang sama. Tetap simpan?"))return;
  try{await update3(id,{recipient:recipient.slice(0,80),purpose:purpose.slice(0,120)});toast("Penerima dan tujuan tersimpan.")}catch(e){toast(e.message)}
 };
 window.pbRecipientType3=async id=>{
  const l=links3().find(x=>x.id===id);if(!l)return;
  const v=ask3("Kategori penerima (Supplier, Internal, Pelanggan, Lainnya):",m3(l).recipientType||"Supplier");if(v===null)return;
  const allowed=["supplier","internal","pelanggan","lainnya"];
  if(!allowed.includes(v.toLowerCase())){toast("Gunakan Supplier, Internal, Pelanggan, atau Lainnya.");return}
  try{await update3(id,{recipientType:v.toLowerCase()});toast("Kategori penerima tersimpan.")}catch(e){toast(e.message)}
 };
 window.pbRecipientLabel3=async id=>{
  const l=links3().find(x=>x.id===id);if(!l)return;
  const v=ask3("Label internal penerima (hanya terlihat Admin):",m3(l).recipientLabel||"");if(v===null)return;
  try{await update3(id,{recipientLabel:v.slice(0,100)});toast("Label internal tersimpan.")}catch(e){toast(e.message)}
 };
 window.pbReminder3=async id=>{
  const l=links3().find(x=>x.id===id);if(!l)return;
  const v=ask3("Waktu pengingat (ISO, contoh 2027-01-01T09:00:00+08:00; kosong untuk hapus):",m3(l).reminderAt||"");if(v===null)return;
  if(v&&Number.isNaN(Date.parse(v))){toast("Tanggal pengingat tidak valid.");return}
  try{await update3(id,{reminderAt:v||null});toast("Pengingat tersimpan.")}catch(e){toast(e.message)}
 };
 window.pbRecipientFavorite3=async name=>{
  const group=links3().filter(l=>sameRecipient3(m3(l).recipient,name));if(!group.length)return;
  const on=!group.some(l=>m3(l).recipientFavorite);
  try{await Promise.all(group.map(l=>pbCall({action:"update",id:l.id,meta:{recipientFavorite:on}})));await pbLoad();toast(on?"Penerima ditandai favorit.":"Favorit penerima dihapus.")}catch(e){toast("Gagal memperbarui favorit penerima.")}
 };
 window.pbRecipientHistory3=function(){
  const groups=new Map();
  for(const l of links3()){const name=m3(l).recipient||"Belum diberi nama";if(!groups.has(name))groups.set(name,[]);groups.get(name).push(l)}
  return '<section class="card pb-recipient3"><b>Riwayat pembagian per penerima</b><p class="mu">Seluruh link dikelompokkan berdasarkan nama penerima.</p>'+
   [...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0],"id")).map(([name,arr])=>'<details><summary>'+esc3(name)+' · '+arr.length+' link '+(arr.some(l=>m3(l).recipientFavorite)?"★":"")+'</summary><div class="pb-recipient3-list">'+arr.map(l=>'<div><b>'+esc3(l.title)+'</b><small>'+esc3(m3(l).purpose||"Tanpa tujuan")+' · '+esc3(m3(l).recipientType||"Kategori belum diatur")+' · '+esc3(l.expires_at?new Date(l.expires_at).toLocaleDateString("id-ID"):"Tanpa batas")+'</small></div>').join("")+
   '<button class="g" onclick="pbRecipientProfile3('+JSON.stringify(name).replace(/"/g,"&quot;")+')">Lihat profil penerima</button><button class="g" onclick="pbRecipientFavorite3('+JSON.stringify(name).replace(/"/g,"&quot;")+')">'+(arr.some(l=>m3(l).recipientFavorite)?"Hapus favorit penerima":"Favoritkan penerima")+'</button></div></details>').join("")+'</section>';
 };
 window.pbPurposeHistory3=function(){
  const groups=new Map();
  for(const l of links3()){const name=m3(l).purpose||"Tanpa tujuan";if(!groups.has(name))groups.set(name,[]);groups.get(name).push(l)}
  return '<section class="card pb-recipient3"><b>Riwayat berdasarkan tujuan</b><div class="pb-recipient3-list">'+
   [...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0],"id")).map(([name,arr])=>'<details><summary>'+esc3(name)+' · '+arr.length+' link</summary>'+arr.map(l=>'<div><b>'+esc3(l.title)+'</b><small>'+esc3(m3(l).recipient||"Penerima belum diatur")+' · '+esc3((l.menus||[]).join(", "))+'</small></div>').join("")+'</details>').join("")+'</div></section>';
 };
 window.pbRecipientProfile3=async name=>{
  const group=links3().filter(l=>sameRecipient3(m3(l).recipient,name));if(!group.length)return;
  try{
   const logs=await Promise.all(group.map(async l=>{try{return (await pbCall({action:"logs",id:l.id})).logs||[]}catch{return []}}));
   const total=logs.flat().filter(x=>x.event==="view"&&x.result==="success").length;
   const active=group.filter(l=>l.is_active&&!l.revoked_at&&(!l.expires_at||new Date(l.expires_at)>new Date())).length;
   const panel=document.createElement("div");panel.className="card pb-recipient3-profile";
   panel.innerHTML='<b>Profil penerima: '+esc3(name)+'</b><p>'+group.length+' link · '+active+' aktif · '+total+' akses berhasil tercatat</p><button class="g" onclick="this.parentElement.remove()">Tutup</button>';
   document.querySelector("main")?.prepend(panel);
  }catch(e){toast("Profil penerima belum dapat dimuat.")}
 };
 window.pbRecipientReminders3=function(){
  const now=Date.now(),rows=links3().filter(l=>m3(l).reminderAt&&Date.parse(m3(l).reminderAt)<=now+86400000).sort((a,b)=>Date.parse(m3(a).reminderAt)-Date.parse(m3(b).reminderAt));
  return '<section class="card pb-recipient3"><b>Pengingat pembagian</b>'+(rows.length?rows.map(l=>'<div><b>'+esc3(l.title)+'</b><small>'+esc3(m3(l).recipient||"Penerima belum diatur")+' · '+esc3(new Date(m3(l).reminderAt).toLocaleString("id-ID"))+'</small><button class="g" onclick="pbRecipientProfile3('+JSON.stringify(m3(l).recipient||"").replace(/"/g,"&quot;")+')">Lihat profil</button></div>').join(""):'<p class="mu">Tidak ada pengingat dalam 24 jam ke depan.</p>')+'</section>';
 };
 const oldPage=pbPage;
 pbPage=function(){
  if(!AU||pendamping())return oldPage();
  const links=links3();
  const rows=links.map(l=>'<div class="pb-recipient3-link"><b>'+esc3(l.title)+'</b><small>'+esc3(m3(l).recipient||"Belum ada penerima")+' · '+esc3(m3(l).purpose||"Tanpa tujuan")+'</small><div class="row"><button class="g" onclick="pbRecipient3(\''+l.id+'\')">Penerima & tujuan</button><button class="g" onclick="pbRecipientType3(\''+l.id+'\')">Kategori penerima</button><button class="g" onclick="pbRecipientLabel3(\''+l.id+'\')">Label internal</button><button class="g" onclick="pbReminder3(\''+l.id+'\')">Pengingat</button></div></div>').join("");
  return oldPage()+'<section class="card pb-recipient3"><b>Identitas penerima dan tujuan</b><p class="mu">Data penerima dan label internal hanya untuk pengelolaan Admin, tidak ditampilkan kepada penerima link.</p>'+(rows||'<p class="mu">Belum ada link.</p>')+'</section>'+window.pbRecipientReminders3()+window.pbRecipientHistory3()+window.pbPurposeHistory3();
 };
 const st=document.createElement("style");st.id="pb-recipient-batch03-style";st.textContent='.pb-recipient3{border-color:rgba(25,199,160,.28)}.pb-recipient3-link,.pb-recipient3-list>div{padding:10px 0;border-top:1px solid var(--edge)}.pb-recipient3 small{display:block;color:var(--mu);font-size:11px;margin:3px 0 8px}.pb-recipient3 details{padding:10px 0;border-top:1px solid var(--edge)}.pb-recipient3 summary{cursor:pointer;font-weight:700}.pb-recipient3-profile{border-color:#19c7a0}';
 document.head.appendChild(st);
})();
