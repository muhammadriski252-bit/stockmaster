import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const source = readFileSync('so-opname-100.js', 'utf8');

function renderPanel(filters = {}) {
  const calls = { save: [], audit: [] };
  const lines = [
    { nama: 'Kulkas Plus', sys: 10, final: 1,
      rounds: [{ n: 1, v: 12, at: '2026-12-20' }, { n: 2, v: 16, at: '2026-12-21' }],
      item: { kategori: 'Elektronik', sku: 'PLUS-1' } },
    { nama: 'Mesin Cuci Minus', sys: 10, final: 1,
      rounds: [{ n: 1, v: 5 }, { n: 2, v: 4 }],
      item: { kategori: 'Elektronik', sku: 'MINUS-1' } },
    { nama: 'TV Tidak Ditemukan', sys: 3, final: 1, nf: true,
      rounds: [{ n: 1, nf: true, v: 0 }, { n: 2, nf: true, v: 0 }],
      item: { kategori: 'Elektronik', sku: 'NF-1' } },
    { nama: 'Speaker Belum Dihitung', sys: 2, final: null,
      rounds: [], item: { kategori: 'Audio', sku: 'OPEN-1' } },
    { nama: 'Saldo Sistem Minus', sys: -2, final: 0,
      rounds: [{ n: 1, v: 0 }], item: { kategori: 'Audio', sku: 'NEG-1' } }
  ];
  const sandbox = {
    S: { cats: [], sos: [] },
    save: (...args) => calls.save.push(args),
    audit: (...args) => calls.audit.push(args),
    ui: { so100: filters },
    aktif: () => lines,
    itemForSnap: line => line.item,
    itemBarcodes: item => item.barcodes || [],
    phys: line => line.final == null ? null : line.rounds[line.final]?.v ?? null,
    rnd: value => Math.round(value),
    supOf: () => 'Supplier Uji',
    shouldLoc: () => '',
    stat: line => [line.nf ? 'Tidak ditemukan' : line.final == null ? 'Belum diperiksa' : 'Selesai'],
    esc: value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    table: (headers, rows) => '<table><thead>' + headers.join('|') + '</thead><tbody>' + rows + '</tbody></table>'
  };
  const html = new Script(source + '\nso100Panel(0, { id: "SO-UJI" });').runInNewContext(sandbox);
  return { html, calls, lines };
}

describe('Pusat Pemeriksaan Stock Opname — perilaku analisis', () => {
  it('memisahkan selisih plus dan minus serta menandai selisih besar', () => {
    const { html } = renderPanel();
    expect(html).toContain('Fisik lebih banyak</span><b>2');
    expect(html).toContain('Fisik lebih sedikit</span><b>2');
    expect(html).toContain('Selisih besar</span><b>2');
    expect(html).toContain('Kulkas Plus');
    expect(html).toContain('Mesin Cuci Minus');
    expect(html).toContain('Saldo Sistem Minus');
  });

  it('mengelompokkan barang tidak ditemukan dan belum diperiksa', () => {
    const { html } = renderPanel();
    expect(html).toContain('Barang tidak ditemukan');
    expect(html).toContain('Belum memiliki hasil fisik');
    expect(html).toContain('TV Tidak Ditemukan');
    expect(html).toContain('Speaker Belum Dihitung');
  });

  it('mendeteksi perubahan recount dan menampilkan alasan rekomendasi', () => {
    const { html } = renderPanel();
    expect(html).toContain('Hasil berubah antar recount</span><b>2');
    expect(html).toContain('Hasil berubah antar putaran');
    expect(html).toContain('Ada selisih');
    expect(html).toContain('Belum diperiksa');
  });

  it('menampilkan riwayat recount non-void dan menandai hasil final yang dipilih', () => {
    const { html } = renderPanel();
    expect(html).toContain('Riwayat putaran Recount (6 catatan)');
    expect(html).toContain('2026-12-21');
    expect(html).toContain('<td>Ya</td>');
  });

  it('menerapkan filter status minus pada daftar barang', () => {
    const { html } = renderPanel({ status: 'minus' });
    expect(html).toContain('Saldo Sistem Minus');
    expect(html).not.toContain('Kulkas Plus<div');
    expect(html).not.toContain('Mesin Cuci Minus<div');
    expect(html).not.toContain('TV Tidak Ditemukan<div');
    expect(html).not.toContain('Speaker Belum Dihitung<div');
  });
  it('panel analisis SO hanya membaca data tanpa menulis atau mengaudit', () => {
    const { calls, lines } = renderPanel();
    expect(calls.save).toHaveLength(0);
    expect(calls.audit).toHaveLength(0);
    expect(lines).toHaveLength(5);
  });

});
