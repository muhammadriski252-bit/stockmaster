import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const source=readFileSync('pusat-berbagi-batch05.js','utf8');
const catalog=readFileSync('katalog.html','utf8');
const baseStats={ok:true,totalViews:3,uniqueVisitors:2,firstAccess:'2026-12-27T10:00:00Z',lastAccess:'2026-12-27T11:00:00Z',downloads:1,failedPin:0,byHour:{},byDay:{},bySection:{},anomalies:['Lonjakan akses terdeteksi.'],recentEvents:[{event:'download',section:'katalog',result:'success',created_at:'2026-12-27T11:00:00Z'}]};
function boot({links,stored={},stats=baseStats}={}){
 const calls=[],toasts=[],memory={...stored};
 const doc={createElement:()=>({}),head:{appendChild(){}}};
 const PB={links:links||[{id:'A',title:'Link A',pin:false,expires_at:null,download:true,menus:['katalog','opname','penanganan','lokasi'],pb_meta:{}}]};
 const sandbox={PB,AU:{role:'admin'},pendamping:()=>false,pbPage:()=>'old',
  pbCall:async b=>{calls.push(b);return b.action==='stats'?stats:{ok:true}},
  pbLoad:async()=>{},toast:x=>toasts.push(x),getK:async k=>memory[k],put:async(k,v)=>{memory[k]=v;return true},
  render:()=>{},prompt:()=>'Watermark Uji',confirm:()=>true,document:doc,window:win,
  Date,Map,Set,Array,Object,String,Number,JSON,Promise,Math,window:null};
 sandbox.window=sandbox;new Script(source).runInNewContext(sandbox);
 return {sandbox,calls,toasts,memory,PB};
}
describe('Pusat Berbagi PRO — batch fitur 41–50',()=>{
 it('41 — menampilkan peringatan pola akses tidak biasa',async()=>{const {sandbox}=boot();await sandbox.pbSecurityCheck5();expect(sandbox.pbSecurity5()).toContain('Lonjakan akses terdeteksi');});
 it('42 — memberi notifikasi ketika link pertama kali dibuka',async()=>{const {sandbox,toasts}=boot();await sandbox.pbSecurityCheck5();expect(toasts.some(x=>x.includes('pertama kali dibuka'))).toBe(true);});
 it('43 — memberi notifikasi unduhan baru setelah pemeriksaan sebelumnya',async()=>{
  const stored={pb_security_seen:{first:{A:true},last:{A:'2026-12-27T10:00:00Z'}}};
  const {sandbox,toasts}=boot({stored});await sandbox.pbSecurityCheck5();expect(toasts.some(x=>x.includes('unduhan baru'))).toBe(true);
 });
 it('44 — menjelaskan pembatasan percobaan PIN',()=>{const {sandbox}=boot();expect(sandbox.pbSecurity5()).toContain('5 percobaan gagal');});
 it('45 — menjelaskan jeda perlindungan PIN 15 menit',()=>{const {sandbox}=boot();expect(sandbox.pbSecurity5()).toContain('15 menit');});
 it('46 — pemindaian konfigurasi menandai akses yang terlalu terbuka',()=>{const {sandbox}=boot();const h=sandbox.pbSecurity5();expect(h).toContain('Semua menu dibagikan');expect(h).toContain('Unduhan diizinkan');});
 it('47 — memberi peringatan link tanpa PIN',()=>{const {sandbox}=boot();expect(sandbox.pbSecurity5()).toContain('Tanpa PIN');});
 it('48 — memberi peringatan link tanpa kedaluwarsa',()=>{const {sandbox}=boot();expect(sandbox.pbSecurity5()).toContain('Tanpa kedaluwarsa');});
 it('49 — menyimpan watermark dan menampilkan area watermark di halaman penerima',async()=>{
  const {sandbox,calls}=boot();await sandbox.pbWatermark5('A');expect(calls[0].meta.watermark).toBe('Watermark Uji');
  expect(catalog).toContain('id="watermark"');expect(catalog).toContain('d.watermark');
 });
 it('50 — menampilkan riwayat akses dan unduhan di log keamanan',async()=>{const {sandbox}=boot();await sandbox.pbSecurityCheck5();const h=sandbox.pbSecurity5();expect(h).toContain('Unduhan');expect(h).toContain('Link A');});
});
