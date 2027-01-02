import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const blok = html.slice(html.indexOf('/* penanganan-status:mulai */'), html.indexOf('/* penanganan-status:selesai */'));
const S_ = 'Retur/Service ke supplier', G_ = 'Retur/Service ke gudang';
const jalan = (S, kode, beda = {}) => {
  const total = p => ({ sisa: p.rows.reduce((n, r) => n + (r.sel > 0 ? r.jumlah : -r.jumlah), 0) });
  const ctx = { S: { notes: [], pairs: [], ...S }, audit: () => {}, save: () => {}, render: () => {}, toast: () => {}, selUsul: () => {}, ui: {}, $: () => null, pendamping: () => false,
    ask: (t, ya) => { ctx.tanya = t; ya(); }, isSel: n => n.jenis === 'Selisih barang', sg: x => (x > 0 ? '+' : '') + x, pairTotal: total, pairStale: () => [],
    PR: () => ctx.S.pairs, srcOne: k => (k in (beda.sel || {}) ? { key: k, sel: beda.sel[k] } : null),
    freeOf: s => Math.abs(s.sel) - ctx.S.pairs.filter(p => !p.del).flatMap(p => p.rows).filter(r => r.key === s.key).reduce((n, r) => n + r.jumlah, 0), Date, uid: () => 'u', live: () => [], ...(({ sel, ...lain }) => lain)(beda) };
  const hasil = new Script(`${blok}\n${kode}`).runInNewContext(ctx);
  return { hasil, S: ctx.S, tanya: ctx.tanya };
};

