import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const source = readFileSync('so-opname-100.js', 'utf8');

function runExport(filters) {
  const lines = [
    { nama: 'Kulkas Pilihan', sku: 'SKU-A', sys: 3, physical: 3,
      item: { barcode: 'BC-222', sku: 'SKU-A', kategori: 'Elektronik' },
      locationCounts: [{ locationCode: 'R2', locationName: 'Sekat A', quantity: 1 }] },
    { nama: 'Mesin Cuci Lain', sku: 'SKU-B', sys: 2, physical: 2,
      item: { barcode: 'BC-333', sku: 'SKU-B', kategori: 'Elektronik' },
      locationCounts: [{ locationCode: 'R3', locationName: 'Sekat B', quantity: 1 }] },
    { nama: '=HYPERLINK("https://example.invalid","klik")', sku: '+SUM(1,1)', sys: 1, physical: 1,
      item: { barcode: '@FORMULA', sku: '+SUM(1,1)', kategori: 'Elektronik' },
      locationCounts: [{ locationCode: 'R4', locationName: 'Sekat C', quantity: 1 }] }
  ];
  let savedBlob = null, clicked = null;
  class CapturedBlob {
    constructor(parts, options) { this.parts = parts; this.type = options?.type; savedBlob = this; }
  }
  const sandbox = {
    S: { sos: [{ id: 'SO-1', no: 'SO-1', lines }], cats: [] },
    ui: { so100: filters },
    aktif: () => lines,
    itemForSnap: line => line.item,
    itemBarcodes: item => item.barcodes || [],
    phys: line => line.physical,
    rnd: value => Math.round(value),
    supOf: () => 'Supplier Uji',
    photos: () => [],
    soKey: (_so, index) => 'SO-1:' + index,
    shouldLoc: () => '',
    Blob: CapturedBlob,
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} },
    document: { createElement: () => ({ click() { clicked = this; } }) }
  };
  new Script(source + '\nso100Export(0);').runInNewContext(sandbox);
  return { csv: savedBlob.parts.join(''), clicked };
}

describe('Ekspor Stock Opname — kesamaan filter layar dan CSV', () => {
  it('menerapkan pencarian barcode dan filter lokasi dengan format yang sama seperti panel', () => {
    const { csv, clicked } = runExport({ q: 'BC-222', location: 'R2 · Sekat A' });
    expect(csv).toContain('Kulkas Pilihan');
    expect(csv).toContain('R2 · Sekat A');
    expect(csv).not.toContain('Mesin Cuci Lain');
    expect(clicked.download).toBe('laporan-so-SO-1.csv');
  });

  it('menerapkan filter lokasi tanpa mengubah format kode dan nama lokasi', () => {
    const { csv } = runExport({ location: 'R3 · Sekat B' });
    expect(csv).toContain('Mesin Cuci Lain');
    expect(csv).toContain('R3 · Sekat B');
    expect(csv).not.toContain('Kulkas Pilihan');
  });
});


describe('Ekspor Stock Opname — keamanan formula CSV', () => {
  it('menetralisir awalan formula pada nama barang dan SKU', () => {
    const { csv } = runExport({});
    expect(csv).toContain("'=HYPERLINK(");
    expect(csv).toContain("'+SUM(1,1)");
    expect(csv).not.toContain('"=HYPERLINK(');
    expect(csv).not.toContain('"+SUM(1,1)');
  });
});
