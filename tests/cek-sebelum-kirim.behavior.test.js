import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const phone = readFileSync('scanner-phone.html', 'utf8');
const blok = /\/\* cek-kirim:mulai \*\/([\s\S]*?)\/\* cek-kirim:selesai \*\//.exec(phone)[1];
function app(items, stagedEntries, { pending = [], ulang = {} } = {}) {
  const mem = { 'stockmaster_scanner_ulang_v1:s': JSON.stringify(ulang) };
  const ctx = { ctx: { so: { id: 's' }, items, stagedEntries }, pendingRows: () => pending, localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }, $: () => ({}), esc: String };
  return new Script(`(()=>{${blok};return{cekBelum,cekUlang,cekCatat,cekMuatan}})()`).runInNewContext(ctx);
}
const I = (id, systemStock) => ({ id, nama: id, systemStock });
const E = (itemId, quantity, locationId = 'r1', x = {}) => ({ itemId, quantity, locationId, ...x });
const id = a => Array.from(a, x => x.id);

describe('Pemeriksaan sebelum petugas mengirim hasil', () => {
  it('menemukan barang yang belum dihitung; nol termasuk sudah dihitung', () => {
    const a = app([I('a', 1), I('b', 1), I('c', 1), I('d', 1)], [E('a', 0), E('c', 1, 'r1', { deletedAt: 'x' })], { pending: [E('d', 1)] });
    expect(id(a.cekBelum())).toEqual(['b', 'c']);
  });
  it('minta hitung ulang hanya bila total semua rak berbeda dari sistem', () => {
    const a = app([I('a', 5), I('b', 2), I('c', 3)], [E('a', 2), E('a', 3, 'r2'), E('b', 1)]);
    expect(Array.from(a.cekUlang(), x => [x.item.id, x.baris.length])).toEqual([['b', 1]]);
  });
  it('cukup sekali; diminta lagi bila jumlahnya kemudian berubah', () => {
    const a = app([I('b', 2)], [E('b', 1)]);
    a.cekCatat('b', 1); expect(a.cekUlang()).toHaveLength(0);
    expect(app([I('b', 2)], [E('b', 4)], { ulang: { b: 1 } }).cekUlang()).toHaveLength(1);
  });
  it('hitung ulang menyimpan jejak dan tidak menghapus catatan, kondisi, atau jumlah service', () => {
    const a = app([I('b', 2)], []);
    const m = a.cekMuatan(I('b', 2), E('b', 3, 'r1', { note: 'penyok', condition: 'Kemasan rusak', serviceQty: 3 }), 2, 'Ani');
    expect(m).toMatchObject({ action: 'save', itemId: 'b', locationId: 'r1', quantity: 2, serviceQty: 2, condition: 'Kemasan rusak', note: 'penyok · Dihitung ulang: 3 menjadi 2' });
    expect(a.cekMuatan(I('b', 2), E('b', 1), 1, 'Ani').note).toBe('Dihitung ulang, tetap 1');
  });
  it('layar hitung ulang tidak menyebut jumlah sistem maupun hitungan pertama', () => {
    const f = phone.slice(phone.indexOf('function cekGambar('), phone.indexOf('async function cekSimpan('));
    expect(f.length).toBeGreaterThan(100); expect(f).not.toMatch(/systemStock|\.quantity/);
  });
  it('nama tombol di aplikasi Admin sama dengan di HP', () => {
    const nama = /id="finishScanner"[^>]*>([^<]+)</.exec(phone)[1];
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('lalu tekan ' + nama); expect(html).not.toContain('Selesaikan & Konfirmasi Sinkronisasi');
  });
});
