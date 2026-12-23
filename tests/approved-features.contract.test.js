import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]);
const source = scripts.join('\n');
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
  it('hasil SO tidak dapat diarsipkan sebelum recount dan hasil final dipilih', () => {
    const body = fn('doneSO');
    expect(body).toContain('l.recount');
    expect(body).toContain('l.final==null');
    expect(body).toContain('Perlu Recount');
    expect(body).toContain('hasil final belum dipilih');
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
    expect(check).toContain('hasil final belum sah dipilih');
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

  it('kandidat scanner hanya memakai foto referensi katalog, bukan foto kondisi atau dokumentasi', () => {
    const ref = fn('referenceThumb');
    expect(ref).toContain('photos(id).filter(r=>PT.includes(r.type))');
    expect(ref).toContain('r.type==="Utama"');
    expect(ref).toContain('r.type==="Depan kemasan"');
    expect(fn('outRows')).toContain('referenceThumb(x.id)');
    expect(fn('unknownBarcodeCandidates')).toContain('referenceThumb(x.id)');
    expect(fn('thumb')).toContain('L[0]');
  });

});
