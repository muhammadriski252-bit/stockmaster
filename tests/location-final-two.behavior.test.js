import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const source = readFileSync('lokasi-rak-suite.js', 'utf8');
function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Function ' + name + ' not found');
  const brace = source.indexOf('{', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = brace; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch.charCodeAt(0) === 96) { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Function ' + name + ' is incomplete');
}
const distributionByLocation = new Function(extractFunction('distributionByLocation') + ';return distributionByLocation;')();
const physicalMapGeometry = new Function(extractFunction('physicalMapGeometry') + ';return physicalMapGeometry;')();
describe('Kemampuan final Lokasi & Rak #32 dan #64', () => {
  it('#64 merekap tingkat dengan barang, lokasi, supplier, dan unit', () => {
    const rows = [
      { key: 'S1|A', id: 'L1', tier: 'Tingkat 1', section: 'Sekat 1', supplier: 'S1', qty: 2 },
      { key: 'S1|A', id: 'L2', tier: 'Tingkat 1', section: 'Sekat 2', supplier: 'S1', qty: 3 },
      { key: 'S2|A', id: 'L3', tier: 'Tingkat 2', section: 'Sekat 1', supplier: 'S2', qty: 4 },
      { key: 'S1|B', id: 'L4', tier: 'Tingkat 1', section: 'Sekat 1', supplier: 'S1', qty: 0 },
      { key: 'S1|C', id: 'L5', tier: 'Tingkat 1', section: 'Sekat 1', supplier: 'S1', qty: 9, notFound: true }
    ];
    expect(distributionByLocation(rows, x => x.tier)).toEqual([
      { name: 'Tingkat 1', items: 1, locations: 2, suppliers: 1, qty: 5 },
      { name: 'Tingkat 2', items: 1, locations: 1, suppliers: 1, qty: 4 }
    ]);
  });
  it('#64 memisahkan supplier meski nama barang sama', () => {
    const rows = [
      { key: 'S1|A', id: 'L1', tier: 'Tingkat 1', section: 'Sekat 1', supplier: 'S1', qty: 2 },
      { key: 'S2|A', id: 'L1', tier: 'Tingkat 1', section: 'Sekat 1', supplier: 'S2', qty: 3 }
    ];
    expect(distributionByLocation(rows, x => x.tier)[0]).toMatchObject({ items: 2, locations: 1, suppliers: 2, qty: 5 });
  });
  it('#32 mengubah meter menjadi koordinat SVG dengan skala tetap', () => {
    const result = physicalMapGeometry([{ id: 'R1', code: 'Rak 1' }], { width: 12, depth: 8, positions: { R1: { x: 2, y: 1, w: 3, d: 2 } } });
    expect(result).toMatchObject({ valid: true, pixelWidth: 480, pixelHeight: 320 });
    expect(result.items[0]).toMatchObject({ id: 'R1', x: 80, y: 40, w: 120, h: 80 });
  });
  it('#32 menolak posisi yang melewati batas gudang', () => {
    const result = physicalMapGeometry([{ id: 'R1' }, { id: 'R2' }], { width: 10, depth: 6, positions: { R1: { x: 8, y: 1, w: 3, d: 2 }, R2: { x: 1, y: 1, w: 2, d: 2 } } });
    expect(result.items.map(x => x.id)).toEqual(['R2']);
  });
  it('#32 tidak membuat denah berskala sebelum ukuran valid', () => {
    expect(physicalMapGeometry([], { width: 0, depth: 5, positions: {} })).toMatchObject({ valid: false, items: [] });
  });
  it('UI menyimpan konfigurasi denah terpisah dan menampilkan rekap tingkat/sekat', () => {
    expect(source).toContain('stockmaster_lr_physical_map_v1');
    expect(source).toContain('LR_SUITE_SAVE_MAP');
    expect(source).toContain('Distribusi Barang per Tingkat');
    expect(source).toContain('Distribusi Barang per Sekat');
    expect(source).toContain('Distribusi Kombinasi Tingkat & Sekat');
  });
});
