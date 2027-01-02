import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const ambil = n => new RegExp(`/\\* ${n}:mulai \\*/([\\s\\S]*?)/\\* ${n}:selesai \\*/`).exec(html)[1];
const api = new Script(`(()=>{const aktif=s=>s.lines.filter(l=>!l.batal),eff=l=>l.final!=null?l.rounds[l.final]:l.rounds.filter(r=>!r.void).at(-1)||null,phys=l=>l.auto?0:eff(l)?eff(l).v:null,rnd=x=>x,keputusanAdminTerakhir=l=>l.putus||null,pairSaran=()=>[],soApprovalStage=s=>s.stage||"Menunggu Pemeriksaan",soIsLocked=s=>s.stage==="Disahkan Final";${ambil('hp-lepas')};${ambil('final-massal')};${ambil('daftar-kerja')};${ambil('jalur-tahap')};return{jalurTahap}})()`).runInNewContext({ Date });
const L = (v, x = {}) => ({ sys: 1, rounds: v == null ? [] : [{ n: 1, v }], final: null, ...x });
const so = (lines, x = {}) => ({ id: 'z', lines, ...x });
const T = (s, hp) => { const t = api.jalurTahap(s, hp); return t && [t.n, t.k]; };
const nanti = new Date(Date.now() + 3600000).toISOString(), lewat = new Date(Date.now() - 3600000).toISOString();
const buka = { id: 'a', is_active: true, connected_at: 'x', expires_at: nanti, pending_count: 0 };

describe('Jalur SO: satu langkah berikutnya untuk tiap sesi', () => {
  it('SO baru: kirim link; status server belum terbaca tidak dianggap belum punya link', () => {
    expect(T(so([L(null)]), [])).toEqual([2, 'link']);
    expect(T(so([L(null)]), null)).toEqual([2, 'baca']);
  });
  it('link terkirim tapi belum dibuka; link yang habis harus dibuat lagi', () => {
    const k = { id: 'a', is_active: true, connected_at: null };
    expect(T(so([L(null)]), [{ ...k, expires_at: nanti }])).toEqual([2, 'tunggu']);
    expect(T(so([L(null)]), [{ ...k, expires_at: lewat }])).toEqual([2, 'link']);
  });
  it('petugas menghitung, lalu selesai kirim, lalu hasil diterapkan', () => {
    expect(T(so([L(null)]), [buka])).toEqual([3, 'lihat']);
    expect(T(so([L(null)]), [{ ...buka, sync_confirmed: true }])).toEqual([3, 'cek']);
    expect(T(so([L(1)], { scannerFinalizedAccessIds: ['a'] }), [{ ...buka, sync_confirmed: true }])).toEqual([4, 'selesai']);
  });
  it('satu HP selesai, satu belum: yang selesai dicek dulu, sesi belum bisa ditutup', () => {
    const b = { ...buka, id: 'b' }, a = { ...buka, sync_confirmed: true };
    expect(T(so([L(null)]), [a, b])).toEqual([3, 'cek']);
    expect(T(so([L(1)], { scannerFinalizedAccessIds: ['a'] }), [a, b])).toEqual([3, 'lihat']);
  });
  it('tidak menawarkan penutupan bila ada barang yang belum beres', () => {
    expect(T(so([L(1), L(null)]), [])).toEqual([4, 'kosong']);
    expect(T(so([L(1), L(1, { recount: true })]), [])).toEqual([4, 'ulang']);
    expect(T(so([{ ...L(1), rounds: [{ v: 1 }, { v: 2 }] }]), [])).toEqual([4, 'pilih']);
  });
  it('selisih dijawab sebelum arsip; setelah terjawab baru bisa diarsipkan', () => {
    expect(T(so([L(3)]), [])).toEqual([4, 'jawab']);
    expect(T(so([L(3), L(null)]), [])).toEqual([4, 'kosong']);
    expect(T(so([L(3, { putus: { status: 'Disetujui' } })]), [])).toEqual([4, 'selesai']);
  });
  it('setelah arsip: putuskan selisih dulu, baru sahkan; yang sah hilang dari jalur', () => {
    const d = v => so([L(v, { final: 0 })], { done: true });
    expect(T(d(3))).toEqual([5, 'putus']);
    expect(T(d(1))).toEqual([5, 'sah']);
    expect(T({ ...d(1), stage: 'Disahkan Final' })).toBe(null);
  });
});
