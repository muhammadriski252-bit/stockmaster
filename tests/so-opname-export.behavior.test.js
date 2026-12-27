import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const source = readFileSync('so-opname-100.js', 'utf8');
const start = source.indexOf('function so100Export(i){');
if (start < 0) throw new Error('so100Export tidak ditemukan');
const bodyStart = source.indexOf('{', start);
let depth = 0, quote = '', escaped = false, end = -1;
for (let i = bodyStart; i < source.length; i++) {
  const c = source[i];
  if (quote) {
    if (escaped) escaped = false;
    else if (c === '\\') escaped = true;
    else if (c === quote) quote = '';
    continue;
  }
  if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
  if (c === '{') depth++;
  if (c === '}' && --depth === 0) { end = i + 1; break; }
}
if (end < 0) throw new Error('Akhir so100Export tidak ditemukan');
const exportFunction = source.slice(start, end);

function runExport(filters) {
  const lines = [
    { nama: 'Kulkas Pilihan', sku: 'SKU-A', sys: 3, physical: 3,
      item: { barcode: 'BC-222', sku: 'SKU-A', kategori: 'Elektronik' },
      locationCounts: [{ locationCode: 'R2', locationName: 'Sekat A', quantity: 1 }] },
    { nama: 'Mesin Cuci Lain', sku: 'SKU-B', sys: 2, physical: 2,
      item: { barcode: 'BC-333', sku: 'SKU-B', kategori: 'Elektronik' },
      locationCounts: [{ locationCode: 'R3', locationName: 'Sekat B', quantity: 1 }] }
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
  new Script(exportFunction + '\nso100Export(0);').runInNewContext(sandbox);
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
