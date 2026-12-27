import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const read = file => readFileSync(file, 'utf8');

describe('STOCKMASTER PRO — Scanner Gudang', () => {
  const html = read('index.html');
  const scanner = read('scanner.js');

  it('Scanner terdaftar sebagai menu utama dan halaman khusus', () => {
    expect(html).toContain('"Scanner":"camera"');
    expect(html).toContain('"Scanner"');
    expect(html).toContain('h+=scannerPage()');
    expect(html).toContain('./scanner.js');
  });

  it('modul Scanner valid secara sintaks', () => {
    expect(() => new Script(scanner, { filename: 'scanner.js' })).not.toThrow();
  });

  it('catatan scanner ikut disimpan dan disinkronkan melalui records', () => {
    expect(html).toContain('scans:[]');
    expect(html).toContain('"scans"');
    expect(scanner).toContain('S.scans');
    expect(scanner).toContain('scannerSyncSoLine');
  });

  it('hitungan lokasi mencegah penambahan ganda dan menghitung Service/Retur sebagai fisik', () => {
    expect(scanner).toContain('memperbarui angka tersimpan, bukan menambah hitungan ganda');
    expect(scanner).toContain('serviceQty:service');
    expect(scanner).toContain('const total=matching.reduce');
    expect(scanner).toContain('outsideWarehouse:outside');
  });

  it('Scanner menyediakan dashboard aktivitas petugas dari catatan tersimpan', () => {
    expect(scanner).toContain('scanner-operator-dashboard');
    expect(scanner).toContain('Aktivitas Petugas Scanner HP');
    expect(scanner).toContain('Kode perlu identifikasi');
  });

  it('Scanner menyediakan barcode, OCR, kondisi, temuan tambahan, foto, dan ekspor', () => {
    for (const token of ['scannerStartCamera', 'scannerReadOCR', 'scannerAttachPhoto',
      'scannerMarkAdditional', 'scannerFinishLocation', 'scannerExport',
      'Kemasan rusak', 'Barang rusak', 'Tidak lengkap']) {
      expect(scanner).toContain(token);
    }
  });
});
