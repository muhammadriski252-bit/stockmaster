import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* riwayat-so:mulai \*\/([\s\S]*?)\/\* riwayat-so:selesai \*\//.exec(html)[1];
const L = (id, sys, v, x = {}) => ({ itemId: id, nama: 'Barang ' + id, sys, v, supplier: 'PT Dynasti', ...x });
function app(sos, suppliers = [{ id: 'd', nama: 'PT DYNASTI' }, { id: 'm', nama: 'PT MODENA' }]) {
  const S = { sos, suppliers, items: [{ id: 'a', hargaBeli: 1000 }, { id: 'b', hargaBeli: 500 }] };
  const ended = s => s.doneAt;
  const ctx = { S, ended, setTimeout: () => 0, lkey: l => String(l.itemId || l.kode), supOf: (s, l) => l.supplier || '', rnd: x => +x.toFixed(3),
    doneList: () => S.sos.filter(s => s.done && !s.del).sort((x, y) => x.doneAt.localeCompare(y.doneAt)),
    entry: (s, l, j) => ({ s, l, j, d: l.v == null || l.sys == null ? null : l.v - l.sys, ok: l.v != null && !l.recount }), itemForSnap: l => ({ id: l.itemId }) };
  return new Script(`(()=>{${blok};return{rsSupplier,rsTeliti,rsPernah,rsBarang}})()`).runInNewContext(ctx);
}
const so = (id, at, lines, x = {}) => ({ id, no: 'SO-' + id, done: true, doneAt: at, lines, ...x });

describe('Riwayat SO per supplier dan barang', () => {
  it('merangkum tiap SO supplier, terbaru dulu, hanya barang supplier itu', () => {
    const r = app([so('1', '2027-01-01', [L('a', 3, 1), L('b', 2, 2), L('z', 1, 0, { supplier: 'PT MODENA' })]), so('2', '2027-02-01', [L('a', 3, 2), L('b', 2, 4), L('c', 1, null)])]).rsSupplier('d');
    expect(r.sesi.map(x => [x.s.no, x.barang, x.dihitung, x.kurang, x.lebih, x.nilai])).toEqual([['SO-2', 3, 2, 1, 1, 0], ['SO-1', 2, 2, 1, 0, -2000]]);
    expect(r.berulang.map(x => [x.id, x.kali])).toEqual([['a', 2]]);
  });
  it('SO berjalan, terhapus, dan barang batal tidak dihitung', () => {
    const a = app([so('1', '2027-01-01', [L('a', 3, 1)], { done: false }), so('2', '2027-01-02', [L('a', 3, 1)], { del: 'x' }), so('3', '2027-01-03', [L('a', 3, 1, { batal: true })])]);
    expect(a.rsSupplier('d').sesi).toEqual([]); expect(a.rsTeliti().size).toBe(0);
  });
  it('ditandai teliti bila SO terakhirnya selisih atau selisih dua kali', () => {
    const t = app([so('1', '2027-01-01', [L('a', 3, 1), L('b', 2, 1), L('c', 1, 0)]), so('2', '2027-02-01', [L('a', 3, 3), L('b', 2, 1)]), so('3', '2027-03-01', [L('b', 2, 2)])]).rsTeliti();
    expect([...t.keys()].sort()).toEqual(['b', 'c']);
  });
  it('barang yang belum dihitung di SO terakhir tidak menghapus riwayat selisihnya', () => {
    expect(app([so('1', '2027-01-01', [L('a', 3, 1)]), so('2', '2027-02-01', [L('a', 3, null)])]).rsTeliti().has('a')).toBe(true);
  });
  it('dua supplier bernama mirip tidak tercampur; harga kosong tidak dianggap nol', () => {
    const a = app([so('1', '2027-01-01', [L('c', 3, 1)])]);
    expect(a.rsSupplier('m').sesi).toEqual([]);
    expect(a.rsSupplier('d').sesi[0]).toMatchObject({ kurang: 1, tanpaHarga: 1 });
  });
  it('kotak cari Supplier dan Kategori berupa kode yang sah', () => {
    const k = /id="masterQ"[^>]*?oninput="([^"]+)"/.exec(html.replace(/\$\{[^}]*\}/g, ''))[1];
    expect(() => new Script(k)).not.toThrow();
  });
  it('pesan petugas menyebut barang yang perlu diteliti tanpa membocorkan angkanya', () => {
    const js = readFileSync('scanner.js', 'utf8'), b = /\/\* link-so:mulai \*\/([\s\S]*?)\/\* link-so:selesai \*\//.exec(js)[1];
    const pesan = new Script(`(()=>{${b};return scannerPesan})()`).runInNewContext({});
    const t = pesan({ no: 'SO-X', lines: [{}] }, 'https://x.test', '', Array.from({ length: 12 }, (_, i) => 'Kulkas ' + i));
    expect(t).toContain('Hitung lebih teliti:\n- Kulkas 0'); expect(t).toContain('dan 2 barang lain'); expect(t.split('\n').at(-1)).toBe('https://x.test');
  });
});
