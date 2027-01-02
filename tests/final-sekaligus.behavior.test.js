import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* final-massal:mulai \*\/([\s\S]*?)\/\* final-massal:selesai \*\//.exec(html)?.[1];
const baris = awal => html.split('\n').find(l => l.startsWith(awal));
const r = (v, at, x = {}) => ({ n: 1, v, at, ...x });
const L = (nama, rounds, x = {}) => ({ nama, itemId: nama, sys: 1, rounds, final: null, auto: false, ...x });

function app(lines, extra = {}) {
  const log = { audit: [], save: [], alert: [], toast: [] };
  const el = { pal: { hidden: true, innerHTML: '' } };
  const ctx = {
    S: { sos: [{ id: 's1', no: 'SO-001', done: false, lines, ...extra }] }, AU: { role: 'admin', email: 'a' }, ...log,
    aktif: s => s.lines.filter(l => !l.batal), lkey: l => l.itemId, soIsLocked: s => !!s.approval?.locked,
    esc: v => String(v ?? '').replace(/</g, '&lt;'), table: (h, b) => h.join('|') + b,
    $: k => el[k], pal: () => { el.pal.hidden = true; }, render() {},
    audit: (...a) => log.audit.push(a), save: a => log.save.push(a), alert: a => log.alert.push(a), toast: a => log.toast.push(a)
  };
  const api = new Script(`(()=>{${baris('const phys=')}\n${baris('const nihil=')}\n${baris('const eff=')}\n${blok};return{finPilah,finBasi,finSemua,finSemuaSimpan}})()`).runInNewContext(ctx);
  return { ...api, so: ctx.S.sos[0], ctx, log, el };
}

describe('Pakai semua hitungan jadi final', () => {
  it('hanya mengambil barang yang hitungannya tidak bertentangan', () => {
    const a = app([
      L('sekali', [r(3, '1')]), L('dua sama', [r(2, '1'), r(2, '2')]), L('beda', [r(2, '1'), r(4, '2')]),
      L('kosong', []), L('recount', [r(1, '1')], { recount: true }), L('sudah', [r(1, '1'), r(5, '2')], { final: 0 }),
      L('nol otomatis', [], { auto: true }), L('batal', [r(1, '1')], { batal: true }),
      L('hilang', [r(0, '1', { nf: true })]), L('nol vs hilang', [r(0, '1'), r(0, '2', { nf: true })]),
      L('dibatalkan', [r(9, '1', { void: true }), r(1, '2')]), L('lokasi belum', [r(1, '1')], { locationCounts: [{ complete: false }] })
    ]);
    const p = a.finPilah(a.so);
    expect(Array.from(p.siap, l => l.nama)).toEqual(['sekali', 'dua sama', 'hilang', 'dibatalkan']);
    expect([p.beda, p.kosong, p.tunda]).toEqual([2, 1, 2]);
  });
  it('tidak menyimpan apa pun sebelum disetujui, lalu menyimpan sekali', () => {
    const a = app([L('<b>A', [r(3, '1')]), L('B', [r(9, '1', { void: true }), r(0, '2', { nf: true })])]);
    a.finSemua(0);
    expect(a.el.pal.hidden).toBe(false);
    expect(a.el.pal.innerHTML).toContain('&lt;b>A');
    expect(a.so.lines[0].final).toBe(null);
    a.finSemuaSimpan();
    expect(a.so.lines.map(l => l.final)).toEqual([0, 1]);
    expect(a.log.save).toEqual(['pilih_final_semua']);
    expect(a.log.audit).toHaveLength(1);
  });
  it('melewati barang yang hitungannya berubah saat daftar masih terbuka', () => {
    const a = app([L('A', [r(3, '1')]), L('B', [r(1, '1')])]);
    a.finSemua(0);
    a.so.lines[0].rounds = [r(5, '2')];
    a.finSemuaSimpan();
    expect(a.so.lines.map(l => l.final)).toEqual([null, 0]);
    expect(a.log.toast[0]).toContain('1 barang dilewati');
  });
  it('membuka arsip yang belum disahkan, menolak arsip terkunci dan bukan Admin', () => {
    const buka = app([L('A', [r(3, '1')])], { done: true });
    buka.finSemua(0); buka.finSemuaSimpan();
    expect(buka.so.lines[0].final).toBe(0);
    const kunci = app([L('A', [r(3, '1')])], { done: true, approval: { locked: true } });
    kunci.finSemua(0); kunci.finSemuaSimpan();
    expect(kunci.so.lines[0].final).toBe(null);
    const staf = app([L('A', [r(3, '1')])]);
    staf.ctx.AU.role = 'pendamping'; staf.finSemua(0); staf.finSemuaSimpan();
    expect(staf.so.lines[0].final).toBe(null);
  });
  it('mengenali hitungan HP yang datang setelah final sekaligus', () => {
    const a = app([L('A', [r(3, '1')])]);
    a.finSemua(0); a.finSemuaSimpan();
    const l = a.so.lines[0];
    expect(a.finBasi(l)).toBe(false);
    l.rounds.push(r(3, '2')); expect(a.finBasi(l)).toBe(false);
    l.rounds.push(r(4, '3')); expect(a.finBasi(l)).toBe(true);
    expect(a.finBasi({ ...l, finalMassal: undefined })).toBe(false);
  });
  it('sesi tidak bisa ditutup dengan final basi; pilihan manual menyelesaikannya', () => {
    expect(html).toMatch(/if\(l\.finalMassal&&finBasi\(l\)\)blocking\.push\(/);
    expect(baris('function fin(')).toContain('delete l.finalMassal');
  });
});
