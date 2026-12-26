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

  it('ringkasan status cocok dengan status masing-masing dari 100 baris', () => {
    const statuses = [...audit.matchAll(/^\|\s*\d+\s*\|.*?\|\s*(TERSEDIA · UJI OTOMATIS|TERSEDIA · UJI STATIS|TERSEDIA · BELUM DIUJI TERPISAH|SEBAGIAN|BELUM TERSEDIA)\s*\|/gm)].map(match => match[1]);
    expect(statuses).toHaveLength(100);
    expect(statuses.filter(x => x === 'TERSEDIA · UJI OTOMATIS')).toHaveLength(91);
    expect(statuses.filter(x => x === 'TERSEDIA · UJI STATIS')).toHaveLength(7);
    expect(statuses.filter(x => x === 'SEBAGIAN')).toHaveLength(2);
    expect(statuses.filter(x => x === 'BELUM TERSEDIA')).toHaveLength(0);
  });

  it('menghitung status seluruh 100 kriteria sesuai bukti uji', () => {
    const statuses = [...audit.matchAll(/^\\|\\s*\\d+\\s*\\|.*?\\|\\s*(TERSEDIA · UJI OTOMATIS|TERSEDIA · UJI STATIS|TERSEDIA · BELUM DIUJI TERPISAH|SEBAGIAN|BELUM TERSEDIA)\\s*\\|/gm)].map(match => match[1]);
    expect(statuses).toHaveLength(100);
    expect(statuses.filter(x => x === 'TERSEDIA · UJI OTOMATIS')).toHaveLength(98);
    expect(statuses.filter(x => x === 'SEBAGIAN')).toHaveLength(2);
    expect(statuses.filter(x => x === 'TERSEDIA · UJI STATIS' || x === 'TERSEDIA · BELUM DIUJI TERPISAH' || x === 'BELUM TERSEDIA')).toHaveLength(0);
  });

  it('mencatat batas audit dan temuan posisi historis', () => {
    expect(audit).toContain('Pemeriksaan manual melalui browser pada perangkat pengguna belum dilakukan.');
    expect(audit).toContain('posisi valid terakhir');
    expect(audit).toContain('Tidak membaca atau mengubah data Supabase');
  });
});
