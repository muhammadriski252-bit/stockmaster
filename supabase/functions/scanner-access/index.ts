import { withSupabase } from "npm:@supabase/server@1";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const sha=async(s:string)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,"0")).join("");
const fail=(message:string,status=400)=>json({ok:false,message},status);
export default {fetch:withSupabase({auth:["user","none"]},async(req,ctx)=>{
 if(req.method!=="POST")return fail("Method tidak diizinkan",405);
 const b=await req.json().catch(()=>({})),db=ctx.supabaseAdmin as any;
 try{
  if(["create","list","revoke","photos","sync_status","admin_review","admin_correct","admin_finalize"].includes(b.action)){
   const uid=ctx.userClaims?.id;if(!uid)return fail("Masuk sebagai Admin",401);
   const {data:p,error:pe}=await db.from("profiles").select("role").eq("id",uid).maybeSingle();if(pe)throw pe;if(p?.role!=="admin")return fail("Khusus Admin",403);
   if(b.action==="create"){
    const soId=String(b.soId||"");if(!soId)return fail("Pilih sesi SO");
    const {data:so,error}=await db.from("records").select("id,data").eq("kind","sos").eq("id",soId).maybeSingle();if(error)throw error;
    if(!so||so.data?.done||so.data?.del)return fail("Sesi tidak aktif",404);
    const code=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,"0")).join("").toUpperCase();
    const {data:r,error:e}=await db.from("scanner_access").insert({code_hash:await sha(code),so_id:soId,created_by:uid,expires_at:new Date(Date.now()+12*3600000).toISOString()}).select("id,expires_at").single();if(e)throw e;
    return json({ok:true,id:r.id,code,expiresAt:r.expires_at,soNo:so.data.no||"Stock Opname"});
   }
   if(b.action==="list"){const {data,error}=await db.from("scanner_access").select("id,so_id,is_active,expires_at,created_at,last_used_at,revoked_at,connected_at,pending_count,sync_confirmed,sync_confirmed_at").eq("created_by",uid).order("created_at",{ascending:false}).limit(100);if(error)throw error;return json({ok:true,sessions:data});} 
   if(b.action==="admin_review"||b.action==="admin_correct"||b.action==="admin_finalize"){
    const soId=String(b.soId||"");if(!soId)return fail("Pilih sesi SO terlebih dahulu.");
    const {data:so,error:soError}=await db.from("records").select("id,data").eq("kind","sos").eq("id",soId).maybeSingle();if(soError)throw soError;
    if(!so||so.data?.done||so.data?.del)return fail("Sesi SO tidak aktif atau sudah selesai.",409);
    const {data:accessRows,error:accessError}=await db.from("scanner_access").select("id,is_active,sync_confirmed,pending_count,created_at").eq("so_id",soId).order("created_at",{ascending:true});if(accessError)throw accessError;
    if(b.action==="admin_review"){
     const {data:scanRows,error:scanError}=await db.from("records").select("id,data").eq("kind","scans").eq("data->>soId",soId).limit(5000);if(scanError)throw scanError;
     const entries:any[]=[];
     for(const row of scanRows||[]){const rec=row.data||{};for(const entry of Array.isArray(rec.entries)?rec.entries:[]){
      if(entry.deletedAt)continue;const photos:any[]=[];
      for(const photo of Array.isArray(entry.photos)?entry.photos:[]){const path=String(photo.path||"");if(!path.startsWith("scanner/"+soId+"/"+String(rec.locationId||"")+"/")||path.split("/").length!==4||!path.endsWith(".jpg"))continue;const {data:signed,error:signedError}=await db.storage.from("photos").createSignedUrl(path,900);if(signedError)throw signedError;photos.push({...photo,previewUrl:signed.signedUrl});}
      entries.push({...entry,locationId:rec.locationId||"",locationCode:rec.locationCode||"",locationName:rec.locationName||"",photos});
     }}
     return json({ok:true,entries,access:accessRows||[],finalizedAccessIds:Array.isArray(so.data.scannerFinalizedAccessIds)?so.data.scannerFinalizedAccessIds:[]});
    }
    if(b.action==="admin_correct"){
     const locationId=String(b.locationId||""),entryId=String(b.entryId||""),qty=Number(b.quantity),note=String(b.note||"").trim().slice(0,500);
     if(!locationId||!entryId||!Number.isSafeInteger(qty)||qty<0)return fail("Lokasi, baris, dan jumlah koreksi harus valid.");
     const scanId="scan_"+soId+"_"+locationId;
     const {data:scan,error:scanError}=await db.from("records").select("id,data,rev").eq("kind","scans").eq("id",scanId).maybeSingle();if(scanError)throw scanError;
     if(!scan||scan.data?.soId!==soId||scan.data?.locationId!==locationId)return fail("Data hitungan lokasi tidak ditemukan.",404);
     const entries=Array.isArray(scan.data.entries)?scan.data.entries:[],target=entries.find((e:any)=>String(e.id||"")===entryId&&!e.deletedAt);
     if(!target)return fail("Baris hitungan tidak ditemukan.",404);
     const finalizedIds=Array.isArray(so.data.scannerFinalizedAccessIds)?so.data.scannerFinalizedAccessIds:[];
     const ownerAccess=(accessRows||[]).find((x:any)=>x.id===target.accessId);
     if(target.accessId&&(!ownerAccess||!ownerAccess.sync_confirmed||Number(ownerAccess.pending_count)>0))return fail("Koreksi hanya dapat dilakukan setelah perangkat tersebut selesai sinkronisasi.",409);
     if((target.accessId&&finalizedIds.includes(target.accessId))||(!target.accessId&&finalizedIds.length))return fail("Hasil dari perangkat ini sudah diterapkan dan tidak dapat dikoreksi.",409);
     const now=new Date().toISOString(),correction={at:now,by:uid,from:Number(target.quantity)||0,to:qty,note};
     const next={...target,quantity:qty,status:qty===0?"Tidak ditemukan":target.partial?"Belum selesai dihitung":"Dihitung",updatedAt:now,corrections:[...(Array.isArray(target.corrections)?target.corrections:[]),correction]};
     if(note)next.adminCorrectionNote=note;
     const nextData={...scan.data,entries:entries.map((e:any)=>String(e.id||"")===entryId?next:e),updatedAt:now};
     const {error:updateError}=await db.from("records").update({data:nextData,rev:Number(scan.rev||0)+1,updated_at:now}).eq("kind","scans").eq("id",scanId);if(updateError)throw updateError;
     return json({ok:true,quantity:qty,correction,updatedAt:now});
    }
    const accessId=String(b.accessId||"");
    const access=(accessRows||[]).find((x:any)=>x.id===accessId&&x.sync_confirmed&&Number(x.pending_count)===0);
    if(!access)return fail("Tidak ditemukan konfirmasi sinkronisasi yang valid untuk menerapkan hasil Scanner.",409);
    const {data:result,error:finalizeError}=await db.rpc("scanner_finalize_staged",{p_so_id:soId,p_access_id:accessId});if(finalizeError)throw finalizeError;
    return json({ok:true,...(result||{}),finalizedAt:result?.finalizedAt||new Date().toISOString()});
   }
   if(b.action==="sync_status"){
    const soId=String(b.soId||"");if(!soId)return fail("Pilih sesi SO terlebih dahulu.");
    const {data,error}=await db.from("scanner_access").select("id,so_id,is_active,expires_at,created_at,last_used_at,revoked_at,connected_at,pending_count,sync_confirmed,sync_confirmed_at").eq("so_id",soId).order("created_at",{ascending:true});
    if(error)throw error;
    return json({ok:true,sessions:data||[],waiting:(data||[]).filter((x:any)=>!x.sync_confirmed).length});
   }
   if(b.action==="prune_photos"){
    const soId=String(b.soId||"");if(!soId)return fail("Sesi SO wajib dipilih.");
    const {data:current,error:currentError}=await db.from("records").select("id,data").eq("kind","sos").eq("id",soId).maybeSingle();if(currentError)throw currentError;
    if(!current||!current.data?.done||current.data?.del)return fail("SO belum selesai atau tidak ditemukan.",409);
    const [{data:allSO,error:allSOError},{data:itemRows,error:itemError},{data:supplierRows,error:supplierError}]=await Promise.all([
     db.from("records").select("id,data").eq("kind","sos").limit(5000),
     db.from("records").select("id,data").eq("kind","items").limit(10000),
     db.from("records").select("id,data").eq("kind","suppliers").limit(5000)
    ]);if(allSOError||itemError||supplierError)throw allSOError||itemError||supplierError;
    const itemById=new Map((itemRows||[]).map((x:any)=>[x.id,x.data||{}]));
    const supplierByName=new Map((supplierRows||[]).filter((x:any)=>!x.data?.del).map((x:any)=>[String(x.data?.nama||"").trim().toLowerCase(),x.id]));
    const lineSupplierId=(l:any)=>String(l?.supplierId||itemById.get(String(l?.itemId||""))?.supplierId||supplierByName.get(String(l?.supplier||"").trim().toLowerCase())||"");
    const supplierIds=[...new Set((Array.isArray(current.data.lines)?current.data.lines:[]).map(lineSupplierId).filter(Boolean))];
    if(!supplierIds.length)return json({ok:true,deletedFiles:0,retainedSO:2,message:"Supplier tidak dapat dipastikan dari data SO; foto dipertahankan aman."});
    const completed=(allSO||[]).filter((x:any)=>x.data?.done&&!x.data?.del);
    const {data:scanRows,error:scanError}=await db.from("records").select("id,data").eq("kind","scans").limit(5000);if(scanError)throw scanError;
    let deletedFiles=0,deletedRefs=0;const removePaths:string[]=[];
    for(const supplierId of supplierIds){
     const supplierSOs=completed.filter((x:any)=>(Array.isArray(x.data?.lines)?x.data.lines:[]).some((l:any)=>lineSupplierId(l)===supplierId))
      .sort((a:any,b:any)=>String(b.data.doneAt||b.data.at||"").localeCompare(String(a.data.doneAt||a.data.at||"")));
     const expiredIds=new Set(supplierSOs.slice(2).map((x:any)=>x.id));
     for(const row of scanRows||[]){
      const rec=row.data||{};if(!expiredIds.has(String(rec.soId||"")))continue;
      let changed=false;const entries=(Array.isArray(rec.entries)?rec.entries:[]).map((entry:any)=>{
       if(String(entry.supplierId||"")!==supplierId||!Array.isArray(entry.photos)||!entry.photos.length)return entry;
       const keep:any[]=[];
       for(const photo of entry.photos){
        const path=String(photo?.path||"");
        const safe=path.startsWith("scanner/"+String(rec.soId)+"/"+String(rec.locationId||"")+"/")&&path.split("/").length===4&&path.endsWith(".jpg");
        if(safe){removePaths.push(path);deletedRefs++;changed=true;}else keep.push(photo);
       }
       return {...entry,photos:keep};
      });
      if(changed){const next={...rec,entries};const {error:updateError}=await db.from("records").update({data:next}).eq("kind","scans").eq("id",row.id);if(updateError)throw updateError;row.data=next;}
     }
    }
    for(let i=0;i<removePaths.length;i+=100){
     const batch=[...new Set(removePaths.slice(i,i+100))];if(!batch.length)continue;
     const {data:removed,error:removeError}=await db.storage.from("photos").remove(batch);if(removeError)throw removeError;
     deletedFiles+=(removed||[]).length;
    }
    return json({ok:true,deletedFiles,deletedRefs,retainedSO:2,message:"Retensi foto per supplier selesai."});
   }
   if(b.action==="photos"){
    const soId=String(b.soId||"");if(!soId)return fail("Pilih sesi SO terlebih dahulu.");
    const {data:so,error:soError}=await db.from("records").select("id").eq("kind","sos").eq("id",soId).maybeSingle();if(soError)throw soError;if(!so)return fail("Sesi SO tidak ditemukan.",404);
    const {data:records,error:recordsError}=await db.from("records").select("id,data").eq("kind","scans").limit(5000);if(recordsError)throw recordsError;
    const photos:any[]=[];
    for(const row of records||[]){
     const rec=row.data||{};if(rec.soId!==soId)continue;
     for(const entry of Array.isArray(rec.entries)?rec.entries:[]){
      if(entry.deletedAt)continue;
      for(const photo of Array.isArray(entry.photos)?entry.photos:[]){
       const path=String(photo.path||"");
       if(!path.startsWith("scanner/"+soId+"/"+String(rec.locationId||"")+"/")||path.split("/").length!==4||!path.endsWith(".jpg"))continue;
       const {data:signed,error:signedError}=await db.storage.from("photos").createSignedUrl(path,900);if(signedError)throw signedError;
       photos.push({itemName:entry.name||"Barang",sku:entry.sku||entry.code||"",quantity:Number(entry.quantity)||0,locationCode:rec.locationCode||"",locationName:rec.locationName||"",kind:photo.kind||"Bukti kondisi",at:photo.at||"",by:photo.by||"Scanner HP",signedUrl:signed.signedUrl});
       if(photos.length>=200)break;
      }
      if(photos.length>=200)break;
     }
     if(photos.length>=200)break;
    }
    return json({ok:true,photos,total:photos.length,limited:photos.length>=200,expiresIn:900});
   }
   const {data:target,error:targetError}=await db.from("scanner_access").select("id,connected_at,sync_confirmed").eq("id",String(b.id||"")).eq("created_by",uid).maybeSingle();if(targetError)throw targetError;if(!target)return fail("Kode Scanner tidak ditemukan.",404);const now=new Date().toISOString();const {error}=await db.from("scanner_access").update({is_active:false,revoked_at:now,...(!target.connected_at?{sync_confirmed:true,sync_confirmed_at:now}:{})}).eq("id",target.id).eq("created_by",uid);if(error)throw error;return json({ok:true,syncConfirmed:!target.connected_at||!!target.sync_confirmed});
  }
  const remote=req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
  const ipHash=await sha(remote),since=new Date(Date.now()-15*60*1000).toISOString();
  const {count:failedCount,error:countError}=await db.from("scanner_access_attempts").select("id",{count:"exact",head:true}).eq("ip_hash",ipHash).gte("attempted_at",since);if(countError)throw countError;
  if((failedCount||0)>=10)return fail("Terlalu banyak percobaan kode. Coba lagi 15 menit kemudian.",429);
  const code=String(b.code||"").trim().toUpperCase();
  if(!/^[0-9A-F]{16}$/.test(code)){await db.from("scanner_access_attempts").insert({ip_hash:ipHash});return fail("Kode Scanner tidak valid",401);}
  const {data:a,error:ae}=await db.from("scanner_access").select("id,so_id,is_active,expires_at,connected_at,sync_confirmed,pending_count").eq("code_hash",await sha(code)).maybeSingle();if(ae)throw ae;
  if(!a||!a.is_active||(a.expires_at&&new Date(a.expires_at)<=new Date())){await db.from("scanner_access_attempts").insert({ip_hash:ipHash});return fail("Kode tidak berlaku atau sudah dinonaktifkan",401);}
  const {data:so,error:se}=await db.from("records").select("id,data").eq("kind","sos").eq("id",a.so_id).maybeSingle();if(se)throw se;if(!so||so.data?.done||so.data?.del)return fail("Sesi SO sudah tidak aktif",410);
  if(b.action==="heartbeat"){
   const pending=Number(b.pendingCount);
   if(!Number.isSafeInteger(pending)||pending<0||pending>5000)return fail("Jumlah antrean sinkronisasi tidak valid.");
   const now=new Date().toISOString();
   const {error}=await db.from("scanner_access").update({connected_at:a.connected_at||now,last_used_at:now,expires_at:new Date(Date.now()+12*3600000).toISOString(),pending_count:pending}).eq("id",a.id).eq("is_active",true);
   if(error)throw error;
   return json({ok:true,pendingCount:pending,serverAt:now});
  }
  if(b.action==="finish"){
   const pending=Number(b.pendingCount);
   if(pending!==0)return fail("Antrean HP belum kosong. Sinkronkan terlebih dahulu.");
   const now=new Date().toISOString();
   const {error}=await db.from("scanner_access").update({connected_at:a.connected_at||now,last_used_at:now,expires_at:new Date(Date.now()+12*3600000).toISOString(),pending_count:0,sync_confirmed:true,sync_confirmed_at:now}).eq("id",a.id).eq("is_active",true);
   if(error)throw error;
   return json({ok:true,syncConfirmed:true,finishedAt:now});
  }

  if(b.action==="review"){
   if(!a.sync_confirmed)return fail("Sinkronisasi belum dikonfirmasi. Selesaikan input Scanner terlebih dahulu.",409);
   const {data:scanRows,error:scanError}=await db.from("records").select("id,data").eq("kind","scans").eq("data->>soId",so.id).limit(5000);if(scanError)throw scanError;
   const entries:any[]=[];
   for(const row of scanRows||[]){
    const rec=row.data||{};
    for(const entry of Array.isArray(rec.entries)?rec.entries:[]){
     if(entry.deletedAt)continue;
     const photos:any[]=[];
     for(const photo of Array.isArray(entry.photos)?entry.photos:[]){
      const path=String(photo.path||"");
      if(!path.startsWith("scanner/"+so.id+"/"+String(rec.locationId||"")+"/")||path.split("/").length!==4||!path.endsWith(".jpg"))continue;
      const {data:signed,error:signedError}=await db.storage.from("photos").createSignedUrl(path,900);if(signedError)throw signedError;
      photos.push({...photo,previewUrl:signed.signedUrl});
     }
     entries.push({...entry,locationId:rec.locationId||"",locationCode:rec.locationCode||"",locationName:rec.locationName||"",photos});
    }
   }
   const finalizedIds=Array.isArray(so.data.scannerFinalizedAccessIds)?so.data.scannerFinalizedAccessIds:[];
   return json({ok:true,entries,lines:(Array.isArray(so.data.lines)?so.data.lines:[]).map((l:any)=>({itemId:String(l.itemId||""),name:l.nama||"Barang",sku:l.kode||"",sys:Number(l.sys)||0,supplierName:l.supplier||"",categoryName:l.categoryName||""})),finalized:finalizedIds.includes(a.id),finalizedAt:so.data.scannerFinalizedAt||null});
  }
  if(b.action==="correct"){
   if(!a.sync_confirmed)return fail("Selesaikan sinkronisasi sebelum melakukan koreksi.",409);
   const locationId=String(b.locationId||""),entryId=String(b.entryId||""),qty=Number(b.quantity);
   if(!locationId||!entryId||!Number.isSafeInteger(qty)||qty<0)return fail("Lokasi, baris, dan jumlah koreksi harus valid.");
   const finalizedIds=Array.isArray(so.data.scannerFinalizedAccessIds)?so.data.scannerFinalizedAccessIds:[];
   if(finalizedIds.includes(a.id))return fail("Hasil Scanner sudah ditetapkan dan tidak dapat dikoreksi.",409);
   const scanId="scan_"+so.id+"_"+locationId;
   const {data:scan,error:scanError}=await db.from("records").select("id,data,rev").eq("kind","scans").eq("id",scanId).maybeSingle();if(scanError)throw scanError;
   if(!scan||scan.data?.soId!==so.id||scan.data?.locationId!==locationId)return fail("Data hitungan lokasi tidak ditemukan.",404);
   const oldEntries=Array.isArray(scan.data.entries)?scan.data.entries:[];
   const target=oldEntries.find((e:any)=>String(e.id||"")===entryId&&!e.deletedAt);
   if(!target)return fail("Baris hitungan tidak ditemukan.",404);
   const now=new Date().toISOString();
   const nextEntry={...target,quantity:qty,status:qty===0?"Tidak ditemukan":target.partial?"Belum selesai dihitung":"Dihitung",updatedAt:now};
   if(typeof b.note==="string")nextEntry.note=String(b.note).trim().slice(0,500);
   const nextEntries=oldEntries.map((e:any)=>String(e.id||"")===entryId?nextEntry:e);
   const nextData={...scan.data,entries:nextEntries,updatedAt:now};
   const {error:updateError}=await db.from("records").update({data:nextData,rev:Number(scan.rev||0)+1,updated_at:now}).eq("kind","scans").eq("id",scanId);if(updateError)throw updateError;
   return json({ok:true,quantity:qty,updatedAt:now});
  }
  if(b.action==="finalize"){
   if(!a.sync_confirmed)return fail("Sinkronisasi belum dikonfirmasi.",409);
   const {data:result,error:finalizeError}=await db.rpc("scanner_finalize_staged",{p_so_id:so.id,p_access_id:a.id});if(finalizeError)throw finalizeError;
   const now=new Date().toISOString();
   const {error:accessError}=await db.from("scanner_access").update({is_active:false,revoked_at:now,pending_count:0,last_used_at:now}).eq("id",a.id);if(accessError)throw accessError;
   return json({ok:true,...(result||{}),finalizedAt:result?.finalizedAt||now});
  }
  if(b.action==="open"){
   const soLines=Array.isArray(so.data.lines)?so.data.lines:[];
   const {data:scanRows,error:scanError}=await db.from("records").select("id,data").eq("kind","scans").eq("data->>soId",so.id).limit(5000);if(scanError)throw scanError;
   const stagedEntries=(scanRows||[]).flatMap((row:any)=>(Array.isArray(row.data?.entries)?row.data.entries:[]).filter((e:any)=>!e.deletedAt).map((e:any)=>({...e,locationId:row.data.locationId||"",locationCode:row.data.locationCode||"",locationName:row.data.locationName||""})));
   const soItemIds=[...new Set(soLines.map((line:any)=>String(line.itemId||"")).filter(Boolean))];
   // Ambil hanya barang yang benar-benar tercatat pada SO. Jangan memuat seluruh katalog:
   // tabel items berisi >10 ribu baris dan REST API dapat membatasi hasil select default.
   const [{data:itemRows,error:itemError},{data:supplierRows,error:supplierError},{data:categoryRows,error:categoryError},{data:locationRows,error:locationError}]=await Promise.all([
    soItemIds.length?db.from("records").select("id,data").eq("kind","items").in("id",soItemIds):Promise.resolve({data:[],error:null}),
    db.from("records").select("id,data").eq("kind","suppliers"),
    db.from("records").select("id,data").eq("kind","cats"),
    db.from("records").select("id,data").eq("kind","locs")
   ]);
   if(itemError||supplierError||categoryError||locationError)throw itemError||supplierError||categoryError||locationError;
   const itemById=new Map((itemRows||[]).map((x:any)=>[String(x.id),x.data||{}]));
   const supplierByName=new Map((supplierRows||[]).filter((x:any)=>!x.data?.del).map((x:any)=>[String(x.data?.nama||"").trim().toLowerCase(),x.id]));
   const supplierById=new Map((supplierRows||[]).map((x:any)=>[String(x.id),x.data||{}]));
   const categoryById=new Map((categoryRows||[]).map((x:any)=>[String(x.id),x.data||{}]));
   const categoryByName=new Map((categoryRows||[]).filter((x:any)=>!x.data?.del).map((x:any)=>[String(x.data?.nama||"").trim().toLowerCase(),x]));
   const scopedSupplierIds=new Set<string>(),scopedCategoryIds=new Set<string>();
   const resolvedItems=soItemIds.map((id:string)=>{
    const d=itemById.get(id);if(!d||d.del||(d.status||"Aktif")==="Nonaktif")return null;
    const line=soLines.find((x:any)=>String(x.itemId||"")===id)||{};
    const sid=String(line.supplierId||d.supplierId||supplierByName.get(String(line.supplier||d.supplier||"").trim().toLowerCase())||"");
    let cid=String(d.kategoriId||d.categoryId||line.categoryId||"");
    if(!cid){
     const categoryName=String(d.kategori||d.category||line.category||"").trim().toLowerCase();
     cid=String(categoryByName.get(categoryName)?.id||"");
    }
    if(sid)scopedSupplierIds.add(sid);
    if(cid)scopedCategoryIds.add(cid);
    const supplierName=String(supplierById.get(sid)?.nama||line.supplier||d.supplier||"");
    const categoryName=String(categoryById.get(cid)?.nama||d.kategori||d.category||line.category||"");
    const barcodeValues=[d.barcode,d.barcodeAlias,d.aliasBarcode,...(Array.isArray(d.barcodes)?d.barcodes:[]),...(Array.isArray(d.barcodeAliases)?d.barcodeAliases:[]),...(Array.isArray(d.aliases)?d.aliases:[])].map((v:any)=>typeof v==="object"?v?.code||v?.barcode||v?.value:v).filter(Boolean).map(String);
    return {id,nama:d.nama||line.nama||"",sku:d.sku||d.kode||line.sku||"",kode:d.kode||"",barcode:d.barcode||"",barcodes:[...new Set(barcodeValues)],merek:d.merek||line.merek||"",supplierId:sid,categoryId:cid,supplierName,categoryName,systemStock:Number(line.sys)||0};
   }).filter(Boolean);
   const openedAt=new Date().toISOString();
   await db.from("scanner_access").update({connected_at:a.connected_at||openedAt,last_used_at:openedAt,expires_at:new Date(Date.now()+12*3600000).toISOString()}).eq("id",a.id);
   return json({
    ok:true,
    so:{id:so.id,no:so.data.no||"Stock Opname"},
    syncConfirmed:!!a.sync_confirmed,
    stagedEntries,
    suppliers:(supplierRows||[]).filter((x:any)=>!x.data?.del&&scopedSupplierIds.has(String(x.id))).map((x:any)=>({id:x.id,nama:x.data.nama})),
    categories:(categoryRows||[]).filter((x:any)=>!x.data?.del&&scopedCategoryIds.has(String(x.id))).map((x:any)=>({id:x.id,nama:x.data.nama})),
    items:resolvedItems,
    locations:(locationRows||[]).filter((x:any)=>!x.data?.del&&(x.data.status||"Aktif")==="Aktif").map((x:any)=>({id:x.id,nama:x.data.nama,kode:x.data.kode||"",rak:x.data.rak||"",area:x.data.area||"",barcode:x.data.barcode||"",barcodeLokasi:x.data.barcodeLokasi||"",qr:x.data.qr||""}))
   });
  }
  if(b.action==="save"){
   const additional=b.additional===true,locationId=String(b.locationId||""),qty=Number(b.quantity),serviceQty=Number(b.serviceQty||0),note=String(b.note||"").trim(),condition=String(b.condition||"Normal"),partial=!!b.partial,outsideWarehouse=!!b.outsideWarehouse;
   const allowedConditions=["Normal","Kemasan rusak","Barang rusak","Tidak lengkap","Perlu pemeriksaan"];
   if(!locationId||!Number.isSafeInteger(qty)||qty<0)return fail("Lokasi dan jumlah harus benar");
   if(!Number.isSafeInteger(serviceQty)||serviceQty<0||serviceQty>qty)return fail("Jumlah Service/Retur harus 0 sampai jumlah fisik");
   if(!allowedConditions.includes(condition))return fail("Kondisi barang tidak valid");
   const {data:loc,error:le}=await db.from("records").select("id,data").eq("kind","locs").eq("id",locationId).maybeSingle();if(le)throw le;
   if(!loc||loc.data.del||(loc.data.status||"Aktif")!=="Aktif")return fail("Lokasi tidak aktif",404);
   let itemId=String(b.itemId||""),itemKey="",name=String(b.name||"").trim().slice(0,160),itemData:any=null,supplierId=String(b.supplierId||""),categoryId=String(b.categoryId||""),supplierName="",categoryName="",brand="";
   const code=String(b.itemCode||"").trim().slice(0,100);
   if(additional){
    if(!name)return fail("Nama barang temuan wajib diisi");
    const identity=(code||name).toLowerCase().replace(/\\s+/g," ").trim();
    const identityHash=await sha(supplierId+"|"+categoryId+"|"+identity);
    itemId="scanner-extra-"+identityHash.slice(0,32);
    itemKey="temp:"+identityHash;
    if(supplierId){const {data:s,error}=await db.from("records").select("id,data").eq("kind","suppliers").eq("id",supplierId).maybeSingle();if(error)throw error;if(!s||s.data.del)return fail("Supplier barang temuan tidak valid",404);supplierName=s.data.nama||"";}
    if(categoryId){const {data:c,error}=await db.from("records").select("id,data").eq("kind","cats").eq("id",categoryId).maybeSingle();if(error)throw error;if(!c||c.data.del)return fail("Kategori barang temuan tidak valid",404);categoryName=c.data.nama||"";}
   }else{
    if(!itemId)return fail("Pilih barang dari katalog atau tandai sebagai barang temuan");
    const {data:item,error:ie}=await db.from("records").select("id,data").eq("kind","items").eq("id",itemId).maybeSingle();if(ie)throw ie;
    if(!item||item.data.del||(item.data.status||"Aktif")==="Nonaktif")return fail("Barang tidak aktif",404);
    itemData=item;
    if(b.supplierId&&item.data.supplierId!==b.supplierId)return fail("Supplier barang tidak cocok",403);
    if(b.categoryId&&![item.data.kategoriId,item.data.categoryId].includes(b.categoryId))return fail("Kategori barang tidak cocok",403);
    supplierId=item.data.supplierId||"";categoryId=item.data.kategoriId||item.data.categoryId||"";
    const [{data:supplier,error:supplierError},{data:category,error:categoryError}]=await Promise.all([
     db.from("records").select("data").eq("kind","suppliers").eq("id",supplierId||"").maybeSingle(),
     db.from("records").select("data").eq("kind","cats").eq("id",categoryId||"").maybeSingle()
    ]);if(supplierError||categoryError)throw supplierError||categoryError;
    supplierName=supplier?.data?.nama||"";categoryName=category?.data?.nama||"";
    name=item.data.nama||"";itemKey="item:"+itemId;
    brand=item.data.merek||"";
   }
   const now=new Date().toISOString(),entry={id:crypto.randomUUID(),accessId:a.id,itemKey,itemId,additional,code:additional?code:(itemData.data.barcode||itemData.data.sku||itemData.data.kode||""),sku:additional?code:(itemData.data.sku||itemData.data.kode||""),name,supplierId,supplierName,categoryId,categoryName,brand,quantity:qty,serviceQty,outsideWarehouse,condition,note:note.slice(0,500),status:qty===0?"Tidak ditemukan":partial?"Belum selesai dihitung":"Dihitung",partial,source:additional?"Barang temuan tambahan · Scanner HP":"Mode Scanner HP",updatedAt:now,locationId,by:String(b.device||"Petugas Scanner").slice(0,60)};
   const {data:written,error:we}=await db.rpc("scanner_upsert_entry",{p_so_id:so.id,p_location_id:locationId,p_location_code:loc.data.kode||"",p_location_name:loc.data.nama||"",p_so_no:so.data.no||"",p_entry:entry});if(we)throw we;
   await db.from("scanner_access").update({last_used_at:now}).eq("id",a.id);return json({ok:true,message:"Hitungan tersimpan",quantity:qty,location:loc.data.kode||loc.data.nama,updatedAt:now,entryId:written.entryId,additional,itemKey});
  }
  if(b.action==="photo"){
   const locationId=String(b.locationId||""),itemKey=String(b.itemKey||"");
   const mime=String(b.mime||""),encoded=String(b.imageBase64||"");
   if(!locationId||!itemKey)return fail("Lokasi dan barang harus dipilih");
   if(mime!=="image/jpeg"||!encoded||encoded.length>2800000)return fail("Foto harus JPEG hasil kompresi, maksimal sekitar 2 MB");
   const {data:loc,error:le}=await db.from("records").select("id,data").eq("kind","locs").eq("id",locationId).maybeSingle();if(le)throw le;
   if(!loc||loc.data.del||(loc.data.status||"Aktif")!=="Aktif")return fail("Lokasi tidak aktif",404);
   const clean=encoded.replace("data:image/jpeg;base64,","");
   if(!/^[A-Za-z0-9+/]+={0,2}$/.test(clean))return fail("Format foto tidak valid");
   const binary=atob(clean),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
   if(bytes.length<100||bytes.length>2*1024*1024)return fail("Ukuran foto harus di bawah 2 MB");
   const requestedPhotoId=String(b.clientPhotoId||"");
   if(requestedPhotoId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedPhotoId))return fail("ID foto tidak valid");
   const photoId=requestedPhotoId||crypto.randomUUID(),path="scanner/"+so.id+"/"+locationId+"/"+photoId+".jpg";
   const scanId="scan_"+so.id+"_"+locationId;
   const {data:scanData,error:scanError}=await db.from("records").select("data").eq("kind","scans").eq("id",scanId).maybeSingle();
   if(scanError)throw scanError;
   const existing=(scanData?.data?.entries||[]).find((entry:any)=>entry?.itemKey===itemKey&&!(entry?.deletedAt)&&Array.isArray(entry?.photos)&&entry.photos.some((photo:any)=>photo?.id===photoId));
   if(existing){
    const existingPhoto=existing.photos.find((photo:any)=>photo?.id===photoId);
    const {data:signed,error:signedError}=await db.storage.from("photos").createSignedUrl(existingPhoto.path||path,3600);
    if(signedError)throw signedError;
    await db.from("scanner_access").update({last_used_at:new Date().toISOString()}).eq("id",a.id);
    return json({ok:true,photo:existingPhoto,previewUrl:signed.signedUrl,alreadySaved:true});
   }
   const {error:uploadError}=await db.storage.from("photos").upload(path,bytes,{contentType:"image/jpeg",upsert:true,cacheControl:"3600"});
   if(uploadError)throw uploadError;
   const photo={id:photoId,path,mime:"image/jpeg",size:bytes.length,kind:String(b.kind||"Bukti kondisi").slice(0,40),name:String(b.name||"").slice(0,120),at:new Date().toISOString(),by:"Scanner HP"};
   const {error:attachError}=await db.rpc("scanner_attach_photo",{p_so_id:so.id,p_location_id:locationId,p_item_key:itemKey,p_photo:photo});
   if(attachError)throw attachError;
   const {data:signed,error:signedError}=await db.storage.from("photos").createSignedUrl(path,3600);
   if(signedError)throw signedError;
   await db.from("scanner_access").update({last_used_at:new Date().toISOString()}).eq("id",a.id);
   return json({ok:true,photo,previewUrl:signed.signedUrl});
  }
  return fail("Aksi tidak dikenal");
 }catch(e){console.error(e);return fail("Kesalahan server Scanner",500);}
})};