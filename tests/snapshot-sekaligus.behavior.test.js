import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const ambil = n => new RegExp(`/\\* ${n}:mulai \\*/([\\s\\S]*?)/\\* ${n}:selesai \\*/`).exec(html)[1];
const potong = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
const kode = [potong('const FLD=', 'const TIT='), 'const TIT={katalog:"Impor katalog",snapshot:"Impor Snapshot"};let W=null;', potong('function ovr(hd)', 'const arw='), potong('function pnum(', '/* ---- baca file'),
  potong('function autoMap()', 'function setMap('), potong('function analyze()', 'function doConfirm('), potong('function wizTulis(', 'function doCommit('), ambil('so-supplier'), ambil('snapshot-sekaligus')].join('\n');
const H = ['SKU', 'Nama Produk', 'Qty', 'Supplier', 'Merek', 'Harga Beli'];
const berkas = (name, R, h = H) => ({ name, d: { H: h, R, rn: R.map((_, i) => i + 2), N: null, info: 'CSV' } });
const brg = (sku, sup, merek = '') => ({ id: 'i' + sku, sku, nama: 'Barang ' + sku, supplierId: sup, merek, hargaBeli: 100 });
function app({ sos = [], snaps = [], gagal } = {}) {
  let id = 0; const log = { ask: [], alert: [], save: [] };
  const S = { items: [brg('A1', 's0'), brg('A2', 's0'), brg('B1', 's1'), brg('C1', '')], suppliers: [{ id: 's0', nama: 'PT DYNASTI INDOMEGAH' }, { id: 's1', nama: 'PT ICONIC ELECTRONIC' }], cats: [], snaps, sos, notes: [], pairs: [], audit: [], hist: [], imports: [], meta: {} };
  const ctx = { S0: S, ui: {}, log, setTimeout: f => f(), live: k => ctx.get()[k].filter(x => !x.del), pendamping: () => false, skey: s => String(s ?? '').trim().toLowerCase(), nrm: s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, ''),
    rp: String, qty: String, esc: String, tg: (c, t) => t, priceTags: () => '', itemBarcodes: () => [], uid: () => 'u' + ++id, alert: a => log.alert.push(a), ask: (m, f) => { log.ask.push(m); f(); }, toast() {}, render() {}, pk: () => ({}), soLines: () => [], go() {},
    rsPernah: () => [], readSheet: async f => { if (!f.d) throw new Error('rusak'); return f.d; }, save: t => log.save.push(t), audit: () => { if (gagal) throw new Error('penuh'); }, get: () => S };
  const api = new Script(`(()=>{let S=S0;get=()=>S;const supName=id=>(S.suppliers.find(s=>s.id===id)||{}).nama||"-",itemForSnap=l=>S.items.find(i=>i.id===l.itemId)||{},brandForSnap=l=>l.merek||"",snapSupplier=l=>{const n=String(l.supplier||"").trim();return n==="-"?"":n};${kode};return{sksBaca,sksHitung,sksSimpan,sksSiap,sksHTML}})()`).runInNewContext(ctx);
  return { ...api, ui: ctx.ui, log, S: () => ctx.get() };
}
const DYN = 'PT DYNASTI INDOMEGAH', ICO = 'PT ICONIC ELECTRONIC';

