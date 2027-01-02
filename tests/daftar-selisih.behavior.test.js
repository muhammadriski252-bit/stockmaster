import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* daftar-selisih:mulai \*\/([\s\S]*?)\/\* daftar-selisih:selesai \*\//.exec(html)[1];
const baris = a => html.split('\n').find(l => l.startsWith(a));
const L = (nama, sys, fisik, x = {}) => ({ nama, sys, fisik, ...x });
function app(lines, pairs = []) {
  const s = { id: 's', done: true, lines };
  const ctx = { PR: () => pairs, phys: l => l.fisik, rnd: Number, soKey: (s, j) => 'so:' + s.id + ':' + j, live: () => [s], soIsLocked: () => false, ended: () => '' };
  const a = new Script(`(()=>{${baris('function srcDiff(')}\n${baris('function usedOf(')}\n${baris('const freeOf=')}\n${blok};return{dsData,dsSaring}})()`).runInNewContext(ctx);
  return { d: a.dsData(s), saring: f => Array.from(a.dsSaring(a.dsData(s).R, f), x => x.l.nama) };
}
const P = (no, ...r) => ({ id: no, no, rows: r.map(([j, sel, jumlah]) => ({ key: 'so:s:' + j, sel, jumlah })) });

describe('Daftar selisih: sudah dicek dan sudah dipasangkan', () => {
  const lines = [L('sesuai', 1, 1), L('penuh', 1, 0, { cekRak: { fisik: 0 } }), L('sebagian', 4, 0), L('belum', 0, 1)];
  const a = app(lines, [P('PS-1', [1, -1, 1], [2, -4, 1])]);
  it('hanya memuat selisih dan membedakan penuh, sebagian, belum', () => {
    expect(Object.fromEntries(a.d.R.map(x => [x.l.nama, x.pas]))).toEqual({ penuh: 'penuh', sebagian: 'sebagian', belum: 'belum' });
    expect({ ...a.d.n }).toEqual({ semua: 3, cek: 2, pasang: 2, beres: 1 });
  });
  it('menghitung plus dan minus yang belum berpasangan', () => { expect([a.d.plus, a.d.minus]).toEqual([1, 3]); });
  it('saringan, dan yang belum tampil lebih dulu', () => {
    expect(a.saring('semua')).toEqual(['sebagian', 'belum', 'penuh']); expect(a.saring('beres')).toEqual(['penuh']); expect(a.saring('cek')).toEqual(['sebagian', 'belum']);
  });
  it('tanda cek gugur bila jumlah fisik berubah', () => { expect(app([L('x', 3, 1, { cekRak: { fisik: 2 } })]).d.n.cek).toBe(1); });
  it('pasangan yang dihapus tidak dihitung', () => { expect(app([L('x', 1, 0)], [{ ...P('PS-1', [0, -1, 1]), del: 'x' }]).d.R[0].pas).toBe('belum'); });
});
describe('Tampilan daftar selisih', () => {
  it('tidak dilipat otomatis, supaya semua selisih dan kolom plus tetap terlihat', () => {
    expect(readFileSync('tema.js', 'utf8')).toContain('e.closest("#daftar_selisih")||');
    expect(html).toContain('Minus (kurang)'); expect(html).toContain('Plus (lebih)');
  });
});
