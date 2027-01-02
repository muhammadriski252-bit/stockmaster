import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* so-supplier:mulai \*\/([\s\S]*?)\/\* so-supplier:selesai \*\//.exec(html)?.[1];
const NAMA = ['PT DYNASTI INDOMEGAH', 'PT ICONIC ELECTRONIC INDONESIA', 'PT JAYA ABADI GEMILANG', 'CV JAYA ABADI MAKASSAR', 'PT JAYA PUTRA SEMESTA', 'CV. MAS',
  'ANEKA FASHION MKS', 'ANEKA GROSIR MKS', 'ANEKA GROSIR (PAK BAIR)', 'CV .TIMUR JAYA PRATAMA', 'PT.GUNUNG MAS (KIT)', 'PT.GUNUNG MAS (BATERAI)', 'FF JAYA TEKNIK', 'CV.BORNEO ANUGRAH JAYA'];
const B = (supplier, kode) => ({ supplier, kode, nama: kode, stok: 1, itemId: kode, sku: kode });
function app({ nama = NAMA, lines = [], j = 'sup', sos = [], brand = '', kode = {} } = {}) {
  let id = 0; const log = { ask: [], audit: [], save: [], toast: [] };
  const S = { suppliers: nama.map(n => ({ id: n, nama: n, kode: kode[n] })), snaps: [{ id: 'n', nomor: 'SNP-1', at: 'x', lines }], sos, notes: [], pairs: [], audit: [], cats: [], locs: [] };
  const ui = {}, p = { sn: 'n', j, md: 'semua', brand, allSup: true, set: new Set(lines.map(l => l.supplier)) };
  const ctx = { S, ui, pk: () => p, soLines: () => lines, snapSupplier: l => l.supplier, brandForSnap: () => brand, brandSuppliers: () => [...p.set], itemForSnap: () => ({}),
    uid: () => 'u' + ++id, alert: a => log.ask.push(a), ask: (m, f) => { log.ask.push(m); log.ya = f; }, toast: t => log.toast.push(t), audit: (...a) => log.audit.push(a), save: a => log.save.push(a), render() {} };
  return { S, ui, log, p, ...new Script(`(()=>{${blok};return{newSO,kodeSO,soInfo,merekFile}})()`).runInNewContext(ctx) };
}

