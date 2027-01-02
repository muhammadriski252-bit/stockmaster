import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const js = readFileSync('scanner.js', 'utf8');
const blok = /\/\* terapkan-proses:mulai \*\/([\s\S]*?)\/\* terapkan-proses:selesai \*\//.exec(js)[1];
function app(terap) {
  const b = { disabled: false, textContent: 'Terapkan ke SO Utama', setAttribute() {} }, log = [];
  const ctx = { document: { querySelectorAll: () => [b] }, scannerAdminApplySOReview: async (id, k) => { log.push('terap'); return terap(k, b); }, sync: async () => { log.push('sync:' + b.textContent); }, kerjaHP() {} };
  return { b, log, jalan: new Script(`(()=>{${blok};return scannerAdminTerapkan})()`).runInNewContext(ctx) };
}
describe('Tombol Terapkan ke SO Utama', () => {
  it('langsung terkunci, menulis proses, lalu kembali normal', async () => {
    const a = app(async (k, b) => { expect(b.textContent).toBe('Memeriksa kiriman…'); k('Menerapkan perangkat 1 dari 1…'); expect(b.textContent).toContain('1 dari 1'); return { applied: 1, items: 109 }; });
    const p = a.jalan('s'); expect(a.b.disabled).toBe(true);
    expect((await p).items).toBe(109); expect(a.log).toEqual(['terap', 'sync:Memuat hasil ke aplikasi…']); expect(a.b.disabled).toBe(false);
  });
  it('klik kedua saat berjalan diabaikan', async () => { const a = app(async () => ({ applied: 1 })); const p = a.jalan('s'); expect(await a.jalan('s')).toBe(false); await p; expect(a.log.filter(x => x === 'terap')).toHaveLength(1); });
  it('batal atau gagal: tombol bisa ditekan lagi', async () => { const a = app(async () => false); await a.jalan('s'); expect(a.b.disabled).toBe(false); expect(a.log).toEqual(['terap']); });
});
