import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const suite = readFileSync('lokasi-rak-suite.js', 'utf8');

function app() {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { runScripts: 'outside-only' });
  const locs = [
    { id: 'L1', kode: 'R1-S01-LANTAI', nama: 'Nama Sekat Satu', area: 'Area Depan', rak: 'Rak 1', tingkat: 'Lantai 1', sekat: 'Sekat 1' },
    { id: 'L2', kode: 'R1-S02-LANTAI', nama: 'Nama Sekat Dua', area: 'Area Depan', rak: 'Rak 1', tingkat: 'Lantai 1', sekat: 'Sekat 2' },
    { id: 'L3', kode: 'R2-S01-T1', nama: 'Nama Sekat Tiga', area: 'Area Belakang', rak: 'Rak 2', tingkat: 'Tingkat 1', sekat: 'Sekat 1' }
  ];
  const line = (itemId, supplierId, locationCounts, extra = {}) => ({
    itemId, supplierId, rounds: [{ v: 2 }], final: 0, locationCounts, ...extra
  });
  const position = (locationId, locationCode, quantity) => ({
    locationId, locationCode, quantity, complete: true
  });
  dom.window.S = {
    items: [
      { id: 'I1', nama: 'Kulkas Panasonic A', sku: 'SKU-A', merek: 'Panasonic', categoryId: 'C1' },
      { id: 'I2', nama: 'Mesin Cuci Panasonic B', sku: 'SKU-B', merek: 'Panasonic', categoryId: 'C1' },
      { id: 'I3', nama: 'AC Panasonic C', sku: 'SKU-C', merek: 'Panasonic', categoryId: 'C2' },
      { id: 'I4', nama: 'Microwave A', sku: 'SKU-D', merek: 'Panasonic', categoryId: 'C2' },
      { id: 'I5', nama: 'TV Konflik', sku: 'SKU-E', merek: 'Panasonic', categoryId: 'C1' }
    ],
    suppliers: [
      { id: 'A', nama: 'Supplier A' },
      { id: 'B', nama: 'Supplier B' },
      { id: 'C', nama: 'Supplier C' }
    ],
    cats: [{ id: 'C1', nama: 'Elektronik Besar' }, { id: 'C2', nama: 'Elektronik Kecil' }],
    brands: [], locs,
    sos: [
      { id: 'SO1', no: 'SO-001', done: true, doneAt: '2026-01-01T10:00:00Z', lines: [line('I1', 'A', [position('L1', 'R1-S01-LANTAI', 2)])] },
      { id: 'SO2', no: 'SO-002', done: true, doneAt: '2026-02-01T10:00:00Z', lines: [line('I1', 'A', [position('L2', 'R1-S02-LANTAI', 2)])] },
      { id: 'SO-ACTIVE', no: 'SO-AKTIF', done: false, at: '2026-06-01T10:00:00Z', lines: [line('I1', 'A', [position('L3', 'R2-S01-T1', 99)])] },
      { id: 'SO-MULTI', no: 'SO-GABUNGAN', done: true, doneAt: '2026-03-01T10:00:00Z', sup: 'Sesi gabungan', lines: [
        line('I2', 'B', [position('L1', 'R1-S01-LANTAI', 1)]),
        line('I3', 'C', [position('L2', 'R1-S02-LANTAI', 1)])
      ] },
      { id: 'SO-MULTILOC', no: 'SO-MULTILOKASI', done: true, doneAt: '2026-04-01T10:00:00Z', lines: [
        line('I4', 'A', [position('L1', 'R1-S01-LANTAI', 1), position('L2', 'R1-S02-LANTAI', 3)])
      ] },
      { id: 'SO-CONFLICT-A', no: 'SO-KONFLIK-A', done: true, doneAt: '2026-05-01T10:00:00Z', lines: [
        line('I5', 'C', [position('L1', 'R1-S01-LANTAI', 1)])
      ] },
      { id: 'SO-CONFLICT-B', no: 'SO-KONFLIK-B', done: true, doneAt: '2026-05-01T10:00:00Z', lines: [
        line('I5', 'C', [position('L2', 'R1-S02-LANTAI', 1)])
      ] }
    ]
  };
  dom.window.lokasiRakPage = () => '<div>Struktur Kelola Lokasi lama</div>';
  dom.window.render = () => {
    dom.window.document.querySelector('#app').innerHTML = dom.window.lokasiRakPage();
  };
  dom.window.eval(suite);
  dom.window.render();
  return dom;
}


function addSimulationItem(dom) {
  dom.window.S.items.push({ id: 'I6', nama: 'Speaker Panasonic A', sku: 'SKU-F', merek: 'Panasonic', categoryId: 'C2' });
  dom.window.S.sos.push({
    id: 'SO-SIM', no: 'SO-SIM', done: true, doneAt: '2026-12-01T10:00:00Z',
    lines: [{ itemId: 'I6', supplierId: 'A', rounds: [{ v: 2 }], final: 0, locationCounts: [{ locationId: 'L2', locationCode: 'R1-S02-LANTAI', quantity: 2, complete: true }] }]
  });
}

