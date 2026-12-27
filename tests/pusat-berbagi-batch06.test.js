import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const html=readFileSync('katalog.html','utf8');
const app=readFileSync('index.html','utf8');
const edge=readFileSync('supabase/functions/public-share/index.ts','utf8');
describe('Pusat Berbagi PRO — batch filter fitur 51–60',()=>{
 it('51 — filter supplier diterapkan pada Katalog, SO, dan Penanganan',()=>{
  expect(edge).toContain('if (can.supplier && b.sup)');
  expect(edge).toContain('n._supplierId === b.sup');
 });
 it('52 — filter kategori diterapkan pada Katalog, SO, dan Penanganan',()=>{
  expect(edge).toContain('if (can.kategori && b.cat)');
  expect(edge).toContain('n._categoryId === b.cat');
 });
 it('53 — filter dan izin merek tersedia',()=>{
  expect(edge).toContain('"merek"');
  expect(app).toContain('["merek","Merek",0]');
  expect(html).toContain('id="brand"');
 });
 it('54 — filter lokasi temuan SO tersedia',()=>{
  expect(edge).toContain('b.locFilter');
  expect(html).toContain('id="locFilter"');
 });
 it('55 — filter periode SO menggunakan tanggal mulai dan akhir',()=>{
  expect(edge).toContain('String(b.from');
  expect(edge).toContain('String(b.to');
  expect(html).toContain('id="from"');
  expect(html).toContain('id="to"');
 });
 it('56 — filter status pemeriksaan tetap diterapkan',()=>{
  expect(edge).toContain('if (can.status && b.st)');
  expect(html).toContain('fill("st"');
 });
 it('57 — filter barang tertentu menerima kode, nama, dan identitas item',()=>{
  expect(edge).toContain('if (b.item');
  expect(html).toContain('id="item"');
 });
 it('58 — filter selisih membedakan lebih, kurang, sesuai, dan belum selesai',()=>{
  expect(edge).toContain('b.disc === "plus"');
  expect(edge).toContain('b.disc === "minus"');
  expect(edge).toContain('b.disc === "equal"');
  expect(edge).toContain('b.disc === "unresolved"');
  expect(html).toContain('id="disc"');
 });
 it('59 — Penanganan Barang mendukung supplier, kategori, merek, jenis, dan status',()=>{
  expect(edge).toContain('async function penanganan');
  expect(edge).toContain('n._brand === b.brand');
  expect(edge).toContain('if (can.info && b.jn)');
 });
 it('60 — Lokasi mendukung filter rak, tingkat, dan sekat',()=>{
  expect(edge).toContain('b.rack');
  expect(edge).toContain('b.tier');
  expect(edge).toContain('b.sectionNo');
  expect(html).toContain('id="rack"');
  expect(html).toContain('id="tier"');
  expect(html).toContain('id="sectionNo"');
 });
});
