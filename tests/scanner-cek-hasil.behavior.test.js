import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = readFileSync('scanner.js', 'utf8');
const kelompok = new Function(src.match(/function cekHasilKelompok[\s\S]*?\n}\n/)[0] + 'return cekHasilKelompok;')();

describe('Cek Hasil Scanner', () => {
  const lines = [{ itemId: 'a', sys: 5 }, { itemId: 'b', sys: 3 }, { itemId: 'c', sys: null }];
  const rows = kelompok([
    { itemId: 'b', name: 'Beras', quantity: 3 },
    { itemId: 'a', name: 'Air', quantity: 2 },
    { itemId: 'a', name: 'Air', quantity: 1 },
    { itemId: 'c', name: 'Cabai', quantity: 4 },
    { itemKey: 'temp:x', name: 'Temuan', quantity: 1 },
  ], lines);
  const cari = n => rows.find(r => r.nama === n);

  it('menjumlahkan barang yang sama di beberapa lokasi', () => {
    expect(cari('Air')).toMatchObject({ fisik: 3, sistem: 5, selisih: -2 });
    expect(cari('Air').entries).toHaveLength(2);
  });
  it('tidak mengarang selisih tanpa stok sistem', () => {
    expect(cari('Cabai').selisih).toBeNull();
    expect(cari('Temuan').selisih).toBeNull();
  });
  it('menaruh selisih paling atas', () => {
    expect(rows[0].nama).toBe('Air');
  });
});
