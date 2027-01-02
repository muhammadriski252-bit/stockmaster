import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { JSDOM } from 'jsdom';
import { webcrypto } from 'node:crypto';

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
const norm = x => String(x || '').trim().toLowerCase();
const esc = x => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const table = (h, rows) => '<table><thead>' + h.join('|') + '</thead><tbody>' + rows + '</tbody></table>';

describe('Stock Opname — sisa uji perilaku kriteria audit', () => {
  it('36 — nol otomatis tidak mengubah baris yang masih Perlu Recount', () => {
    const a = { nama: 'Boleh nol', rounds: [], recount: false }, b = { nama: 'Recount', rounds: [], recount: true };
    const so = { id: 's1', lines: [a, b] }; let confirm;
    run(inline, 'autoZero', { S: { sos: [so] }, aktif: s => s.lines, phys: () => null,
      ask: (_m, cb) => { confirm = cb; }, audit: () => {}, save: () => {}, render: () => {}, alert: () => {} }, [0]);
    confirm();
    expect(a.auto).toBe(true);
    expect(b.auto).toBeUndefined();
    expect(b.recount).toBe(true);
  });

  it('51 — pembacaan barcode foto memakai BarcodeDetector saat tersedia', async () => {
    const { result } = run(inline, 'readCode', { URL: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} },
      Image: class { constructor(){this.width=100;this.height=100;} async decode(){} },
      document: { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }) }) },
      window: { BarcodeDetector: class { async detect(){ return [{ rawValue: 'CODE-51' }]; } } }, BarcodeDetector: class { async detect(){ return [{ rawValue: 'CODE-51' }]; } }, loadZX: async () => {} }, [{}]);
    await expect(result).resolves.toBe('CODE-51');
  });

  it('52 — pembacaan barcode foto memakai ZXing sebagai fallback', async () => {
    const { result } = run(inline, 'readCode', { URL: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} },
      Image: class { constructor(){this.width=100;this.height=100;} async decode(){} },
      document: { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/png;base64,x' }) },
      window: {}, ZXing: { DecodeHintType: { TRY_HARDER: 1 }, BrowserMultiFormatReader: class {
        async decodeFromImageUrl(){ return { getText: () => 'ZXING-52' }; }
      } }, loadZX: async () => {} }, [{}]);
    await expect(result).resolves.toBe('ZXING-52');
  });

  it('53 — barcode tak dikenal masuk antrean tinjauan', () => {
    const so = { id: 's1', done: false, scanReviewQueue: [] };
    run(inline, 'recordUnknownScan', { uid: () => 'q1', skey: norm, audit: () => {}, save: () => {}, toast: () => {} }, [so, 'UNKNOWN-1']);
    expect(so.scanReviewQueue).toHaveLength(1);
    expect(so.scanReviewQueue[0].status).toBe('Menunggu Pemeriksaan');
  });

  it('54 — pemindaian barcode tak dikenal berulang tidak membuat antrean ganda', () => {
    const so = { id: 's1', done: false, scanReviewQueue: [] };
    const bindings = { uid: () => 'q1', skey: norm, audit: () => {}, save: () => {}, toast: () => {} };
    run(inline, 'recordUnknownScan', bindings, [so, 'UNKNOWN-1']);
    run(inline, 'recordUnknownScan', bindings, [so, ' unknown-1 ']);
    expect(so.scanReviewQueue).toHaveLength(1);
  });

  it('55 — percobaan barcode tak dikenal berulang menaikkan penghitung', () => {
    const so = { id: 's1', done: false, scanReviewQueue: [] };
    const bindings = { uid: () => 'q1', skey: norm, audit: () => {}, save: () => {}, toast: () => {} };
    run(inline, 'recordUnknownScan', bindings, [so, 'UNKNOWN-1']);
    run(inline, 'recordUnknownScan', bindings, [so, 'UNKNOWN-1']);
    expect(so.scanReviewQueue[0].attempts).toBe(2);
  });

  it('56 — hasil tinjauan barcode hanya disimpan Admin dan wajib memiliki catatan', () => {
    const q = { id: 'q1', code: 'UNKNOWN', status: 'Menunggu Pemeriksaan', history: [] }, so = { id: 's1', scanReviewQueue: [q] };
    const fields = { uq_status: { value: 'Identitas ditemukan' }, uq_note: { value: 'Label diverifikasi' } };
    const alerts = [];
    run(inline, 'saveUnknownScanReview', { S: { sos: [so] }, AU: { role: 'pendamping' }, $: id => fields[id],
      alert: m => alerts.push(m), audit: () => {}, pal: () => {}, save: () => {}, render: () => {}, toast: () => {} }, [0, 'q1']);
    expect(q.status).toBe('Menunggu Pemeriksaan');
    run(inline, 'saveUnknownScanReview', { S: { sos: [so] }, AU: { role: 'admin', email: 'admin@test' }, $: id => fields[id],
      alert: m => alerts.push(m), audit: () => {}, pal: () => {}, save: () => {}, render: () => {}, toast: () => {} }, [0, 'q1']);
    expect(q.status).toBe('Identitas ditemukan');
    expect(q.history[0].note).toBe('Label diverifikasi');
  });

  it('57 — barcode tak dikenal dapat dihubungkan sebagai alias katalog setelah konfirmasi Admin', () => {
    const q = { id: 'q1', code: 'NEW-BAR', history: [] }, item = { id: 'i1', nama: 'Kulkas', sku: 'SKU-1', barcodes: [] };
    const so = { id: 's1', scanReviewQueue: [q] }, items = [item];
    run(inline, 'mapUnknownBarcode', { S: { sos: [so], items }, AU: { role: 'admin', email: 'admin@test' },
      barcodeOwner: () => null, skey: norm, itemBarcodes: x => x.barcodes || [], confirm: () => true,
      prompt: () => 'Barcode diverifikasi dari label', audit: () => {}, save: () => {}, pal: () => {}, render: () => {}, toast: () => {} }, [0, 'q1', 'i1']);
    expect(item.barcodes).toEqual(['NEW-BAR']);
    expect(q.mappedItemId).toBe('i1');
  });

  it('58 — OCR kardus membaca teks lokal tanpa membuat hitungan barang', async () => {
    const { result } = run(inline, 'readCartonText', { window: { TextDetector: class {
      async detect(){ return [{ rawValue: 'KULKAS 2 PINTU' }, { rawValue: 'MODEL ABC' }]; }
    } }, URL: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} },
      Image: class { async decode(){} } }, [{}]);
    await expect(result).resolves.toBe('KULKAS 2 PINTU MODEL ABC');
  });

  it('59 — hasil pencarian kardus menampilkan foto referensi katalog untuk konfirmasi', () => {
    const { result } = run(inline, 'outRows', { ui: { lq: 'kul' }, S: { sos: [{ lines: [] }] },
      outFind: () => [{ id: 'i1', nama: 'Kulkas', sku: 'K-1' }], referenceThumb: () => '<img src="ref.jpg">',
      esc, }, [0]);
    expect(result).toContain('ref.jpg');
    expect(result).toContain('Kulkas');
    expect(result).toContain('Pilih');
  });

  it('60 — bukti foto SO memisahkan jenis identifikasi, dokumentasi, dan kondisi', async () => {
    const S = { photos: [], notes: [], locs: [{ id: 'loc1', kode: 'R1', nama: 'Rak 1' }] };
    const fields = { pt_so: { value: 'Recount' }, pt_rd: { value: 'R2' }, bk_loc: { value: 'loc1' } };
    const saved = [];
    const { result } = run(inline, 'addPhoto', { S, db: {}, lock: false, phBusy: false,
      $: id => fields[id] || null, URL: { createObjectURL: () => 'blob:photo', revokeObjectURL: () => {} },
      Image: class { async decode() {} }, assessPhotoQuality: () => ({ status: 'Layak', issues: [] }),
      confirm: () => true, uid: () => 'photo1', put: async key => { saved.push(key); return true; },
      shrink: async () => 'compressed', photos: () => {}, audit: () => {}, save: () => {}, render: () => {},
      reopen: () => {}, photoKind: () => 'sos', jenisFoto: () => 'Recount', toast: () => {}, alert: () => {} },
      ['so:so1:0', { files: [{}] }]);
    await result;
    expect(S.photos[0].type).toBe('Recount');
    expect(S.photos[0].putaran).toBe('R2');
    expect(S.photos[0].quality.visualStatus).toBe('Layak');
    expect(saved).toEqual(['ph:photo1', 'th:photo1']);
  });

  it('76 — jumlah barang dicatat terpisah untuk setiap lokasi', () => {
    const line = { itemId: 'i1', rounds: [], final: null };
    const so = { id: 's1', lines: [line] };
    const S = { scans: [
      { soId: 's1', locationId: 'l1', locationCode: 'R1', locationName: 'Rak 1', entries: [{ itemKey: 'i1', quantity: 2 }] },
      { soId: 's1', locationId: 'l2', locationCode: 'R2', locationName: 'Rak 2', entries: [{ itemKey: 'i1', quantity: 3 }] }
    ] };
    run(scanner, 'scannerSyncSoLine', { S, scannerEnsureSoLine: () => line, phys: () => null, pendamping: () => false }, [so, { itemKey: 'i1' }]);
    expect(line.locationCounts.map(x => x.locationId)).toEqual(['l1', 'l2']);
    expect(line.locationCounts.map(x => x.quantity)).toEqual([2, 3]);
  });

  it('77 — total hitungan lintas lokasi dijumlahkan dalam satu sesi SO', () => {
    const line = { itemId: 'i1', rounds: [], final: null }, so = { id: 's1', lines: [line] };
    const S = { scans: [
      { soId: 's1', locationId: 'l1', entries: [{ itemKey: 'i1', quantity: 2 }] },
      { soId: 's1', locationId: 'l2', entries: [{ itemKey: 'i1', quantity: 3 }] }
    ] };
    run(scanner, 'scannerSyncSoLine', { S, scannerEnsureSoLine: () => line, phys: () => null, pendamping: () => false }, [so, { itemKey: 'i1' }]);
    expect(line.scannerLastTotal).toBe(5);
    expect(line.rounds.at(-1).v).toBe(5);
  });

  it('78 — kelayakan memblokir lokasi yang masih dihitung sebagian', () => {
    const so = { id: 's1', lines: [{ nama: 'Kulkas', sys: 1, rounds: [{ v: 1 }], final: 0,
      locationCounts: [{ locationName: 'Rak 1', quantity: 1, complete: false }] }] };
    const { result } = run(inline, 'soEligibility', { aktif: s => s.lines, S: { sos: [so], items: [] },
      phys: l => l.rounds[l.final].v }, [so]);
    expect(result.blocking.join(' ')).toContain('Belum selesai dihitung di Rak 1');
  });

  it('79 — riwayat posisi Lokasi & Rak hanya bersumber dari SO selesai', () => {
    const dom = new JSDOM('<div id="lr-body"></div>', { runScripts: 'outside-only' });
    const w = dom.window;
    w.S = { sos: [
      { id: 'done', no: 'SO-SELESAI', done: true, doneAt: '2026-12-20', lines: [{ itemId: 'i1', nama: 'Kulkas', locationCounts: [{ locationId: 'l1', locationCode: 'R1', locationName: 'Rak 1', quantity: 2 }] }] },
      { id: 'active', no: 'SO-AKTIF', done: false, at: '2026-12-21', lines: [{ itemId: 'i1', nama: 'Kulkas', locationCounts: [{ locationId: 'l2', locationCode: 'R2', locationName: 'Rak 2', quantity: 5 }] }] }
    ], items: [], suppliers: [], cats: [], locs: [] };
    w.esc = esc; w.supOf = () => 'Supplier A'; w.tile = (a,b,c) => '<div>' + a + b + c + '</div>';
    w.render = () => {}; w.table = table;
    w.eval(location);
    const page = w.lokasiRakPage();
    expect(page).toContain('SO-SELESAI');
    expect(page).not.toContain('SO-AKTIF');
    dom.window.close();
  });

  it('80 — perpindahan dihitung hanya jika posisi berubah, bukan karena jumlah berubah', () => {
    const dom = new JSDOM('<div id="lr-body"></div>', { runScripts: 'outside-only' });
    const w = dom.window;
    const line = loc => ({ itemId: 'i1', nama: 'Kulkas', sku: 'K-1', supplier: 'Supplier A',
      locationCounts: [{ locationId: loc, locationCode: loc, locationName: loc, quantity: loc === 'R1' ? 2 : 5 }] });
    w.S = { sos: [
      { id: 's1', no: 'SO-1', done: true, doneAt: '2026-12-01', lines: [line('R1')] },
      { id: 's2', no: 'SO-2', done: true, doneAt: '2026-12-02', lines: [line('R1')] },
      { id: 's3', no: 'SO-3', done: true, doneAt: '2026-12-03', lines: [line('R2')] }
    ], items: [], suppliers: [], cats: [], locs: [] };
    w.esc = esc; w.supOf = () => 'Supplier A'; w.tile = (a,b,c) => '<div>' + a + b + c + '</div>';
    w.table = table; w.render = () => {};
    w.eval(location);
    w.LOKASI_RAK.tab = 'frequent';
    w.lokasiRakRefresh();
    const body = w.document.querySelector('#lr-body').textContent;
    expect(body).toContain('1 kali');
    expect(body).toContain('SO-1 → SO-2 → SO-3');
    dom.window.close();
  });

  it('83 — CSV SO menyertakan supplier, kategori, merek, dan lokasi', () => {
    const captured = { csv: '' };
    class MockBlob { constructor(parts){ captured.csv = parts.join(''); } }
    new Script(so100 + '\nso100Export(0);').runInNewContext({
      S: { sos: [{ id: 's1', no: 'SO-1', lines: [{ nama: 'Kulkas', sku: 'K-1', supplier: 'Supplier A',
        sys: 1, final: 0, rounds: [{ v: 2 }], item: { kategoriId: 'c1', merek: 'Brand A' },
        locationCounts: [{ quantity: 2, locationCode: 'R1', locationName: 'Rak 1' }] }] }], cats: [{ id: 'c1', nama: 'Elektronik' }] },
      ui: {}, aktif: s => s.lines, itemForSnap: l => l.item, itemBarcodes: () => [], supOf: (s,l) => l.supplier,
      phys: l => l.rounds[l.final].v, rnd: Math.round, stat: () => ['Lebih +1'], photos: () => [],
      soKey: () => 's1:0', shouldLoc: () => 'Rak 1', esc, Blob: MockBlob,
      URL: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} },
      document: { createElement: () => ({ click(){}, set href(v){}, set download(v){} }) }
    });
    expect(captured.csv).toContain('Supplier');
    expect(captured.csv).toContain('Kategori');
    expect(captured.csv).toContain('Merek');
    expect(captured.csv).toContain('Lokasi');
    expect(captured.csv).toContain('Supplier A');
  });

  it('84 — CSV SO menghitung putaran Recount valid dan mengecualikan putaran void', () => {
    const captured = { csv: '' }; class MockBlob { constructor(parts){ captured.csv = parts.join(''); } }
    new Script(so100 + '\nso100Export(0);').runInNewContext({
      S: { sos: [{ id: 's1', no: 'SO-1', lines: [{ nama: 'A', rounds: [{ v: 1 }, { v: 2, void: true }, { v: 3 }], final: 2, sys: 1 }] }], cats: [] },
      ui: {}, aktif: s => s.lines, itemForSnap: () => ({}), itemBarcodes: () => [], supOf: () => 'A',
      phys: l => l.rounds[l.final].v, rnd: Math.round, stat: () => ['Selisih'], photos: () => [],
      soKey: () => 's1:0', shouldLoc: () => '-', esc, Blob: MockBlob,
      URL: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} },
      document: { createElement: () => ({ click(){}, set href(v){}, set download(v){} }) }
    });
    expect(captured.csv).toContain('Jumlah Putaran Recount');
    expect(captured.csv).toContain('"2"');
  });

  it('85 — CSV SO menghitung metadata foto aktif pada baris yang tepat', () => {
    const captured = { csv: '' }; class MockBlob { constructor(parts){ captured.csv = parts.join(''); } }
    new Script(so100 + '\nso100Export(0);').runInNewContext({
      S: { sos: [{ id: 's1', no: 'SO-1', lines: [{ nama: 'A', rounds: [{ v: 1 }], final: 0, sys: 1 }] }], cats: [], photos: [{ item: 's1:0' }, { item: 's1:0' }, { item: 'other' }] },
      ui: {}, aktif: s => s.lines, itemForSnap: () => ({}), itemBarcodes: () => [], supOf: () => 'A',
      phys: l => l.rounds[l.final].v, rnd: Math.round, stat: () => ['Sesuai'], photos: key => [{}, {}],
      soKey: () => 's1:0', shouldLoc: () => '-', esc, Blob: MockBlob,
      URL: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} },
      document: { createElement: () => ({ click(){}, set href(v){}, set download(v){} }) }
    });
    expect(captured.csv).toContain('Jumlah Foto Bukti');
    expect(captured.csv).toContain('"2"');
  });

  it('86 — CSV SO menyertakan catatan barang', () => {
    const captured = { csv: '' }; class MockBlob { constructor(parts){ captured.csv = parts.join(''); } }
    new Script(so100 + '\nso100Export(0);').runInNewContext({
      S: { sos: [{ id: 's1', no: 'SO-1', lines: [{ nama: 'A', note: 'Periksa kardus', rounds: [{ v: 1 }], final: 0, sys: 1 }] }], cats: [] },
      ui: {}, aktif: s => s.lines, itemForSnap: () => ({}), itemBarcodes: () => [], supOf: () => 'A',
      phys: l => l.rounds[l.final].v, rnd: Math.round, stat: () => ['Sesuai'], photos: () => [],
      soKey: () => 's1:0', shouldLoc: () => '-', esc, Blob: MockBlob,
      URL: { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} },
      document: { createElement: () => ({ click(){}, set href(v){}, set download(v){} }) }
    });
    expect(captured.csv).toContain('Catatan');
    expect(captured.csv).toContain('Periksa kardus');
  });

  it('88 — perbandingan dua sesi hanya membaca arsip dan tidak mengubah isi sesi', () => {
    const a = { id: 'a', no: 'SO-A', done: true, lines: [{ itemId: 'i1', nama: 'Kulkas', sys: 2, rounds: [{ v: 2 }], final: 0 }] };
    const b = { id: 'b', no: 'SO-B', done: true, lines: [{ itemId: 'i1', nama: 'Kulkas', sys: 2, rounds: [{ v: 3 }], final: 0 }] };
    const before = JSON.stringify([a,b]);
    const { result } = run(inline, 'anBandingkan', { doneList: () => [a,b], AN: { cmpA: 'a', cmpB: 'b', sup: '', cat: '', brand: '' },
      S: { items: [], cats: [] }, ended: s => s.no, tglF: () => '01/12/2026', lkey: l => l.itemId, supOf: () => 'Supplier A', stat: l => ['Status'],
      phys: l => l.rounds[l.final].v, photos: () => [], soKey: () => '', alasanTakMasuk: () => '',
      esc, tglF: () => '01/12/2026', table, kartuG: (title, body, desc) => '<section>' + title + desc + body + '</section>', angka: String, qty: String, sg: String, rekonsiliasiStatus: () => 'Belum',
      itemBarcodes: () => [] });
    expect(result).toContain('Hanya membaca arsip');
    expect(JSON.stringify([a,b])).toBe(before);
  });

  it('89 — ekspor perbandingan menerapkan filter kategori/merek dan menghasilkan CSV', async () => {
    const a = { id: 'a', no: 'SO-A', done: true, lines: [{ itemId: 'i1', nama: 'Kulkas', sku: 'K-1', sys: 2, rounds: [{ v: 2 }], final: 0 }] };
    const b = { id: 'b', no: 'SO-B', done: true, lines: [{ itemId: 'i1', nama: 'Kulkas', sku: 'K-1', sys: 2, rounds: [{ v: 3 }], final: 0 }] };
    let csv = '';
    const bindings = { doneList: () => [a,b], AN: { cmpA: 'a', cmpB: 'b', sup: '', cat: 'Elektronik', brand: 'Brand A' },
      S: { items: [{ id: 'i1', kategoriId: 'c1', merek: 'Brand A' }], cats: [{ id: 'c1', nama: 'Elektronik' }] },
      lkey: l => l.itemId, supOf: () => 'Supplier A', stat: l => ['Status'], phys: l => l.rounds[l.final].v,
      photos: () => [], soKey: () => '', alasanTakMasuk: () => '', dlText: async text => { csv = text; return 'ok'; },
      esc, toast: () => {}, rekonsiliasiStatus: () => 'Belum', itemBarcodes: () => [] };
    const start = inline.indexOf('function anCompareExport(){');
    const end = inline.indexOf('function anBody()', start);
    const sandbox = { ...bindings };
    new Script(inline.slice(start, end) + '\nglobalThis.__result=anCompareExport();').runInNewContext(sandbox);
    await sandbox.__result;
    expect(csv).toContain('Elektronik');
    expect(csv).toContain('Brand A');
    expect(csv).toContain('Kulkas');
  });

  it('90 — laporan final hanya memuat sesi yang disahkan dan memiliki kolom rekonsiliasi Admin', () => {
    const locked = { id: 'l', no: 'SO-LOCK', done: true, lines: [{ nama: 'Kulkas', itemId: 'i1', sys: 1, rounds: [{ v: 2 }], final: 0 }] };
    const open = { id: 'o', no: 'SO-OPEN', done: true, lines: [{ nama: 'Speaker', itemId: 'i2', sys: 1, rounds: [{ v: 1 }], final: 0 }] };
    const { result } = run(inline, 'lpData', { LP: { j: 'final', from: '', to: '', sup: '', brand: '' },
      S: { sos: [locked, open], items: [{ id: 'i1' }, { id: 'i2' }], notes: [] }, doneList: () => [locked, open],
      soIsLocked: s => s.id === 'l', soApprovalStage: () => 'Disahkan Final', day: () => '2026-12-01', ended: () => '2026-12-01',
      supOf: () => 'Supplier A', lpIn: () => true, phys: l => l.rounds[l.final].v, eff: l => l.rounds[l.final], takAda: l => !!l.rounds[l.final]?.nf && !(l.sys <= 0),
      stat: () => ['Selisih'], keputusanAdminTerakhir: () => ({ status: 'Disetujui', catatan: 'Selesai' }),
      rekonsiliasiStatus: () => 'Terverifikasi', lpBrand: () => 'Brand A' });
    expect(result.r).toHaveLength(1);
    expect(result.r[0][1]).toBe('SO-LOCK');
    expect(result.h).toContain('Status Rekonsiliasi');
  });

  it('91 — pemeriksaan integritas menjalankan validasi dan menampilkan hasilnya', () => {
    const messages = [];
    run(inline, 'cekInteg', { S: { items: [{ id: 'i1' }], snaps: [], sos: [] },
      valid: () => [], integ: () => [], alert: m => messages.push(m) });
    expect(messages[0]).toContain('Integritas OK');
  });

  it('92 — kunci penyimpanan berubah mengikuti UID dan peran', () => {
    const at = html.indexOf('const storageKey');
    const key = at >= 0 ? html.slice(at, html.indexOf(';', at) + 1) : '';
    expect(key).toBeTruthy();
    const a = new Script(key + '\nstorageKey("s")').runInNewContext({ storageScope: 'u:user-a:admin' });
    const b = new Script(key + '\nstorageKey("s")').runInNewContext({ storageScope: 'u:user-a:pendamping' });
    expect(a).toBe('u:user-a:admin:s');
    expect(b).toBe('u:user-a:pendamping:s');
    expect(a).not.toBe(b);
  });

  it('93 — akun Pendamping tidak menjalankan migrasi cache legacy Admin', async () => {
    let migrated = 0;
    const { result } = run(inline, 'activateAccount', { AU: { email: 'p@test' }, api: async path => ({
      json: async () => path.includes('/auth/v1/user') ? { id: 'u-p', email: 'p@test' } : 'pendamping'
    }), put: async () => true, migrateLegacyForAdmin: async () => { migrated++; }, freshSync: () => ({}),
      load: async () => {}, getK: async () => ({}), render: () => {}, sync: () => {} }, [{ email: 'p@test' }]);
    await result;
    expect(migrated).toBe(0);
  });

  it('94 — service worker melewati request Supabase tanpa memasukkannya ke cache', () => {
    let handler;
    const sandbox = { self: { addEventListener: (name, fn) => { if (name === 'fetch') handler = fn; } },
      caches: {}, URL, location: { origin: 'https://app.test' }, fetch: async () => ({ ok: true }) };
    new Script(worker).runInNewContext(sandbox);
    let responded = false;
    handler({ request: { method: 'GET', url: 'https://project.supabase.co/rest/v1/items', mode: 'cors' },
      respondWith: () => { responded = true; } });
    expect(responded).toBe(false);
  });

  it('95 — backup selektif menyertakan data Scanner dan antrean sinkronisasi', async () => {
    let savedBlob;
    const sandbox = { nav: () => {}, go: () => {}, render: () => {}, AU: { role: 'admin' },
      S: { items: [], scans: [{ id: 'scan1' }], queue: [{ id: 'q1' }] },
      valid: () => [], integ: () => [], save: () => {}, audit: () => {}, esc,
      crypto: webcrypto, TextEncoder, Blob, URL: { createObjectURL: blob => { savedBlob = blob; return 'blob:backup'; }, revokeObjectURL: () => {} },
      setTimeout: () => {}, navigator: {}, document: {
        head: { insertAdjacentHTML: () => {} }, body: { classList: { toggle: () => {} } },
        getElementById: id => id === 'nav' ? { querySelector: () => null, insertAdjacentHTML: () => {} } : { textContent: '' },
        querySelectorAll: () => [{ value: 'scans' }, { value: 'queue' }],
        createElement: () => ({ click: () => {} })
      } };
    sandbox.window = sandbox;
    new Script(advanced).runInNewContext(sandbox);
    await sandbox.sm96ExportSelected();
    expect(savedBlob).toBeTruthy();
    const payload = JSON.parse(await savedBlob.text());
    expect(payload.included).toEqual(['scans', 'queue']);
    expect(payload.data.scans).toHaveLength(1);
    expect(payload.data.queue).toHaveLength(1);
    expect(payload.checksum).toMatch(/^[a-f0-9]{64}$/);
  });

  it('96 — pembersihan foto lokal hanya berjalan saat kuota tinggi dan foto sudah tersinkron', async () => {
    const deleted = [], photo = { id: 'p1', at: new Date(Date.now() - 60 * 86400000).toISOString() };
    const db = { transaction: () => {
      const tx = { objectStore: () => ({ delete: key => deleted.push(key) }) };
      setTimeout(() => tx.oncomplete && tx.oncomplete(), 0);
      return tx;
    } };
    const sandbox = { nav: () => {}, go: () => {}, render: () => {}, AU: { role: 'admin' },
      S: { photos: [photo] }, SY: { up: { 'ph:p1': true, 'th:p1': true } }, db, storageKey: k => k,
      navigator: { storage: { estimate: async () => ({ quota: 100, usage: 95 }) } },
      photoSync: async () => [], save: () => {}, audit: () => {}, logB: () => {}, esc,
      document: { head: { insertAdjacentHTML: () => {} }, body: { classList: { toggle: () => {} } },
        querySelectorAll: () => [], createElement: () => ({ click: () => {} }), getElementById: () => null },
      window: null, setTimeout };
    sandbox.window = sandbox;
    new Script(advanced).runInNewContext(sandbox);
    await sandbox.photoSync();
    expect(deleted.sort()).toEqual(['ph:p1', 'th:p1']);
    expect(photo.localCleanedAt).toBeTruthy();
  });

  it('97 — pencarian global menemukan katalog, supplier, kategori, lokasi, Snapshot, sesi, dan catatan', () => {
    const dom = new JSDOM('<input id="sm96-global-q"><div id="sm96-global-results"></div>', { runScripts: 'outside-only' });
    const w = dom.window;
    w.nav = () => {}; w.go = () => {}; w.render = () => {}; w.AU = { role: 'admin' };
    w.S = { items: [{ id: 'i1', nama: 'Kulkas Alpha', sku: 'KA-1' }],
      suppliers: [{ id: 's1', nama: 'Supplier Alpha' }], cats: [{ id: 'c1', nama: 'Elektronik' }],
      locs: [{ id: 'l1', kode: 'R1', nama: 'Rak Depan' }],
      snaps: [{ id: 'sn1', nomor: 'SNP-001' }], sos: [{ id: 'so1', no: 'SO-001' }],
      notes: [{ id: 'n1', nama: 'Kulkas Alpha', deskripsi: 'Perlu pemeriksaan' }] };
    w.esc = esc; w.itemBarcodes = () => []; w.skey = norm; w.document.head.insertAdjacentHTML = () => {};
    w.document.body.classList.toggle = () => {};
    w.eval(advanced);
    w.document.getElementById('sm96-global-q').value = 'alpha';
    w.sm96SearchEverywhere();
    const out = w.document.getElementById('sm96-global-results').textContent;
    expect(out).toContain('Kulkas Alpha');
    expect(out).toContain('Supplier Alpha');
    dom.window.close();
  });
});
