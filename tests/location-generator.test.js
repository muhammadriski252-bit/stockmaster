import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');

describe('Generator Lokasi & Rak fleksibel', () => {
  it('menyediakan generator dan kode lokasi permanen untuk zona gudang', () => {
    expect(html).toContain('const LOCGEN={counts:');
    expect(html).toContain('function locGenBuild()');
    expect(html).toContain('KASUR-AREA');
    expect(html).toContain('KULKAS-LANTAI');
    expect(html).toContain('MESIN-CUCI-LANTAI');
    expect(html).toContain('RAK-TV-AREA');
    expect(html).toContain('R1-S01-LANTAI');
    expect(html).toContain('R1-S01-T1');
    expect(html).toContain('R1-S01-T2');
  });

  it('membuat ID stabil dari kode dan memungkinkan penambahan sekat', () => {
    expect(html).toContain('id:"loc_auto_"+kode.toLowerCase().replace');
    expect(html).toContain('locGenCount(z.key)');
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
