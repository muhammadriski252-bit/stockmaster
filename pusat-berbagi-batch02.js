/* Pusat Berbagi PRO — batch 02 (fitur 11–20).
 * Metadata pengelolaan disimpan pada permissions._pb_meta di server.
 * Token lama dan izin lama dipertahankan; duplikasi selalu menghasilkan token baru.
 */
(function(){
  if(window.__PB_MANAGE_BATCH02__)return;
  window.__PB_MANAGE_BATCH02__=true;
  const esc2=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const meta2=l=>l.pb_meta||{};
  const active2=l=>l.is_active&&!l.revoked_at&&(!l.expires_at||new Date(l.expires_at)>new Date());
  const status2=l=>l.revoked_at||!l.is_active?"Dicabut":l.expires_at&&new Date(l.expires_at)<=new Date()?"Kedaluwarsa":meta2(l).archived?"Diarsipkan":"Aktif";
  const ask2=(label,value="")=>{const v=prompt(label,value);return v===null?null:v.trim()};
  async function update2(id,patch){
    const r=await pbCall({action:"update",id,...patch});
    if(!r?.ok)throw new Error(r?.message||"Perubahan gagal");
    await pbLoad();
    toast("Pengaturan link diperbarui.");
  }
  window.pbDuplicate2=async id=>{
    const l=PB.links.find(x=>x.id===id);if(!l)return;
    const title=ask2("Judul link baru:",(l.title||"Pusat Berbagi")+" (salinan)");if(title===null)return;
    try{
      const r=await pbCall({action:"create",title,days:l.expires_at?Math.max(1,Math.ceil((new Date(l.expires_at)-Date.now())/86400000)):0,download:!!l.download,permissions:l.permissions||{}});
      if(!r?.id||!r?.token)throw new Error(r?.message||"Link baru tidak dibuat");
      const local=await getK("sharelinks")||{};local[r.id]=r.token;
      if(!await put("sharelinks",local))toast("Link baru dibuat, tetapi token tidak tersimpan di perangkat ini. Salin token dari perangkat pembuat jika tersedia.");
      await pbLoad();toast("Salinan link dibuat dengan token baru. PIN lama tidak disalin; atur PIN baru bila diperlukan.");
    }catch(e){toast(e.message||"Gagal menduplikasi link.");}
  };
  window.pbRename2=async id=>{
    const l=PB.links.find(x=>x.id===id);if(!l)return;
    const title=ask2("Judul link:",l.title||"");if(title===null||!title)return;
    try{await update2(id,{title})}catch(e){toast(e.message||"Gagal mengubah judul.");}
  };
  window.pbEditPerms2=async id=>{
    const l=PB.links.find(x=>x.id===id);if(!l)return;
    const current=l.permissions||{};
    const lines=Object.entries(PBM).map(([k,[name,opts]])=>name+": "+opts.map(o=>o[1]+" ["+(current[k]?.[o[0]]?"x":" ")+"]").join(", "));
    const raw=ask2("Ubah izin dengan mengetik daftar menu: katalog,opname,penanganan,lokasi\nIzin detail saat ini:\n"+lines.join("\n")+"\n\nMasukkan menu yang diizinkan (pisahkan koma):",Object.keys(current).join(","));
    if(raw===null)return;
    const chosen=[...new Set(raw.split(",").map(x=>x.trim()).filter(x=>PBM[x]))];
    if(!chosen.length){toast("Pilih minimal satu menu yang valid.");return}
    const permissions={};
    for(const k of chosen){
      const old=current[k]||{};
      permissions[k]={};
      for(const o of PBM[k][1]){
        const v=ask2("Izin "+PBM[k][0]+" — "+o[1]+"? Ketik ya atau tidak",old[o[0]]?"ya":"tidak");
        if(v===null)return;
        permissions[k][o[0]]=v.toLowerCase()==="ya";
      }
    }
    try{await update2(id,{permissions,download:!!l.download})}catch(e){toast(e.message||"Gagal mengubah izin.");}
  };
  window.pbExtend2=async id=>{
    const l=PB.links.find(x=>x.id===id);if(!l)return;
    const base=l.expires_at&&new Date(l.expires_at)>new Date()?new Date(l.expires_at):new Date();
    const d=ask2("Tambahkan masa berlaku (hari):","30");if(d===null)return;
    const days=Number(d);if(!Number.isInteger(days)||days<1||days>365){toast("Masukkan 1–365 hari.");return}
    try{await update2(id,{expires_at:new Date(base.getTime()+days*86400000).toISOString()})}catch(e){toast(e.message||"Gagal memperpanjang link.");}
  };
  window.pbMaxAccess2=async id=>{
    const l=PB.links.find(x=>x.id===id);if(!l)return;
    const v=ask2("Batas total akses berhasil (kosong = tanpa batas):",String(meta2(l).maxAccess||""));if(v===null)return;
    const n=v===""?null:Number(v);if(n!==null&&(!Number.isInteger(n)||n<1||n>10000)){toast("Batas harus 1–10.000.");return}
    try{await update2(id,{meta:{maxAccess:n}})}catch(e){toast(e.message||"Gagal mengatur batas akses.");}
  };
  window.pbSchedule2=async(id,field,label)=>{
    const l=PB.links.find(x=>x.id===id);if(!l)return;
    const old=meta2(l)[field]||"";
    const v=ask2(label+" (ISO, contoh 2026-12-31T09:00:00+08:00; kosong untuk hapus):",old);if(v===null)return;
    if(v&&Number.isNaN(Date.parse(v))){toast("Tanggal dan waktu tidak valid.");return}
    try{await update2(id,{meta:{[field]:v||null}})}catch(e){toast(e.message||"Gagal mengatur jadwal.");}
  };
  window.pbGroup2=async id=>{
    const l=PB.links.find(x=>x.id===id);if(!l)return;
    const v=ask2("Nama kelompok link:",meta2(l).group||"");if(v===null)return;
    try{await update2(id,{meta:{group:v.slice(0,40)}})}catch(e){toast(e.message||"Gagal menyimpan kelompok.");}
  };
  window.pbFavorite2=async id=>{
    const l=PB.links.find(x=>x.id===id);if(!l)return;
    try{await update2(id,{meta:{favorite:!meta2(l).favorite}})}catch(e){toast(e.message||"Gagal mengubah favorit.");}
  };
  window.pbArchive2=async id=>{
    const l=PB.links.find(x=>x.id===id);if(!l)return;
    const archived=!meta2(l).archived;
    if(archived&&!confirm("Arsipkan link ini? Link tidak dicabut dan masih mengikuti masa berlaku serta batas akses."))return;
    try{await update2(id,{meta:{archived}})}catch(e){toast(e.message||"Gagal mengubah arsip.");}
  };
  window.pbBatch2Filter={q:"",group:"",fav:false,archived:false};
  window.pbBatch2Manage=function(){
    const links=Array.isArray(PB.links)?PB.links:[];
    const f=window.pbBatch2Filter;
    const groups=[...new Set(links.map(l=>meta2(l).group).filter(Boolean))].sort();
    const shown=links.filter(l=>{
      const m=meta2(l);
      if(f.q&&!((l.title||"").toLowerCase().includes(f.q.toLowerCase())))return false;
      if(f.group&&m.group!==f.group)return false;
      if(!!m.favorite!==!!f.fav&&f.fav)return false;
      if(!!m.archived!==!!f.archived)return false;
      return true;
    });
    return '<section class="card pb-manage2"><b>Kelola link lanjutan</b><p class="mu">Duplikasi, edit, jadwal, batas akses, kelompok, favorit, dan arsip. Arsip tidak mencabut link.</p>'+
      '<div class="row"><input placeholder="Cari judul link…" value="'+esc2(f.q)+'" oninput="pbBatch2Filter.q=this.value;render()" style="flex:1;min-width:160px">'+
      '<select onchange="pbBatch2Filter.group=this.value;render()"><option value="">Semua kelompok</option>'+groups.map(g=>'<option value="'+esc2(g)+'"'+(f.group===g?' selected':'')+'>'+esc2(g)+'</option>').join('')+'</select>'+
      '<button class="g" onclick="pbBatch2Filter.fav=!pbBatch2Filter.fav;render()">'+(f.fav?'★ Favorit saja':'☆ Semua favorit')+'</button>'+
      '<button class="g" onclick="pbBatch2Filter.archived=!pbBatch2Filter.archived;render()">'+(f.archived?'Tampilkan aktif':'Tampilkan arsip')+'</button></div>'+
      (shown.length?shown.map(l=>{
        const m=meta2(l),st=status2(l);
        return '<article class="pb-manage2-row"><div class="pb-manage2-top"><b>'+esc2(l.title)+'</b><span class="tg '+(st==="Aktif"?"ok":"wa")+'">'+st+'</span></div>'+
          '<small class="mu">'+esc2(m.group||"Tanpa kelompok")+' · '+(m.favorite?"★ Favorit":"Bukan favorit")+' · '+(m.maxAccess?("Batas "+m.maxAccess+" akses"):"Tanpa batas akses")+
          (m.startsAt?" · Mulai "+esc2(new Date(m.startsAt).toLocaleString("id-ID")):"")+(m.endsAt?" · Berakhir "+esc2(new Date(m.endsAt).toLocaleString("id-ID")):"")+'</small>'+
          '<div class="row pb-manage2-actions">'+
          '<button class="g" onclick="pbDuplicate2(\''+l.id+'\')">Duplikasi</button><button class="g" onclick="pbRename2(\''+l.id+'\')">Ubah judul</button>'+
          '<button class="g" onclick="pbEditPerms2(\''+l.id+'\')">Ubah izin</button><button class="g" onclick="pbExtend2(\''+l.id+'\')">Perpanjang</button>'+
          '<button class="g" onclick="pbMaxAccess2(\''+l.id+'\')">Batas akses</button><button class="g" onclick="pbSchedule2(\''+l.id+'\',\'startsAt\',\'Jadwal aktivasi\')">Jadwal aktif</button>'+
          '<button class="g" onclick="pbSchedule2(\''+l.id+'\',\'endsAt\',\'Jadwal nonaktif\')">Jadwal nonaktif</button><button class="g" onclick="pbGroup2(\''+l.id+'\')">Kelompok</button>'+
          '<button class="g" onclick="pbFavorite2(\''+l.id+'\')">'+(m.favorite?"Hapus favorit":"Favorit")+'</button><button class="g" onclick="pbArchive2(\''+l.id+'\')">'+(m.archived?"Pulihkan arsip":"Arsipkan")+'</button></div></article>';
      }).join(''):'<p class="mu">Tidak ada link pada filter ini.</p>')+'</section>';
  };
  const oldPage=pbPage;
  pbPage=function(){if(!AU||pendamping())return oldPage();return oldPage()+window.pbBatch2Manage()};
  const style=document.createElement("style");style.id="pb-manage-batch02-style";
  style.textContent='.pb-manage2{border-color:rgba(34,211,238,.3)}.pb-manage2-row{padding:12px 0;border-top:1px solid var(--edge)}.pb-manage2-top{display:flex;gap:10px;justify-content:space-between;align-items:center}.pb-manage2-actions{margin:10px 0 0}.pb-manage2-actions button{font-size:12px;padding:7px 10px;min-height:34px}@media(max-width:760px){.pb-manage2-actions button{flex:1;min-width:42%}}';
  document.head.appendChild(style);
})();
