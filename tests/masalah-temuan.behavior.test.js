import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const hp = readFileSync('scanner-phone.html', 'utf8'), sc = readFileSync('scanner.js', 'utf8'), ix = readFileSync('index.html', 'utf8');
const blok = /\/\* masalah-temuan:mulai \*\/([\s\S]*?)\/\* masalah-temuan:selesai \*\//.exec(hp)[1];
const merge = hp.slice(hp.indexOf('function mergeLocalDraft('), hp.indexOf('async function scannerHeartbeat'));
function app() {
  const c = createContext({ ctx: { items: [{ id: 'A', nama: 'LEMARI BESI 2 PINTU 900', sku: 'GT1' }, { id: 'B', nama: 'SPRINGBED AMERICAN 120X200', sku: 'GT2' }], locations: [{ id: 'L', kode: 'R1' }], stagedEntries: [] }, pendingRows: () => [] });
  runInContext(blok + merge + ';this.SERVIS=SERVIS;this.masalahTeks=masalahTeks', c); return c;
}
const polos = x => JSON.parse(JSON.stringify(x));
describe('Ada masalah dan barang temuan di HP petugas', () => {
  it('tanda masalah ikut saat jumlah diubah, dibatasi jumlah fisik, dan hilang saat nol', () => {
    const a = app(), e = { quantity: 5, ...a.masalahIsi('Barang rusak', 3, 'kaca pecah') };
    expect(a.masalahTeks(e)).toBe('Barang rusak · 3 unit');
    expect(polos(a.masalahBawa(e, 8))).toEqual({ serviceQty: 0, condition: 'Barang rusak', note: '3 unit · kaca pecah' });
    expect(a.masalahBawa(e, 2).note).toBe('2 unit · kaca pecah');
    expect(polos(a.masalahBawa(e, 0))).toEqual({ serviceQty: 0, condition: 'Normal', note: '' });
    expect(polos(a.masalahBawa({ quantity: 4, note: 'Dihitung ulang, tetap 4' }, 5))).toEqual({ serviceQty: 0, condition: 'Normal', note: '' });
  });
  it('satu barang bisa menyimpan beberapa kerusakan berbeda dan terbaca sama di app utama', () => {
    const a = app(), L = [{ jenis: 'Barang rusak', unit: 1, catatan: 'mati; 2× jatuh' }, { jenis: a.SERVIS, unit: 2, catatan: 'kabel' }], e = { quantity: 4, ...a.masalahTulis(L) };
    expect(polos(e)).toEqual({ quantity: 4, serviceQty: 2, condition: 'Barang rusak', note: '3 unit · 1× Barang rusak: mati, 2× jatuh; 2× Servis / retur: kabel' });
    expect(a.masalahDaftar(e).map(x => [x.jenis, x.unit, x.catatan])).toEqual([['Barang rusak', 1, 'mati, 2× jatuh'], [a.SERVIS, 2, 'kabel']]);
    expect(a.masalahTeks(e)).toBe('Barang rusak · 1 unit, Servis / retur · 2 unit');
    expect(a.masalahBawa(e, 2).note).toBe('2 unit · 1× Barang rusak: mati, 2× jatuh; 1× Servis / retur: kabel');
    const i = ix.indexOf('const RUSAK_JENIS='), c = createContext({});
    runInContext(ix.slice(i, ix.indexOf('function rusakDiSO(', i)), c);
    expect(c.rusakRinci(e).map(x => x.unit)).toEqual([1, 2]);
  });
  it('servis dikirim sebagai jumlah servis, tidak melebihi fisik', () => {
    const a = app(), e = { quantity: 4, ...a.masalahIsi(a.SERVIS, 2, '') };
    expect(polos(e)).toEqual({ quantity: 4, serviceQty: 2, condition: 'Normal', note: '2 unit' });
    expect(a.masalahBawa(e, 1).serviceQty).toBe(1);
  });
  it('kondisi yang dipilih semuanya diterima server', () => {
    const boleh = /allowedConditions=(\[[^\]]*\])/.exec(readFileSync('supabase/functions/scanner-access/index.ts', 'utf8'))[1], a = app();
    for (const k of JSON.parse(/MASALAH=(\[.*?),SERVIS\]/.exec(hp)[1] + ']')) expect(JSON.parse(boleh)).toContain(a.masalahIsi(k, 1, '').condition);
  });
  it('temuan dicocokkan dulu dengan daftar', () => {
    const a = app();
    expect(a.temuanMirip('x', 'gt2').map(x => [x.item.id, x.sama])).toEqual([['B', true]]);
    expect(a.temuanMirip('lemari besi', '').map(x => [x.item.id, x.sama])).toEqual([['A', false]]);
    expect(a.temuanMirip('kompor gas', '')).toHaveLength(0); expect(a.temuanMirip('', '')).toHaveLength(0);
  });
  it('dua temuan berbeda tidak saling menimpa, dan kondisi tersimpan di draf HP', () => {
    const a = app(), k = h => 'temp:' + h.repeat(64), t = (name, h, quantity) => a.mergeLocalDraft({ itemId: null, additional: true, name, itemCode: '', locationId: 'L', quantity }, { itemKey: k(h), entryId: h });
    t('Kompor', 'a', 1); t('Kipas', 'b', 2); t('Kompor', 'a', 3);
    a.mergeLocalDraft({ itemId: 'A', locationId: 'L', quantity: 2, condition: 'Barang rusak', note: '1 unit' }, {});
    expect(a.ctx.stagedEntries.map(x => [x.itemId, x.name, x.quantity, x.condition])).toEqual([['scanner-extra-' + 'a'.repeat(32), 'Kompor', 3, 'Normal'], ['scanner-extra-' + 'b'.repeat(32), 'Kipas', 2, 'Normal'], ['A', 'LEMARI BESI 2 PINTU 900', 2, 'Barang rusak']]);
    expect(a.temuanDaftar()).toHaveLength(2);
  });
  it('Cek Hasil menampilkan laporan petugas', () => {
    const c = createContext({}); runInContext(sc.slice(sc.indexOf('function cekMasalah('), sc.indexOf('/* Cek Hasil: satu baris')), c);
    expect(c.cekMasalah({ entries: [{ quantity: 5, condition: 'Barang rusak', note: '2 unit · pecah' }, { quantity: 3, condition: 'Normal', serviceQty: 1 }] })).toBe('Barang rusak 2 unit · Servis / retur 1 unit');
    expect(c.cekMasalah({ entries: [{ quantity: 1, additional: true }] })).toContain('Barang temuan'); expect(c.cekMasalah({ entries: [{ quantity: 1 }] })).toBe('');
  });
  it('temuan dengan SKU yang sudah ada disambungkan, bukan dibuat kembar', () => {
    const S = { snaps: [{ nomor: 'N', lines: [{ itemId: 'x', sku: 'GT9', stok: 4 }] }], sos: [{ snap: 'N', lines: [{ nama: 'temuan', itemId: 'scanner-extra-1', rounds: [{ v: 2 }], luar: true, unregistered: true }, { itemId: 'y', sku: 'GT8', nama: 'Lain' }] }] }, pesan = [];
    const c = createContext({ S, skey: v => String(v || '').toLowerCase(), supName: () => 'PT', alert: m => pesan.push(m), confirm: () => true, audit() {}, soKey() {}, pal() {}, save() {}, render() {}, toast() {} });
    runInContext(ix.slice(ix.indexOf('function sambungTemuan('), ix.indexOf('function saveTempOut(')), c);
    c.sambungTemuan(0, 0, { id: 'y', sku: 'GT8', nama: 'Lain' }); expect(pesan[0]).toContain('sudah ada di SO'); expect(S.sos[0].lines[0].unregistered).toBe(true);
    c.sambungTemuan(0, 0, { id: 'x', sku: 'GT9', nama: 'Asli', supplierId: 's' });
    expect(S.sos[0].lines[0]).toMatchObject({ itemId: 'x', sku: 'GT9', nama: 'Asli', sys: 4, unregistered: false, luar: true, rounds: [{ v: 2 }] });
  });
});