describe('status Penanganan Barang', () => {
  it('status barang rusak mengikuti hasil periksa, dan yang belum dipilih tetap menunggu', () => {
    expect(['', undefined, 'Belum diperiksa', 'Bisa diperbaiki', 'Tidak bisa diperbaiki', 'Sudah beres'].map(k => jalan({}, `rusakStatus(${JSON.stringify(k)})`).hasil))
      .toEqual(['Menunggu Pemeriksaan', 'Menunggu Pemeriksaan', 'Menunggu Pemeriksaan', 'Dikirim untuk Service', 'Dinyatakan Rusak', 'Selesai']);
    expect(html).not.toContain('"Bisa diperbaiki"?"Dikirim untuk Service":"Dinyatakan Rusak"');
  });
  it('catatan supplier selesai setelah semua unit kembali', () => {
    const st = n => jalan({ notes: [{ id: 'a', jenis: S_, jumlah: 3, status: 'Baru', ...n }] }, 'supplierStatus(S.notes[0])').S.notes[0].status;
    expect([st({ jumlahKembali: 0 }), st({ jumlahKembali: 1 }), st({ jumlahKembali: 3 })]).toEqual(['Baru', 'Diproses', 'Selesai']);
  });
  it('penampungan gudang mengikuti nasib unitnya', () => {
    const st = (g, lain = []) => jalan({ notes: [{ id: 'g', jenis: G_, jumlah: 3, status: 'Baru', ...g }, ...lain] }, "gudangStatus('g')").S.notes[0].status;
    expect(st({ jumlahDiserahkan: 2 })).toBe('Diproses');
    expect(st({ jumlahDikembalikanLayakJual: 3 })).toBe('Selesai');
    expect(st({ jumlahDiserahkan: 0, status: 'Diproses' })).toBe('Baru');
    expect(st({ jumlahDiserahkan: 3 }, [{ id: 's', jenis: S_, sourceGudangId: 'g', jumlah: 3, status: 'Selesai' }])).toBe('Selesai');
  });
  it('retur yang tidak kembali bisa ditutup, dijelaskan dulu, dan bisa dibuka lagi', () => {
    const notes = [{ id: 's', jenis: S_, nama: 'A', jumlah: 2, status: 'Baru', sourceGudangId: 'g' }, { id: 'g', jenis: G_, jumlah: 2, jumlahDiserahkan: 2, status: 'Diproses' }];
    const a = jalan({ notes }, "noteTutup('s')");
    expect(a.tanya).toContain('2 unit belum kembali');
    expect(a.S.notes.map(n => n.status)).toEqual(['Selesai', 'Selesai']);
    expect(jalan({ notes }, "noteBuka('s')").S.notes.map(n => n.status)).toEqual(['Diproses', 'Diproses']);
  });
  it('hanya menutup catatan yang habis di pasangan seimbang, dan membukanya lagi bila pasangan dihapus', () => {
    const n = (i, jumlah) => ({ id: 'n' + i, jenis: 'Selisih barang', nama: 'B' + i, jumlah, status: 'Diproses', sourceSOId: 'x', sourceLineIndex: i });
    const baris = (i, sel, jumlah = 1) => ({ key: 'so:x:' + i, nama: 'B' + i, sel, jumlah });
    const S = { notes: [n(0, -1), n(1, 1), n(2, 2), n(3, -1)], pairs: [{ id: 'p', no: 'PS-001', rows: [baris(0, -1), baris(1, 1)] }, { id: 'q', no: 'PS-002', rows: [baris(2, 2), baris(3, -1)] }] };
    const sel = { 'so:x:0': -1, 'so:x:1': 1, 'so:x:2': 2, 'so:x:3': -1 };
    S.pairs[1].rows[1].jumlah = 1; S.pairs[1].rows[0].jumlah = 2;
    const a = jalan(S, 'selTerpasangTutup()', { sel });
    expect(a.S.notes.map(x => x.status)).toEqual(['Selesai', 'Selesai', 'Diproses', 'Diproses']);
    expect(a.S.notes[0].hasil).toBe('Dipasangkan PS-001 dengan B1');
    expect(jalan(a.S, "selLepasPasangan('p')").S.notes.map(x => x.status)).toEqual(['Diproses', 'Diproses', 'Diproses', 'Diproses']);
  });
  it('saringan kosong di supplier yang terbuka tidak memanggil dirinya sendiri', () => {
    const f = html.slice(html.indexOf('function noteReturnSupplierView('), html.indexOf('function noteRows()'));
    expect(f.match(/noteReturnSupplierView\(/g)).toHaveLength(1);
  });
  it('jumlah selisih dari SO tidak bisa diubah dari formulir', () => {
    expect(html).toContain('x.sourceSOId&&pm?x.jumlah:');
  });
});

describe('daftar Penanganan Barang yang ringkas', () => {
  const notes = () => [{ id: 'a', jenis: 'Selisih barang', nama: 'A', jumlah: 2, status: 'Baru' }, { id: 'b', jenis: 'Selisih barang', nama: 'B', jumlah: -3, status: 'Diproses' }, { id: 'c', jenis: 'Barang rusak', nama: 'C', jumlah: 9, status: 'Selesai' }];
  it('menutup hanya catatan yang dicentang dan masih terbuka', () => {
    const a = jalan({ notes: notes() }, "ui.ntCek=new Set(['a','c']);noteTutupBanyak()");
    expect(a.S.notes.map(n => n.status)).toEqual(['Selesai', 'Diproses', 'Selesai']);
    expect(a.S.notes[2].tutupManual).toBeUndefined();
    expect(a.tanya).toContain('1 catatan');
  });
  it('angka plus dan minus tidak tercampur dengan unit rusak', () => {
    expect({ ...jalan({ notes: notes() }, 'noteRingkas(S.notes)').hasil }).toEqual({ plus: 2, minus: 3 });
  });
  it('memisahkan yang belum selesai, selesai, dan semua', () => {
    const n = k => jalan({ notes: notes() }, `ui.nfb='${k}';S.notes.filter(noteBagian).length`).hasil;
    expect([n('belum'), n('selesai'), n('')]).toEqual([2, 1, 3]);
  });
  it('tetap menyediakan semua aksi baris', () => {
    const f = html.slice(html.indexOf('function noteRows()'), html.indexOf('function noteOpen('));
    ['riwayat(', 'arcBuka(', 'notePhotos(', 'noteDel(', 'noteRestoreDamaged(', 'noteBox(', 'noteReturn(', 'selUsul('].forEach(k => expect(f).toContain(k));
  });
});

describe('Penanganan Barang saling terhubung', () => {
  const rusak = { id: 'r', jenis: 'Barang rusak', nama: 'A', itemId: 'i', jumlah: 3, status: 'Dikirim untuk Service', penangananRinci: [{ tindakan: 'Service', jumlah: 3 }] };
  const kirim = (id, jumlah, n = {}) => ({ id, jenis: S_, sourceRusakId: 'r', jumlah, metodeItem: 'Retur', status: 'Baru', tanggal: '2020-01-01', ...n });
  it('barang rusak mengikuti kirimannya dan kembali ke status semula bila kiriman dihapus', () => {
    const st = (...L) => jalan({ notes: [{ ...rusak }, ...L] }, "rusakKirimStatus('r')").S.notes[0].status;
    expect(st(kirim('a', 2))).toBe('Diproses');
    expect(st(kirim('a', 2, { metodeItem: 'Service' }))).toBe('Dikirim untuk Service');
    expect(st(kirim('a', 2, { status: 'Selesai' }), kirim('b', 1))).toBe('Diproses');
    expect(st(kirim('a', 2, { status: 'Selesai' }), kirim('b', 1, { jumlahKembali: 1 }))).toBe('Selesai');
    const a = jalan({ notes: [{ ...rusak }, kirim('a', 2)] }, "rusakKirimStatus('r');S.notes[1].del='x';rusakKirimStatus('r')");
    expect(a.S.notes[0].status).toBe('Dikirim untuk Service');
  });
  it('sisa kirim dihitung dari semua kiriman yang masih ada', () => {
    const sisa = (...L) => jalan({ notes: [{ ...rusak }, ...L] }, 'noteSisaKirim(S.notes[0])').hasil;
    expect([sisa(), sisa(kirim('a', 2)), sisa(kirim('a', 2), kirim('b', 1)), sisa(kirim('a', 2, { del: 'x' }))]).toEqual([3, 1, 0, 3]);
  });
  it('formulir kirim terisi dari catatan asal, atau menjelaskan bila belum ada supplier', () => {
    const buka = it => { const pesan = []; let awal; jalan({ notes: [{ ...rusak }, kirim('a', 1)], items: [it] }, "noteKirim('r')", { noteBox: (_, a) => { awal = a; }, alert: t => pesan.push(t) }); return { pesan, baris: awal?.nd.serviceRows[0] }; };
    expect(buka({ id: 'i', supplierId: 's' }).baris).toMatchObject({ itemId: 'i', qty: 2, metode: 'Service', sourceRusakId: 'r' });
    expect(buka({ id: 'i' })).toMatchObject({ pesan: [expect.stringContaining('belum punya supplier')], baris: undefined });
  });
  it('daftar Perlu dikerjakan memisahkan pekerjaan dan melewati yang selesai', () => {
    const notes = [{ ...rusak }, { ...rusak, id: 'p', status: 'Menunggu Pemeriksaan' }, { id: 'g', jenis: G_, jumlah: 1, status: 'Baru' }, kirim('a', 1, { sourceRusakId: 'z' }), kirim('b', 1, { status: 'Selesai' }), { id: 's', jenis: 'Selisih barang', jumlah: 1, status: 'Baru' }];
    const a = jalan({ notes }, 'PERLU.map(p=>p[0]+perluIsi(p[0]).map(x=>x.id).join("")).join(" ")').hasil;
    expect(a).toBe('tutup selisihs periksap kirimr perbaiki gudangg lamaa pindah');
  });
  it('kode rak yang dikenal disamakan, rak belum terdaftar tetap diterima', () => {
    const k = v => jalan({}, `lokKode(${JSON.stringify(v)})`, { live: () => [{ kode: 'R-01', nama: 'Rak 1' }] }).hasil;
    expect([k('r-01'), k('rak 1'), k('Rak baru')]).toEqual(['R-01', 'R-01', 'Rak baru']);
  });
});
