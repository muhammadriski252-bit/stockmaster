import { withSupabase } from "npm:@supabase/server@1";
/* Petugas menghapus foto buktinya sendiri selama hasil belum dikirim. Dipisah dari scanner-access agar fungsi hitungan tidak tersentuh. */
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const sha=async(s:string)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,"0")).join("");
const fail=(message:string,status=400)=>json({ok:false,message},status);
export default {fetch:withSupabase({auth:["user","none"]},async(req,ctx)=>{
 if(req.method!=="POST")return fail("Method tidak diizinkan",405);
 const b=await req.json().catch(()=>({})),db=ctx.supabaseAdmin as any;
 try{
  const remote=req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
  const ipHash=await sha(remote),since=new Date(Date.now()-15*60*1000).toISOString();
  const {count,error:countError}=await db.from("scanner_access_attempts").select("id",{count:"exact",head:true}).eq("ip_hash",ipHash).gte("attempted_at",since);if(countError)throw countError;
  if((count||0)>=10)return fail("Terlalu banyak percobaan kode. Coba lagi 15 menit kemudian.",429);
  const code=String(b.code||"").trim().toUpperCase();
  const tolak=async(pesan:string)=>{await db.from("scanner_access_attempts").insert({ip_hash:ipHash});return fail(pesan,401)};
  if(!/^[0-9A-F]{16}$/.test(code))return await tolak("Kode Scanner tidak valid");
  const {data:a,error:ae}=await db.from("scanner_access").select("id,so_id,is_active,expires_at,sync_confirmed").eq("code_hash",await sha(code)).maybeSingle();if(ae)throw ae;
  if(!a||!a.is_active||(a.expires_at&&new Date(a.expires_at)<=new Date()))return await tolak("Kode tidak berlaku atau sudah dinonaktifkan");
  if(a.sync_confirmed)return fail("Hasil sudah dikirim ke SO Utama. Foto tidak bisa dihapus lagi.",409);
  const {data:so,error:se}=await db.from("records").select("id,data").eq("kind","sos").eq("id",a.so_id).maybeSingle();if(se)throw se;
  if(!so||so.data?.done||so.data?.del)return fail("Sesi SO sudah tidak aktif",410);
  const locationId=String(b.locationId||""),itemKey=String(b.itemKey||""),photoId=String(b.photoId||"");
  if(!locationId||!itemKey||!photoId)return fail("Foto tidak lengkap");
  const scanId="scan_"+so.id+"_"+locationId;
  /* rev dipakai sebagai pengunci: kalau ada hitungan lain masuk bersamaan, baca ulang lalu coba lagi. */
  for(let n=0;n<5;n++){
   const {data:scan,error}=await db.from("records").select("data,rev").eq("kind","scans").eq("id",scanId).maybeSingle();if(error)throw error;
   const entries=Array.isArray(scan?.data?.entries)?scan.data.entries:[];
   const entry=entries.find((e:any)=>e?.itemKey===itemKey&&!e.deletedAt&&Array.isArray(e.photos)&&e.photos.some((p:any)=>p?.id===photoId));
   if(!entry)return json({ok:true,alreadyDeleted:true});
   if(entry.accessId!==a.id)return fail("Foto ini milik hitungan petugas lain.",403);
   const path=String(entry.photos.find((p:any)=>p?.id===photoId)?.path||""),now=new Date().toISOString();
   const baru=entries.map((e:any)=>e===entry?{...e,photos:e.photos.filter((p:any)=>p?.id!==photoId)}:e);
   const {data:tulis,error:te}=await db.from("records").update({data:{...scan.data,entries:baru,updatedAt:now},rev:Number(scan.rev||0)+1,updated_at:now}).eq("kind","scans").eq("id",scanId).eq("rev",scan.rev).select("id");if(te)throw te;
   if(!tulis?.length)continue;
   if(path.startsWith("scanner/"+so.id+"/"+locationId+"/")&&path.split("/").length===4&&path.endsWith(".jpg")){const {error:re}=await db.storage.from("photos").remove([path]);if(re)console.error(re)}
   return json({ok:true});
  }
  return fail("Server sedang sibuk. Coba hapus lagi.",409);
 }catch(e){console.error(e);return fail("Kesalahan server Scanner",500)}
})};
