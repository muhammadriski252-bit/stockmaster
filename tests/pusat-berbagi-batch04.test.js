import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const source=readFileSync('pusat-berbagi-batch04.js','utf8');
const sample={ok:true,totalViews:18,uniqueVisitors:7,firstAccess:'2026-12-20T01:00:00Z',lastAccess:'2026-12-27T11:00:00Z',downloads:4,failedPin:2,byHour:{'09:00':4,'10:00':6},byDay:{'2026-12-20':4,'2026-12-27':6},bySection:{katalog:12,opname:6}};
function boot(){
 const calls=[],state={a:'A',b:'B'},win={};
 const doc={createElement:()=>({}),head:{appendChild(){}},getElementById:id=>({value:id==='pb-compare-a'?state.a:state.b})};
 const PB={links:[{id:'A',title:'Katalog Supplier'},{id:'B',title:'Laporan SO'}]};
 const sandbox={PB,AU:{role:'admin'},pendamping:()=>false,pbPage:()=>'old',
  pbCall:async b=>{calls.push(b);return {...sample,totalViews:b.id==='A'?18:9,downloads:b.id==='A'?4:1}},
  render:()=>{},toast:()=>{},document:doc,window:win,Date,Map,Set,Array,Object,String,Number,JSON,Promise,Math};
 Object.assign(win,sandbox);new Script(source).runInNewContext(sandbox);
 return {sandbox,calls,state};
}
describe('Pusat Berbagi PRO — batch fitur 31–40',()=>{
 it('31 — menampilkan total akses per link',async()=>{const {sandbox}=boot();await sandbox.pbStats4('A');expect(sandbox.pbAnalytics4()).toContain('18');});
 it('32 — menampilkan perkiraan sesi pengunjung unik',async()=>{const {sandbox}=boot();await sandbox.pbStats4('A');expect(sandbox.pbAnalytics4()).toContain('7');expect(sandbox.pbAnalytics4()).toContain('Perkiraan sesi pengunjung');});
 it('33 — menampilkan waktu akses pertama',async()=>{const {sandbox}=boot();await sandbox.pbStats4('A');expect(sandbox.pbAnalytics4()).toContain('20/12/2026');});
 it('34 — menampilkan waktu akses terakhir',async()=>{const {sandbox}=boot();await sandbox.pbStats4('A');expect(sandbox.pbAnalytics4()).toContain('27/12/2026');});
 it('35 — grafik jam kunjungan ditampilkan',async()=>{const {sandbox}=boot();await sandbox.pbStats4('A');expect(sandbox.pbAnalytics4()).toContain('09:00');});
 it('36 — grafik hari kunjungan ditampilkan',async()=>{const {sandbox}=boot();await sandbox.pbStats4('A');expect(sandbox.pbAnalytics4()).toContain('2026-12-27');});
 it('37 — jumlah unduhan tercatat ditampilkan',async()=>{const {sandbox}=boot();await sandbox.pbStats4('A');expect(sandbox.pbAnalytics4()).toContain('4');expect(sandbox.pbAnalytics4()).toContain('Unduhan tercatat');});
 it('38 — statistik akses per bagian ditampilkan',async()=>{const {sandbox}=boot();await sandbox.pbStats4('A');expect(sandbox.pbAnalytics4()).toContain('katalog');expect(sandbox.pbAnalytics4()).toContain('opname');});
 it('39 — percobaan PIN gagal ditampilkan',async()=>{const {sandbox}=boot();await sandbox.pbStats4('A');expect(sandbox.pbAnalytics4()).toContain('PIN gagal');});
 it('40 — membandingkan dua link menampilkan kedua total akses',async()=>{const {sandbox}=boot();await sandbox.pbCompare4();const html=sandbox.pbAnalytics4();expect(html).toContain('Katalog Supplier');expect(html).toContain('Laporan SO');expect(html).toContain('18');expect(html).toContain('9');});
});
