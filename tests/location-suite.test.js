import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const suite = readFileSync('lokasi-rak-suite.js', 'utf8');

describe('Lokasi & Rak — 9 modul otomatis', () => {
  it('memuat suite setelah modul lokasi lama dan sebelum boot storage', () => {
    expect(html.indexOf('./lokasi-rak.js')).toBeLessThan(html.indexOf('./lokasi-rak-suite.js'));
    expect(html.indexOf('./lokasi-rak-suite.js')).toBeLessThan(html.indexOf('bootStorage();'));
  });

  it('menyediakan sembilan modul utama', () => {
    for (const label of [
      'Dashboard & Laporan', 'Kelola Lokasi', 'Peta Gudang',
      'Pencarian & Pelacakan', 'Riwayat & Pergerakan',
      'Analisis Rak & Area', 'Supplier, Merek & Kategori',
      'Pemantauan & Validasi', 'Simulasi & Rekomendasi'
    ]) expect(suite).toContain(label);
  });

  it('hanya membaca sesi SO selesai dan tidak mengubah data sumber', () => {
    expect(suite).toContain('s.done===true&&!s.del&&!s.purged');
    expect(suite).not.toMatch(/S\.(?:items|sos|locs|snaps)\s*=|\bsave\s*\(/);
    expect(suite).toContain('Stock Opname selesai');
  });

  it('membedakan identitas barang dengan supplier dan mendukung beberapa lokasi', () => {
    expect(suite).toContain('key=supplierIdentity+"|"');
    expect(suite).toContain('if(lc.length){var byPosition=new Map()');
  });

  it('tidak menyimpulkan kapasitas rak atau salah penempatan tanpa data', () => {
    expect(suite).toContain('Kapasitas tidak ditebak');
    expect(suite).toContain('Perubahan posisi tidak otomatis berarti salah penempatan');
  });

  it('dapat diparse sebagai JavaScript', () => {
    expect(() => new Function(suite)).not.toThrow();
  });
});
