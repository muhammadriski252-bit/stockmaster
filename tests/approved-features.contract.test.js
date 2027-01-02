import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]);
const source = scripts.join('\n');
const advanced = readFileSync('advanced-features.js', 'utf8');
const fn = name => {
  const re = new RegExp('function ' + name + '\\s*\\(');
  const m = re.exec(source);
  if (!m) return '';
  const start = source.indexOf('{', m.index);
  let depth = 0, quote = '', escaped = false;
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === "'" || c === '"' || c === '\`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(m.index, i + 1);
  }
  return source.slice(m.index);
};

const invoke = (name, bindings = {}) => {
  const sandbox = { ...bindings };
  sandbox.S = { items: [], suppliers: [], locs: [], photos: [], sos: [], snaps: [], cats: [], brands: [], audit: [], queue: [], ...(bindings.S || {}) };
  new Script(fn(name) + '\n' + 'globalThis.__fn = ' + name + ';', { filename: 'runtime-' + name }).runInNewContext(sandbox);
  return sandbox.__fn;
};

describe('STOCKMASTER PRO — kontrak integrasi fitur SO', () => {
  it('seluruh JavaScript inline tetap valid', () => {
    expect(scripts.length).toBeGreaterThan(0);
    scripts.forEach((script, i) => expect(() => new Script(script, { filename: 'index.html:inline-' + i })).not.toThrow());
  });
  it('alur SO mempertahankan filter supplier dan kategori serta pencarian barang', () => {
    const body = fn('soPage');
    expect(body).toContain('ui.ssup');
    expect(body).toContain('ui.skat');
    expect(body).toContain('supOf(s,l)');
    expect(body).toContain('category===ui.skat');
    expect(body).toContain('hay.some');
  });
  it('Snapshot mempertahankan stok nol/negatif dan mencegah SKU/barcode ambigu', () => {
    const body = fn('snHTML') + fn('snTambah');
    expect(body).toContain('stok<0');
    expect(body).toContain('stok===0');
    expect(body).toContain('SKU ini dimiliki lebih dari satu barang');
    expect(body).toContain('Barcode ini digunakan lebih dari satu barang');
    expect(body).toContain('pnum(v,false)');
  });
  it('SO tidak dapat diarsipkan selama ada barang yang belum diperiksa', () => {
    const body = fn('doneSO');
    expect(body).toContain('l.recount');
    expect(body).not.toContain('hasil final belum dipilih');
    expect(body).toContain('perlu hitung ulang');
    expect(body).toContain('soTertahan(s)');
    expect(html.slice(html.indexOf('function soTertahan('))).toContain('barang belum dihitung');
  });
  it('nol otomatis diberi label tersendiri dan tidak menimpa item yang perlu recount', () => {
    const body = fn('autoZero');
    expect(body).toContain('!l.recount');
    expect(body).toContain('phys(l)==null');
    expect(body).toContain('l.auto=true');
  });
  it('scanner barcode memiliki dua jalur pembacaan', () => {
    const body = fn('readCode') + fn('scanFile') + fn('useCode');
    expect(body).toContain('BarcodeDetector');
    expect(body).toContain('ZXing');
    expect(body).toContain('Barcode belum terbaca');
    expect(body).toContain('useCode(k,code)');
  });
  it('pemeriksaan kelayakan SO memblokir hasil tidak sah dan memberi peringatan sebelum arsip', () => {
    const check = fn('soEligibility');
    const finish = fn('doneSO');
    expect(check).toContain('belum diperiksa; tetap kosong');
    expect(check).toContain('jumlah fisik final tidak valid');
    expect(check).toContain('Nomor seri/IMEI');
    expect(check).toContain('aksesoriTidakLengkap');
    expect(finish).toContain('Pemeriksaan kelayakan gagal');
    expect(finish).toContain('pemeriksaan kelayakan SO');
    expect(finish).toContain('PERINGATAN (tidak memblokir)');
  });

  it('arsip mendukung koreksi resmi dengan alasan dan jejak perubahan', () => {
    const body = fn('saveRev');
    expect(body).toContain('if(!why)');
    expect(body).toContain('l.revisi');
    expect(body).toContain('audit("koreksi arsip"');
    expect(body).toContain('syncSODiffNotes');
  });
  it('analitik membandingkan dua sesi tanpa mengubah hasil arsip', () => {
    const body = fn('anBandingkan');
    expect(body).toContain('AN.cmpA');
    expect(body).toContain('AN.cmpB');
    expect(body).toContain('Hanya membaca arsip');
  });
  it('pemeriksaan integritas tersedia', () => {
    expect(fn('cekInteg')).toContain('valid(S)');
    expect(fn('cekInteg')).toContain('integ(S)');
    expect(source).toContain('cekInteg()');
  });
  it('jadwal SO menampilkan status dan progres per supplier', () => {
    const body = fn('soScheduleProgress');
    expect(body).toContain('Belum dimulai');
    expect(body).toContain('Berjalan');
    expect(body).toContain('Selesai');
    expect(body).toContain('supplier');
    expect(body).toContain('afterSchedule');
  });
  it('jadwal SO disimpan sebagai data akun dan disinkronkan lintas perangkat', () => {
    expect(source).toContain('soSchedules:[]');
    expect(source).toContain('"soSchedules"');
    expect(fn('soScheduleRead')).toContain('S.soSchedules');
    expect(fn('soScheduleWrite')).toContain('save("jadwal_so_supplier")');
    expect(fn('soScheduleAdd')).toContain('!AU||AU.role!=="admin"');
    expect(fn('soScheduleEdit')).toContain('!AU||AU.role!=="admin"');
    expect(fn('soScheduleDelete')).toContain('!AU||AU.role!=="admin"');
  });
  it('scanner memeriksa kualitas foto tanpa memblokir pemeriksaan manual dan membedakan jenis bukti', () => {
    expect(source).toContain('function assessPhotoQuality(img)');
    expect(source).toContain('Perlu foto ulang');
    expect(source).toContain('OK: tetap gunakan foto dan lanjutkan pemeriksaan (termasuk manual). Batal: ambil foto ulang.');
    expect(fn('scanFile')).toContain('quality.status!=="Layak"&&!confirm(');
    expect(fn('scanFile')).toContain('Silakan ambil foto ulang');
    expect(source).toContain('value="Identifikasi"');
    expect(source).toContain('value="Dokumentasi"');
    expect(source).toContain('value="Kondisi"');
    expect(source).toContain('quality,...(putaran?{putaran}:{})');
    expect(source).toContain('apakah barang/label utama terlihat utuh dan tidak terpotong atau tertutup?');
  });

  it('SO dapat mencatat nomor seri dan kelengkapan aksesori secara opsional dengan jejak audit', () => {
    const body = fn('buktiBox');
    const saveBody = fn('saveBukti');
    expect(body).toContain('id="bk_serials"');
    expect(body).toContain('id="bk_acc"');
    expect(body).toContain('Lengkap');
    expect(body).toContain('Tidak lengkap');
    expect(saveBody).toContain('serialNumbers');
    expect(saveBody).toContain('split(/\\r?\\n/)');
    expect(saveBody).toContain('accessoryCheck');
    expect(saveBody).toContain('nomorSeri:l.serialNumbers||[]');
    const archive = fn('arcDetail');
    expect(archive).toContain('l.serialNumbers.join');
    expect(archive).toContain('l.accessoryCheck.status');
  });

  it('laporan final hanya memuat sesi yang sudah disahkan dan menyertakan keputusan serta rekonsiliasi Admin', () => {
    const body = fn('lpData');
    expect(body).toContain('finalOnly=LP.j==="final"');
    expect(body).toContain('if(finalOnly&&!soIsLocked(s))return');
    expect(body).toContain('decision?.status||"Belum diputuskan"');
    expect(body).toContain('"Status Rekonsiliasi"');
  });
  it('pusat kontrol Admin merangkum tahap persetujuan, keputusan, rekonsiliasi, dan validasi', () => {
    const body = fn('soAdminControlPanel');
    expect(body).toContain('stats.pending');
    expect(body).toContain('stats.reviewed');
    expect(body).toContain('stats.final');
    expect(body).toContain('stats.follow');
    expect(body).toContain('stats.undecided');
    expect(body).toContain('stats.recon');
    expect(body).toContain('stats.blocked');
    expect(source).toContain('${soAdminControlPanel()}');
    expect(body).toContain('Progres hitung');
  });

  it('barcode yang tidak dikenali masuk antrean SO dan pemindaian berulang tidak menggandakan kode', () => {
    const record = fn('recordUnknownScan');
    const scan = fn('useCode');
    expect(record).toContain('s.scanReviewQueue');
    expect(record).toContain('skey(x.code)===key');
    expect(record).toContain('q.attempts=(q.attempts||1)+1');
    expect(record).toContain('audit("barcode belum teridentifikasi"');
    expect(scan).toContain('recordUnknownScan(s,code)');
    expect(fn('unknownScanBox')).toContain('Menunggu Admin');
  });
  it('hasil tinjauan barcode hanya dapat disimpan Admin dengan catatan dan jejak audit', () => {
    const review = fn('reviewUnknownScan');
    const saveReview = fn('saveUnknownScanReview');
    expect(review).toContain('AU.role!=="admin"');
    expect(saveReview).toContain('AU.role!=="admin"');
    expect(saveReview).toContain('if(!note)');
    expect(saveReview).toContain('q.history.push(entry)');
    expect(saveReview).toContain('audit("tinjau barcode belum teridentifikasi"');
    expect(saveReview).toContain('Data katalog dan Snapshot tidak diubah.');
  });

  it('foto kardus menyediakan OCR lokal opsional dan pencarian manual sebagai fallback', () => {
    expect(source).toContain('async function readCartonText(file)');
    expect(source).toContain('window.TextDetector');
    expect(source).toContain('Masukkan tulisan/model pada kardus');
    expect(source).toContain('ui.lq=typed.trim()');
    expect(source).toContain('Cocokkan hasilnya sebelum memilih barang');
  });


  it('hasil pencarian teks kardus menampilkan foto referensi katalog untuk konfirmasi manusia', () => {
    const body = fn('outRows');
    expect(body).toContain('referenceThumb(x.id)');
    expect(body).toContain('Belum ada foto referensi');
    expect(body).toContain('Pilih');
  });


  it('Admin dapat mencocokkan barcode tak dikenal ke alias barang katalog tanpa mengubah Snapshot', () => {
    const candidates = fn('unknownBarcodeCandidates');
    const map = fn('mapUnknownBarcode');
    expect(fn('reviewUnknownScan')).toContain('unknownBarcodeCandidates');
    expect(candidates).toContain('referenceThumb(x.id)');
    expect(candidates).toContain('mapUnknownBarcode');
    expect(map).toContain('AU.role!=="admin"');
    expect(map).toContain('barcodeOwner(q.code,it.id)');
    expect(map).toContain('it.barcodes.push(q.code)');
    expect(map).toContain('if(!confirm(');
    expect(map).toContain('Catatan Admin untuk keputusan pencocokan barcode (wajib)');
    expect(map).toContain('Snapshot dan hasil fisik SO tidak berubah.');
  });

  
  it('foto bukti SO mencatat konfirmasi visual objek/label dan menandai yang belum terkonfirmasi', () => {
    const body = fn('addPhoto');
    expect(body).toContain('if(id.startsWith("so:"))');
    expect(body).toContain('apakah barang/label utama terlihat utuh dan tidak terpotong atau tertutup?');
    expect(body).toContain('quality.visualStatus=visualOK?"Layak":"Perlu ditinjau"');
    expect(body).toContain('label/objek belum dikonfirmasi secara visual');
    expect(source).toContain('Pemeriksaan visual: ');
    expect(source).toContain('Pemeriksaan visual belum tercatat');
  });

  it('foto bukti berkualitas rendah memberi pilihan simpan untuk pemeriksaan manual atau ambil ulang', () => {
    const body = fn('addPhoto');
    expect(body).toContain('quality.status!=="Layak"&&!confirm(');
    expect(body).toContain('tetap simpan foto untuk pemeriksaan manual');
    expect(body).toContain('Foto tidak disimpan. Silakan ambil ulang jika diperlukan.');
    expect(body).toContain('quality,...(putaran?{putaran}:{})');
  });


  it('penghitungan fisik menyimpan putaran dan hasil final yang dipilih', () => {
    const line = { rounds: [], recount: true, auto: true, sys: 3 };
    const session = { id: 'so-1', done: false, lines: [line] };
    const logs = [];
    const bindings = {
      S: { sos: [session] }, ui: {}, $: () => ({ value: '3' }),
      soKey: () => 'so-1:0', audit: (...x) => logs.push(x),
      save: () => {}, render: () => {}, toast: () => {}, alert: () => {}
    };
    invoke('cnt', bindings)(0, 0);
    expect(line.rounds).toHaveLength(1);
    expect(line.rounds[0].v).toBe(3);
    expect(line.recount).toBe(false);
    expect(line.auto).toBe(false);
    invoke('fin', bindings)(0, 0, 0);
    expect(line.final).toBe(0);
    expect(logs.some(x => x[0] === 'hitung fisik')).toBe(true);
    expect(logs.some(x => x[0] === 'pilih hasil final')).toBe(true);
  });

  it('barang tidak ditemukan wajib memiliki catatan, fisik nol, dan jejak audit', () => {
    const line = { rounds: [], note: '', recount: false, auto: false };
    const session = { id: 'so-2', done: false, lines: [line] };
    const logs = [], saved = [];
    const bindings = {
      S: { sos: [session] }, prompt: () => 'Tidak ada pada lokasi yang ditetapkan',
      alert: () => {}, soKey: () => 'so-2:0',
      audit: (...x) => logs.push(x), save: x => saved.push(x),
      render: () => {}, toast: () => {}
    };
    invoke('notFound', bindings)(0, 0);
    expect(line.rounds[0]).toMatchObject({ v: 0, nf: true, note: 'Tidak ada pada lokasi yang ditetapkan' });
    expect(line.notFoundNote).toBe('Tidak ada pada lokasi yang ditetapkan');
    expect(line.note).toContain('Tidak ditemukan:');
    expect(logs[0][0]).toBe('barang tidak ditemukan');
    expect(saved).toContain('tidak_ditemukan');
  });

  it('pemindaian kode lokasi mengisi lokasi ditemukan pada bukti SO', () => {
    const location = { id: 'loc-1', kode: 'R1-S2-T1', nama: 'Rak 1 Sekat 2 Tingkat 1', status: 'Aktif' };
    const field = { value: '', dispatchEvent: () => { field.dispatched = true; } };
    const bindings = {
      live: key => key === 'locs' ? [location] : [],
      skey: x => String(x || '').trim().toLowerCase(),
      $: id => id === 'bk_loc' ? field : null,
      Event: function Event(type) { this.type = type; this.bubbles = true; },
      toast: () => {}, alert: () => {}, render: () => {},
      S: { sos: [] }, ui: {}
    };
    invoke('useCode', bindings)('loc', 'R1-S2-T1');
    expect(field.value).toBe('loc-1');
    expect(field.dispatched).toBe(true);
  });

  it('barang katalog di luar daftar dapat ditambahkan dengan saldo Snapshot yang benar dan tanpa duplikasi', () => {
    const item = { id: 'item-1', sku: 'SKU-1', nama: 'Televisi 32 inci', barcodes: ['899001'] };
    const line = [];
    const session = { id: 'so-3', snap: 'snap-1', done: false, lines: line };
    const logs = [];
    const bindings = {
      S: { sos: [session], items: [item], snaps: [{ nomor: 'snap-1', lines: [{ itemId: 'item-1', stok: -2, kode: 'SKU-1', supplier: 'Supplier A' }] }] },
      ui: {}, skey: x => String(x || '').trim().toLowerCase(),
      itemBarcodes: x => x.barcodes || [], soKey: () => 'so-3:0',
      audit: (...x) => logs.push(x), save: () => {}, render: () => {}, toast: () => {},
      supName: () => 'Supplier A'
    };
    const add = invoke('addOut', bindings);
    add(0, 'item-1');
    expect(session.lines).toHaveLength(1);
    expect(session.lines[0]).toMatchObject({ itemId: 'item-1', sys: -2, luar: true, tambahanSnapshot: false });
    add(0, 'item-1');
    expect(session.lines).toHaveLength(1);
    expect(logs).toHaveLength(1);
  });

  it('barang temuan yang belum terdaftar dicatat terpisah dengan saldo pembanding nol', () => {
    const session = { id: 'so-4', done: false, lines: [] };
    const values = { tmp_name: { value: 'Kipas model baru' }, tmp_brand: { value: 'Merek X' }, tmp_supplier: { value: 'Supplier B' } };
    const logs = [], saved = [];
    const bindings = {
      S: { sos: [session] }, ui: {}, $: id => values[id] || null,
      live: () => [], soKey: () => 'so-4:0',
      audit: (...x) => logs.push(x), save: x => saved.push(x),
      render: () => {}, toast: () => {}
    };
    invoke('addTempOut', bindings)(0);
    expect(session.lines).toHaveLength(1);
    expect(session.lines[0]).toMatchObject({ sys: 0, unregistered: true, tambahanSnapshot: true, supplier: 'Supplier B' });
    expect(logs[0][0]).toBe('tambah barang temuan sementara');
    expect(saved).toContain('tambah_barang_temuan');
  });



  it('jumlah barang yang sama dicatat per lokasi, dijumlahkan, dan scan ulang tidak menggandakan', () => {
    const locations = [
      { id: 'loc-a', kode: 'R1-S1-T1', nama: 'Rak 1 Sekat 1 Tingkat 1', status: 'Aktif' },
      { id: 'loc-b', kode: 'R1-S2-T1', nama: 'Rak 1 Sekat 2 Tingkat 1', status: 'Aktif' },
      { id: 'loc-c', kode: 'R1-S3-T1', nama: 'Rak 1 Sekat 3 Tingkat 1', status: 'Aktif' }
    ];
    const line = { rounds: [], locationCounts: [], final: null, auto: false, recount: false };
    const session = { id: 'so-7', done: false, lines: [line] };
    const fields = { bk_loc: { value: 'loc-a' }, bk_loc_qty: { value: '3' }, bk_loc_partial: { checked: false } };
    const logs = [];
    const bindings = {
      S: { sos: [session] }, $: id => fields[id] || null,
      soPositionRecord: (s,id) => {let r=(s.positionChecks||[]).find(x=>x.locationId===id);if(!r){if(!Array.isArray(s.positionChecks))s.positionChecks=[];r={locationId:id,status:"Belum diperiksa",history:[]};s.positionChecks.push(r)}return r;},
      live: key => key === 'locs' ? locations : [],
      phys: l => l.final == null ? null : l.rounds[l.final]?.v ?? null,
      confirm: () => true, soKey: () => 'so-7:0',
      audit: (...x) => logs.push(x), save: () => {}, render: () => {},
      buktiBox: () => {}, toast: () => {}, alert: () => {}
    };
    const saveCount = invoke('saveLocationCount', bindings);
    saveCount(0, 0);
    expect(line.locationCounts).toHaveLength(1);
    expect(line.rounds[0].v).toBe(3);
    expect(line.final).toBe(0);
    fields.bk_loc_qty.value = '3';
    saveCount(0, 0);
    expect(line.locationCounts).toHaveLength(1);
    expect(line.rounds).toHaveLength(1);
    fields.bk_loc.value = 'loc-b';
    fields.bk_loc_qty.value = '2';
    saveCount(0, 0);
    expect(line.locationCounts).toHaveLength(2);
    expect(line.rounds[1].v).toBe(5);
    expect(line.final).toBe(1);
    expect(line.temuNama).toContain('R1-S1-T1');
    expect(line.temuNama).toContain('R1-S2-T1');
    expect(logs[3][3].totalSebelumnya).toBe(3);
    fields.bk_loc.value = 'loc-c';
    fields.bk_loc_qty.value = '1';
    fields.bk_loc_partial.checked = true;
    saveCount(0, 0);
    expect(line.locationCounts).toHaveLength(3);
    expect(line.locationCounts[2].complete).toBe(false);
    expect(line.rounds[2].v).toBe(6);
    const eligibility = invoke('soEligibility', { aktif: s => s.lines, S: { locs: locations }, phys: l => l.rounds[l.final]?.v ?? null })(session);
    expect(eligibility.blocking.some(x => x.includes('Belum selesai dihitung'))).toBe(true);
    expect(fn('buktiBox')).toContain('Simpan jumlah lokasi');
    expect(fn('buktiBox')).toContain('Scan ulang akan menampilkan jumlah tersimpan');
    expect(fn('buktiBox')).toContain('locCountHistory');
  });


  it('perubahan jumlah lokasi membuka ulang status posisi yang sebelumnya selesai', () => {
    const line = { rounds: [{ v: 3 }], final: 0, auto: false, recount: false,
      locationCounts: [{ locationId: 'loc-a', locationCode: 'R1-S1-T1', locationName: 'R1-S1-T1', quantity: 3, complete: true }] };
    const session = { id: 'so-reopen', done: false, lines: [line],
      positionChecks: [{ locationId: 'loc-a', status: 'Selesai diperiksa', completedAt: '2026-12-23T10:00:00.000Z', history: [] }] };
    const fields = { bk_loc: { value: 'loc-a' }, bk_loc_qty: { value: '4' }, bk_loc_partial: { checked: false } };
    const logs = [];
    invoke('saveLocationCount', {
      S: { sos: [session] }, $: id => fields[id] || null,
      soPositionRecord: (s,id) => s.positionChecks.find(x => x.locationId === id),
      live: () => [{ id: 'loc-a', kode: 'R1-S1-T1', nama: 'Rak 1', status: 'Aktif' }],
      phys: l => l.rounds[l.final]?.v ?? null, confirm: () => true, soKey: () => 'so-reopen:0',
      audit: (...x) => logs.push(x), save: () => {}, render: () => {}, buktiBox: () => {}, toast: () => {}, alert: () => {}
    })(0, 0);
    expect(session.positionChecks[0].status).toBe('Sedang diperiksa');
    expect(session.positionChecks[0].completedAt).toBeNull();
    expect(line.rounds[1].v).toBe(4);
    expect(logs.some(x => x[0] === 'buka ulang posisi setelah perubahan hitungan')).toBe(true);
  });


  it('penyimpanan hitungan lokasi memulai status posisi dan membuat jejak pemeriksaan', () => {
    const line = { rounds: [], final: null, locationCounts: [] };
    const session = { id: 'so-position-start', done: false, lines: [line], positionChecks: [] };
    const fields = { bk_loc: { value: 'loc-a' }, bk_loc_qty: { value: '2' }, bk_loc_partial: { checked: false } };
    const logs = [], saves = [];
    invoke('saveLocationCount', {
      S: { sos: [session] }, $: id => fields[id] || null,
      soPositionRecord: (s,id) => {let r=s.positionChecks.find(x=>x.locationId===id);if(!r){r={locationId:id,status:'Belum diperiksa',history:[]};s.positionChecks.push(r)}return r;},
      live: () => [{ id: 'loc-a', kode: 'R1-S1-T1', nama: 'Rak 1', status: 'Aktif' }],
      phys: () => null, confirm: () => true, soKey: () => 'so-position-start:0',
      audit: (...x) => logs.push(x), save: x => saves.push(x), render: () => {}, buktiBox: () => {}, toast: () => {}, alert: () => {}
    })(0, 0);
    expect(session.positionChecks[0].status).toBe('Sedang diperiksa');
    expect(session.positionChecks[0].startedAt).toBeTruthy();
    expect(logs.some(x => x[0] === 'mulai pemeriksaan posisi')).toBe(true);
    expect(saves).toContain('hitung_lokasi_so');
  });

  it('pemeriksaan kelayakan memblokir posisi yang sudah dimulai tetapi belum dituntaskan', () => {
    const session = { lines: [], positionChecks: [{ locationId: 'loc-a', status: 'Sedang diperiksa' }] };
    const result = invoke('soEligibility', {
      aktif: s => s.lines, S: { locs: [{ id: 'loc-a', kode: 'R1-S1-T1' }] }, phys: () => null
    })(session);
    expect(result.blocking).toContain('Posisi R1-S1-T1: pemeriksaan posisi belum diselesaikan');
  });

  it('scan ulang lokasi mengisi kembali jumlah yang sudah tersimpan, bukan menambahnya', () => {
    const line = { locationCounts: [{ locationId: 'loc-a', quantity: 4 }] };
    const session = { lines: [line] };
    const fields = { bk_loc: { value: 'loc-a' }, bk_loc_qty: { value: '' }, bk_loc_saved: { textContent: '' } };
    invoke('loadLocationCount', { S: { sos: [session] }, $: id => fields[id] || null })(0, 0);
    expect(fields.bk_loc_qty.value).toBe('4');
    expect(fields.bk_loc_saved.textContent).toContain('mengganti angka lokasi ini');
  });


  it('posisi yang baru dihitung sebagian diberi status belum selesai dan menghalangi pengesahan', () => {
    const session = { lines: [{
      nama: 'Kulkas', sys: 2, rounds: [{ v: 2 }], final: 0,
      locationCounts: [{ locationName: 'R1-S1-T1', quantity: 2, complete: false }]
    }], positionChecks: [{ locationId: 'loc-1', status: 'Sedang diperiksa' }] };
    const result = invoke('soEligibility', {
      aktif: s => s.lines,
      S: { locs: [{ id: 'loc-1', kode: 'R1-S1-T1' }] },
      phys: l => l.rounds[l.final]?.v ?? null
    })(session);
    expect(result.blocking.some(x => x.includes('Belum selesai dihitung'))).toBe(true);
    expect(source).toContain('Belum selesai dihitung</span>');
  });


  it('scan barcode lokasi SO menetapkan posisi aktif dan memulai progres posisi', () => {
    const session = { id: 'so-pos-1', done: false, lines: [] };
    const location = { id: 'loc-1', kode: 'R1-S1-T1', nama: 'Rak 1 Sekat 1 Tingkat 1', status: 'Aktif' };
    const logs = [], saves = [];
    const bindings = {
      S: { sos: [session], locs: [location] },
      live: key => key === 'locs' ? [location] : [],
      skey: x => String(x || '').trim().toLowerCase(),
      ui: { so: 0 }, soSetCurrentLocation: (i,id) => { session.currentLocationId=id;session.positionChecks=[{locationId:id,status:"Sedang diperiksa"}];logs.push(["mulai pemeriksaan posisi"]);saves.push("mulai_posisi_so"); }, audit: (...x) => logs.push(x), save: x => saves.push(x),
      render: () => {}, toast: () => {}, alert: () => {}
    };
    invoke('useCode', bindings)('soLoc', 'r1-s1-t1');
    expect(session.currentLocationId).toBe('loc-1');
    expect(session.positionChecks[0].status).toBe('Sedang diperiksa');
    expect(logs[0][0]).toBe('mulai pemeriksaan posisi');
    expect(saves).toContain('mulai_posisi_so');
  });


  it('memulai posisi aktif mencatat waktu, status, riwayat, dan audit', () => {
    const session = { id: 'so-pos-start', done: false, positionChecks: [] };
    const logs = [], saves = [];
    invoke('soSetCurrentLocation', {
      S: { sos: [session], locs: [{ id: 'loc-a', kode: 'R2-S1-T1', nama: 'Rak 2', status: 'Aktif' }] },
      soPositionRecord: (s,id) => { let r=s.positionChecks.find(x=>x.locationId===id);if(!r){r={locationId:id,status:"Belum diperiksa",history:[]};s.positionChecks.push(r)}return r; },
      audit: (...x) => logs.push(x), save: x => saves.push(x), render: () => {}, toast: () => {}, alert: () => {}
    })(0, 'loc-a');
    expect(session.currentLocationId).toBe('loc-a');
    expect(session.positionChecks[0].status).toBe('Sedang diperiksa');
    expect(session.positionChecks[0].startedAt).toBeTruthy();
    expect(session.positionChecks[0].history).toHaveLength(1);
    expect(logs[0][0]).toBe('mulai pemeriksaan posisi');
    expect(saves).toContain('mulai_posisi_so');
  });

  it('status posisi mengikuti hitungan sebagian walau catatan posisi sebelumnya selesai', () => {
    const session = {
      lines: [{ locationCounts: [{ locationId: 'loc-a', complete: false }] }],
      positionChecks: [{ locationId: 'loc-a', status: 'Selesai diperiksa' }]
    };
    const state = invoke('soPositionState', { aktif: s => s.lines });
    expect(state(session, { id: 'loc-a' })).toBe('Belum selesai dihitung');
  });

  it('peta progres posisi menghitung status dan jumlah fisik per lokasi', () => {
    const session = {
      lines: [
        { locationCounts: [{ locationId: 'loc-1', quantity: 3, complete: true }] },
        { locationCounts: [{ locationId: 'loc-1', quantity: 2, complete: true }] },
        { locationCounts: [{ locationId: 'loc-2', quantity: 1, complete: false }] }
      ],
      positionChecks: [{ locationId: 'loc-1', status: 'Selesai diperiksa' }]
    };
    const bindings = {
      S: { locs: [
        { id: 'loc-1', kode: 'R1-S1-T1', nama: 'Rak 1', status: 'Aktif' },
        { id: 'loc-2', kode: 'R1-S2-T1', nama: 'Rak 1', status: 'Aktif' }
      ] },
      aktif: s => s.lines,
      soPositionState: (s,loc) => { const r=(s.positionChecks||[]).find(x=>x.locationId===loc.id);return s.lines.some(l=>(l.locationCounts||[]).some(x=>x.locationId===loc.id&&x.complete===false))?"Belum selesai dihitung":r?.status||"Belum diperiksa"; },
      esc: x => String(x ?? ''),
      table: (heads, rows) => '<table>' + rows + '</table>'
    };
    const html = invoke('soLocationProgress', bindings)(0, session);
    expect(html).toContain('50% selesai');
    expect(html).toContain('Selesai diperiksa');
    expect(html).toContain('Belum selesai dihitung');
    expect(html).toContain('5 unit');
    expect(html).toContain('1 unit');
  });

  it('posisi tidak dapat diselesaikan selama ada hitungan sebagian', () => {
    const session = {
      done: false, lines: [{ nama: 'Kulkas', locationCounts: [{ locationId: 'loc-1', complete: false }] }],
      positionChecks: [{ locationId: 'loc-1', status: 'Sedang diperiksa', history: [] }]
    };
    const alerts = [];
    invoke('soFinishLocation', {
      S: { sos: [session], locs: [{ id: 'loc-1', kode: 'R1-S1-T1' }] },
      aktif: s => s.lines, soPositionRecord: (s,id) => s.positionChecks.find(x=>x.locationId===id), alert: x => alerts.push(x), confirm: () => true,
      audit: () => {}, save: () => {}, render: () => {}, toast: () => {}
    })(0, 'loc-1');
    expect(alerts[0]).toContain('Posisi belum bisa diselesaikan');
    expect(session.positionChecks[0].status).toBe('Sedang diperiksa');
  });

  it('posisi selesai setelah konfirmasi dan tersimpan dalam riwayat audit', () => {
    const session = {
      id: 'so-pos-2', done: false, lines: [],
      positionChecks: [{ locationId: 'loc-1', status: 'Sedang diperiksa', history: [] }]
    };
    const logs = [], saves = [];
    invoke('soFinishLocation', {
      S: { sos: [session], locs: [{ id: 'loc-1', kode: 'R1-S1-T1' }] },
      aktif: s => s.lines, soPositionRecord: (s,id) => s.positionChecks.find(x=>x.locationId===id), alert: () => {}, confirm: () => true,
      audit: (...x) => logs.push(x), save: x => saves.push(x),
      render: () => {}, toast: () => {}
    })(0, 'loc-1');
    expect(session.positionChecks[0].status).toBe('Selesai diperiksa');
    expect(session.positionChecks[0].completedAt).toBeTruthy();
    expect(logs[0][0]).toBe('selesaikan pemeriksaan posisi');
    expect(saves).toContain('selesai_posisi_so');
  });


  it('sinkronisasi SO menggabungkan progres posisi, jumlah per lokasi, dan antrean barcode tanpa duplikasi', () => {
    const at1 = '2026-12-23T10:00:00.000Z', at2 = '2026-12-23T10:05:00.000Z';
    const server = {
      done: false, lines: [{
        itemId: 'item-1', rounds: [], final: null, recount: false,
        locationCounts: [{ locationId: 'loc-a', locationName: 'R1-S1-T1', quantity: 2, complete: true, updatedAt: at1 }]
      }],
      positionChecks: [{ locationId: 'loc-a', status: 'Sedang diperiksa', updatedAt: at1, history: [{ at: at1, status: 'Sedang diperiksa' }] }],
      currentLocationId: 'loc-a', currentLocationAt: at1,
      scanReviewQueue: [{ id: 'q1', code: 'ABC-1', attempts: 2, status: 'Menunggu Pemeriksaan', firstSeen: at1, lastSeen: at1, history: [] }]
    };
    const local = {
      done: false, lines: [{
        itemId: 'item-1', rounds: [], final: null, recount: false,
        locationCounts: [
          { locationId: 'loc-a', locationName: 'R1-S1-T1', quantity: 4, complete: true, updatedAt: at2 },
          { locationId: 'loc-b', locationName: 'R1-S2-T1', quantity: 1, complete: false, countedAt: at2 }
        ]
      }],
      positionChecks: [{ locationId: 'loc-a', status: 'Selesai diperiksa', updatedAt: at2, completedAt: at2, history: [{ at: at2, status: 'Selesai diperiksa' }] }],
      currentLocationId: 'loc-b', currentLocationAt: at2,
      scanReviewQueue: [{ id: 'q1', code: 'abc-1', attempts: 3, status: 'Menunggu Pemeriksaan', firstSeen: at1, lastSeen: at2, history: [] }]
    };
    const merged = invoke('mergeSO', {
      lkey: l => String(l.itemId || l.kode), rkey: r => r ? [r.at, r.v, !!r.nf].join('|') : '',
      skey: x => String(x || '').trim().toLowerCase(),
      S: { photos: [] }, SY: { rev: {} }
    })('so-sync', local, server);
    expect(merged.lines[0].locationCounts).toHaveLength(2);
    expect(merged.lines[0].locationCounts.find(x => x.locationId === 'loc-a').quantity).toBe(4);
    expect(merged.lines[0].locationCounts.find(x => x.locationId === 'loc-b').complete).toBe(false);
    expect(merged.positionChecks[0].status).toBe('Selesai diperiksa');
    expect(merged.currentLocationId).toBe('loc-b');
    expect(merged.scanReviewQueue).toHaveLength(1);
    expect(merged.scanReviewQueue[0].attempts).toBe(3);
  });


  it('laporan Scanner menampilkan rincian jumlah per lokasi, status posisi, dan bukti foto', () => {
    const session = {
      id: 'so-report', no: 'SO-REPORT', done: true, lines: [{
        sku: 'TV-01', nama: 'Televisi', itemId: 'item-1', sys: 5, rounds: [{ v: 5 }], final: 0,
        locationCounts: [
          { locationId: 'loc-a', locationCode: 'R1-S1-T1', locationName: 'Rak 1 Sekat 1 Tingkat 1', quantity: 3, complete: true },
          { locationId: 'loc-b', locationCode: 'R1-S2-T1', locationName: 'Rak 1 Sekat 2 Tingkat 1', quantity: 2, complete: false }
        ]
      }],
      positionChecks: [{ locationId: 'loc-a', status: 'Selesai diperiksa' }]
    };
    const report = invoke('lpData', {
      LP: { j: 'scanner', sup: '', brand: '', from: '', to: '' },
      doneList: () => [session], day: () => '2026-12-23', ended: () => '2026-12-23T10:00:00.000Z',
      supOf: () => 'Supplier A', lpIn: () => true, phys: l => l.rounds[l.final]?.v ?? null,
      soKey: (s,j) => 'so:' + s.id + ':' + j,
      S: { locs: [
        { id: 'loc-a', kode: 'R1-S1-T1' }, { id: 'loc-b', kode: 'R1-S2-T1' }
      ], photos: [{ item: 'so:so-report:0', del: null }] }
    })();
    expect(report.h).toContain('Jumlah fisik lokasi');
    expect(report.r).toHaveLength(2);
    expect(report.r[0]).toContain('R1-S1-T1');
    expect(report.r[0]).toContain(3);
    expect(report.r[0]).toContain('Selesai diperiksa');
    expect(report.r[0]).toContain(1);
    expect(report.r[1]).toContain('Belum selesai dihitung');
    expect(report.r[1]).toContain(2);
  });

  it('barcode berulang yang belum dikenal hanya membuat satu antrean dan menambah jumlah percobaan', () => {
    const session = { id: 'so-5', done: false, scanReviewQueue: [] };
    const logs = [], saves = [];
    const bindings = {
      S: { sos: [session] }, uid: () => 'unknown-1',
      skey: x => String(x || '').trim().toLowerCase(),
      audit: (...x) => logs.push(x), save: x => saves.push(x), toast: () => {}
    };
    const record = invoke('recordUnknownScan', bindings);
    record(session, 'ABC-123');
    record(session, ' abc-123 ');
    expect(session.scanReviewQueue).toHaveLength(1);
    expect(session.scanReviewQueue[0]).toMatchObject({ code: 'ABC-123', attempts: 2, status: 'Menunggu Pemeriksaan' });
    expect(logs).toHaveLength(2);
    expect(saves).toHaveLength(2);
  });

  it('hasil scan barang diarahkan ke baris sesi, barang luar daftar, atau antrean Admin tanpa tambah otomatis', () => {
    const run = (lines, catalog) => {
      const session = { id: 'so-6', done: false, lines };
      const ui = { so: 0 };
      const unknown = [];
      const bindings = {
        S: { sos: [session], items: catalog }, ui,
        skey: x => String(x || '').trim().toLowerCase(),
        itemBarcodes: x => x.barcodes || [],
        aktif: s => s.lines.filter(l => !l.batal),
        live: key => key === 'items' ? catalog : [],
        recordUnknownScan: (s, code) => unknown.push({ id: s.id, code }),
        render: () => {}, toast: () => {}, alert: () => {}
      };
      invoke('useCode', bindings)('so', 'CODE-1');
      return { session, ui, unknown };
    };
    const listed = run([{ sku: 'CODE-1', rounds: [] }], []);
    expect(listed.ui.sq).toBe('CODE-1');
    expect(listed.session.lines).toHaveLength(1);
    const outside = run([], [{ id: 'item-2', sku: 'CODE-1', nama: 'Barang katalog', barcodes: [] }]);
    expect(outside.ui.lsid).toBe('so-6');
    expect(outside.ui.lq).toBe('CODE-1');
    expect(outside.session.lines).toHaveLength(0);
    const unknown = run([], []);
    expect(unknown.unknown).toEqual([{ id: 'so-6', code: 'CODE-1' }]);
    expect(unknown.session.lines).toHaveLength(0);
  });

  it('bukti kondisi barang rusak dipisahkan dari hasil jumlah fisik', () => {
    const bukti = fn('buktiBox'), jenis = fn('pilihJenis'), photo = fn('addPhoto');
    expect(bukti).toContain('pilihJenis(l)');
    expect(jenis).toContain('value="Kondisi"');
    expect(photo).toContain('type,at:new Date().toISOString(),quality');
    expect(photo).toContain('S.photos.push(m)');
    expect(photo).toContain('photoLocationId');
    expect(photo).toContain('locationName');
    expect(source).toContain('x.locationName');
    expect(photo).not.toContain('rounds.push');
  });

  it('kandidat scanner hanya memakai foto referensi katalog, bukan foto kondisi atau dokumentasi', () => {
    const ref = fn('referenceThumb');
    expect(ref).toContain('photos(id).filter(r=>PT.includes(r.type))');
    expect(ref).toContain('r.type==="Utama"');
    expect(ref).toContain('r.type==="Depan kemasan"');
    expect(fn('outRows')).toContain('referenceThumb(x.id)');
    expect(fn('unknownBarcodeCandidates')).toContain('referenceThumb(x.id)');
    expect(fn('thumb')).toContain('L[0]');
  });


  it('barcode utama, banyak barcode, dan alias barang dipakai bersama oleh pencarian serta validasi duplikasi', () => {
    const body = fn('itemBarcodes');
    expect(body).toContain('i?.barcode');
    expect(body).toContain('i?.barcodes');
    expect(body).toContain('i?.aliases');
    expect(body).toContain('i?.alias');
    expect(fn('barcodeOwner')).toContain('itemBarcodes(i)');
  });

  it('audit nomor seri dan IMEI menelusuri sesi aktif serta arsip dan menandai duplikasi lintas sesi', () => {
    expect(advanced).toContain('["seri","Seri & IMEI"]');
    expect(advanced).toContain('function serialAuditPanel(d)');
    expect(advanced).toContain('window.sm96RenderSerialAudit=function()');
    expect(advanced).toContain('(d.sos||[]).filter(s=>s&&!s.del)');
    expect(advanced).toContain('counts.get(x.key)>1');
    expect(advanced).toContain('Arsip selesai');
    expect(advanced).toContain('Sesi aktif');
    expect(advanced).toContain('Pemeriksaan hanya membaca data');
  });

  it('pemeriksaan kualitas katalog mendeteksi barcode/alias berulang, spasi, dan karakter kontrol', () => {
    expect(advanced).toContain('withinItem.has(key)');
    expect(advanced).toContain('Barcode/alias berulang pada barang yang sama');
    expect(advanced).toContain('Barcode/alias memiliki spasi di awal/akhir');
    expect(advanced).toContain('Barcode/alias mengandung spasi atau karakter kontrol');
    expect(advanced).toContain('Barcode/alias ganda');
  });

  it('mode barang bernilai tinggi mewajibkan hasil checklist, menyimpan audit, dan menampilkan catatan pada arsip', () => {
    expect(advanced).toContain('Checklist barang bernilai tinggi');
    expect(advanced).toContain('Pilih hasil checklist barang bernilai tinggi sebelum menyimpan.');
    expect(advanced).toContain('highValueInspection={status:state,note,checkedAt');
    expect(advanced).toContain('pemeriksaan barang bernilai tinggi');
    expect(advanced).toContain('Riwayat checklist barang bernilai tinggi');
    expect(advanced).toContain('Belum tercatat');
  });

  it('audit nomor seri langsung dirender saat tab Seri & IMEI dibuka', () => {
    expect(advanced).toContain('if(activeTab==="seri"&&typeof sm96RenderSerialAudit==="function")sm96RenderSerialAudit()');
  });

  it('kelayakan SO memblokir checklist barang bernilai tinggi yang belum diperiksa dan memberi peringatan tindak lanjut', () => {
    const body = fn('soEligibility');
    expect(body).toContain('checklist barang bernilai tinggi belum diselesaikan');
    expect(body).toContain('pemeriksaan barang bernilai tinggi memerlukan tindak lanjut Admin');
    expect(body).toContain('catalogItem?.highValue');
  });

  it('kelayakan SO membandingkan nomor seri dengan sesi lain', () => {
    const body = fn('soEligibility');
    expect(body).toContain('globalSerials=new Map()');
    expect(body).toContain('juga tercatat pada sesi lain');
    expect(body).toContain('x.id!==so.id&&!x.del');
  });

  it('papan kerja Admin membuka formulir tinjauan untuk antrean barcode yang dipilih', () => {
    expect(advanced).toContain('sm96ReviewUnknownByIndex');
    expect(advanced).toContain('reviewUnknownScan(Number(sessionIndex),q.id)');
    expect(advanced).toContain('queueIndex:qi');
    expect(advanced).toContain('Tinjau barcode');
    expect(advanced).toContain('Identitas ditemukan');
    expect(advanced).toContain('Bukan barcode barang');
  });

  it('perbandingan SO mengelompokkan lokasi berdasarkan ID stabil, bukan nama tampilan', () => {
    expect(advanced).toContain('locationKey=loc.locationId||loc.locationCode||loc.locationName');
    expect(advanced).toContain('JSON.stringify([item,supplier,locationKey])');
  });

  it('laporan SO dan Scanner menyertakan status serta catatan checklist barang bernilai tinggi', () => {
    const body = fn('lpData');
    expect(body).toContain('highValueInspection?.status');
    expect(body).toContain('Pemeriksaan nilai tinggi');
    expect(body).toContain('highValueInspection?.note');
  });

});