describe('Snapshot dan SO sekaligus dari banyak file', () => {
  it('dipisah per supplier, satu kali simpan: tiap file jadi Snapshot, tiap supplier jadi satu SO, tak ada barang tertinggal', async () => {
    const a = app();
    await a.sksBaca([berkas('DYN.xlsx', [['A1', 'x', '3', DYN, 'M', ''], ['A2', 'x', '0', DYN, '', '']]), berkas('CAMPUR.xlsx', [['B1', 'x', '-2', ICO, '', ''], ['C1', 'x', '5', '', '', '']])]);
    a.ui.sks.cara = 'sup';
    expect(a.S().snaps).toHaveLength(0);
    expect(a.sksHTML()).toContain('SO-PT-DYNASTI-INDOMEGAH-001');
    a.sksSimpan();
    const S = a.S();
    expect(S.snaps.map(s => [s.nomor, s.file, s.lines.length])).toEqual([['SNP-001', 'DYN.xlsx', 2], ['SNP-002', 'CAMPUR.xlsx', 2]]);
    expect(S.sos.map(s => [s.no, s.snap, Array.from(s.lines, l => l.sku + ':' + l.sys).join()])).toEqual([['SO-PT-DYNASTI-INDOMEGAH-001', 'SNP-001', 'A1:3,A2:0'], ['SO-PT-ICONIC-ELECTRONIC-001', 'SNP-002', 'B1:-2'], ['SO-001', 'SNP-002', 'C1:5']]);
    expect(S.imports).toHaveLength(2);
    expect(a.log.save).toEqual(['snapshot_dan_so']);
  });
  it('bawaan: satu file satu SO. Beberapa supplier memakai kode merek, nomor pratinjau sama dengan hasil', async () => {
    const a = app();
    await a.sksBaca([berkas('DYN.xlsx', [['A1', 'x', '3', DYN, '', '']]), berkas('ALIISTO 01-01-2027.xlsx', [['A2', 'x', '1', DYN, '', ''], ['B1', 'x', '-2', ICO, '', ''], ['C1', 'x', '5', '', '', '']])]);
    expect(Array.from(a.sksSiap().so, g => g.no)).toEqual(['SO-PT-DYNASTI-INDOMEGAH-001', 'SO-ALIISTO-001']);
    a.ui.sks.files[1].merek = 'Aliisto Baru'; a.ui.sks.lepas.add('1|');
    const lihat = Array.from(a.sksSiap().so, g => g.no); expect(a.sksHTML()).toContain('SO-ALIISTO-BARU-001'); a.sksSimpan();
    expect(a.S().sos.map(s => s.no)).toEqual(lihat);
    expect(a.S().sos.map(s => [s.snap, Array.from(s.lines, l => l.sku).join()])).toEqual([['SNP-001', 'A1'], ['SNP-002', 'A2,B1']]);
    expect(a.S().sos[1].sup).toBe(`Merek: Aliisto Baru · Supplier: ${DYN}, ${ICO}`);
    expect(a.S().snaps[1].lines).toHaveLength(3);
  });
  it('hanya stok tidak nol: Snapshot tetap utuh, SO tanpa barang nol', async () => {
    const a = app();
    await a.sksBaca([berkas('D', [['A1', 'x', '3', DYN, '', ''], ['A2', 'x', '0', DYN, '', '']])]);
    a.ui.sks.md = 'ada'; a.sksSimpan();
    expect(a.S().snaps[0].lines).toHaveLength(2);
    expect(a.S().sos[0].lines).toHaveLength(1);
    expect(a.S().sos[0].mode).toBe('ada');
  });
  it('barang yang masih dihitung di sesi berjalan tidak dicentang otomatis', async () => {
    const jalan = { id: 'z', no: 'SO-004', done: false, lines: [{ itemId: 'iA1' }] };
    const a = app({ sos: [jalan, { ...jalan, id: 'y', no: 'SO-003', done: true, lines: [{ itemId: 'iB1' }] }] });
    await a.sksBaca([berkas('D', [['A1', 'x', '3', DYN, '', ''], ['B1', 'x', '1', ICO, '', '']])]);
    expect(a.sksSiap().so.map(g => g.no)).toEqual(['SO-PT-ICONIC-ELECTRONIC-001']);
    expect(a.sksHTML()).toContain('SO-004');
    a.sksSimpan();
    expect(a.S().sos).toHaveLength(3);
  });
  it('file rusak atau kolom tak dikenal tidak menahan file lain; file kembar tidak dicentang', async () => {
    const a = app(), r = [['A1', 'x', '3', DYN, '', '']];
    await a.sksBaca([{ name: 'rusak' }, berkas('aneh', [['1', '2']], ['foo', 'bar']), berkas('D', r), berkas('D salinan', r)]);
    expect(Array.from(a.ui.sks.files, f => f.pakai)).toEqual([false, false, true, false]);
    a.sksSimpan();
    expect(a.S().snaps).toHaveLength(1);
  });
  it('dua file dengan supplier sama mendapat nomor berurutan, sama dengan pratinjau', async () => {
    const a = app();
    await a.sksBaca([berkas('D1', [['A1', 'x', '3', DYN, '', '']]), berkas('D2', [['A2', 'x', '3', DYN, '', '']])]);
    const lihat = a.sksSiap().so.map(g => g.no);
    a.sksSimpan();
    expect(a.S().sos.map(s => s.no)).toEqual(Array.from(lihat));
    expect(lihat.join()).toBe('SO-PT-DYNASTI-INDOMEGAH-001,SO-PT-DYNASTI-INDOMEGAH-002');
  });
  it('gagal di tengah jalan: semua dibatalkan', async () => {
    const a = app({ gagal: true });
    await a.sksBaca([berkas('D', [['A1', 'x', '3', DYN, '', '250']])]);
    a.sksSimpan();
    expect(a.S().snaps).toHaveLength(0); expect(a.S().sos).toHaveLength(0);
    expect(a.S().items[0].hargaBeli).toBe(100);
    expect(a.log.save).toEqual([]);
    expect(a.ui.sks.err).toContain('dibatalkan');
  });
  it('satu merek dari tiga file dan supplier jadi satu SO; asal snapshot dan supplier tetap tercatat', async () => {
    const a = app();
    await a.sksBaca([berkas('D', [['A1', 'TV', '3', DYN, 'Sharp', ''], ['A2', 'TV', '1', DYN, 'LG', '']]), berkas('I', [['B1', 'TV', '4', ICO, 'SHARP', '']]), berkas('T', [['C1', 'KULKAS SHARP 2P', '5', 'TOKO X', '', ''], ['A1', 'TV', '9', 'TOKO X', 'SHARP', '']])]);
    const k = a.ui.sks; k.cara = 'merek';
    a.sksSimpan(); expect(a.S().sos).toHaveLength(0); expect(a.log.alert.at(-1)).toContain('Pilih merek');
    k.brand = 'Sharp';
    expect(a.sksSiap().so[0].ls.map(l => l.sku).join()).toBe('A1,B1');
    expect(a.sksHTML()).toContain('Ikutkan 1 barang tanpa merek');
    k.tebak = true; expect(a.sksHTML()).toContain('SO-SHARP-001');
    a.sksSimpan();
    const S = a.S(), s = S.sos[0];
    expect(S.snaps).toHaveLength(3); expect(S.sos).toHaveLength(1);
    expect([s.no, s.snap, Array.from(s.lines, l => l.sku + ':' + l.sys + ':' + l.supplier).join('|')]).toEqual(['SO-SHARP-001', 'SNP-001, SNP-002, SNP-003', `A1:3:${DYN}|B1:4:${ICO}|C1:5:TOKO X`]);
  });
  it('supplier yang tidak dicentang tidak ikut SO merek', async () => {
    const a = app();
    await a.sksBaca([berkas('D', [['A1', 'TV', '3', DYN, 'SHARP', '']]), berkas('I', [['B1', 'TV', '4', ICO, 'SHARP', '']])]);
    Object.assign(a.ui.sks, { cara: 'merek', brand: 'SHARP' }); a.ui.sks.lepas.add('ms|' + ICO.toLowerCase());
    a.sksSimpan();
    expect([a.S().sos[0].snap, a.S().sos[0].lines.length, a.S().sos[0].scope.allSuppliers]).toEqual(['SNP-001', 1, false]);
  });
});
