import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const js = readFileSync('pusat-berbagi-pro.js','utf8');
describe('Pusat Berbagi PRO batch 01',()=>{
 it('menambahkan dashboard ringkasan 10 indikator tanpa menulis ke backend',()=>{
  for(const x of ['Link aktif','Link kedaluwarsa','Link dicabut','Total akses berhasil','Link paling sering dibuka','Aktivitas harian','Aktivitas bulanan','Akses berdasarkan bagian','Aktivitas terbaru','Link dengan PIN']) expect(js).toContain(x);
  expect(js).not.toContain('action:"revoke"');
  expect(js).not.toContain('action:"create"');
 });
 it('mengambil riwayat akses melalui endpoint yang sudah ada dan membatasi batch konkuren',()=>{
  expect(js).toContain('pbCall({action:"logs",id:l.id})');
  expect(js).toContain('i+=8');
  expect(js).toContain('slice(0,100)');
 });
 it('memasang dashboard tanpa mengganti fungsi halaman lama',()=>{
  expect(js).toContain('const oldPBPage = pbPage');
  expect(js).toContain('oldPBPage()');
  expect(js).toContain('dashboardHTML()+html');
 });
});
