import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const locationModule = readFileSync('lokasi-rak.js', 'utf8');

describe('Generator Lokasi & Rak fleksibel', () => {
  it('menyediakan generator dan kode lokasi permanen untuk zona gudang', () => {
    expect(html).toContain('const LOCGEN={counts:');
    expect(html).toContain('function locGenBuild()');
    expect(html).toContain('KASUR-AREA');
    expect(html).toContain('KULKAS-LANTAI');
    expect(html).toContain('MESIN-CUCI-LANTAI');
    expect(html).toContain('r5:0');
    expect(html).not.toContain('RAK-TV-AREA');
    expect(html).toContain('const code="R"+r+"-S"+sn+"-"+level[0]');
    expect(html).toContain('["LANTAI","Lantai 1"]');
    expect(html).toContain('["T1","Tingkat 1"]');
    expect(html).toContain('["T2","Tingkat 2"]');
  });

  it('menampilkan generator dan pencetak barcode kembali di Kelola Lokasi tanpa jumlah perkiraan', () => {
    expect(html).toContain('const LOCGEN={counts:{kasur:0,r1:0,kulkas:0,r2:0,r3:0,r4:0,r5:0,mesincuci:0},preview:null}');
    expect(locationModule).toContain('locGenSettingsHtml()');
    expect(locationModule).toContain('data-lr-action="label"');
    expect(locationModule).toContain('window.__lrAction');
    expect(locationModule).toContain('printLocationBarcodes()');
  });

  it('membuat ID stabil dari kode dan memungkinkan penambahan sekat', () => {
    expect(html).toContain('id:"loc_auto_"+kode.toLowerCase().replace');
    expect(html).toContain('locGenCount(z.key)');
    expect(html).toContain('const n=String(i).padStart(2,"0"),code=z.prefix+"-S"+n');
    expect(html).toContain('locGenCount("r"+r)');
    expect(html).toContain('max="99"');
  });

  it('meninjau sebelum menyimpan dan tidak menimpa lokasi yang sudah ada', () => {
    expect(html).toContain('function locGenPreview()');
    expect(html).toContain('function locGenCommit()');
    expect(html).toContain('if(!AU||AU.role!=="admin")');
    expect(html).toContain('y.kode||"").trim().toLowerCase()===code');
    expect(html).toContain('y.id===x.id');
    expect(html).toContain('S.locs.push(x)');
    expect(html).not.toContain('Tambah lokasi baru</b>');
  });

  it('mempertahankan cetak barcode dan sinkronisasi kind locs yang sudah ada', () => {
    expect(html).toContain('function cetakLabel(id)');
    expect(html).toContain('const KINDS=["items","suppliers","cats","locs"');
  });
});
