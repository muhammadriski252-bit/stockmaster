import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
const source=readFileSync('pusat-berbagi-batch10.js','utf8');
const edge=readFileSync('supabase/functions/public-share/index.ts','utf8');
const app=readFileSync('index.html','utf8');
function boot({audit=[],health={},links=[]}={}){
 const calls=[],win={};const PB={links,local:{A:'a'.repeat(64)}};
 const sandbox={PB,AU:{role:'admin'},pendamping:()=>false,pbPage:()=>'old',
  pbCall:async b=>{calls.push(b);return b.action==='audit'||b.action==='logs'?{ok:true,logs:audit}:b.action==='check'?{ok:true,exists:true,tokenMatches:true,canView:true,permissionValid:true,warnings:[]}:{}},
  render:()=>{},document:{createElement:()=>({}),head:{appendChild(){}}},fetch:async()=>({ok:true}),window:null,location:{href:'https://example.test/'},Date,Map,Set,Array,Object,String,Number,JSON,Promise,Math};
 sandbox.window=sandbox;new Script(source).runInNewContext(sandbox);
 return {sandbox,calls};
}
describe('Pusat Berbagi PRO — audit dan monitoring fitur 91–100',()=>{
 it('91 — audit seluruh pembagian dapat dimuat dari server',async()=>{
  const {sandbox,calls}=boot({audit:[{id:'1',event:'created',actor_name:'Admin',created_at:'2026-12-28'}]});
  await sandbox.pbAudit10();expect(calls.some(x=>x.action==='audit')).toBe(true);expect(sandbox.pbMonitoring10()).toContain('Dibuat');
 });
 it('92 — snapshot sebelum dan sesudah perubahan ditampilkan',async()=>{
  const {sandbox}=boot({audit:[{event:'updated',before_data:{permissions:{katalog:false}},after_data:{permissions:{katalog:true}}}]});
  await sandbox.pbAudit10();expect(sandbox.pbMonitoring10()).toContain('Sebelum');expect(sandbox.pbMonitoring10()).toContain('Sesudah');
 });
 it('93 — audit menyimpan dan menampilkan perubahan judul',()=>{
  expect(edge).toContain('title: x?.title');expect(source).toContain('before_data');expect(source).toContain('after_data');
 });
 it('94 — identitas admin dari profil disertakan pada catatan audit',()=>{
  expect(edge).toContain('actor_id: uid');expect(edge).toContain('actor_name');
 });
 it('95 — pemeriksaan link juga menguji halaman penerima',async()=>{
  const {sandbox,calls}=boot({links:[{id:'A',title:'Link A'}]});await sandbox.pbCheckAll10();
  expect(calls.some(x=>x.action==='check')).toBe(true);expect(sandbox.pbMonitoring10()).toContain('Dapat diakses');
 });
 it('96 — pemeriksaan mencocokkan token lokal dengan hash server',()=>{
  expect(edge).toContain('tokenMatches');expect(edge).toContain('await sha(b.token)');
 });
 it('97 — pemeriksaan memvalidasi konfigurasi izin',()=>{
  expect(edge).toContain('permissionValid');expect(edge).toContain('kunci izin yang tidak dikenal');
 });
 it('98 — pemeriksaan menandai link kedaluwarsa dan tidak dapat dibuka',()=>{
  expect(edge).toContain('const expired =');expect(edge).toContain('canView: tokenMatches');
 });
 it('99 — laporan keamanan menggabungkan seluruh peringatan link',()=>{
  const {sandbox}=boot({links:[{id:'A',title:'Link A'}]});expect(sandbox.pbMonitoring10()).toContain('Laporan keamanan');
 });
 it('100 — pusat monitoring menampilkan ringkasan total, aktif, kedaluwarsa, dicabut, dan temuan',()=>{
  const {sandbox}=boot({links:[{id:'A',title:'Link A',is_active:true}]});const h=sandbox.pbMonitoring10();
  for(const x of ['Total link','Aktif','Kedaluwarsa','Dicabut','Perlu diperiksa'])expect(h).toContain(x);
 });
});
