import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const advanced = readFileSync('advanced-features.js', 'utf8');
const worker = readFileSync('sw.js', 'utf8');

describe('STOCKMASTER PRO — fitur tambahan Admin', () => {
  it('modul fitur tambahan memiliki sintaks JavaScript valid', () => {
    expect(() => new Script(advanced, { filename: 'advanced-features.js' })).not.toThrow();
  });

  it('modul fitur tambahan terhubung ke navigasi dan renderer aplikasi', () => {
    expect(advanced).toContain('nav=navWithCenter;go=goWithCenter;render=renderWithCenter;');
    expect(advanced).toContain('Pusat Fitur Tambahan');
    expect(advanced).toContain('function paint()');
    expect(advanced).toContain('function tabBody(');
  });

  it('alat Admin mencakup pemeriksaan katalog, barang bernilai tinggi, konversi satuan, dan audit', () => {
    for (const token of ['function qualityPanel(', 'function highValuePanel(', 'function conversionPanel(', 'function historyPanel(', 'sm96SaveUnitConversion', 'sm96SetHighValue']) {
      expect(advanced).toContain(token);
    }
  });

  it('pencarian global mencakup katalog, supplier, kategori, lokasi, sesi, Snapshot, dan catatan', () => {
    for (const token of ['d.items', 'd.suppliers', 'd.cats', 'd.locs', 'd.sos', 'd.snaps', 'd.notes', 'sm96SearchEverywhere']) {
      expect(advanced).toContain(token);
    }
  });

  it('backup selektif menyertakan data Scanner dan antrean sinkronisasi', () => {
    for (const token of ['"scans"', '"queue"', '"imports"', '"purged"', 'sm96ExportSelected']) {
      expect(advanced).toContain(token);
    }
  });

  it('pembersihan foto lokal hanya dilakukan saat penyimpanan hampir penuh dan foto sudah tersinkron', () => {
    expect(advanced).toContain('usage/quota<0.9');
    expect(advanced).toContain('Date.now()-30*86400000');
    expect(advanced).toContain('keys.every(k=>!!SY.up[k])');
    expect(advanced).toContain('localCleanedAt');
  });

  it('modul Lokasi & Rak valid dan menyediakan delapan menu terpisah', () => {
    const locationModule = readFileSync('lokasi-rak.js', 'utf8');
    expect(() => new Script(locationModule, { filename: 'lokasi-rak.js' })).not.toThrow();
    for (const label of ['Dashboard', 'Scan Lokasi', 'Peta Lokasi', 'Cari Posisi Barang', 'Riwayat Posisi', 'Barang Sering Berpindah', 'Grafik & Statistik', 'Kelola Lokasi']) {
      expect(locationModule).toContain(label);
    }
    expect(locationModule).toContain('window.lokasiRakPage=function()');
  });

  it('hasil hitung Scanner otomatis membentuk riwayat posisi Lokasi & Rak tanpa input riwayat manual', () => {
    const scanner = readFileSync('scanner.js', 'utf8');
    expect(scanner).toContain('function scannerSaveEntry()');
    expect(scanner).toContain('scannerRecord(so,loc,true)');
    expect(scanner).toContain('scannerSyncSoLine(so,e)');
    expect(scanner).toContain('line.locationCounts=byLoc');
    expect(scanner).toContain('source:"Scanner"');
    expect(scanner).toContain('function scannerHandleCode(mode, code)');
    expect(scanner).toContain('if(mode==="location")');
    expect(readFileSync('lokasi-rak.js', 'utf8')).toContain('Tidak perlu mengisi riwayat lokasi secara manual');
    expect(readFileSync('lokasi-rak.js', 'utf8')).toContain('s.done===true');
    expect(readFileSync('lokasi-rak.js', 'utf8')).not.toContain('(S.scans||[])');
  });

  it('Lokasi & Rak menyediakan filter supplier, kategori, periode, sesi, area, rak, tingkat, dan sekat', () => {
    const locationModule = readFileSync('lokasi-rak.js', 'utf8');
    for (const token of ['LOKASI_RAK.category', 'LOKASI_RAK.period', 'LOKASI_RAK.session', 'LOKASI_RAK.area', 'LOKASI_RAK.rack', 'LOKASI_RAK.tier', 'LOKASI_RAK.section', 'Semua kategori', 'Semua sekat']) {
      expect(locationModule).toContain(token);
    }
  });

  it('ekspor dan tabel riwayat menampilkan struktur lokasi lengkap', () => {
    const locationModule = readFileSync('lokasi-rak.js', 'utf8');
    for (const token of ['"Area","Rak","Tingkat","Sekat"', 'x.area,x.rack,x.tier,x.section', 'Struktur lokasi belum tercatat']) {
      expect(locationModule).toContain(token);
    }
  });

  it('grafik perpindahan menghitung transisi antar sesi, bukan jumlah catatan posisi', () => {
    const locationModule = readFileSync('lokasi-rak.js', 'utf8');
    expect(locationModule).toContain('transitions.push({fromSO:z.prev.soId,toSO:x.soId');
    expect(locationModule).toContain('x.transitions.filter(t=>t.toSO===s.id).length');
    expect(locationModule).toContain('LOKASI_RAK.category=this.value');
  });

  it('service worker menyimpan aset aplikasi yang benar dan mengecualikan Supabase dari cache', () => {
    expect(() => new Script(worker, { filename: 'sw.js' })).not.toThrow();
    expect(worker).toContain('"./advanced-features.js"');
    expect(worker).toContain('if(u.hostname.endsWith("supabase.co"))return');
    expect(worker).toMatch(/const V = "stockmaster-v\d+"/);
  });

  it('pusat kontrol operasional menampilkan peringatan berdasarkan ambang dan antrean sinkron', () => {
    expect(advanced).toContain('function summaryPanel(');
    expect(advanced).toContain('pendingSync');
    expect(advanced).toContain('photoReview');
    expect(advanced).toContain('Antrean barcode menunggu Admin');
    expect(advanced).toContain("sm96Tab('kesehatan')");
  });

  it('arsip lama dapat ditandai dan tanda dapat dibatalkan tanpa menghapus arsip', () => {
    expect(advanced).toContain('function archivePanel(');
    expect(advanced).toContain('sm96MarkOldArchives');
    expect(advanced).toContain('sm96UnmarkOldArchive');
    expect(advanced).toContain('delete m.oldArchive[id]');
  });

  it('konversi satuan dipakai saat menyimpan hitungan fisik lokasi', () => {
    expect(advanced).toContain('typeof buktiBox==="function"');
    expect(advanced).toContain('typeof saveLocationCount==="function"');
    expect(advanced).toContain('qty.value=String(raw*factor)');
    expect(advanced).toContain('finally{if(qty.isConnected)qty.value=original;}');
    expect(advanced).toContain('refreshedUnit.value=unit;refreshedQty.value=original;');
    expect(advanced).toContain('sm96SaveUnitConversion');
  });


  it('preferensi kepadatan tampilan disimpan lokal dan tidak masuk data bersama', () => {
    expect(advanced).toContain('stockmaster-display-density');
    expect(advanced).toContain('Preferensi tampilan lokal disimpan.');
    expect(advanced).not.toContain('meta().displayDensity');
  });


  it('pusat fitur tambahan menyediakan antrean recount terarah tanpa mengubah hasil SO', () => {
    expect(advanced).toContain('["recount","Recount terarah"]');
    expect(advanced).toContain('function recountPanel(d)');
    expect(advanced).toContain('l.recount||state==="Perlu Recount"');
    expect(advanced).toContain('sm96OpenRecountByIndex');
    expect(advanced).toContain('ui.so=Number(i)');
  });


  it('pemeriksaan kualitas katalog mendeteksi SKU ganda dan referensi supplier/kategori putus', () => {
    expect(advanced).toContain('SKU/kode ganda');
    expect(advanced).toContain('Referensi supplier tidak ditemukan');
    expect(advanced).toContain('Referensi kategori tidak ditemukan');
    expect(advanced).toContain('Barcode/alias ganda');
    expect(advanced).toContain('Tidak ada masalah pada pemeriksaan dasar.');
  });


  it('papan kerja tindak lanjut memuat antrean SO, recount, barcode, dan penanganan terbuka', () => {
    expect(advanced).toContain('function reminderPanel(d)');
    expect(advanced).toContain('Barang perlu recount');
    expect(advanced).toContain('Barcode belum teridentifikasi');
    expect(advanced).toContain('Penanganan barang terbuka');
    expect(advanced).toContain('sm96OpenRecountByIndex');
  });

  it('perbandingan SO menghitung per barang, supplier, dan lokasi dari dua arsip', () => {
    expect(advanced).toContain('function comparisonPanel(d)');
    expect(advanced).toContain('window.sm96CompareSessions');
    expect(advanced).toContain('locationCounts');
    expect(advanced).toContain('supplier');
    expect(advanced).toContain('Perubahan');
    expect(advanced).toContain('bukan penyesuaian stok');
  });


  it('pencarian global membuka sesi yang dipilih secara langsung dan memakai indeks aman', () => {
    expect(advanced).toContain('globalSearchRows=rows.slice(0,100)');
    expect(advanced).toContain('sm96OpenSearchResultByIndex');
    expect(advanced).toContain('if(s.done){go("Arsip Opname")');
    expect(advanced).toContain('ui.so=i;go("Stock Opname")');
    expect(advanced).toContain('globalSearchRows=[]');
  });

  it('riwayat scan disimpan ke data aplikasi, dibatasi, dan dihitung dalam pusat kontrol', () => {
    expect(advanced).toContain('d.scans=Array.isArray(d.scans)?d.scans:[]');
    expect(advanced).toContain('d.scans.push({id:');
    expect(advanced).toContain('if(d.scans.length>50000)');
    expect(advanced).toContain('save("scanner_scan")');
    expect(advanced).toContain('["scans","Data pemindaian Scanner"]');
    expect(advanced).toContain('scans=(d.scans||[]).length');
    expect(advanced).toContain('Riwayat scan');
  });

  it('pusat foto mendukung pencarian, filter jenis, dan pratinjau file lokal tanpa menghapus foto', () => {
    expect(advanced).toContain('id="sm96-photo-q"');
    expect(advanced).toContain('sm96FilterPhotos');
    expect(advanced).toContain('sm96PreviewPhotoByIndex');
    expect(advanced).toContain('getK("th:"+p.id)||await getK("ph:"+p.id)');
    expect(advanced).toContain('File foto belum tersedia secara lokal');
    expect(advanced).toContain('function photoRows(rows)');
  });

  it('backup selektif dan pemeriksaan duplikasi foto memberi pesan jelas jika Web Crypto tidak tersedia', () => {
    expect(advanced).toContain('Web Crypto untuk checksum SHA-256');
    expect(advanced).toContain('Pemeriksaan duplikasi memerlukan Web Crypto SHA-256');
    expect(advanced).toContain('globalThis.crypto?.subtle?.digest');
  });

  it('pencarian global mencakup riwayat pemindaian dan dapat membuka sesi asal', () => {
    expect(advanced).toContain('(d.scans||[]).slice(-5000)');
    expect(advanced).toContain('type:"Pemindaian"');
    expect(advanced).toContain('row.sessionId');
    expect(advanced).toContain('else go("Scanner")');
  });

  it('hasil pencarian Scanner membuka arsip setelah memilih sesi agar pilihan arsip tidak tertimpa navigasi', () => {
    expect(advanced).toContain('if(s.done){go("Arsip Opname");if(typeof ui!=="undefined")ui.arc=s.id;render();}');
    expect(advanced).toContain('else{if(typeof ui!=="undefined")ui.so=i;go("Stock Opname");}');
  });

});


