import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const audit = readFileSync('docs/AUDIT_LOKASI_RAK_100.md', 'utf8');

describe('Audit Lokasi & Rak — daftar 100 kriteria', () => {
  it('memuat tepat 100 kriteria bernomor dan 9 modul', () => {
    const rows = [...audit.matchAll(/^\|\s*(\d+)\s*\|/gm)].map(match => Number(match[1]));
    expect(rows).toHaveLength(100);
    expect(rows).toEqual(Array.from({ length: 100 }, (_, index) => index + 1));
    expect((audit.match(/^## \d+\./gm) || [])).toHaveLength(9);
  });

  it('mencatat batas audit dan temuan posisi historis', () => {
    expect(audit).toContain('Pemeriksaan manual melalui browser pada perangkat pengguna belum dilakukan.');
    expect(audit).toContain('posisi valid terakhir');
    expect(audit).toContain('Tidak membaca atau mengubah data Supabase');
  });
});