describe('Satu supplier satu sesi SO dengan kode sendiri', () => {
  it('memakai nama supplier lengkap dan tidak kembar', () => {
    const K = app().kodeSO(), r = NAMA.map(n => K(n).kode);
    expect(r.slice(0, 2)).toEqual(['PT-DYNASTI-INDOMEGAH', 'PT-ICONIC-ELECTRONIC-INDONESIA']);
    expect(K('CV. MAS').kode).toBe('CV-MAS');
    expect(new Set(r).size).toBe(r.length);
    r.forEach(k => expect(k).toMatch(/^[A-Z][A-Z0-9-]*[A-Z0-9]$/));
    expect(K('ANEKA GROSIR (PAK BAIR)').kode).toBe('ANEKA-GROSIR-PAK-BAIR');
    const M = app({ nama: ['PT. MAJU', 'PT MAJU', '3 RODA'] }).kodeSO();
    expect(['PT. MAJU', 'PT MAJU', '3 RODA'].map(n => M(n).kode).sort()).toEqual(['PT-MAJU', 'PT-MAJU-2', 'S-3-RODA']);
  });
  it('bila dipisah, tiga supplier menjadi tiga sesi setelah disetujui, tanpa barang hilang atau tercampur', () => {
    const lines = [B(NAMA[0], 'a'), B(NAMA[1], 'b'), B(NAMA[0], 'c'), B(NAMA[2], 'd')], a = app({ lines }); a.p.pisah = true;
    a.newSO();
    expect(a.S.sos).toHaveLength(0);
    expect(a.log.ask[0]).toContain('SO-PT-DYNASTI-INDOMEGAH-001');
    a.log.ya();
    expect(a.S.sos.map(s => s.no)).toEqual(['SO-PT-DYNASTI-INDOMEGAH-001', 'SO-PT-ICONIC-ELECTRONIC-INDONESIA-001', 'SO-PT-JAYA-ABADI-GEMILANG-001']);
    expect(a.S.sos.map(s => Array.from(s.lines, l => l.kode).join())).toEqual(['a,c', 'b', 'd']);
    expect(Array.from(a.S.sos[0].scope.suppliers)).toEqual([NAMA[0]]);
    expect(a.S.sos[0].sup).toBe('Supplier: ' + NAMA[0]);
    expect(a.log.save).toEqual(['buat_so']);
    expect(a.ui.so).toBe(null);
    expect(a.S.suppliers[0].kode).toBe(undefined);
  });
  it('beberapa supplier dalam satu snapshot menjadi satu SO merek, kodenya dari nama file', () => {
    const L = [B(NAMA[1], 'b'), B(NAMA[0], 'a'), B('', 'c')], a = app({ lines: L });
    a.S.snaps[0].file = 'ALIISTO 01-01-2027.xlsx'; a.newSO();
    expect(a.S.sos.map(s => [s.no, s.sup, s.lines.length, s.scope.brand])).toEqual([['SO-ALIISTO-001', `Merek: ALIISTO · Supplier: ${NAMA[0]}, ${NAMA[1]}, Tanpa supplier`, 3, 'ALIISTO']]);
    expect(a.ui.so).toBe(0); expect(a.log.ask).toEqual([]);
    const b = app({ lines: L.slice(0, 2) }); b.newSO(); expect(b.S.sos[0].no).toBe('SO-PT-DYNASTI-INDOMEGAH-PT-ICONIC-ELECTRONIC-INDONESIA-001');
    const c = app({ lines: NAMA.slice(0, 4).map((n, i) => B(n, 'k' + i)) }); c.newSO(); expect(c.S.sos[0].no).toMatch(/-DAN-3-SUPPLIER-001$/);
  });
  it('satu supplier langsung dibuat dan dibuka; nomornya lanjut sendiri', () => {
    const a = app({ lines: [B(NAMA[0], 'a')], sos: [{ no: 'SO-006' }, { no: 'SO-PT-DYNASTI-INDOMEGAH-004' }, { no: 'SO-PT-ICONIC-ELECTRONIC-INDONESIA-009' }] });
    a.newSO();
    expect(a.S.sos.at(-1).no).toBe('SO-PT-DYNASTI-INDOMEGAH-005');
    expect(a.ui.so).toBe(3);
  });
  it('memakai kode yang diisi Admin dan tidak menimpanya', () => {
    const a = app({ lines: [B(NAMA[0], 'a')], kode: { [NAMA[0]]: 'dyn-1' } });
    a.newSO();
    expect(a.S.sos[0].no).toBe('SO-DYN-1-001');
    expect(a.S.suppliers[0].kode).toBe('dyn-1');
  });
  it('merek digabung jadi satu SO berkode merek; bisa dipisah per supplier; semua barang tetap satu sesi bernomor urut', () => {
    const lines = [B(NAMA[0], 'a'), B(NAMA[1], 'b')], m = app({ lines, j: 'merekSup', brand: 'SHARP' });
    m.newSO();
    expect(m.S.sos.map(s => [s.no, s.sup, s.lines.length])).toEqual([['SO-SHARP-001', 'Merek: SHARP · Supplier: ' + NAMA[0] + ', ' + NAMA[1], 2]]);
    expect(Array.from(m.S.sos[0].lines, l => l.supplier)).toEqual([NAMA[0], NAMA[1]]);
    m.S.sos.length = 0; m.p.pisah = true; m.newSO(); m.log.ya();
    expect(m.S.sos.map(s => s.sup)).toEqual(['Merek: SHARP · Supplier: ' + NAMA[0], 'Merek: SHARP · Supplier: ' + NAMA[1]]);
    const s = app({ lines, j: 'semua', sos: [{ no: 'SO-006' }, { no: 'SO-PT-DYNASTI-INDOMEGAH-044' }] });
    s.newSO();
    expect(s.S.sos.slice(2).map(x => x.no)).toEqual(['SO-007']);
  });
  it('supplier kosong atau belum terdaftar tetap dapat nomor yang aman', () => {
    const a = app({ lines: [B('', 'a'), B('TOKO BARU "X"', 'b')], j: 'merekSup', brand: 'Z' }); a.p.pisah = true;
    a.newSO(); a.log.ya();
    expect(a.S.sos.map(s => s.no)).toEqual(['SO-001', 'SO-TOKO-BARU-X-001']);
  });
  it('nama merek dibaca dari nama file tanpa tanggal', () => {
    const f = app().merekFile;
    expect(['ALIISTO 01-01-2027.xlsx', 'PANASONIC 29-12.xlsx', 'PANGAN BUMI BORNEO 02-01-2027.xlsx', 'stok sharp (2).csv', '2027-01-02.xlsx', 'LEMARI 3 PINTU 2.1.27.xls'].map(f)).toEqual(['ALIISTO', 'PANASONIC', 'PANGAN BUMI BORNEO', 'sharp', '', 'LEMARI 3 PINTU']);
  });
});
