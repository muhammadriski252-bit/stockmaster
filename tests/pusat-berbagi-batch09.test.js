import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
const source=readFileSync('pusat-berbagi-batch09.js','utf8');
const catalog=readFileSync('katalog.html','utf8');
const edge=readFileSync('supabase/functions/public-share/index.ts','utf8');
function boot({links,stats,stored={},prompts=[],confirmValue=true,pbMessage=''}={}){
 const calls=[],toasts=[],memory={...stored},queue=[...prompts];
 const PB={links:links||[],local:{},msg:pbMessage};
 const sandbox={PB,AU:{role:'admin'},pendamping:()=>false,pbPage:()=>'old',pbLoad:async()=>{PB.msg=pbMessage},
  pbCall:async b=>{calls.push(b);return b.action==='stats'?(stats||{ok:true,firstAccess:null,recentEvents:[]}):{ok:true,id:'NEW',token:'t'.repeat(64)}},
  getK:async k=>memory[k],put:async(k,v)=>{memory[k]=v;return true},render:()=>{},toast:x=>toasts.push(x),
  prompt:()=>queue.shift()??null,confirm:()=>confirmValue,pbUrl:t=>'https://example.test/#'+t,
  document:{createElement:()=>({}),head:{appendChild(){}}},window:null,Date,Map,Set,Array,Object,String,Number,JSON,Promise,Math};
 sandbox.window=sandbox;new Script(source).runInNewContext(sandbox);
 return {sandbox,calls,toasts,memory,PB};
}
describe('Pusat Berbagi PRO — pengingat dan otomatisasi fitur 81–90',()=>{
 it('81 — menampilkan pengingat link yang kedaluwarsa dalam 7 hari',()=>{
  const {sandbox}=boot({links:[{id:'A',title:'Segera Habis',expires_at:new Date(Date.now()+2*86400000).toISOString()}]});
  expect(sandbox.pbAutomation9()).toContain('Segera Habis');
 });
 it('82 — arsip otomatis hanya menandai link kedaluwarsa, bukan menghapusnya',async()=>{
  const {sandbox,calls}=boot({stored:{pb_auto_archive_expired:true},links:[{id:'A',title:'Expired',is_active:true,expires_at:'2020-01-01T00:00:00Z',pb_meta:{}}]});
  await sandbox.pbLoad();expect(calls.some(x=>x.action==='update'&&x.meta.archived===true)).toBe(true);
 });
 it('83 — refresh otomatis mengirim penanda refresh agar tidak dihitung sebagai kunjungan baru',()=>{
  expect(catalog).toContain('refresh:autoRefreshing');expect(edge).toContain('!b.refresh');
  expect(catalog).toContain('setInterval(');
 });
 it('84 — menandai link lama yang belum pernah dibuka',async()=>{
  const {sandbox}=boot({links:[{id:'A',title:'Belum Dibuka',created_at:'2020-01-01T00:00:00Z'}],stats:{ok:true,firstAccess:null,recentEvents:[]}});
  await sandbox.pbAutoCheck9();expect(sandbox.pbAutomation9()).toContain('Belum Dibuka');
 });
 it('85 — mendeteksi link yang sering diakses',async()=>{
  const events=Array.from({length:20},(_,i)=>({event:'view',created_at:new Date(Date.now()-i*60000).toISOString()}));
  const {sandbox}=boot({links:[{id:'A',title:'Sering Dibuka'}],stats:{ok:true,firstAccess:'2026-12-20T00:00:00Z',recentEvents:events}});
  await sandbox.pbAutoCheck9();expect(sandbox.pbAutomation9()).toContain('Sering Dibuka');
 });
 it('86 — pengingat evaluasi menampilkan waktu pemeriksaan terakhir',async()=>{
  const {sandbox}=boot();await sandbox.pbAutoCheck9();expect(sandbox.pbAutomation9()).toContain('Terakhir diperiksa');
 });
 it('87 — menyimpan template dari konfigurasi link',async()=>{
  const {sandbox,memory}=boot({links:[{id:'A',title:'Katalog',permissions:{katalog:{foto:true}},download:true}],prompts:['Template Katalog']});
  await sandbox.pbSaveTemplate9('A');expect(memory.pb_share_templates[0].name).toBe('Template Katalog');
 });
 it('88 — jadwal link berkala dapat diatur pada template',async()=>{
  const {sandbox,memory}=boot({stored:{pb_share_templates:[{id:'T',name:'Template',repeatDays:0}]},prompts:['14']});
  await sandbox.pbRepeatTemplate9('T');expect(memory.pb_share_templates[0].repeatDays).toBe(14);
 });
 it('89 — status sinkronisasi server ditampilkan',async()=>{
  const {sandbox}=boot();await sandbox.pbLoad();expect(sandbox.pbAutomation9()).toContain('tersinkron');
 });
 it('90 — kegagalan sinkronisasi menampilkan pesan dan tombol coba ulang',async()=>{
  const {sandbox}=boot({pbMessage:'Gagal memuat daftar link'});
  await sandbox.pbLoad();const h=sandbox.pbAutomation9();expect(h).toContain('Gagal memuat daftar link');expect(h).toContain('Sinkronkan ulang');
 });
});
