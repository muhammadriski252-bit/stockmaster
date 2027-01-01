import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const fn = html.split('\n').find(l => l.startsWith('function nomorSO('));
const nomor = (S, kode) => new Script(`${fn}\nnomorSO(${JSON.stringify(kode)})`).runInNewContext({ S: { sos: [], audit: [], notes: [], pairs: [], ...S } });
const sos = (...n) => n.map(no => ({ no }));

describe('Nomor Stock Opname baru', () => {
  it('mulai dari SO-001 lalu naik dari nomor tertinggi, bukan dari jumlah sesi', () => {
    expect(nomor({})).toBe('SO-001');
    expect(nomor({ sos: sos('SO-002', 'SO-003', 'SO-003', 'SO-004', 'SO-005', 'SO-006') })).toBe('SO-007');
    expect(nomor({ sos: sos('SO-009', 'SO-002') })).toBe('SO-010');
    expect(nomor({ sos: sos('SO-999') })).toBe('SO-1000');
  });
  it('nomor SO yang dihapus permanen dipakai lagi, walau masih tercatat di riwayat', () => {
    const audit = [{ act: 'hapus permanen', old: { nomor: 'SO-DYNASTI-005' }, neu: {} }];
    expect(nomor({ audit }, 'DYNASTI')).toBe('SO-DYNASTI-001');
    expect(nomor({ audit, sos: sos('SO-DYNASTI-001', 'SO-DYNASTI-004', 'SO-ICONIC-009') }, 'DYNASTI')).toBe('SO-DYNASTI-005');
  });
  it('nomor SO di tempat sampah belum dipakai lagi karena masih bisa dipulihkan', () => {
    expect(nomor({ sos: [{ no: 'SO-DYNASTI-005', del: 'x' }] }, 'DYNASTI')).toBe('SO-DYNASTI-006');
  });
  it('mengabaikan nomor rusak dan teks bebas', () => {
    expect(nomor({ sos: [{ no: null }, {}, { no: 'SO-abc' }, { no: 'SO-003' }], audit: [{ neu: { catatan: 'lihat SO-900 ya' } }, null], notes: [{ ref: '' }] })).toBe('SO-004');
  });
  it('dipakai saat sesi dibuat', () => {
    expect(html).toContain('const s={id:uid(),no:nomorSO(g.kode),');
  });
});

describe('Hapus permanen SO', () => {
  const blok = /\/\* hapus-so:mulai \*\/([\s\S]*?)\/\* hapus-so:selesai \*\//.exec(html)[1];
  it('menghapus semua data milik SO itu saja dan meninggalkan tanda hapus untuk server', () => {
    const S = { purged: [], sos: [{ id: 'a' }, { id: 'b' }], notes: [{ id: 'n1', sourceSOId: 'a' }, { id: 'n2', sourceSOId: 'b' }, { id: 'n3' }],
      scans: [{ id: 's1', soId: 'a', entries: [{ id: 'e1' }] }, { id: 's2', soId: 'b', entries: [] }], photos: [{ id: 'f1', item: 'scan:e1' }, { id: 'f2', item: 'i1' }],
      pairs: [{ id: 'p1', rows: [{ key: 'so:a:0' }, { key: 'so:a:1' }] }, { id: 'p2', rows: [{ key: 'so:a:0', soNo: 'SO-1' }, { key: 'so:b:0', soNo: 'SO-2' }] }] };
    const kosong = [], inti = html.split('\n').filter(l => /^function (nisan|buang)\(/.test(l)).join('\n');
    new Script(`${inti}\n${blok}\nsoBuang('a')`).runInNewContext({ S, rid: x => x.id, put: (k, v) => kosong.push([k, v]) });
    const id = k => S[k].map(x => x.id);
    expect([id('sos'), id('notes'), id('scans'), id('photos'), id('pairs')]).toEqual([['b'], ['n2', 'n3'], ['s2'], ['f2'], ['p2']]);
    expect(S.pairs[0].rows.map(r => r.soNo)).toEqual(['SO-1 (dihapus)', 'SO-2']);
    expect(S.purged.map(t => t.kind + t.id).sort()).toEqual(['notesn1', 'pairsp1', 'photosf1', 'scanss1', 'sosa']);
    expect(kosong).toEqual([['ph:f1', null], ['th:f1', null]]);
  });
});
