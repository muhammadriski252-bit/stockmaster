import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* sambung:mulai \*\/([\s\S]*?)\/\* sambung:selesai \*\//.exec(html)[1];
function app(S) {
  const jejak = [], ui = {}, lengkap = { items: [], suppliers: [], cats: [], locs: [], snaps: [], sos: [], notes: [], pairs: [], hist: [], photos: [], ...S };
  const ctx = { S: lengkap, ui, window: { LR_SUITE_OPEN_LOCATION: k => jejak.push('rak ' + k) }, LR_SUITE_OPEN_LOCATION: k => jejak.push('rak ' + k), $: () => null, document: {}, pal: () => {}, toast: m => jejak.push(m), render: () => {}, scrollTo: () => {},
    live: k => lengkap[k].filter(x => !x.del), go: (m, f) => { Object.assign(ui, { q: '', f: '', arc: null, nt: null }); jejak.push(m); if (f) f(); }, arcBuka: id => jejak.push('arsip ' + id), noteOpen: k => { ui.nt = k; ui.nfq = ''; },
    itemBarcodes: i => i.barcodes || [], ovr: h => h, rsBarang: () => [], photos: id => lengkap.photos.filter(p => p.item === id), PR: () => lengkap.pairs, noPhoto: () => [], pairTotal: p => ({ sisa: p.sisa }), pairStale: () => [] };
  return { ...new Script(`(()=>{${blok};return{sbTuju,sbCari,sbIsi,sbTugas,sbPeta,hgCocok}})()`).runInNewContext(ctx), ui, jejak };
}
const A = { items: [{ id: 'i1', sku: 'GT100', nama: 'Kulkas LG', hargaBeli: 10, hargaJual: 8 }, { id: 'i2', sku: '1234', nama: 'Kipas', hargaBeli: null, hargaJual: 5 }, { id: 'i3', sku: 'GT300', nama: 'Kulkas lama', del: 'x' }],
  sos: [{ id: 'o', no: 'SO-LG-001', lines: [{ itemId: 'i1' }] }, { id: 'a', no: 'SO-LG-002', done: true, lines: [{ itemId: 'i1' }] }], snaps: [{ id: 's', nomor: 'SNP-1', at: '1', lines: [{ itemId: 'i1', stok: 4 }] }],
  locs: [{ id: 'l', kode: 'R1' }], notes: [{ id: 'n', itemId: 'i1', sku: 'GT100', status: 'Baru' }], pairs: [{ id: 'p', no: 'PM-1', sisa: 1, rows: [{ itemId: 'i1' }] }] };

describe('Menu saling terhubung', () => {
  it('setiap tujuan membuka datanya, bukan cuma menunya', () => {
    const t = app(A);
    t.sbTuju('so', 'o'); expect([t.jejak.at(-1), t.ui.so]).toEqual(['Stock Opname', 0]);
    t.sbTuju('so', 'a'); expect(t.jejak.at(-1)).toBe('arsip a');
    t.sbTuju('snapshot', 's'); expect(t.ui.snv).toBe('s');
    t.sbTuju('catatan', 'n'); expect([t.ui.nt, t.ui.nfq]).toEqual(['semua', 'GT100']);
    t.sbTuju('pasangan', 'p'); expect([t.ui.nt, t.ui.prq]).toEqual(['pasangan', 'PM-1']);
    t.sbTuju('rak', 'l'); expect(t.jejak.at(-1)).toBe('rak R1');
    t.sbTuju('foto', 'i1'); expect([t.jejak.at(-1), t.ui.q]).toEqual(['Katalog Foto', 'GT100']);
    t.ui.ds = 'lain'; t.sbTuju('harga', 'rugi'); expect([t.ui.f, t.ui.ds]).toEqual(['rugi', '']);
  });
  it('pencarian menemukan data dari beberapa menu dan melewati yang terhapus', () => {
    expect(app(A).sbCari('lg').map(x => x.j + x.id)).toEqual(['barangi1', 'soo', 'soa']);
    expect(app(A).sbCari('kulkas').map(x => x.id)).toEqual(['i1']);
  });
  it('Kartu Barang mengumpulkan data barang itu dari semua menu', () => {
    const o = app(A).sbIsi('i1');
    expect([o.snap[0].stok, o.jalan.length, o.catatan.length, o.pasangan.length]).toEqual([4, 1, 1, 1]);
  });
  it('filter harga membedakan jual di bawah beli dan harga beli kosong', () => {
    const { hgCocok } = app({});
    expect([hgCocok({ hargaBeli: 10, hargaJual: 8 }, 'rugi'), hgCocok({ hargaBeli: 10, hargaJual: 0 }, 'rugi'), hgCocok({ hargaBeli: null, hargaJual: 8 }, 'rugi'), hgCocok({ hargaBeli: null }, 'kosong'), hgCocok({ hd: 'naik', hargaBeli: 1 }, 'naik')]).toEqual([true, false, false, true, true]);
  });
  it('angka biasa di tabel tidak pernah dianggap SKU', () => {
    expect([...app(A).sbPeta().keys()]).toEqual(['GT100']);
  });
  it('angka nol tidak tampil di Tindak Lanjut', () => {
    const t = app(A).sbTugas(); expect(t).toContain('Jual di bawah harga beli'); expect(t).not.toContain('belum ada foto');
  });
  it('penangan di dalam atribut tidak terpotong tanda kutip', () => {
    for (const f of ['index.html', 'scanner.js', 'advanced-features.js', 'so-opname-100.js', 'so-insights.js', 'lokasi-rak.js', 'lokasi-rak-suite.js']) expect(readFileSync(f, 'utf8')).not.toMatch(/on(?:input|click|change)="[^"]*\[[a-z-]+\^?="/);
  });
});
