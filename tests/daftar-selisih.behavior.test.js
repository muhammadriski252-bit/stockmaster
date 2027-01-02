import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* daftar-selisih:mulai \*\/([\s\S]*?)\/\* daftar-selisih:selesai \*\//.exec(html)[1];
const baris = a => html.split('\n').find(l => l.startsWith(a));
const L = (nama, sys, fisik, catatan, status = 'Disetujui') => ({ nama, sys, fisik, ka: catatan ? { catatan, status } : null });
const TUKAR = 'Plus-minus: tertukar dengan barang lain';
function app(lines, pairs = []) {
  const s = { id: 's', done: true, lines };
  const ctx = { PR: () => pairs, phys: l => l.fisik, rnd: Number, soKey: (s, j) => 'so:' + s.id + ':' + j, live: () => [s], soIsLocked: () => false, ended: () => '', keputusanAdminTerakhir: l => l.ka, srcOne: k => { const l = lines[Number(k.split(':')[2])]; return l ? { sel: l.fisik - l.sys || 0 } : null }, kerjaSesi: () => [] };
  const a = new Script(`(()=>{${baris('function srcDiff(')}\n${baris('function usedOf(')}\n${baris('const freeOf=')}\n${blok};return{dsData,dsSaring,dsLawan,dsJawaban}})()`).runInNewContext(ctx);
  const d = a.dsData(s), cari = n => d.R.find(x => x.l.nama === n);
  return { d, cari, saring: f => Array.from(a.dsSaring(d.R, f), x => x.l.nama), lawan: n => Array.from(a.dsLawan(d.R, cari(n)), x => x.l.nama), jawab: n => Array.from(a.dsJawaban(cari(n)), x => x[0]) };
}
const P = (no, ...r) => ({ id: no, no, rows: r.map(([j, sel, jumlah]) => ({ key: 'so:s:' + j, sel, jumlah })) });

describe('Daftar selisih: satu status, beres atau belum', () => {
  const lines = [L('sesuai', 1, 1), L('pasang penuh', 1, 0, TUKAR), L('pasang sebagian', 4, 0, TUKAR), L('belum', 0, 1), L('hilang', 2, 0, 'Barang dinyatakan hilang'), L('dicari', 1, 0, 'Masih dicari', 'Perlu Tindak Lanjut')];
  const a = app(lines, [P('PS-1', [1, -1, 1], [2, -4, 1])]);
  it('beres bila habis dipasangkan atau punya alasan selain tertukar', () => {
    expect(a.saring('beres').sort()).toEqual(['hilang', 'pasang penuh']); expect({ ...a.d.n }).toEqual({ belum: 3, beres: 2, semua: 5 });
  });
  it('tertukar tanpa lawan dan masih dicari tetap belum beres; yang dicari di bawah', () => { expect(a.saring('belum')).toEqual(['pasang sebagian', 'belum', 'dicari']); });
  it('sudah dipasangkan tetapi belum diputuskan belum beres', () => { expect(app([L('x', 1, 0)], [P('PS-1', [0, -1, 1])]).cari('x').beres).toBe(false); });
  it('pasangan yang dihapus tidak dihitung', () => { expect(app([L('x', 1, 0, TUKAR)], [{ ...P('PS-1', [0, -1, 1]), del: 'x' }]).cari('x').beres).toBe(false); });
  it('pasangan yang jumlahnya sudah berubah harus dicek lagi', () => { expect(app([L('x', 2, 0, TUKAR)], [P('PS-1', [0, -1, 1])]).cari('x')).toMatchObject({ beres: false, rusak: [{ no: 'PS-1' }] }); });
  it('calon lawan: tanda berlawanan, masih bebas, nama mirip dulu', () => {
    const b = app([L('LEMARI 4P WHITE', 1, 0), L('JUPITER', 0, 1), L('LEMARI 4P GRAY', 0, 1), L('LEMARI 4P BLUE', 0, 1), L('LEMARI 2P', 1, 0), L('LEMARI 4P HITAM', 0, 1, 'Salah catat di sistem')], [P('PS-1', [3, 1, 1])]);
    expect(b.lawan('LEMARI 4P WHITE')).toEqual(['LEMARI 4P GRAY', 'JUPITER']);
  });
  it('jawaban menyesuaikan: sistem minus mendahulukan salah catat, yang penuh cukup disetujui', () => {
    const b = app([L('minus', -1, 0), L('kurang', 2, 0), L('penuh', 1, 0)], [P('PS-1', [2, -1, 1])]);
    expect(b.jawab('minus')).toEqual(['sistem', 'lebih', 'cari']); expect(b.jawab('kurang')).toEqual(['hilang', 'sistem', 'cari']); expect(b.jawab('penuh')).toEqual(['pas', 'cari']);
  });
});
describe('Tampilan daftar selisih', () => {
  it('tidak dilipat otomatis, supaya semua selisih dan kolom plus tetap terlihat', () => {
    expect(readFileSync('tema.js', 'utf8')).toContain('e.closest("#daftar_selisih")||');
    expect(html).toContain('Minus (kurang)'); expect(html).toContain('Plus (lebih)');
  });
  it('tulisan tombol jawaban memakai warna gelap', () => { expect(readFileSync('tema.css', 'utf8')).toMatch(/\.ds-d \.ds-j b\{color:#1c2a4a!important\}/); });
});

describe('Selisih dijawab saat pengecekan, sebelum arsip', () => {
  const fungsi = n => { const i = html.indexOf('function ' + n + '('), j = html.indexOf('\nfunction ', i + 5); return html.slice(i, j); };
  const ka = l => new Script(`(()=>{${fungsi('keputusanAdminTerakhir')};return keputusanAdminTerakhir})()`).runInNewContext({ phys: l => l.fisik, lastRev: () => null, stat: () => ['Kurang'] })(l);
  it('jawaban sebelum arsip gugur bila hitungannya berubah; jawaban di arsip tetap', () => {
    expect(ka({ fisik: 1, keputusanAdmin: [{ status: 'Disetujui', fisik: 1, sebelumArsip: true }] }).status).toBe('Disetujui');
    expect(ka({ fisik: 2, keputusanAdmin: [{ status: 'Disetujui', fisik: 1, sebelumArsip: true }] })).toBe(null);
    expect(ka({ fisik: 2, keputusanAdmin: [{ status: 'Disetujui', fisik: 1 }] }).status).toBe('Disetujui');
  });
});
