import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = n => new RegExp(`/\\* ${n}:mulai \\*/([\\s\\S]*?)/\\* ${n}:selesai \\*/`).exec(html)[1];
const fungsi = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error(a); return html.slice(i, j); };

function app(ubah = {}, sessions = []) {
  const log = { done: [], ask: [], alert: [], cabut: [], ya: null };
  const so = { id: 's', no: 'SO-1', lines: [{ nama: 'A', sys: 1, final: 0, rounds: [{ v: 1, at: '1' }] }], ...ubah };
  const c = createContext({
    log, S: { sos: [so], items: [], locs: [{ id: 'r1', kode: 'R1' }, { id: 'r2', kode: 'R2' }] }, ui: {}, KH: { isi: { s: sessions } }, AU: { role: 'admin' }, sessionStorage: { setItem() {} },
    pendamping: () => false, aktif: s => s.lines.filter(l => !l.batal), eff: l => l.final != null ? l.rounds[l.final] : l.rounds.at(-1) || null, rnd: x => x, esc: x => String(x),
    keputusanAdminTerakhir: () => null, pairSaran: () => [], soIsLocked: () => false, soApprovalStage: () => '', nihil: () => false, itemForSnap: () => ({}), render() {}, save() {}, scrollTo() {}, toast() {}, jalurSimpanan: () => ({}), jalurSah() {},
    audit: (...a) => (log.audit ||= []).push(a), alert: m => log.alert.push(m), ask: (m, f) => { log.ask.push(m); log.ya = f; }, doneSO: i => log.done.push(i),
    scannerAdminAccessCall: async a => { if (a.action === 'revoke') log.cabut.push(a.id); return { sessions }; },
  });
  runInContext('var phys=l=>l.auto?0:eff(l)?.v??null;' + ['hp-lepas', 'final-massal', 'daftar-kerja', 'jalur-tahap', 'tutup-so'].map(blok).join('\n') + fungsi('function soEligibility(', 'async function doneSO(') + fungsi('async function jalurSelesai(', 'async function jalurLepas('), c);
  return { c, so, log, k: () => c.jalurTahap(so, sessions).k };
}
const rak = { positionChecks: [{ locationId: 'r1', status: 'Sedang diperiksa' }, { locationId: 'r2', status: 'Selesai diperiksa' }] };

describe('Menutup SO', () => {
  it('rak yang belum ditutup disebut di Jalur SO dan bisa ditandai sekaligus', () => {
    const a = app(rak); expect(a.k()).toBe('rak');
    a.c.jalurRak('s'); expect(a.log.ask[0]).toContain('R1'); expect(a.log.ask[0]).not.toContain('R2');
    expect(a.so.positionChecks[0].status).toBe('Sedang diperiksa');
    a.log.ya(); expect(a.so.positionChecks[0].status).toBe('Selesai diperiksa'); expect(a.log.audit).toHaveLength(1);
    expect(a.k()).toBe('selesai');
  });
  it('hitungan sebagian disebut lebih dulu daripada rak dan selisih', () => {
    const a = app({ ...rak, lines: [{ nama: 'A', sys: 5, final: 0, rounds: [{ v: 1, at: '1' }], locationCounts: [{ locationId: 'r1', complete: false }] }] });
    expect(a.k()).toBe('lain'); a.c.jalurLain('s'); expect(a.log.alert[0]).toContain('Belum selesai dihitung');
  });
  it('tombol Selesaikan Sesi biru hanya saat siap, dan langkahnya ditulis', () => {
    expect(app().c.soTutupTombol(0, app().so)).toContain('<button class="" ');
    const a = app({ lines: [{ nama: 'A', sys: 1, final: null, rounds: [] }, { nama: 'B', sys: 1, final: 0, rounds: [{ v: 1, at: '1' }] }] });
    expect(a.c.soTutupTombol(0, a.so)).toMatch(/class="g".*Langkah sekarang: 1 barang belum dihitung/);
  });
  it('link yang belum dibuka ditawarkan dicabut, sama dengan Jalur SO', async () => {
    const a = app({}, [{ id: 'k1', is_active: true }]);
    await a.c.soTutup(0); expect(a.log.done).toEqual([]); expect(a.log.ask[0]).toContain('belum pernah dibuka');
    await a.log.ya(); expect(a.log.cabut).toEqual(['k1']); expect(a.log.done).toEqual([0]);
  });
  it('HP yang masih menghitung atau barang kosong tetap ditahan tanpa mencabut link', async () => {
    const a = app({}, [{ id: 'k1', is_active: true }, { id: 'k2', is_active: true, connected_at: '1', expires_at: '2999-01-01' }]);
    await a.c.soTutup(0); expect(a.log.ask).toEqual([]); expect(a.log.done).toEqual([0]);
    const b = app({ lines: [{ nama: 'A', sys: 1, final: null, rounds: [] }] }, [{ id: 'k1', is_active: true }]);
    await b.c.soTutup(0); expect(b.log.ask).toEqual([]); expect(b.log.done).toEqual([0]);
  });
  it('selisih yang belum dijawab tetap boleh diarsipkan dari rincian', async () => {
    const a = app({ lines: [{ nama: 'A', sys: 5, final: 0, rounds: [{ v: 1, at: '1' }] }] });
    expect(a.k()).toBe('jawab'); await a.c.soTutup(0); expect(a.log.done).toEqual([0]);
  });
});
