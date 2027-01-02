import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync('scanner-phone.html', 'utf8');
function hp(draf, gagal = 0) {
  const log = [], el = { classList: { remove() {} } };
  const c = createContext({ photoDrafts: [...draf], ctx: { stagedEntries: [{ itemId: 'A', photos: [{}, {}] }, { itemId: 'A', deletedAt: 'x', photos: [{}] }] }, $: () => el, msg: (_, t) => log.push(t), document: { querySelectorAll: () => [] },
    syncPendingPhotos: async () => { while (c.photoDrafts.length > gagal) { c.photoDrafts.shift(); log.push('kirim'); } } });
  runInContext(/\/\* foto-otomatis:mulai \*\/([\s\S]*?)\/\* foto-otomatis:selesai \*\//.exec(html)[1], c);
  return { c, log };
}
describe('Foto bukti terkirim bersama hasil', () => {
  it('semua foto dikirim dulu; tanpa foto langsung lanjut', async () => {
    const a = hp([{ itemId: 'A' }, { itemId: 'B' }]); expect(await a.c.fotoSebelumKirim()).toBe(true); expect(a.log.filter(x => x === 'kirim')).toHaveLength(2);
    const b = hp([]); expect(await b.c.fotoSebelumKirim()).toBe(true); expect(b.log).toEqual([]);
  });
  it('foto gagal terkirim menahan hasil, supaya tidak hilang diam-diam', async () => {
    const a = hp([{ itemId: 'A' }], 1); expect(await a.c.fotoSebelumKirim()).toBe(false); expect(a.log.at(-1)).toContain('1 foto belum terkirim');
    const f = html.slice(html.indexOf('async function finishScanner(')); expect(f.indexOf('fotoSebelumKirim()')).toBeLessThan(f.indexOf('action:"finish"'));
  });
  it('jumlah foto per barang menghitung yang di HP dan yang sudah di server', () => {
    const a = hp([{ itemId: 'A' }]); expect(a.c.fotoJumlah('A')).toBe(3); expect(a.c.fotoJumlah('B')).toBe(0);
  });
  it('foto hanya keluar saat hasil dikirim atau tombolnya ditekan, jadi masih bisa dihapus', () => {
    expect(html.match(/await syncPendingPhotos\(\)/g)).toHaveLength(2); expect(html).not.toContain('photoDrafts=[];');
  });
});
