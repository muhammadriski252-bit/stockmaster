import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const audit = readFileSync('docs/AUDIT_STOCK_OPNAME_100.md', 'utf8');
const expected = [
  ['TERSEDIA · UJI OTOMATIS', 25],
  ['TERSEDIA · UJI STATIS', 62],
  ['TERSEDIA · BELUM DIUJI TERPISAH', 10],
  ['SEBAGIAN', 3],
  ['BELUM TERSEDIA', 0]
];

describe('Audit Stock Opname — manifest 100 kriteria', () => {
  const rows = [...audit.matchAll(/^\|\s*(\d+)\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*(TERSEDIA · UJI OTOMATIS|TERSEDIA · UJI STATIS|TERSEDIA · BELUM DIUJI TERPISAH|SEBAGIAN|BELUM TERSEDIA)\s*\|/gm)];
  it('memuat tepat 100 kriteria unik dan berurutan', () => {
    expect(rows).toHaveLength(100);
    expect(rows.map(x => Number(x[1]))).toEqual(Array.from({length:100}, (_,i)=>i+1));
  });
  it('memuat sepuluh kelompok dengan sepuluh kriteria per kelompok', () => {
    expect((audit.match(/^## \d+\./gm) || [])).toHaveLength(10);
    for (let group=0; group<10; group++) {
      const groupRows = rows.slice(group*10, group*10+10);
      expect(groupRows).toHaveLength(10);
    }
  });
  it('rekap status sama dengan jumlah status pada 100 baris', () => {
    for (const [status, count] of expected) {
      const actual = rows.filter(row => row[4] === status).length;
      expect(actual, status).toBe(count);
      expect(audit).toContain(`| ${status} | ${count} |`);
    }
  });
  it('menyatakan daftar sebagai rekonstruksi dan membedakan tes statis dari tes perilaku', () => {
    expect(audit).toContain('rekonstruksi operasional');
    expect(audit).toContain('bukan klaim bahwa redaksi daftar lama');
    expect(audit).toContain('bukan jumlah fitur');
  });
});
