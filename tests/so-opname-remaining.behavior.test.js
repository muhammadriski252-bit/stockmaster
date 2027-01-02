import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { JSDOM } from 'jsdom';

const html = readFileSync('index.html', 'utf8');
const inline = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]).join('\n');
const scanner = readFileSync('scanner.js', 'utf8');
const location = readFileSync('lokasi-rak.js', 'utf8');
const advanced = readFileSync('advanced-features.js', 'utf8');
const so100 = readFileSync('so-opname-100.js', 'utf8');
const worker = readFileSync('sw.js', 'utf8');

function extract(source, name) {
  const m = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\(').exec(source);
  if (!m) throw new Error('Function ' + name + ' tidak ditemukan');
  const start = source.indexOf('{', m.index);
  let depth = 0, quote = '', escaped = false, line = false, block = false;
  for (let i = start; i < source.length; i++) {
    const c = source[i], next = source[i + 1];
    if (line) { if (c === '\n') line = false; continue; }
    if (block) { if (c === '*' && next === '/') { block = false; i++; } continue; }
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === '/' && next === '/') { line = true; i++; continue; }
    if (c === '/' && next === '*') { block = true; i++; continue; }
    if (c === "'" || c === '"' || c === '\`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return source.slice(m.index, i + 1);
  }
  throw new Error('Batas fungsi ' + name + ' tidak ditemukan');
}
function run(source, name, bindings = {}, args = []) {
  const sandbox = { ...bindings, __args: args };
  new Script(extract(source, name) + '\nglobalThis.__result = ' + name + '(...globalThis.__args);').runInNewContext(sandbox);
  return { sandbox, result: sandbox.__result };
}
/* newSO memakai soTambah untuk menulis sesi; keduanya dijalankan dengan kode aslinya. */
const runNewSO = bindings => run(inline, 'newSO', { ...bindings, soTambah: (...a) => { const box = { ...bindings, __args: a }; new Script(extract(inline, 'soTambah') + '\nglobalThis.__r = soTambah(...globalThis.__args);').runInNewContext(box); return box.__r; } });
const norm = x => String(x || '').trim().toLowerCase();
const esc = x => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const table = (h, rows) => '<table><thead>' + h.join('|') + '</thead><tbody>' + rows + '</tbody></table>';

describe('Stock Opname — 52 kriteria yang sebelumnya hanya diuji statis', () => {
  it('01 — membuat sesi SO dari Snapshot dan mempertahankan saldo serta identitas barang', () => {
    const S = { snaps: [{ id: 'sn1', nomor: 'SNP-001', at: '2026-12-01', lines: [] }], sos: [] };
    const p = { sn: 'sn1', j: 'semua', md: 'semua', set: new Set(), allSup: true };
    const { sandbox } = runNewSO({ S, nomorSO: () => 'SO-001', soKelompok: ls => [{ nama: p.j === 'sup' ? 'Supplier A' : null, ls }], ui: {}, pk: () => p, soLines: () => [
      { kode: 'K-1', nama: 'Kulkas', stok: -2, itemId: 'i1', sku: 'K-1' },
      { kode: 'S-1', nama: 'Speaker', stok: 0, itemId: 'i2', sku: 'S-1' }
    ], snapSupplier: l => l.itemId, brandForSnap: () => 'Merek A', uid: () => 'so1',
    save: () => {}, render: () => {} }, []);
    expect(S.sos).toHaveLength(1);
    expect(S.sos[0].snap).toBe('SNP-001');
    expect(S.sos[0].lines.map(x => x.sys)).toEqual([-2, 0]);
    expect(S.sos[0].lines[0].itemId).toBe('i1');
    expect(sandbox.ui.so).toBe(0);
  });

  it('02 — cakupan supplier sesi SO memakai supplier yang dipilih', () => {
    const S = { snaps: [{ id: 'sn1', nomor: 'SNP-001', lines: [] }], sos: [] };
    const p = { sn: 'sn1', j: 'sup', md: 'semua', set: new Set(['Supplier A']), allSup: false };
    runNewSO({ S, nomorSO: () => 'SO-001', soKelompok: ls => [{ nama: p.j === 'sup' ? 'Supplier A' : null, ls }], ui: {}, pk: () => p, soLines: () => [
      { kode: 'A', nama: 'Barang A', stok: 4, itemId: 'a', sku: 'A' }
    ], snapSupplier: () => 'Supplier A', brandForSnap: () => '', uid: () => 'so2',
    save: () => {}, render: () => {} });
    expect(S.sos[0].scope.mode).toBe('sup');
    expect(S.sos[0].scope.suppliers).toEqual(['Supplier A']);
    expect(S.sos[0].sup).toContain('Supplier A');
  });

  it('03 — filter supplier SO hanya mengembalikan barang supplier terpilih', () => {
    const so = { id: 's1', lines: [
      { nama: 'Kulkas A', supplier: 'A', itemId: 'a' },
      { nama: 'Speaker B', supplier: 'B', itemId: 'b' }
    ] };
    const { result } = run(inline, 'soPage', { ui: { sid: 's1', ssup: 'A', sp: 0 }, S: { cats: [] },
      itemForSnap: l => l, itemBarcodes: () => [], supOf: (s,l) => l.supplier, phys: () => 1, SOP: 50 }, [so]);
    expect(result.total).toBe(1);
    expect(JSON.stringify(result.rows)).toContain('Kulkas A');
  });

  it('04 — filter kategori SO hanya mengembalikan kategori terpilih', () => {
    const so = { id: 's1', lines: [
      { nama: 'Kulkas', kategoriId: 'c1' }, { nama: 'Speaker', kategoriId: 'c2' }
    ] };
    const { result } = run(inline, 'soPage', { ui: { sid: 's1', skat: 'Audio', sp: 0 }, S: { cats: [{ id: 'c1', nama: 'Elektronik' }, { id: 'c2', nama: 'Audio' }] },
      itemForSnap: l => l, itemBarcodes: () => [], supOf: () => 'A', phys: () => 1, SOP: 50 }, [so]);
    expect(result.total).toBe(1);
    expect(JSON.stringify(result.rows)).toContain('Speaker');
  });

  it('05 — pencarian SO menemukan nama, SKU, kode, barcode utama, dan alias', () => {
    const so = { id: 's1', lines: [
      { nama: 'Kulkas Alpha', sku: 'SKU-A', kode: 'KODE-A', itemId: 'a' },
      { nama: 'Speaker Beta', sku: 'SKU-B', itemId: 'b' }
    ] };
    const item = { id: 'a', nama: 'Kulkas Alpha', sku: 'SKU-A', barcode: 'BAR-A', aliases: ['ALIAS-A'] };
    for (const term of ['kulkas', 'sku-a', 'kode-a', 'bar-a', 'alias-a']) {
      const { result } = run(inline, 'soPage', { ui: { sid: 's1', sq: term }, S: { cats: [] },
        itemForSnap: l => l.itemId === 'a' ? item : l, itemBarcodes: it => [it.barcode, ...(it.aliases || [])],
        supOf: () => 'A', phys: () => 1, SOP: 50 }, [so]);
      expect(result.total, term).toBe(1);
    }
  });

  it('06 — Snapshot menerima barang dengan saldo nol', () => {
    const SD = { lines: [] }, alerts = [];
    const fields = { sm_k: { value: 'SKU-0', focus() {} }, sm_q: { value: '0', focus() {} } };
    run(inline, 'snTambah', { SD, S: {}, $: id => fields[id], live: () => [{ id: 'i0', sku: 'SKU-0', nama: 'Nol' }],
      skey: norm, itemBarcodes: () => [], pnum: v => ({ v: Number(v) }), toast: m => alerts.push(m),
      render: () => {}, supName: () => '' });
    expect(SD.lines[0].stok).toBe(0);
    expect(alerts).toHaveLength(0);
  });

  it('07 — Snapshot mempertahankan saldo negatif', () => {
    const SD = { lines: [] }, fields = { sm_k: { value: 'SKU-M', focus() {} }, sm_q: { value: '-3', focus() {} } };
    run(inline, 'snTambah', { SD, S: {}, $: id => fields[id], live: () => [{ id: 'im', sku: 'SKU-M', nama: 'Minus' }],
      skey: norm, itemBarcodes: () => [], pnum: v => ({ v: Number(v) }), toast: () => {},
      render: () => {}, supName: () => '' });
    expect(SD.lines[0].stok).toBe(-3);
  });

  it('08 — SKU ganda ditolak saat input Snapshot manual', () => {
    const alerts = [], fields = { sm_k: { value: 'DUP' }, sm_q: { value: '2' } };
    run(inline, 'snTambah', { SD: { lines: [] }, S: {}, $: id => fields[id],
      live: () => [{ id: 'a', sku: 'DUP' }, { id: 'b', sku: 'dup' }], skey: norm, itemBarcodes: () => [],
      pnum: v => ({ v: Number(v) }), toast: m => alerts.push(m), render: () => {} });
    expect(alerts[0]).toContain('SKU ini dimiliki lebih dari satu barang');
  });

  it('09 — barcode ganda ditolak saat input Snapshot manual', () => {
    const alerts = [], fields = { sm_k: { value: 'BAR-DUP' }, sm_q: { value: '2' } };
    run(inline, 'snTambah', { SD: { lines: [] }, S: {}, $: id => fields[id],
      live: () => [{ id: 'a', sku: 'A', barcodes: ['BAR-DUP'] }, { id: 'b', sku: 'B', barcode: 'bar-dup' }],
      skey: norm, itemBarcodes: x => [x.barcode, ...(x.barcodes || [])].filter(Boolean),
      pnum: v => ({ v: Number(v) }), toast: m => alerts.push(m), render: () => {} });
    expect(alerts[0]).toContain('Barcode ini digunakan lebih dari satu barang');
  });

  it('10 — nol otomatis menyimpan penanda yang dapat ditampilkan sebagai label khusus', () => {
    const line = { nama: 'Belum dihitung', rounds: [], final: null };
    const so = { id: 's1', lines: [line] }, alerts = [];
    let confirm;
    run(inline, 'autoZero', { S: { sos: [so] }, aktif: s => s.lines, phys: () => null,
      ask: (_m, cb) => { confirm = cb; }, audit: () => {}, save: () => {}, render: () => {}, alert: m => alerts.push(m) }, [0]);
    confirm();
    expect(line.auto).toBe(true);
    const report = run(inline, 'lpData', { LP: { j: 'so', from: '', to: '', sup: '', brand: '' },
      S: { sos: [so], items: [], notes: [] }, doneList: () => [so], day: () => '2026-12-01',
      ended: () => '2026-12-01', supOf: () => 'A', lpIn: () => true, phys: () => 0, eff: () => null, takAda: () => false,
      stat: () => ['Sesuai', 'ok'], lpBrand: () => 'Brand A', soApprovalStage: () => 'Disahkan Final', keputusanAdminTerakhir: () => null, rekonsiliasiStatus: () => '-' });
    expect(report.result.r[0][10]).toContain('nol otomatis');
  });

  it('11 — ringkasan progres mengelompokkan supplier dan kategori secara terpisah', () => {
    const so = { id: 's1', lines: [
      { nama: 'A', supplier: 'Supplier A', sys: 1, final: 0, rounds: [{ v: 1 }], item: { kategoriId: 'c1' } },
      { nama: 'B', supplier: 'Supplier B', sys: 1, final: 0, rounds: [{ v: 2 }], item: { kategoriId: 'c2' } }
    ] };
    const { result } = run(so100, 'so100Panel', { S: { cats: [{ id: 'c1', nama: 'Elektronik' }, { id: 'c2', nama: 'Audio' }] },
      aktif: s => s.lines, itemForSnap: l => l.item, itemBarcodes: () => [], supOf: (s,l) => l.supplier,
      phys: l => l.rounds[l.final]?.v, rnd: Math.round, stat: () => ['Selisih'], ui: {}, shouldLoc: () => '',
      table, esc }, [0, so]);
    expect(result).toContain('Supplier A');
    expect(result).toContain('Supplier B');
    expect(result).toContain('Elektronik');
    expect(result).toContain('Audio');
  });

  it('12 — hasil final yang dibatalkan tetap tidak sah', () => {
    const line = { nama: 'Recount', rounds: [{ v: 3 }, { v: 4, void: true }], final: 1, recount: false };
    const so = { id: 's1', lines: [line] };
    const { result } = run(inline, 'soEligibility', { aktif: s => s.lines, S: { sos: [so], items: [], locs: [] }, phys: () => null }, [so]);
    expect(result.blocking.some(x => x.includes('hasil final yang dipilih tidak valid'))).toBe(true);
  });

  it('13 — pemeriksaan kelayakan mengizinkan barang yang belum diperiksa tetap kosong', () => {
    const so = { id: 's1', lines: [{ nama: 'Belum final', rounds: [], final: null, recount: false }] };
    const { result } = run(inline, 'soEligibility', { aktif: s => s.lines, S: { sos: [so], items: [], locs: [] }, phys: () => null }, [so]);
    expect(result.blocking.join(' ')).not.toContain('hasil final');
    expect(result.warnings.join(' ')).toContain('belum diperiksa; tetap kosong');
  });

  it('14 — jumlah fisik negatif atau bukan angka diblokir', () => {
    const so = { id: 's1', lines: [{ nama: 'Invalid', rounds: [{ v: -2 }], final: 0 }] };
    const { result } = run(inline, 'soEligibility', { aktif: s => s.lines, S: { sos: [so], items: [], locs: [] }, phys: l => l.rounds[l.final].v }, [so]);
    expect(result.blocking.join(' ')).toContain('jumlah fisik final tidak valid');
  });

  it('15 — putaran final yang dibatalkan tidak dianggap hasil sah', () => {
    const so = { id: 's1', lines: [{ nama: 'Void', rounds: [{ v: 2, void: true }], final: 0 }] };
    const { result } = run(inline, 'soEligibility', { aktif: s => s.lines, S: { sos: [so], items: [], locs: [] }, phys: () => null }, [so]);
    expect(result.blocking.join(' ')).toContain('hasil final yang dipilih tidak valid');
  });

  it('16 — nomor seri dibandingkan dengan sesi SO lain', () => {
    const old = { id: 'old', no: 'SO-LAMA', lines: [{ serialNumbers: ['IMEI-1'] }] };
    const so = { id: 'new', lines: [{ nama: 'HP', rounds: [{ v: 1 }], final: 0, serialNumbers: ['imei-1'] }] };
    const { result } = run(inline, 'soEligibility', { aktif: s => s.lines, S: { sos: [old, so], items: [] }, phys: l => l.rounds[l.final].v }, [so]);
    expect(result.warnings.join(' ')).toContain('juga tercatat pada sesi lain');
  });

  it('17 — barang bernilai tinggi wajib memiliki checklist pemeriksaan', () => {
    const so = { id: 's1', lines: [{ nama: 'HP', itemId: 'hp', rounds: [{ v: 1 }], final: 0 }] };
    const { result } = run(inline, 'soEligibility', { aktif: s => s.lines, S: { sos: [so], items: [{ id: 'hp', highValue: true }] }, phys: l => l.rounds[l.final].v }, [so]);
    expect(result.blocking.join(' ')).toContain('checklist barang bernilai tinggi belum diselesaikan');
  });

  it('18 — nomor seri yang disimpan melalui bukti SO dinormalisasi dan dideduplikasi', () => {
    const line = { rounds: [], final: 0, note: '', recount: false, temu: '' }, so = { done: false, lines: [line] };
    const fields = { pal: { hidden: false }, bk_note: { value: '' }, bk_rc: { checked: false }, bk_loc: { value: '' },
      bk_serials: { value: 'IMEI-A\n IMEI-A \nIMEI-B' }, bk_acc: { value: '' }, bk_acc_note: { value: '' } };
    run(inline, 'saveBukti', { S: { sos: [so] }, $: id => fields[id], pal: () => {}, locName: () => '',
      soKey: () => 's1:0', audit: () => {}, save: () => {}, render: () => {} }, [0, 0]);
    expect(line.serialNumbers).toEqual(['IMEI-A', 'IMEI-B']);
  });

  it('19 — status aksesori tersimpan sebagai bagian dari bukti barang', () => {
    const line = { rounds: [], final: 0, note: '', recount: false, temu: '' }, so = { done: false, lines: [line] };
    const fields = { pal: { hidden: false }, bk_note: { value: '' }, bk_rc: { checked: false }, bk_loc: { value: '' },
      bk_serials: { value: '' }, bk_acc: { value: 'Tidak lengkap' }, bk_acc_note: { value: 'Adaptor tidak ada' } };
    run(inline, 'saveBukti', { S: { sos: [so] }, $: id => fields[id], pal: () => {}, locName: () => '',
      soKey: () => 's1:0', audit: () => {}, save: () => {}, render: () => {} }, [0, 0]);
    expect(line.accessoryCheck.status).toBe('Tidak lengkap');
    expect(line.accessoryCheck.notes).toBe('Adaptor tidak ada');
  });

  it('20 — panel Admin merangkum progres, persetujuan, tindak lanjut, dan rekonsiliasi', () => {
    const so = { id: 's1', no: 'SO-1', lines: [{ nama: 'A', rounds: [{ v: 1 }], final: 0 }] };
    const { result } = run(inline, 'soAdminControlPanel', { AU: { role: 'admin' }, doneList: () => [so],
      ended: () => '2026-12-01', soReportCheck: () => ({ counts: { perluTindakLanjut: 1, belumDiputuskan: 2, rekonsiliasiBelumSelesai: 3 }, blocking: [] }),
      soApprovalStage: () => 'Menunggu Pemeriksaan', soIsLocked: () => false, aktif: s => s.lines,
      phys: l => l.rounds[l.final].v, table, esc, tglF: () => '01/12/2026' });
    expect(result).toContain('Pusat Kontrol Admin');
    expect(result).toContain('Menunggu pemeriksaan');
    expect(result).toContain('Rekonsiliasi tertunda');
  });

  it('21 — peringatan tindak lanjut tidak otomatis menjadi pemblokir finalisasi', () => {
    const so = { id: 's1', lines: [{ nama: 'A', rounds: [{ v: 2 }], final: 0, sys: 1 }] };
    const { result } = run(inline, 'soEligibility', { aktif: s => s.lines, S: { sos: [so], items: [] }, phys: l => l.rounds[l.final].v }, [so]);
    expect(result.blocking).toEqual([]);
    expect(result.counts.selisih).toBe(1);
  });

  it('22 — koreksi arsip memerlukan alasan dan menyimpan putaran revisi', () => {
    const line = { nama: 'Barang', rounds: [{ v: 2 }], final: 0, sys: 2 }, so = { id: 's1', done: true, lines: [line] };
    const alerts = [], fields = { pal: { hidden: false }, kr_nf: { checked: false }, kr_v: { value: '3' }, kr_why: { value: 'Hitung ulang terverifikasi' } };
    run(inline, 'saveRev', { S: { sos: [so] }, AU: { role: 'admin', email: 'admin@test' }, $: id => fields[id],
      soIsLocked: () => false, eff: l => l.rounds[l.final], phys: l => l.rounds[l.final]?.v, fisikTxt: l => String(l.rounds[l.final]?.v),
      audit: () => {}, soKey: () => 's1:0', syncSODiffNotes: () => 0, pal: () => {}, save: () => {}, render: () => {}, toast: () => {}, alert: m => alerts.push(m) }, [0, 0]);
    expect(line.rounds).toHaveLength(2);
    expect(line.rounds[1].v).toBe(3);
    expect(line.revisi[0].alasan).toBe('Hitung ulang terverifikasi');
  });
});
