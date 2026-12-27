import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const html=readFileSync('katalog.html','utf8');
const edge=readFileSync('supabase/functions/public-share/index.ts','utf8');
describe('Pusat Berbagi PRO — pengalaman penerima fitur 61–70',()=>{
 it('61 — halaman penerima memiliki landing page pilihan menu',()=>{
  expect(html).toContain('function beranda()');expect(html).toContain('Pilih bagian data yang dibagikan.');
 });
 it('62 — ringkasan menampilkan jumlah bagian dan izin unduhan',()=>{
  expect(html).toContain('function summaryCard()');expect(edge).toContain('menuCount: menus.length');expect(edge).toContain('downloadAllowed: dl');
 });
 it('63 — pencarian dapat dibersihkan dengan satu tombol',()=>{
  expect(html).toContain('id="clearQ"');expect(html).toContain('$("clearQ").onclick');
 });
 it('64 — filter aktif tetap ikut saat memuat halaman berikutnya',()=>{
  expect(html).toContain('async function call(extra)');expect(html).toContain('Object.fromEntries(FIL.map');
  expect(html).toContain('$("more").onclick=()=>load(true)');
 });
 it('65 — pengurutan mendukung nama, supplier, tanggal, selisih, dan lokasi',()=>{
  for(const k of ['value="supplier"','value="dateDesc"','value="dateAsc"','value="selDesc"','value="selAsc"','value="rack"'])expect(html).toContain(k);
 });
 it('66 — tampilan kartu dan tabel dapat dipilih',()=>{
  expect(html).toContain('id="viewCard"');expect(html).toContain('id="viewTable"');expect(html).toContain('class="pb-share-table"');
 });
 it('67 — mode ringkas dapat diaktifkan untuk perangkat kecil',()=>{
  expect(html).toContain('id="compactToggle"');expect(html).toContain('document.body.classList.toggle("compact"');
 });
 it('68 — jumlah hasil sesuai filter ditampilkan kepada penerima',()=>{
  expect(html).toContain('d.total.toLocaleString("id-ID")');
 });
 it('69 — data yang diperbarui setelah link dibuat diberi penanda',()=>{
  expect(edge).toContain('changedSinceShare');expect(html).toContain('Data berubah sejak link dibuat');
 });
 it('70 — halaman khusus menjelaskan link dicabut, kedaluwarsa, belum aktif, atau dinonaktifkan',()=>{
  for(const msg of ['Link sudah dicabut oleh Admin','Masa berlaku link sudah habis','Link belum aktif','Link dinonaktifkan oleh Admin'])expect(edge).toContain(msg);
  expect(html).toContain('Link tidak tersedia');
 });
});