describe('STOCKMASTER PRO — kestabilan Lokasi & Rak', () => {
  const scanner = readFileSync('scanner.js', 'utf8');
  const locationModule = readFileSync('lokasi-rak.js', 'utf8');

  it('memisahkan jumlah barang per lokasi dan menghitung total lintas lokasi dalam sesi yang sama', () => {
    const sync = scanner.slice(scanner.indexOf('function scannerSyncSoLine('), scanner.indexOf('function scannerSaveEntry('));
    expect(sync).toContain('(S.scans||[]).filter(x=>x.soId===so.id)');
    expect(sync).toContain('locationId:r.locationId');
    expect(sync).toContain('quantity:es.reduce');
    expect(sync).toContain('line.locationCounts=byLoc');
    expect(sync).toContain('line.scannerLastTotal=total');
  });

  it('mewajibkan sesi SO aktif dan lokasi yang dipilih sebelum menyimpan posisi', () => {
    const save = scanner.slice(scanner.indexOf('function scannerSaveEntry('), scanner.indexOf('function scannerNotFound('));
    expect(save).toContain('if(!so||so.done)return alert');
    expect(save).toContain('if(!loc)return alert("Pilih lokasi penyimpanan.")');
    expect(save).toContain('scannerRecord(so,loc,true)');
    expect(save).toContain('save("scanner_simpan")');
  });

  it('riwayat Lokasi & Rak hanya membaca posisi dari sesi SO yang sudah selesai', () => {
    expect(locationModule).toContain('(S.sos||[]).filter(s=>s&&!s.del&&!s.purged&&s.done===true)');
    expect(locationModule).toContain('(l.locationCounts||[])');
    expect(locationModule).toContain('Riwayat Posisi per Sesi SO');
    expect(locationModule).not.toContain('(S.scans||[])');
  });

  it('tidak mengubah katalog barang, Snapshot, atau saldo stok ketika Scanner menyimpan lokasi', () => {
    const save = scanner.slice(scanner.indexOf('function scannerSaveEntry('), scanner.indexOf('function scannerNotFound('));
    const sync = scanner.slice(scanner.indexOf('function scannerSyncSoLine('), scanner.indexOf('function scannerSaveEntry('));
    expect(save).not.toMatch(/S\.items\s*\[[^\]]+\]\s*=|S\.snaps\s*=|\.stock\s*[+\-]?=/);
    expect(sync).not.toMatch(/S\.items\s*\[[^\]]+\]\s*=|S\.snaps\s*=|\.stock\s*[+\-]?=/);
    expect(save).toContain('scannerRecord(so,loc,true)');
    expect(sync).toContain('line.locationCounts=byLoc');
  });
});
