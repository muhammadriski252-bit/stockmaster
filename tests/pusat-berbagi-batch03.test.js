import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const source=readFileSync('pusat-berbagi-batch03.js','utf8');
function boot({links,prompts=[],confirmValue=true,logRows=[{event:'view',result:'success'}]}={}){
 const calls=[],panels=[],queue=[...prompts],win={};
 const doc={createElement:()=>({}),head:{appendChild(){}},querySelector:()=>({prepend:x=>panels.push(x)})};
 const PB={links:links||[{id:'A',title:'Link A',menus:['katalog'],is_active:true,expires_at:null,pb_meta:{}}]};
 const sandbox={PB,PBM:{},AU:{role:'admin'},pendamping:()=>false,pbPage:()=>'old',
  pbCall:async b=>{calls.push(b);return b.action==='logs'?{logs:logRows}:{ok:true}},
  pbLoad:async()=>{},toast:()=>{},prompt:()=>queue.shift()??null,confirm:()=>confirmValue,
  document:doc,window:win,Date,Map,Set,Array,Object,String,Number,JSON,Promise,Math};
 Object.assign(win,sandbox);
 new Script(source).runInNewContext(sandbox);
 return {sandbox,calls,panels,PB,win};
}
describe('Pusat Berbagi PRO — batch fitur 21–30',()=>{
 it('21 — menyimpan nama penerima',async()=>{
  const {sandbox,calls}=boot({prompts:['Supplier Alfa','Pemeriksaan']});
  await sandbox.pbRecipient3('A');
  expect(calls[0].meta.recipient).toBe('Supplier Alfa');
 });
 it('22 — menyimpan tujuan pembagian',async()=>{
  const {sandbox,calls}=boot({prompts:['Supplier Alfa','Audit stok']});
  await sandbox.pbRecipient3('A');
  expect(calls[0].meta.purpose).toBe('Audit stok');
 });
 it('23 — kategori penerima dibatasi ke pilihan yang dikenal',async()=>{
  const {sandbox,calls}=boot({prompts:['Internal']});
  await sandbox.pbRecipientType3('A');
  expect(calls[0].meta.recipientType).toBe('internal');
 });
 it('24 — riwayat dikelompokkan menurut penerima',()=>{
  const {sandbox}=boot({links:[{id:'A',title:'A',pb_meta:{recipient:'Supplier Alfa'}},{id:'B',title:'B',pb_meta:{recipient:'Supplier Alfa'}}]});
  const html=sandbox.pbRecipientHistory3();
  expect(html).toContain('Supplier Alfa');expect(html).toContain('2 link');
 });
 it('25 — profil penerima menghitung link aktif dan akses berhasil',async()=>{
  const {sandbox,panels}=boot({links:[{id:'A',title:'A',is_active:true,pb_meta:{recipient:'Supplier Alfa'}}]});
  await sandbox.pbRecipientProfile3('Supplier Alfa');
  expect(panels[0].innerHTML).toContain('1 akses berhasil tercatat');
 });
 it('26 — pengingat tampil untuk jadwal dalam 24 jam',()=>{
  const when=new Date(Date.now()+3600000).toISOString();
  const {sandbox}=boot({links:[{id:'A',title:'Link A',pb_meta:{recipient:'Supplier Alfa',reminderAt:when}}]});
  expect(sandbox.pbRecipientReminders3()).toContain('Link A');
 });
 it('27 — label internal tersimpan pada metadata link',async()=>{
  const {sandbox,calls}=boot({prompts:['Perlu ditinjau']});
  await sandbox.pbRecipientLabel3('A');
  expect(calls[0].meta.recipientLabel).toBe('Perlu ditinjau');
 });
 it('28 — riwayat dapat dikelompokkan berdasarkan tujuan',()=>{
  const {sandbox}=boot({links:[{id:'A',title:'A',pb_meta:{purpose:'Audit stok'}},{id:'B',title:'B',pb_meta:{purpose:'Audit stok'}}]});
  expect(sandbox.pbPurposeHistory3()).toContain('Audit stok');
 });
 it('29 — favorit penerima memperbarui semua link milik penerima yang sama',async()=>{
  const {sandbox,calls}=boot({links:[{id:'A',pb_meta:{recipient:'Supplier Alfa'}},{id:'B',pb_meta:{recipient:'Supplier Alfa'}}]});
  await sandbox.pbRecipientFavorite3('Supplier Alfa');
  expect(calls).toHaveLength(2);expect(calls[0].meta.recipientFavorite).toBe(true);
 });
 it('30 — peringatan duplikasi mencegah penyimpanan bila dibatalkan',async()=>{
  const links=[{id:'A',title:'A',menus:['katalog'],pb_meta:{recipient:'Supplier Alfa',purpose:'Audit'}},{id:'B',title:'B',menus:['katalog'],pb_meta:{recipient:'Lain',purpose:'Audit'}}];
  const {sandbox,calls}=boot({links,prompts:['Supplier Alfa','Audit'],confirmValue:false});
  await sandbox.pbRecipient3('B');
  expect(calls).toHaveLength(0);
 });
});
