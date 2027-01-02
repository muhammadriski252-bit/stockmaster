import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const phone = readFileSync('scanner-phone.html', 'utf8');
const blok = /\/\* kirim-antrean:mulai \*\/([\s\S]*?)\/\* kirim-antrean:selesai \*\//.exec(phone)[1];
const R = (i, quantity = 1, queuedAt = 'q' + i) => ({ itemId: 'b' + i, locationId: 'r1', quantity, queuedAt });
function app(rows, call) {
  const mem = { k: JSON.stringify(rows) }, pesan = [], tombol = { disabled: false, textContent: 'Kirim' };
  const ctx = {
    ctx: { so: { id: 's' } }, code: 'X', scannerFinished: false, navigator: { onLine: true }, document: {}, setTimeout, TypeError,
    localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: k => { delete mem[k]; } },
    pendingKey: () => 'k', pendingRows: () => JSON.parse(mem.k || '[]'), offlineGet: async () => null, offlinePut: async () => {},
    mergeLocalDraft() {}, setItemStatus() {}, renderItems() {}, msg: (_, t) => pesan.push(t), $: () => tombol, call
  };
  const api = new Script(`(()=>{${blok};return{syncPending,antreDulu}})()`).runInNewContext(ctx);
  return { ...api, sisa: () => JSON.parse(mem.k || '[]'), isi: v => { mem.k = JSON.stringify(v); }, pesan };
}
const tunda = ms => new Promise(r => setTimeout(r, ms));

describe('Pengiriman antrean dari HP petugas', () => {
  it('dua pemicu bersamaan tidak mengirim dobel, dan paling banyak 4 sekaligus', async () => {
    const kirim = []; let jalan = 0, puncak = 0;
    const a = app(Array.from({ length: 109 }, (_, i) => R(i)), async p => { kirim.push(p.itemId); puncak = Math.max(puncak, ++jalan); await tunda(1); jalan--; return {}; });
    await Promise.all([a.syncPending(), a.syncPending()]);
    expect(kirim).toHaveLength(109); expect(new Set(kirim).size).toBe(109); expect(puncak).toBe(4); expect(a.sisa()).toEqual([]);
    expect(a.pesan.some(t => t.startsWith('Mengirim 50 dari 109'))).toBe(true);
  });
  it('angka yang diubah saat pengiriman berjalan tetap terkirim, dan yang terakhir menang', async () => {
    const kirim = []; let a;
    a = app([R(1, 1)], async p => { kirim.push(p.quantity); if (kirim.length === 1) a.isi([R(1, 7, 'baru'), R(2, 3)]); return {}; });
    await a.syncPending();
    expect(kirim.filter(q => q !== 3)).toEqual([1, 7]); expect(kirim).toContain(3); expect(a.sisa()).toEqual([]);
  });
  it('koneksi putus: sisa antrean tetap di HP', async () => {
    let n = 0; const a = app([1, 2, 3, 4, 5, 6].map(i => R(i)), async () => { if (++n > 2) throw new TypeError('x'); return {}; });
    await a.syncPending(); expect(a.sisa()).toHaveLength(4); expect(a.pesan.at(-1)).toContain('koneksi terputus');
  });
  it('satu barang ditolak tidak menahan barang lain, dan alasannya disebut', async () => {
    const a = app([1, 2, 3, 4, 5, 6].map(i => R(i)), async p => { if (p.itemId === 'b1') throw Error('Barang tidak aktif'); return {}; });
    await a.syncPending(); expect(a.sisa().map(x => x.itemId)).toEqual(['b1']); expect(a.pesan.at(-1)).toContain('Barang tidak aktif');
  });
  it('hitungan baru ikut antre bila angka lamanya masih di antrean', () => {
    const a = app([R(1)], async () => ({}));
    expect(a.antreDulu(R(1, 9))).toBe(true); 
  });
});