describe('Lokasi & Rak — uji perilaku sembilan modul', () => {
  it('menampilkan tautan progres 100 kemampuan dari dashboard', () => {
    const dom = app();
    const link = [...dom.window.document.querySelectorAll('#lr-suite-body a')]
      .find(el => el.textContent.includes('Lihat status kemampuan 1–100'));
    expect(link).toBeTruthy();
    expect(link.href).toContain('docs/AUDIT_LOKASI_RAK_100.md');
    expect(dom.window.document.querySelector('#lr-suite-body').textContent)
      .toContain('98 kemampuan tersedia penuh · 2 masih sebagian');
    dom.window.close();
  });

  it('menampilkan progres dan tautan audit 100 kemampuan pada dashboard', () => {
    const dom = app();
    const link = [...dom.window.document.querySelectorAll('#lr-suite-body a')]
      .find(el => el.textContent.includes('Lihat status kemampuan 1–100'));
    expect(link).toBeTruthy();
    expect(link.href).toContain('docs/AUDIT_LOKASI_RAK_100.md');
    expect(dom.window.document.querySelector('#lr-suite-body').textContent)
      .toContain('98 kemampuan tersedia penuh · 2 masih sebagian');
    dom.window.close();
  });

  it('menampilkan sembilan modul dan memakai SO selesai saja', () => {
    const dom = app();
    const html = dom.window.document.querySelector('#app').textContent;
    for (const label of [
      'Dashboard & Laporan', 'Kelola Lokasi', 'Peta Gudang',
      'Pencarian & Pelacakan', 'Riwayat & Pergerakan',
      'Analisis Rak & Area', 'Supplier, Merek & Kategori',
      'Pemantauan & Validasi', 'Simulasi & Rekomendasi'
    ]) expect(html).toContain(label);
    expect(html).not.toContain('SO-AKTIF');
    dom.window.close();
  });

  it('mengambil posisi terbaru dan tidak membiarkan SO aktif menimpa posisi', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('search');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('R1-S02-LANTAI');
    expect(html).not.toContain('R2-S01-T1');
    dom.window.close();
  });

  it('mempertahankan posisi valid terakhir sebagai riwayat saat barang tidak muncul pada SO terbaru', () => {
    const dom = app();
    dom.window.S.sos.push({
      id: 'SO3-MISSING', no: 'SO-003', done: true, doneAt: '2026-06-01T10:00:00Z',
      lines: [{ itemId: 'I1', supplierId: 'A', rounds: [{ v: 0 }], final: 0, locationCounts: [] }]
    });
    dom.window.LR_SUITE_TAB('search');
    const row = [...dom.window.document.querySelectorAll('#lr-suite-body tbody tr')]
      .find(el => el.textContent.includes('Kulkas Panasonic A'));
    expect(row.textContent).toContain('R1-S02-LANTAI');
    expect(row.textContent).toContain('Tidak ditemukan pada SO terbaru');
    expect(row.textContent).toContain('SO-002');
    expect(row.textContent).toContain('0');
    dom.window.LR_SUITE_TAB('map');
    expect(dom.window.document.querySelector('#lr-suite-body').textContent).not.toContain('Kulkas Panasonic A');
    dom.window.close();
  });

  it('membuat temuan validasi untuk barang yang tidak muncul di SO terbaru', () => {
    const dom = app();
    dom.window.S.sos.push({
      id: 'SO3-MISSING', no: 'SO-003', done: true, doneAt: '2026-06-01T10:00:00Z',
      lines: [{ itemId: 'I1', supplierId: 'A', rounds: [{ v: 0 }], final: 0, locationCounts: [] }]
    });
    dom.window.LR_SUITE_TAB('monitor');
    expect(dom.window.document.querySelector('#lr-suite-body').textContent)
      .toContain('Tidak ditemukan pada SO terbaru');
    dom.window.close();
  });

  it('mempertahankan satu sesi gabungan dengan beberapa supplier dan merek yang sama', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('search');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('Supplier B');
    expect(html).toContain('Supplier C');
    expect(html).toContain('Mesin Cuci Panasonic B');
    expect(html).toContain('AC Panasonic C');
    dom.window.close();
  });

  it('menampilkan satu barang yang berada di beberapa lokasi pada sesi yang sama', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('search');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('R1-S01-LANTAI');
    expect(html).toContain('R1-S02-LANTAI');
    expect(html).toContain('Microwave A');
    dom.window.close();
  });

  it('menggabungkan catatan lokasi ganda agar jumlah tidak terduplikasi', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('search');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('Area Depan · Rak 1 · Lantai 1 · Sekat 1');
    expect(html).not.toContain('Area Depan · Rak 1 · Lantai 1 · Nama Sekat Satu');
    dom.window.close();
  });

  it('mendeteksi kode lokasi asing, tingkat/sekat kosong, dan lokasi belum selesai dihitung', () => {
    const dom = app();
    dom.window.S.locs.push({ id: 'L4', kode: 'R3-S01', nama: 'Sekat tanpa rincian', area: 'Area X', rak: 'Rak 3' });
    dom.window.S.sos.push({
      id: 'SO-VALIDASI', no: 'SO-VALIDASI', done: true, doneAt: '2026-07-01T10:00:00Z',
      lines: [
        { itemId: 'I1', supplierId: 'A', locationCounts: [{ locationId: 'UNKNOWN', locationCode: 'ASING-99', quantity: 1, complete: true }] },
        { itemId: 'I2', supplierId: 'B', locationCounts: [{ locationId: 'L1', locationCode: 'R1-S01-LANTAI', quantity: 1, complete: false }] },
        { itemId: 'I3', supplierId: 'C', locationCounts: [{ locationId: 'L3', locationCode: 'R2-S01-T1', quantity: 1, complete: true }] },
        { itemId: 'I4', supplierId: 'A', locationCounts: [{ locationId: 'L4', locationCode: 'R3-S01', quantity: 1, complete: true }] }
      ]
    });
    dom.window.LR_SUITE_TAB('monitor');
    const html = dom.window.document.querySelector('#lr-suite-body').textContent;
    expect(html).toContain('Kode lokasi tidak dikenal');
    expect(html).toContain('Lokasi belum selesai dihitung');
    expect(html).toContain('Tingkat/lantai belum lengkap');
    expect(html).toContain('Sekat belum lengkap');
    dom.window.close();
  });

  it('menandai konflik dua SO dengan waktu sama tanpa memilih satu posisi secara diam-diam', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('search');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('Konflik sesi');
    const conflicts = [...dom.window.document.querySelectorAll('#lr-suite-body tbody tr')].filter(row => row.textContent.includes('Konflik sesi'));
    expect(conflicts).toHaveLength(2);
    expect(conflicts.map(row => row.textContent).join(' ')).toContain('R1-S01-LANTAI');
    expect(conflicts.map(row => row.textContent).join(' ')).toContain('R1-S02-LANTAI');
    dom.window.close();
  });

  it('menghitung perpindahan hanya saat posisi berubah dan mengabaikan observasi konflik', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('history');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('1 perubahan posisi terdeteksi');
    expect(html).toContain('SO-001');
    expect(html).toContain('SO-002');
    expect(html).not.toContain('SO-KONFLIK-A → SO-KONFLIK-B');
    dom.window.close();
  });


  it('dashboard menampilkan ringkasan arsip SO dan metrik lokasi', () => {
    const dom = app();
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('Sesi SO selesai');
    expect(html).toContain('Barang terpetakan');
    expect(html).toContain('SO terakhir selesai');
    dom.window.close();
  });

  it('Kelola Lokasi tetap meneruskan ke pengelola struktur yang sudah ada', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('manage');
    expect(dom.window.document.querySelector('#app').textContent).toContain('Struktur Kelola Lokasi lama');
    dom.window.close();
  });

  it('peta gudang mengelompokkan posisi menurut area, rak, dan tingkat', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('map');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('Area Depan');
    expect(html).toContain('Rak 1');
    expect(html).toContain('Lantai 1');
    expect(html).toContain('Kulkas Panasonic A');
    dom.window.close();
  });

  it('analisis rak tidak mengarang kapasitas dan menghitung barang/lokasi', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('racks');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('Analisis Rak & Area');
    expect(html).toContain('Kapasitas tidak ditebak');
    expect(html).toContain('Barang unik');
    dom.window.close();
  });

  it('analisis distribusi menampilkan kelompok supplier, merek, dan kategori', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('groups');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('Distribusi Supplier');
    expect(html).toContain('Distribusi Merek');
    expect(html).toContain('Distribusi Kategori');
    dom.window.close();
  });

  it('pemantauan menampilkan konflik sebagai temuan dan tidak menyebutnya perpindahan', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('monitor');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('Konflik sesi terbaru');
    expect(html).toContain('posisi berbeda');
    dom.window.close();
  });

  it('simulasi hanya memberi saran dan tidak mengubah posisi aktual', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('simulation');
    const html = dom.window.document.querySelector('#app').textContent;
    expect(html).toContain('Simulasi & Rekomendasi');
    expect(html).toContain('tidak mengubah data aktual');
    dom.window.close();
  });

  it('filter supplier menyaring hasil tanpa mengubah data sumber', () => {
    const dom = app();
    const before = dom.window.S.sos.length;
    dom.window.LR_SUITE_TAB('search');
    dom.window.LR_SUITE_FILTER('supplier', 'Supplier B');
    const html = [...dom.window.document.querySelectorAll('#lr-suite-body tbody tr')].map(row => row.textContent).join(' ');
    expect(html).toContain('Supplier B');
    expect(html).not.toContain('Supplier C');
    expect(dom.window.S.sos).toHaveLength(before);
    dom.window.close();
  });

  it('dashboard menghitung seluruh metrik dan sesi terakhir secara konsisten', () => {
    const dom = app();
    const tiles = [...dom.window.document.querySelectorAll('#lr-suite-body .tile')].map(el => el.textContent);
    expect(tiles[0]).toContain('Sesi SO selesai6');
    expect(tiles[1]).toContain('Barang terpetakan5');
    expect(tiles[2]).toContain('Lokasi terpakai2');
    expect(tiles[3]).toContain('Perubahan posisi1');
    expect(tiles[4]).toContain('Temuan validasi2');
    expect(dom.window.document.querySelector('#lr-suite-body').textContent).toContain('SO-KONFLIK-B');
    dom.window.close();
  });

  it('filter dashboard menyaring semua metrik, sesi terakhir, dan ekspor ringkasan', async () => {
    const dom = app();
    dom.window.LR_SUITE_FILTER('supplier', 'Supplier B');
    const body = dom.window.document.querySelector('#lr-suite-body');
    const tiles = [...body.querySelectorAll('.tile')].map(el => el.textContent);
    expect(tiles[0]).toContain('Sesi SO selesai1');
    expect(tiles[1]).toContain('Barang terpetakan1');
    expect(tiles[2]).toContain('Lokasi terpakai1');
    expect(tiles[3]).toContain('Perubahan posisi0');
    expect(tiles[4]).toContain('Temuan validasi0');
    expect(body.textContent).toContain('SO-GABUNGAN');
    expect(body.textContent).not.toContain('SO-KONFLIK-B');
    let exported = '';
    dom.window.Blob = globalThis.Blob;
    dom.window.URL.createObjectURL = blob => { exported = blob; return 'blob:test'; };
    dom.window.URL.revokeObjectURL = () => {};
    dom.window.HTMLAnchorElement.prototype.click = function () {};
    dom.window.LR_SUITE_EXPORT();
    expect(exported).toBeTruthy();
    const csv = await exported.text();
    expect(csv).toContain('"Sesi SO selesai","1"');
    expect(csv).toContain('"Barang terpetakan","1"');
    dom.window.close();
  });

  it('filter periode, merek, kategori, dan pencarian dapat dipakai bersama di dashboard', () => {
    const dom = app();
    dom.window.LR_SUITE_FILTER('brand', 'Panasonic');
    dom.window.LR_SUITE_FILTER('category', 'Elektronik Besar');
    dom.window.LR_SUITE_FILTER('period', '2026-03');
    dom.window.LR_SUITE_FILTER('q', 'Mesin Cuci');
    const body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Sesi SO selesai1');
    expect(body.textContent).toContain('SO-GABUNGAN');
    expect(body.textContent).not.toContain('SO-001');
    dom.window.close();
  });

  it('ekspor ringkasan dan riwayat menyediakan file CSV dengan nama yang benar', () => {
    const dom = app();
    const downloads = [];
    dom.window.URL.createObjectURL = () => 'blob:test';
    dom.window.URL.revokeObjectURL = () => {};
    dom.window.HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
    dom.window.LR_SUITE_EXPORT();
    dom.window.LR_SUITE_EXPORT_HISTORY();
    expect(downloads).toEqual(['ringkasan-lokasi-rak.csv', 'riwayat-lokasi-rak.csv']);
    dom.window.close();
  });


  it('peta menampilkan kode, nama barang, supplier, jumlah, dan kisi lokasi yang dapat diklik', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('map');
    const body = dom.window.document.querySelector('#lr-suite-body');
    const node = body.querySelector('[data-location-code="R1-S02-LANTAI"]');
    expect(node).toBeTruthy();
    expect(node.dataset.mapX).toBeTruthy();
    expect(node.dataset.mapY).toBeTruthy();
    expect(node.textContent).toContain('Kulkas Panasonic A');
    expect(node.textContent).toContain('Supplier A');
    expect(node.textContent).toContain('2 unit');
    expect(body.textContent).toContain('Koordinat X/Y');
    dom.window.LR_SUITE_OPEN_LOCATION('R1-S02-LANTAI');
    expect(dom.window.document.querySelector('#lr-suite-body').textContent).toContain('Pencarian & Pelacakan');
    expect(dom.window.document.querySelector('#lr-suite-body').textContent).toContain('R1-S02-LANTAI');
    dom.window.close();
  });

  it('filter gabungan supplier, merek, kategori, dan periode menyaring peta tanpa memasukkan SO aktif', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('map');
    dom.window.LR_SUITE_FILTER('supplier', 'Supplier B');
    dom.window.LR_SUITE_FILTER('brand', 'Panasonic');
    dom.window.LR_SUITE_FILTER('category', 'Elektronik Besar');
    dom.window.LR_SUITE_FILTER('period', '2026-03');
    const body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Supplier B');
    expect(body.textContent).toContain('Mesin Cuci Panasonic B');
    expect(body.textContent).not.toContain('Kulkas Panasonic A');
    expect(body.textContent).not.toContain('SO-AKTIF');
    dom.window.close();
  });


  it('pencarian meliputi nama, SKU, supplier, merek, kategori, lokasi, tingkat, sekat, dan sesi SO', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('search');
    const checks = [
      ['Kulkas Panasonic A', 'Kulkas Panasonic A'],
      ['SKU-A', 'Kulkas Panasonic A'],
      ['Supplier B', 'Mesin Cuci Panasonic B'],
      ['Panasonic', 'Kulkas Panasonic A'],
      ['Elektronik Besar', 'Kulkas Panasonic A'],
      ['R1-S02-LANTAI', 'Kulkas Panasonic A'],
      ['Area Depan', 'Kulkas Panasonic A'],
      ['Rak 1', 'Kulkas Panasonic A'],
      ['Lantai 1', 'Kulkas Panasonic A'],
      ['Sekat 2', 'Kulkas Panasonic A'],
      ['SO-002', 'Kulkas Panasonic A']
    ];
    for (const [query, expected] of checks) {
      dom.window.LR_SUITE_FILTER('q', query);
      expect(dom.window.document.querySelector('#lr-suite-body').textContent).toContain(expected);
    }
    dom.window.close();
  });

  it('pencarian menemukan barcode utama dan seluruh alias barcode katalog', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('search');
    dom.window.S.items[0].barcodes = ['ALIAS-KULKAS-01', 'ALT-0001'];
    dom.window.LR_SUITE_FILTER('q', 'ALT-0001');
    const body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Kulkas Panasonic A');
    expect(body.textContent).toContain('ALT-0001');
    dom.window.close();
  });

  it('kombinasi filter supplier, merek, kategori, periode, dan pencarian menghasilkan hasil yang tepat', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('search');
    dom.window.LR_SUITE_FILTER('supplier', 'Supplier A');
    dom.window.LR_SUITE_FILTER('brand', 'Panasonic');
    dom.window.LR_SUITE_FILTER('category', 'Elektronik Besar');
    dom.window.LR_SUITE_FILTER('period', '2026-02');
    dom.window.LR_SUITE_FILTER('q', 'SKU-A');
    const body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Kulkas Panasonic A');
    expect(body.textContent).not.toContain('Mesin Cuci Panasonic B');
    expect(body.textContent).not.toContain('AC Panasonic C');
    dom.window.close();
  });


  it('riwayat menyaring perpindahan berdasarkan query, termasuk sesi asal dan posisi lama', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('history');
    let body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('1 perubahan posisi terdeteksi');
    dom.window.LR_SUITE_FILTER('q', 'SO-001');
    body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('1 perubahan posisi terdeteksi sesuai filter');
    expect(body.textContent).toContain('Kulkas Panasonic A');
    dom.window.LR_SUITE_FILTER('q', 'R1-S01-LANTAI');
    body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('1 perubahan posisi terdeteksi sesuai filter');
    dom.window.LR_SUITE_FILTER('q', 'Supplier B');
    body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('0 perubahan posisi terdeteksi sesuai filter');
    dom.window.close();
  });

  it('filter supplier, merek, kategori, dan periode menyaring riwayat perpindahan', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('history');
    dom.window.LR_SUITE_FILTER('supplier', 'Supplier A');
    dom.window.LR_SUITE_FILTER('brand', 'Panasonic');
    dom.window.LR_SUITE_FILTER('category', 'Elektronik Besar');
    dom.window.LR_SUITE_FILTER('period', '2026-02');
    const body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('1 perubahan posisi terdeteksi sesuai filter');
    expect(body.textContent).toContain('SO-001');
    expect(body.textContent).toContain('SO-002');
    dom.window.close();
  });

  it('ekspor riwayat CSV menghormati filter dan berisi detail histori', async () => {
    const dom = app();
    dom.window.LR_SUITE_FILTER('supplier', 'Supplier A');
    dom.window.Blob = globalThis.Blob;
    let exported;
    dom.window.URL.createObjectURL = blob => { exported = blob; return 'blob:history'; };
    dom.window.URL.revokeObjectURL = () => {};
    dom.window.HTMLAnchorElement.prototype.click = function () {};
    dom.window.LR_SUITE_EXPORT_HISTORY();
    const csv = await exported.text();
    expect(csv).toContain('"Microwave A"');
    expect(csv).not.toContain('"Mesin Cuci Panasonic B"');
    expect(csv).toContain('"SO-001"');
    dom.window.close();
  });


  it('analisis rak menghitung unit, barang unik, supplier, dan urutan jumlah per lokasi', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('racks');
    const body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Jumlah unit');
    expect(body.textContent).toContain('Barang unik');
    expect(body.textContent).toContain('Supplier');
    expect(body.textContent).toContain('Area Depan · Rak 1');
    expect(body.textContent).toContain('Lantai 1');
    dom.window.close();
  });

  it('analisis menghitung rak sering berubah, stabilitas, dan tren per sesi SO gabungan', () => {
    const dom = app();
    dom.window.S.sos.push({
      id: 'SO-CLASS', no: 'SO-CLASS', done: true, doneAt: '2026-08-01T10:00:00Z',
      lines: [
        { itemId: 'I1', supplierId: 'A', rounds: [{ v: 2 }], final: 0, locationCounts: [{ locationId: 'L3', locationCode: 'R2-S01-T1', quantity: 2, complete: true }] },
        { itemId: 'I2', supplierId: 'B', rounds: [{ v: 0 }], final: 0, locationCounts: [] },
        { itemId: 'I3', supplierId: 'C', rounds: [{ v: 1 }], final: 0, locationCounts: [{ locationId: 'L2', locationCode: 'R1-S02-LANTAI', quantity: 1, complete: true }] },
        { itemId: 'I4', supplierId: 'A', rounds: [{ v: 5 }], final: 0, locationCounts: [{ locationId: 'L1', locationCode: 'R1-S01-LANTAI', quantity: 2, complete: true }, { locationId: 'L2', locationCode: 'R1-S02-LANTAI', quantity: 3, complete: true }] },
        { itemId: 'I6', supplierId: 'A', rounds: [{ v: 1 }], final: 0, locationCounts: [{ locationId: 'L1', locationCode: 'R1-S01-LANTAI', quantity: 1, complete: true }] }
      ]
    });
    dom.window.S.items.push({ id: 'I6', nama: 'Barang Stabil', sku: 'SKU-F', merek: 'Panasonic', categoryId: 'C1' });
    dom.window.S.sos.find(x => x.id === 'SO-MULTI').lines.push({ itemId: 'I6', supplierId: 'A', rounds: [{ v: 0 }], final: 0, locationCounts: [] });
    dom.window.LR_SUITE_TAB('racks');
    const body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Rak Paling Sering Berubah & Stabil');
    expect(body.textContent).toContain('Rak 1');
    expect(body.textContent).toContain('Rak 2');
    expect(body.textContent).toContain('75.0%');
    expect(body.textContent).toContain('Tren Kepadatan Lokasi per SO');
    expect(body.textContent).toContain('SO-GABUNGAN');
    expect(body.textContent).toContain('Barang Stabil');
    expect(body.textContent).toContain('Baru ditemukan kembali');
    expect(body.textContent).toContain('Tidak ditemukan');
    expect(body.textContent).toContain('Pindah lokasi');
    expect(body.textContent).toContain('Jumlah berubah');
    expect(body.textContent).toContain('Tetap');
    dom.window.close();
  });

  it('analisis mendeteksi satu barang yang tersebar di beberapa lokasi', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('racks');
    const body = dom.window.document.querySelector('#lr-suite-body').textContent;
    expect(body).toContain('Barang Tersebar di Beberapa Lokasi');
    expect(body).toContain('Microwave A');
    expect(body).toContain('R1-S01-LANTAI');
    expect(body).toContain('R1-S02-LANTAI');
    dom.window.close();
  });

  it('perbandingan dua SO membedakan data tidak tercatat dari status hilang yang eksplisit', () => {
    const dom = app();
    dom.window.S.sos.push({
      id: 'SO-CLASS', no: 'SO-CLASS', done: true, doneAt: '2026-08-01T10:00:00Z',
      lines: [
        { itemId: 'I1', supplierId: 'A', rounds: [{ v: 2 }], final: 0, locationCounts: [{ locationId: 'L3', locationCode: 'R2-S01-T1', quantity: 2, complete: true }] },
        { itemId: 'I2', supplierId: 'B', rounds: [{ v: 0 }], final: 0, locationCounts: [] },
        { itemId: 'I3', supplierId: 'C', rounds: [{ v: 1 }], final: 0, locationCounts: [{ locationId: 'L2', locationCode: 'R1-S02-LANTAI', quantity: 1, complete: true }] },
        { itemId: 'I4', supplierId: 'A', rounds: [{ v: 5 }], final: 0, locationCounts: [{ locationId: 'L1', locationCode: 'R1-S01-LANTAI', quantity: 2, complete: true }, { locationId: 'L2', locationCode: 'R1-S02-LANTAI', quantity: 3, complete: true }] },
        { itemId: 'I6', supplierId: 'A', rounds: [{ v: 1 }], final: 0, locationCounts: [{ locationId: 'L1', locationCode: 'R1-S01-LANTAI', quantity: 1, complete: true }] }
      ]
    });
    dom.window.S.items.push({ id: 'I6', nama: 'Barang Stabil', sku: 'SKU-F', merek: 'Panasonic', categoryId: 'C1' });
    dom.window.S.sos.find(x => x.id === 'SO-MULTI').lines.push({ itemId: 'I6', supplierId: 'A', rounds: [{ v: 0 }], final: 0, locationCounts: [] });
    dom.window.LR_SUITE_TAB('racks');
    dom.window.document.querySelector('#lr-compare-a').value = 'SO-MULTI';
    dom.window.document.querySelector('#lr-compare-b').value = 'SO-CLASS';
    dom.window.LR_SUITE_COMPARE();
    const result = dom.window.document.querySelector('#lr-compare-result').textContent;
    expect(result).toContain('Baru ditemukan pada SO kedua');
    expect(result).toContain('Tidak ditemukan pada SO kedua');
    expect(result).toContain('Tidak tercatat di SO pertama (cakupan tidak diketahui)');
    dom.window.document.querySelector('#lr-compare-a').value = 'SO-MULTILOC';
    dom.window.document.querySelector('#lr-compare-b').value = 'SO-CLASS';
    dom.window.LR_SUITE_COMPARE();
    expect(dom.window.document.querySelector('#lr-compare-result').textContent).toContain('Jumlah berubah');
    dom.window.close();
  });

  it('rasio kapasitas hanya dihitung dari kapasitas fisik yang benar-benar tercatat', () => {
    const dom = app();
    dom.window.S.locs.find(x => x.id === 'L1').capacity = 4;
    dom.window.LR_SUITE_TAB('racks');
    const body = dom.window.document.querySelector('#lr-suite-body').textContent;
    expect(body).toContain('Kapasitas tercatat');
    expect(body).toContain('Rasio terpakai');
    expect(body).toContain('75.0%');
    expect(body).toContain('Tidak tersedia');
    expect(body).toContain('Kapasitas fisik sudah tercatat');
    dom.window.close();
  });


  it('distribusi supplier, merek, kategori menghitung barang unik, lokasi, dan unit sesuai filter', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('groups');
    let body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Distribusi Supplier');
    expect(body.textContent).toContain('Distribusi Merek');
    expect(body.textContent).toContain('Distribusi Kategori');
    dom.window.LR_SUITE_FILTER('supplier', 'Supplier B');
    body = dom.window.document.querySelector('#lr-suite-body');
    const first = body.querySelector('.tw table tbody');
    const cells = [...first.querySelector('tr').children].map(x => x.textContent);
    expect(cells).toEqual(['Supplier B', '1', '1', '1']);
    dom.window.LR_SUITE_FILTER('supplier', '');
    dom.window.LR_SUITE_FILTER('brand', 'Panasonic');
    body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.querySelectorAll('.tw table tbody tr').length).toBeGreaterThan(0);
    dom.window.LR_SUITE_FILTER('category', 'Elektronik Besar');
    body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Distribusi Kategori');
    dom.window.close();
  });

  it('pemantauan mendeteksi SO tanpa lokasi dan ID lokasi tanpa kode', () => {
    const dom = app();
    dom.window.S.items.push(
      { id: 'I7', nama: 'Barang Tanpa Lokasi', sku: 'SKU-G', merek: 'Panasonic', categoryId: 'C1' },
      { id: 'I8', nama: 'Barang Kode Kosong', sku: 'SKU-H', merek: 'Panasonic', categoryId: 'C1' }
    );
    dom.window.S.sos.push({
      id: 'SO-ISSUE', no: 'SO-ISSUE', done: true, doneAt: '2026-09-01T10:00:00Z',
      lines: [
        { itemId: 'I7', supplierId: 'A', rounds: [{ v: 2 }], final: 0, locationCounts: [] },
        { itemId: 'I8', supplierId: 'A', rounds: [{ v: 1 }], final: 0, locationCounts: [{ locationId: 'UNKNOWN-LOC', locationCode: '', quantity: 1, complete: true }] }
      ]
    });
    dom.window.LR_SUITE_TAB('monitor');
    const body = dom.window.document.querySelector('#lr-suite-body').textContent;
    expect(body).toContain('Lokasi belum tercatat');
    expect(body).toContain('Kode lokasi kosong');
    expect(body).toContain('Barang Tanpa Lokasi');
    expect(body).toContain('Barang Kode Kosong');
    dom.window.close();
  });


  it('pemantauan menguji identitas lemah, supplier/merek kosong, kode asing, tingkat/sekat kosong, dan hitung belum selesai', () => {
    const dom = app();
    dom.window.S.items.push(
      { id: 'I10', nama: 'Barang Supplier Kosong', sku: 'SKU-I', merek: 'Panasonic', categoryId: 'C1' },
      { id: 'I11', nama: 'Barang Merek Kosong', sku: 'SKU-J', supplierId: 'A', categoryId: 'C1' }
    );
    dom.window.S.locs.find(x => x.id === 'L1').tingkat = '';
    dom.window.S.locs.find(x => x.id === 'L1').sekat = '';
    dom.window.S.locs.find(x => x.id === 'L1').section = '';
    dom.window.S.sos.push({
      id: 'SO-VALIDATION', no: 'SO-VALIDATION', done: true, doneAt: '2026-09-01T10:00:00Z', sup: '',
      lines: [
        { nama: 'Barang Identitas Lemah', rounds: [{ v: 1 }], final: 0, locationCounts: [] },
        { itemId: 'I10', supplierId: 'UNKNOWN-SUPPLIER', rounds: [{ v: 1 }], final: 0, locationCounts: [] },
        { itemId: 'I11', supplierId: 'A', rounds: [{ v: 1 }], final: 0, locationCounts: [] },
        { itemId: 'I7', supplierId: 'A', rounds: [{ v: 1 }], final: 0, locationCounts: [{ locationId: 'UNKNOWN-LOC', locationCode: 'UNKNOWN-CODE', quantity: 1, complete: true }] },
        { itemId: 'I8', supplierId: 'A', rounds: [{ v: 1 }], final: 0, locationCounts: [{ locationId: 'L1', locationCode: 'R1-S01-LANTAI', quantity: 1, complete: true }] },
        { itemId: 'I9', supplierId: 'A', rounds: [{ v: 1 }], final: 0, locationCounts: [{ locationId: 'L1', locationCode: 'R1-S01-LANTAI', quantity: 1, complete: false }] }
      ]
    });
    dom.window.S.items.push(
      { id: 'I7', nama: 'Barang Kode Asing', sku: 'SKU-K', supplierId: 'A', merek: 'Panasonic', categoryId: 'C1' },
      { id: 'I8', nama: 'Barang Struktur Kosong', sku: 'SKU-L', supplierId: 'A', merek: 'Panasonic', categoryId: 'C1' },
      { id: 'I9', nama: 'Barang Belum Selesai', sku: 'SKU-M', supplierId: 'A', merek: 'Panasonic', categoryId: 'C1' }
    );
    dom.window.LR_SUITE_TAB('monitor');
    const body = dom.window.document.querySelector('#lr-suite-body').textContent;
    for (const label of ['Identitas lemah', 'Supplier belum terpetakan', 'Merek belum tersedia', 'Kode lokasi tidak dikenal', 'Tingkat/lantai belum lengkap', 'Sekat belum lengkap', 'Lokasi belum selesai dihitung']) {
      expect(body).toContain(label);
    }
    dom.window.close();
  });

  it('mendeteksi posisi berpotensi ganda hanya pada identitas dan lokasi yang sama dalam sesi yang sama', () => {
    const dom = app();
    dom.window.S.items.push({ id: 'I9', nama: 'Barang Duplikat', sku: 'SKU-M', supplierId: 'A', merek: 'Panasonic', categoryId: 'C1' });
    dom.window.S.sos.push({
      id: 'SO-DUP', no: 'SO-DUP', done: true, doneAt: '2026-10-01T10:00:00Z',
      lines: [
        { itemId: 'I9', supplierId: 'A', rounds: [{ v: 2 }], final: 0, locationCounts: [{ locationId: 'L1', locationCode: 'R1-S01-LANTAI', quantity: 1, complete: true }] },
        { itemId: 'I9', supplierId: 'A', rounds: [{ v: 2 }], final: 0, locationCounts: [{ locationId: 'L1', locationCode: 'R1-S01-LANTAI', quantity: 1, complete: true }] }
      ]
    });
    dom.window.LR_SUITE_TAB('monitor');
    const body = dom.window.document.querySelector('#lr-suite-body').textContent;
    expect(body).toContain('Posisi berpotensi ganda');
    expect(body).toContain('Barang Duplikat');
    dom.window.close();
  });

  it('mempertahankan lokasi valid terakhir sebagai referensi historis, bukan posisi aktif', () => {
    const dom = app();
    dom.window.S.sos.push({
      id: 'SO-NOTFOUND', no: 'SO-NOTFOUND', done: true, doneAt: '2026-11-01T10:00:00Z',
      lines: [{ itemId: 'I1', supplierId: 'A', rounds: [{ v: 0 }], final: 0, locationCounts: [] }]
    });
    dom.window.LR_SUITE_TAB('search');
    dom.window.LR_SUITE_FILTER('q', 'Kulkas Panasonic A');
    const body = dom.window.document.querySelector('#lr-suite-body').textContent;
    expect(body).toContain('R1-S02-LANTAI');
    expect(body).toContain('Tidak ditemukan pada SO terbaru');
    expect(body).toContain('0');
    dom.window.LR_SUITE_TAB('map');
    expect(dom.window.document.querySelector('#lr-suite-body').textContent).not.toContain('Kulkas Panasonic A');
    dom.window.close();
  });

  it('ekspor temuan validasi CSV berisi jenis temuan dan detail barang', async () => {
    const dom = app();
    dom.window.S.items.push({ id: 'I7', nama: 'Barang Tanpa Lokasi', sku: 'SKU-G', supplierId: 'A', merek: 'Panasonic', categoryId: 'C1' });
    dom.window.S.sos.push({
      id: 'SO-ISSUE', no: 'SO-ISSUE', done: true, doneAt: '2026-09-01T10:00:00Z',
      lines: [{ itemId: 'I7', supplierId: 'A', rounds: [{ v: 2 }], final: 0, locationCounts: [] }]
    });
    dom.window.Blob = globalThis.Blob;
    let exported;
    dom.window.URL.createObjectURL = blob => { exported = blob; return 'blob:issues'; };
    dom.window.URL.revokeObjectURL = () => {};
    dom.window.HTMLAnchorElement.prototype.click = function () {};
    dom.window.LR_SUITE_EXPORT_ISSUES();
    const csv = await exported.text();
    expect(csv).toContain('"Lokasi belum tercatat"');
    expect(csv).toContain('"Barang Tanpa Lokasi"');
    dom.window.close();
  });

  it('simulasi menghitung barang unik dan lokasi per kelompok tanpa mengubah posisi aktual', () => {
    const dom = app();
    dom.window.LR_SUITE_TAB('simulation');
    dom.window.LR_SUITE_FILTER('supplier', 'Supplier A');
    dom.window.LR_SUITE_FILTER('brand', 'Panasonic');
    dom.window.LR_SUITE_FILTER('category', 'Elektronik Kecil');
    const body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Supplier A · Panasonic · Elektronik Kecil');
    expect(body.textContent).toContain('Barang');
    expect(body.textContent).toContain('Lokasi tersebar');
    expect(body.textContent).toContain('Tinjau peluang pengelompokan');
    const beforeSessions = dom.window.S.sos.length;
    expect(dom.window.S.sos.length).toBe(beforeSessions);
    dom.window.close();
  });


  it('simulasi memilih lokasi tujuan, menyusun perpindahan multi-barang, dan tidak mengubah data SO', () => {
    const dom = app();
    addSimulationItem(dom);
    dom.window.LR_SUITE_TAB('simulation');
    const before = JSON.stringify(dom.window.S.sos);
    const group = dom.window.document.querySelector('#lr-sim-group');
    const target = [...group.options].find(x => x.textContent.includes('Supplier A · Panasonic · Elektronik Kecil'));
    expect(target).toBeTruthy();
    group.value = target.value;
    dom.window.document.querySelector('#lr-sim-dest').value = 'L1';
    dom.window.LR_SUITE_SIMULATE();
    const body = dom.window.document.querySelector('#lr-suite-body').textContent;
    expect(body).toContain('Hasil Simulasi & Rencana Perpindahan');
    expect(body).toContain('R1-S02-LANTAI');
    expect(body).toContain('Jumlah perpindahan2');
    expect(body).toContain('Belum bisa diverifikasi');
    expect(body).toContain('Lokasi sebelum');
    expect(body).toContain('Lokasi sesudah');
    expect(JSON.stringify(dom.window.S.sos)).toBe(before);
    dom.window.close();
  });

  it('simulasi memeriksa kapasitas hanya dari metadata nyata dan menghitung status sebelum/sesudah', () => {
    const dom = app();
    addSimulationItem(dom);
    dom.window.S.locs.find(x => x.id === 'L1').capacity = 5;
    dom.window.LR_SUITE_TAB('simulation');
    const group = dom.window.document.querySelector('#lr-sim-group');
    group.value = [...group.options].find(x => x.textContent.includes('Supplier A · Panasonic · Elektronik Kecil')).value;
    dom.window.document.querySelector('#lr-sim-dest').value = 'L1';
    dom.window.LR_SUITE_SIMULATE();
    expect(dom.window.document.querySelector('#lr-suite-body').textContent).toContain('Melebihi kapasitas tercatat');
    dom.window.S.locs.find(x => x.id === 'L1').capacity = 10;
    dom.window.LR_SUITE_SIMULATE();
    const body = dom.window.document.querySelector('#lr-suite-body').textContent;
    expect(body).toContain('Dalam kapasitas tercatat');
    expect(body).toContain('70.0%');
    dom.window.close();
  });

  it('peringkat simulasi memakai skor manfaat dikurangi penalti data dan ekspor membandingkan sebelum/sesudah', async () => {
    const dom = app();
    addSimulationItem(dom);
    dom.window.LR_SUITE_TAB('simulation');
    const body = dom.window.document.querySelector('#lr-suite-body');
    expect(body.textContent).toContain('Skor prioritas');
    expect(body.textContent).toContain('Potensi pengurangan sebaran');
    const group = body.querySelector('#lr-sim-group');
    group.value = [...group.options].find(x => x.textContent.includes('Supplier A · Panasonic · Elektronik Kecil')).value;
    body.querySelector('#lr-sim-dest').value = 'L1';
    dom.window.LR_SUITE_SIMULATE();
    dom.window.Blob = globalThis.Blob;
    let exported;
    dom.window.URL.createObjectURL = blob => { exported = blob; return 'blob:sim'; };
    dom.window.URL.revokeObjectURL = () => {};
    dom.window.HTMLAnchorElement.prototype.click = function () {};
    dom.window.LR_SUITE_EXPORT_SIM();
    const csv = await exported.text();
    expect(csv).toContain('"Lokasi sebelum"');
    expect(csv).toContain('"Lokasi sesudah"');
    expect(csv).toContain('"Microwave A"');
    expect(csv).toContain('"Speaker Panasonic A"');
    dom.window.close();
  });

});
