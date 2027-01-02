import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const ambil = n => new RegExp(`/\\* ${n}:mulai \\*/([\\s\\S]*?)/\\* ${n}:selesai \\*/`).exec(html)[1];
const baris = n => html.split('\n').find(l => l.startsWith(n));
const potong = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
const L = (v, x = {}) => ({ itemId: 'i' + Math.random(), nama: 'Kulkas', sys: 3, final: null, rounds: v.map((n, i) => ({ n: i + 1, v: n, at: '2027-01-0' + (i + 1) })), ...x });

function app(lines, x = {}) {
  const log = { alert: [], ask: [], save: [], audit: [] }, so = { id: 's', no: 'SO-X-001', done: false, lines, ...x }, S = { sos: [so], notes: [], items: [], suppliers: [] };
  const isi = { pal: { hidden: false } };
  const ctx = { S, AU: { role: 'admin', email: 'a' }, ui: {}, log, isi, $: k => isi[k], esc: String, pendamping: () => false, aktif: s => s.lines.filter(l => !l.batal), lkey: l => l.itemId, rnd: n => n, lastRev: () => null, soKey: (s, j) => s.id + j, fisikTxt: l => String(l.v), supOf: () => '', shouldLoc: () => '', fleksi: () => false,
    soIsLocked: s => !!s.kunci, table: () => '', pal() { isi.pal.hidden = true; }, render() {}, toast() {}, snapshotInitialSO: () => ({}), syncSODiffNotes: () => 0, syncSORusakNotes: () => 0, stat: l => [l.sys === ctx.ph(l) ? 'Sesuai' : 'Kurang'], ph: null,
    audit: (...a) => log.audit.push(a[0]), save: t => log.save.push(t), alert: m => log.alert.push(m), ask: (m, f) => { log.ask.push(m); log.ya = f; }, scannerAdminAccessCall: async () => ({ sessions: [] }) };
  const kode = [baris('const phys='), baris('const eff='), 'ph=phys;', ambil('hp-lepas'), ambil('final-massal'), potong('function soEligibility(', '/* Catat selisih SO'), baris('function keputusanAdminTerakhir('), baris('const selisihBelumPutus') || baris('function selisihBelumPutus'), ambil('selisih-dua-arah'), ambil('putus-sekaligus')].join('\n');
  return { ...new Script(`(()=>{${kode};return{doneSO,kaBanyakSimpan,kaBanyak,KB,kaAlasan}})()`).runInNewContext(ctx), so, S, log, isi, ctx };
}

describe('Paket Admin: menutup sesi', () => {
  it('hasil yang pasti otomatis jadi final, tetapi baru setelah Admin setuju', async () => {
    const a = app([L([3]), L([2, 2])]); await a.doneSO(0);
    expect(a.log.ask[0]).toContain('2 hasil'); expect(a.so.lines.map(l => l.final)).toEqual([null, null]);
    a.log.ya(); expect(a.so.lines.map(l => l.final)).toEqual([0, 1]); expect(a.so.done).toBe(true);
  });
  it('tidak bisa ditutup dari halaman mana pun bila ada yang belum dihitung atau hitungannya beda', async () => {
    let a = app([L([3]), L([], { nama: 'Mesin cuci' })]); await a.doneSO(0);
    expect(a.log.alert[0]).toContain('Mesin cuci'); expect(a.log.ask).toHaveLength(0);
    a = app([L([3, 2], { nama: 'TV' })]); await a.doneSO(0);
    expect(a.log.alert[0]).toContain('TV'); expect(a.log.ask).toHaveLength(0);
  });
  it('nol otomatis dan barang batal tidak menahan', async () => {
    const a = app([L([3]), L([], { auto: true }), L([], { batal: true })]); await a.doneSO(0); expect(a.log.ask).toHaveLength(1);
  });
  it('hitungan baru yang datang saat konfirmasi terbuka membatalkan penutupan', async () => {
    const a = app([L([3])]); await a.doneSO(0); a.so.lines[0].rounds.push({ n: 2, v: 1, at: '2027-02-01' }); a.log.ya();
    expect(a.so.done).toBe(false); expect(a.so.lines[0].final).toBe(null); expect(a.log.alert).toHaveLength(1);
  });
});

describe('Paket Admin: keputusan selisih', () => {
  const arsip = x => app([L([2], { final: 0 }), L([1], { final: 0 }), L([3], { final: 0 }), L([4], { final: 0 })], { done: true, ...x });
  it('hanya yang dicentang yang diputuskan, sekali simpan, dengan alasan pilihan', () => {
    const a = arsip(); a.kaBanyak('s'); a.KB.pilih.add(0).add(1); a.isi.kb_alasan = { value: '0' }; a.isi.kb_note = { value: '' };
    a.kaBanyakSimpan();
    expect(a.so.lines.map(l => l.keputusanAdmin?.[0].status)).toEqual(['Disetujui', 'Disetujui', undefined, undefined]);
    expect(a.so.lines[0].keputusanAdmin[0]).toMatchObject({ selisih: -1, fisik: 2 }); expect(a.so.lines[0].keputusanAdmin[0].catatan).toMatch(/plus-minus/i);
    expect(a.log.save).toEqual(['keputusan_admin']);
  });
  it('yang jumlahnya berubah atau SO-nya terkunci saat daftar terbuka tidak diputuskan', () => {
    const a = arsip(); a.kaBanyak('s'); a.KB.pilih.add(0).add(1); a.so.lines[0].rounds[0].v = 0; a.isi.kb_alasan = { value: '0' }; a.isi.kb_note = { value: '' }; a.kaBanyakSimpan();
    expect(a.so.lines.map(l => !!l.keputusanAdmin)).toEqual([false, true, false, false]);
    const b = arsip(); b.kaBanyak('s'); b.KB.pilih.add(0); b.so.kunci = true; b.isi.kb_alasan = { value: '0' }; b.isi.kb_note = { value: '' }; b.kaBanyakSimpan();
    expect(b.so.lines[0].keputusanAdmin).toBe(undefined);
  });
  it('alasan lain wajib ditulis', () => {
    const a = arsip(); a.kaBanyak('s'); a.KB.pilih.add(0); a.isi.kb_alasan = { value: '' }; a.isi.kb_note = { value: ' ' }; a.kaBanyakSimpan();
    expect(a.so.lines[0].keputusanAdmin).toBe(undefined); expect(a.log.alert).toHaveLength(1);
  });
  it('memilih alasan mengisi keputusan dan catatan', () => {
    const a = arsip(); a.isi.ka_status = { value: '' }; a.isi.ka_note = { value: '' }; a.kaAlasan(4);
    expect(a.isi.ka_status.value).toBe('Perlu Tindak Lanjut'); expect(a.isi.ka_note.value).not.toBe('');
  });
});
