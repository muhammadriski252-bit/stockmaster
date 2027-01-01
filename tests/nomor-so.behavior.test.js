import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const fn = html.split('\n').find(l => l.startsWith('function nomorSO('));
const nomor = S => new Script(`${fn}\nnomorSO()`).runInNewContext({ S: { sos: [], audit: [], notes: [], pairs: [], ...S } });
const sos = (...n) => n.map(no => ({ no }));

describe('Nomor Stock Opname baru', () => {
  it('mulai dari SO-001 lalu naik dari nomor tertinggi, bukan dari jumlah sesi', () => {
    expect(nomor({})).toBe('SO-001');
    expect(nomor({ sos: sos('SO-002', 'SO-003', 'SO-003', 'SO-004', 'SO-005', 'SO-006') })).toBe('SO-007');
    expect(nomor({ sos: sos('SO-009', 'SO-002') })).toBe('SO-010');
    expect(nomor({ sos: sos('SO-999') })).toBe('SO-1000');
  });
  it('tidak memakai ulang nomor sesi yang sudah dihapus permanen', () => {
    expect(nomor({ sos: sos('SO-002'), audit: [{ act: 'selesai', neu: { nomor: 'SO-008' } }] })).toBe('SO-009');
    expect(nomor({ sos: sos('SO-002'), audit: [{ act: 'hapus permanen', old: { no: 'SO-007' }, neu: null }] })).toBe('SO-008');
    expect(nomor({ sos: sos('SO-002'), notes: [{ ref: 'SO-005' }] })).toBe('SO-006');
    expect(nomor({ sos: sos('SO-002'), pairs: [{ rows: [{ soNo: 'SO-011' }] }] })).toBe('SO-012');
  });
  it('mengabaikan nomor rusak dan teks bebas', () => {
    expect(nomor({ sos: [{ no: null }, {}, { no: 'SO-abc' }, { no: 'SO-003' }], audit: [{ neu: { catatan: 'lihat SO-900 ya' } }, null], notes: [{ ref: '' }] })).toBe('SO-004');
  });
  it('dipakai saat sesi dibuat', () => {
    expect(html).toContain('const no=nomorSO(g.kode);');
    expect(html).toContain('S.sos.push({id:uid(),no,');
  });
});
