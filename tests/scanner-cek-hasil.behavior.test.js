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
  it('menampilkan semua barang SO dengan asal hitungannya', () => {
    const semua = new Function(src.match(/function cekHasilSemua[\s\S]*?\n}\n/)[0] + 'return cekHasilSemua;')();
    const L = [{ itemId: 'a', nama: 'Air', sys: 0, v: 7 }, { itemId: 'd', nama: 'Dipan', sys: 1, v: 0 }, { itemId: 'e', nama: 'Ember', sys: 2, v: null }, { itemId: 'f', nama: 'Fan', sys: 4, v: 4 }, { itemId: 'g', nama: 'Batal', batal: true, v: 1 }];
    const R = semua(kelompok([{ itemId: 'a', name: 'Air', quantity: 0 }, { itemKey: 'temp:x', name: 'Temuan', quantity: 1 }], L), L, l => l.v);
    const c = n => R.find(r => r.nama === n);
    expect(R).toHaveLength(5); expect(c('Batal')).toBeUndefined();
    expect(c('Air')).toMatchObject({ asal: 'hp', fisik: 0, utama: 7 }); expect(c('Temuan')).toMatchObject({ asal: 'hp', utama: null });
    expect(c('Dipan')).toMatchObject({ asal: 'laptop', fisik: 0, selisih: -1 });
    expect(c('Ember')).toMatchObject({ asal: 'belum', fisik: null, selisih: null });
    expect(R.map(r => r.nama).slice(0, 2)).toEqual(['Dipan', 'Ember']); expect(R.at(-1).selisih).toBe(0);
  });
  it('HP yang mengirim kosong tetap punya tombol lanjut, dan HP tidak bisa lagi mengirim kosong', () => {
    const siap = new Function(src.match(/const cekHasilSiap=.*\n/)[0] + 'return cekHasilSiap;')();
    const a = { id: 'a', sync_confirmed: true, pending_count: 0 };
    expect(siap({ access: [a] })).toBe(1);
    expect(siap({ access: [a], finalizedAccessIds: ['a'] })).toBe(0);
    expect(siap({ access: [{ ...a, sync_confirmed: false }, { ...a, id: 'b', pending_count: 2 }] })).toBe(0);
    const hp = readFileSync('scanner-phone.html', 'utf8'), f = hp.slice(hp.indexOf('async function finishScanner('));
    expect(f.indexOf('!cekBaris().length')).toBeGreaterThan(0); expect(f.indexOf('!cekBaris().length')).toBeLessThan(f.indexOf('action:"finish"'));
  });
});
