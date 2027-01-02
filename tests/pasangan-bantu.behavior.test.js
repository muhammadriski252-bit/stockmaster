import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* pasangan-bantu:mulai \*\/([\s\S]*?)\/\* pasangan-bantu:selesai \*\//.exec(html)[1];
const baris = a => html.split('\n').find(l => l.startsWith(a));
const B = (key, nama, sel, soNo = 'SO-A') => ({ key, nama, sel, soNo });
function app(pairs, sumber, rows = []) {
  const ctx = { PR: () => pairs, pairSources: () => sumber, rnd: Number, PD: { id: null, rows } };
  return new Script(`(()=>{${blok}${baris('function usedOf(')}\n${baris('const freeOf=')}\n${baris('function pairTotal(')};return{pairNo,pairPemakai,pairLawan}})()`).runInNewContext(ctx);
}
const P = (no, rows, x = {}) => ({ id: no, no, rows, ...x });
const R = (key, nama, sel, jumlah = 1) => ({ key, nama, sel, jumlah, soNo: 'SO-A' });

describe('Bantuan membuat pasangan plus-minus', () => {
  it('nomor tidak kembar walau ada pasangan yang sudah dihapus permanen', () => {
    expect(app([P('PS-004', []), P('PS-005', [])], []).pairNo()).toBe('PS-006'); expect(app([], []).pairNo()).toBe('PS-001');
  });
  it('menyebut pasangan yang memakai selisih itu', () => {
    const a = app([P('PS-008', [R('b', 'BLUE MABLE', -1), R('g', 'GRAY MABLE', 1)]), P('PS-009', [R('g', 'GRAY MABLE', 1)], { del: 'x' })], []);
    expect(a.pairPemakai('g', null)).toBe('sudah dipakai PS-008 dengan BLUE MABLE'); expect(a.pairPemakai('z', null)).toBe('');
  });
  it('menawarkan hanya lawan yang masih bebas, SO yang sama dan nama mirip dulu', () => {
    const S = [B('g', 'LEMARI 4P GRAY', 1), B('x', 'LEMARI 4P HIJAU', 1, 'SO-B'), B('j', 'JUPITER', 4), B('h', 'LEMARI 3P', 1), B('m', 'LEMARI 2P', -1)];
    const a = app([P('PS-008', [R('g', 'LEMARI 4P GRAY', 1)])], S, [R('w', 'LEMARI 4P WARDROBE', -1)]);
    expect(Array.from(a.pairLawan(), s => s.key)).toEqual(['h', 'j', 'x']);
  });
  it('tidak menawarkan apa pun bila draf kosong atau sudah seimbang', () => {
    const S = [B('h', 'X', 1)]; expect(app([], S).pairLawan()).toHaveLength(0);
    expect(app([], S, [R('a', 'A', -1), R('b', 'B', 1)]).pairLawan()).toHaveLength(0);
  });
});
