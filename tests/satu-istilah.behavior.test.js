import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const baris = a => { const i = html.indexOf(a); if (i < 0) throw new Error(a); return html.slice(i, html.indexOf('\n', i)); };
const potong = (a, b) => { const i = html.indexOf(a); return html.slice(i, html.indexOf(b, i)); };

function jalur(t, lines, info = () => null) {
  const s = { id: 's', no: 'SO-1', sup: 'X', done: true, lines };
  const c = createContext({ S: { sos: [s] }, aktif: x => x.lines, esc: x => String(x), rnd: x => x, phys: l => l.v, selisihBelumPutus: l => l.v !== l.sys, selInfo: info, dsTombol: () => '', jalurSimpanan: () => ({}), pairSaran: () => [], JALUR: ['a', 'b', 'c', 'd', 'e'] });
  runInContext(potong('function jalurBaris(', 'function kerjaKartu('), c);
  return c.jalurBaris(s, { n: 5, k: t, teks: '' });
}

describe('Satu jalan dan satu istilah', () => {
  it('selisih di arsip dijawab dengan jalan yang sama seperti sebelum arsip', () => {
    const h = jalur('putus', [{ nama: 'A', sys: 2, v: 1 }, { nama: 'B', sys: 2, v: 2 }]);
    expect(h).toContain(`dsMulai('s')`); expect(h).toContain(`kaBanyak('s')`); expect(h).toContain(`dsTanya('s',0)`);
    expect(h).not.toContain(`dsTanya('s',1)`); expect(h).not.toContain('Putuskan'); expect(h).toContain('Lihat 1 barangnya');
  });
  it('usulan dari Penanganan Barang tetap bisa disetujui dan langsung terlihat', () => {
    const h = jalur('putus', [{ nama: 'A', sys: 2, v: 1 }], () => ({ n: { id: 'n1', status: 'Selesai' }, teks: 'Selesai', usul: true }));
    expect(h).toContain(`selUsul('n1')`); expect(h).toMatch(/<details[^>]* open>/);
  });
  it('dua tombol mulai memakai nama dan fungsi yang sama', () => {
    expect(html.match(/onclick="sksMulai\(\)">\$\{ico\("plus"\)\} Masukkan file stok</g)).toHaveLength(2);
  });
  it('form buat SO sendiri dilipat untuk Admin, tetap terbuka untuk yang lain', () => {
    const f = (AU, ui = {}) => { const c = createContext({ AU, ui, soForm: () => 'FORM' }); runInContext(baris('function soFormLipat('), c); return c.soFormLipat(); };
    expect(f({ role: 'admin' })).toMatch(/<details class="so-fold" .*FORM/); expect(f({ role: 'admin' }, { sof: true })).toContain(' open');
    expect(f({ role: 'pendamping' })).toBe('FORM'); expect(f(null)).toBe('FORM');
  });
  it('istilah hanya berganti di layar, nilai yang disimpan tetap', () => {
    const c = createContext({ takAda: () => false }); runInContext(baris('const KATA=').replace('const ', 'var ').replace(',kata=', ';var kata=') + '\n' + baris('function stat(l)'), c);
    expect(c.stat({ recount: true })[0]).toBe('Perlu Recount'); expect(c.kata('Perlu Recount')).toBe('Perlu hitung ulang'); expect(c.kata('Sesuai')).toBe('Sesuai');
  });
});
