import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const B = readFileSync('index.html', 'utf8').split('\n'), baris = a => B.find(l => l.startsWith(a));
const { stat, takAda } = new Script(`(()=>{${['const phys=', 'const nihil=', 'const eff=', 'function stat('].map(baris).join('\n')};return{stat,takAda}})()`).runInNewContext({});
const L = (sys, v) => ({ sys, final: null, rounds: [{ n: 1, v, nf: v === 0, at: 'x' }] });
describe('Status hitungan fisik 0', () => {
  it('sistem 0 dan fisik 0 adalah sesuai', () => { expect(stat(L(0, 0))[0]).toBe('Sesuai'); expect(takAda(L(0, 0))).toBe(false); });
  it('sistem ada tetapi fisik 0 adalah tidak ditemukan', () => { expect(stat(L(2, 0))[0]).toBe('Tidak ditemukan'); expect(takAda(L(2, 0))).toBe(true); });
  it('sistem minus dan fisik 0 adalah lebih', () => { expect(stat(L(-1, 0))[0]).toBe('Lebih +1'); });
  it('hitungan lain tidak berubah', () => { expect([L(3, 3), L(2, 1), L(0, 1)].map(l => stat(l)[0])).toEqual(['Sesuai', 'Kurang -1', 'Lebih +1']); });
  it('saldo sistem yang tidak diketahui tetap disebut tidak ditemukan', () => { expect(stat(L(null, 0))[0]).toBe('Tidak ditemukan'); });
});
