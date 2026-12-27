import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const html=readFileSync('katalog.html','utf8');
const analytics=readFileSync('pusat-berbagi-batch04.js','utf8');
const edge=readFileSync('supabase/functions/public-share/index.ts','utf8');
describe('Pusat Berbagi PRO — ekspor dan dokumen fitur 71–80',()=>{
 it('71 — ekspor PDF melalui tata letak cetak tersedia',()=>{expect(html).toContain('id="pdf"');expect(html).toContain('window.print()');});
 it('72 — ekspor Excel kompatibel tersedia',()=>{expect(html).toContain('application/vnd.ms-excel');expect(html).toContain('.xls');});
 it('73 — ekspor ringkasan terpisah tersedia',()=>{expect(html).toContain('id="summaryExport"');expect(html).toContain('function exportSummary()');});
 it('74 — ekspor mengambil seluruh halaman sesuai filter',()=>{expect(html).toContain('async function fetchAllRows()');expect(html).toContain('call({page:p,...filterSnapshot');expect(html).toContain('Object.fromEntries(FIL.map');});
 it('75 — cetak seluruh data hasil filter tersedia',()=>{expect(html).toContain('async function printAll()');expect(html).toContain('id="printReport"');});
 it('76 — dokumen memakai header STOCKMASTER PRO dan judul pembagian',()=>{expect(html).toContain('STOCKMASTER PRO ·');expect(html).toContain('meta.title');});
 it('77 — dokumen mencantumkan tanggal pembuatan',()=>{expect(html).toContain('new Date().toLocaleString("id-ID")');expect(html).toContain('meta.date');});
 it('78 — nomor referensi pembagian disertakan',()=>{expect(edge).toContain('reference, summary:');expect(html).toContain('shareReference');expect(html).toContain('meta.reference');});
 it('79 — riwayat unduhan tampil pada analitik Admin',()=>{expect(analytics).toContain('Riwayat unduhan terbaru');expect(analytics).toContain('event==="download"');});
 it('80 — format laporan otomatis mencakup filter dan jumlah data',()=>{expect(html).toContain('meta.filters');expect(html).toContain('meta.count');expect(html).toContain('csvText(data,meta)');});
});
