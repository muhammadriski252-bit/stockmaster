import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const ambil = n => new RegExp(`/\\* ${n}:mulai \\*/([\\s\\S]*?)/\\* ${n}:selesai \\*/`).exec(html)?.[1];
const baris = a => html.split('\n').find(l => l.startsWith(a));
const r = (v, at = '1') => ({ v, at });
const L = (sys, rounds, final = null, x = {}) => ({ sys, rounds, final, auto: false, ...x });
const ctx = (saran = 0) => ({
  aktif: s => s.lines.filter(l => !l.batal), soIsLocked: s => !!s.approval?.locked, soApprovalStage: s => s.approval?.stage || 'Menunggu Pemeriksaan',
  keputusanAdminTerakhir: l => l.putus || null, pairSaran: () => Array(saran), rnd: Number, $: () => null
});
const kerja = (so, hp, saran) => Array.from(new Script(`(()=>{${baris('const phys=')}\n${baris('const eff=')}\n${ambil('final-massal')}\n${ambil('hp-lepas')}\n${ambil('daftar-kerja')};return kerjaSesi})()`).runInNewContext(ctx(saran))(so, hp), x => `${x.k}:${x.n}`);

describe('Daftar Perlu dikerjakan', () => {
  it('sesi berjalan: HP, belum dihitung, hitung ulang, dan final kosong', () => {
    const so = { lines: [L(1, []), L(1, [r(1)]), L(1, [r(1), r(2, '2')]), L(1, [r(1)], null, { recount: true }), L(1, [r(1)], 0), L(1, [], null, { auto: true }), L(1, [], null, { batal: true })] };
    const hp = [{ connected_at: 'x', sync_confirmed: false }, { connected_at: null, sync_confirmed: false }, { connected_at: 'x', sync_confirmed: true }];
    expect(kerja(so, hp)).toEqual(['hp:1', 'kode:1', 'hitung:1', 'ulang:1', 'final:1', 'pilih:1']);
  });
  it('sesi yang semua barangnya punya final tinggal diselesaikan', () => {
    expect(kerja({ lines: [L(1, [r(1)], 0)] }, [])).toEqual(['selesai:1']);
  });
  it('kode dicabut yang belum pernah dipakai tidak menahan sesi, HP yang pernah terhubung tetap menahan', () => {
    const so = { lines: [L(1, [r(1)], 0)] };
    expect(kerja(so, [{ connected_at: null, sync_confirmed: false, is_active: false }])).toEqual(['selesai:1']);
    expect(kerja(so, [{ connected_at: 'x', sync_confirmed: false, is_active: false }])).toEqual(['hp:1']);
    // Daftar kerja dan penutupan sesi memakai satu aturan yang sama.
    expect(html).toContain('tunggu=hpMenahan(so,hp)');
    expect(html).toContain('waiting=hpMenahan(s,sync.sessions)');
  });
  it('status HP yang belum terbaca tidak dianggap beres', () => {
    expect(kerja({ lines: [L(1, [r(1)], 0)] }, null)).toEqual([]);
  });
  it('hitungan baru setelah final sekaligus masuk daftar pilih ulang', () => {
    expect(kerja({ lines: [L(1, [r(1), r(2, '2')], 0, { finalMassal: true })] }, [])).toEqual(['pilih:1']);
  });
  it('arsip: final kosong, selisih belum diputuskan, saran pasangan, lalu pengesahan', () => {
    const so = { done: true, lines: [L(1, [r(1)]), L(1, [r(0)], 0), L(1, [r(0)], 0, { putus: { status: 'Disetujui' } })] };
    expect(kerja(so, null, 2)).toEqual(['final:1', 'putus:1', 'saran:2']);
    expect(kerja({ done: true, lines: [L(1, [r(1)], 0)] })).toEqual(['sah:1']);
    expect(kerja({ done: true, approval: { locked: true }, lines: [L(1, [r(1)])] }, null, 2)).toEqual([]);
  });
});
