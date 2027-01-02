import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* beda-konflik:mulai \*\/([\s\S]*?)\/\* beda-konflik:selesai \*\//.exec(html)[1];
const canon = html.split('\n').find(l => l.startsWith('const canon='));
const S = { suppliers: [{ id: 's1', nama: 'CV. SUMBER JAYA' }], cats: [] };
const a = new Script(`(()=>{${canon}${blok};return{bkBeda,bkTeks}})()`).runInNewContext({ S, esc: s => String(s).replace(/</g, '&lt;') });
describe('Beda isi pada tabel konflik', () => {
  it('hanya kolom yang berbeda, dengan nilai tiap sisi', () => {
    const hp = { id: 'x', nama: 'KULKAS', hargaBeli: 3595620, supplierId: 's1', hd: { j: 'tetap', b: 'naik' } }, sv = { id: 'x', nama: 'KULKAS', hargaBeli: 3500000, hd: { b: 'naik', j: 'tetap' } };
    expect(Array.from(a.bkBeda(hp, sv))).toEqual(['hargaBeli', 'supplierId']);
    expect(a.bkTeks(hp, sv)).toContain('Harga beli: <b>3.595.620</b>');
    expect(a.bkTeks(hp, sv)).toContain('Supplier: <b>CV. SUMBER JAYA</b>');
    expect(a.bkTeks(sv, hp)).toContain('Supplier: <b>kosong</b>');
  });
  it('isi sama disebut sama, dan teks dari data tidak menjadi HTML', () => {
    expect(a.bkTeks({ a: 1 }, { a: 1 })).toContain('Isinya sama');
    expect(a.bkTeks({ nama: '<b>x' }, {})).toContain('&lt;b>x');
  });
});
