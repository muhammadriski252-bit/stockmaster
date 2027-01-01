import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* selisih-dua-arah:mulai \*\/([\s\S]*?)\/\* selisih-dua-arah:selesai \*\//.exec(html)[1];
const baris = n => html.split('\n').find(l => l.startsWith('function ' + n + '('));
const potong = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
function app({ putus, kunci, status = 'Baru', role = 'admin' } = {}) {
  const log = { ask: [], alert: [], save: [] }; let id = 0;
  const line = { itemId: 'i', nama: 'Kulkas', sys: 3, v: 1, ...(putus ? { keputusanAdmin: [{ status: putus, catatan: 'lama' }] } : {}) };
  const S = { sos: [{ id: 's', no: 'SO-X-001', done: true, kunci, lines: [{ itemId: 'a', sys: 1, v: 1 }, line] }], notes: [{ id: 'n', jenis: 'Selisih barang', sourceSOId: 's', sourceLineIndex: 1, sourceAuto: true, jumlah: -2, status, nama: 'Kulkas', alasan: 'x', riwayat: [] }], items: [], suppliers: [] };
  const pal = { hidden: false }, isi = { ka_status: { value: 'Disetujui' }, ka_note: { value: 'Sudah dicek' }, pal };
  const ctx = { S, AU: { role, email: 'admin' }, log, $: k => isi[k], phys: l => l.v, rnd: x => x, lastRev: () => null, stat: l => [l.v === l.sys ? 'Sesuai' : 'Kurang'], fisikTxt: l => l.v, soIsLocked: s => !!s.kunci, soKey: (s, j) => s.id + j, supOf: () => '', uid: () => 'u' + ++id,
    audit() {}, save: t => log.save.push(t), render() {}, toast() {}, pal() {}, alert: a => log.alert.push(a), ask: (m, f) => { log.ask.push(m); log.ya = f; } };
  const api = new Script(`(()=>{${baris('keputusanAdminTerakhir')}\n${potong('function simpanKeputusanAdmin(', '\n}\n')}\n}\n${baris('syncSODiffNotes')}\n${blok};return{simpanKeputusanAdmin,syncSODiffNotes,selUsul,selTertinggal,selBereskan,selUsulan}})()`).runInNewContext(ctx);
  return { ...api, S, log, isi, line, n: S.notes[0] };
}

describe('Selisih SO dan Penanganan Barang tersambung dua arah', () => {
  it.each([['Disetujui', 'Selesai'], ['Dikecualikan dengan alasan', 'Selesai'], ['Perlu Tindak Lanjut', 'Diproses']])('keputusan %s membuat catatan %s', (putus, jadi) => {
    const a = app(); a.isi.ka_status.value = putus; a.simpanKeputusanAdmin(0, 1);
    expect(a.n.status).toBe(jadi);
    expect(a.n.riwayat.at(-1).ket).toContain('SO-X-001');
    expect(a.log.save).toEqual(['keputusan_admin']);
  });
  it('catatan selesai hanya mengusulkan; keputusan ditulis setelah Admin setuju', () => {
    const a = app({ putus: 'Perlu Tindak Lanjut', status: 'Selesai' }); a.n.hasil = 'Ketemu di gudang';
    a.selUsul('n');
    expect(a.line.keputusanAdmin).toHaveLength(1);
    a.log.ya();
    expect(a.line.keputusanAdmin.at(-1)).toMatchObject({ status: 'Disetujui', selisih: -2, fisik: 1 });
    expect(a.line.keputusanAdmin.at(-1).catatan).toContain('Ketemu di gudang');
  });
  it('tidak mengusulkan bila SO terkunci, sudah disetujui, catatan belum selesai, atau bukan Admin', () => {
    for (const o of [{ status: 'Selesai', kunci: true }, { status: 'Selesai', putus: 'Disetujui' }, { status: 'Diproses' }, { status: 'Ditolak' }, { status: 'Selesai', role: 'pendamping' }]) {
      const a = app(o); a.selUsul('n'); expect(a.log.ask, JSON.stringify(o)).toEqual([]);
    }
  });
  it('SO yang dikunci saat dialog terbuka tidak berubah', () => {
    const a = app({ status: 'Selesai' }); a.selUsul('n'); a.S.sos[0].kunci = true; a.log.ya();
    expect(a.line.keputusanAdmin).toBe(undefined);
  });
  it('catatan lama yang sudah diputuskan dibereskan sekaligus setelah disetujui', () => {
    const a = app({ putus: 'Disetujui', kunci: true });
    expect(a.selTertinggal()).toHaveLength(1);
    a.selBereskan(); expect(a.n.status).toBe('Baru');
    a.log.ya(); expect(a.n.status).toBe('Selesai'); expect(a.selTertinggal()).toHaveLength(0);
    expect(app().selTertinggal()).toHaveLength(0);
  });
  it('koreksi barang lain tidak mengembalikan catatan jadi Baru; selisih yang berubah perlu diurus lagi', () => {
    const a = app({ status: 'Selesai' }); a.n.alasan = 'Salah input';
    a.syncSODiffNotes(a.S.sos[0]);
    expect([a.n.status, a.n.alasan]).toEqual(['Selesai', 'Salah input']);
    a.line.v = 2; a.syncSODiffNotes(a.S.sos[0]);
    expect([a.n.status, a.n.jumlah]).toEqual(['Baru', -1]);
  });
});
