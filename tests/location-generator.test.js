import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const locationModule = readFileSync('lokasi-rak.js', 'utf8');

function extractFunction(source, name) {
  const marker = `function ${name}(`;
  const start = source.indexOf(marker);
  if (start < 0) throw new Error(`Function ${name} not found`);
  const brace = source.indexOf('{', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = brace; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`Function ${name} is incomplete`);
}

function locationActions({ S, prompts = [], confirms = [], admin = true }) {
  const alerts = [], saves = [], audits = [], refreshes = [];
  const funcs = ['locUsed', 'tierOf', 'locEdit', 'locDelete', 'locAddSections', 'locAddTier']
    .map(name => extractFunction(locationModule, name)).join('\n');
  const factory = new Function(
    'S', 'AU', 'prompt', 'alert', 'confirm', 'save', 'audit',
    'buang', 'lokasiRakRefresh', 'toast', 'uid',
    funcs + '\nreturn {locEdit,locDelete,locAddSections,locAddTier};'
  );
  const actions = factory(
    S, admin ? { role: 'admin' } : { role: 'staff' },
    () => prompts.shift() ?? null,
    message => alerts.push(message),
    () => confirms.shift() ?? false,
    value => saves.push(value),
    (...args) => audits.push(args),
    null,
    () => refreshes.push(true),
    () => {},
    (() => { let n = 0; return () => `new-${++n}`; })()
  );
  return { ...actions, alerts, saves, audits, refreshes };
}

describe('Generator Lokasi & Rak fleksibel', () => {
  it('menyediakan generator dan kode lokasi permanen untuk zona gudang', () => {
    expect(html).toContain('const LOCGEN={counts:');
    expect(html).toContain('function locGenBuild()');
    expect(html).toContain('KASUR-AREA');
    expect(html).toContain('KULKAS-LANTAI');
    expect(html).toContain('MESIN-CUCI-LANTAI');
    expect(html).toContain('key:"display",prefix:"DISPLAY"');
    expect(html).toContain('key:"perakit",prefix:"PERAKIT"');
    expect(html).toContain('["display","Sekat Area Display"]');
    expect(html).toContain('["perakit","Sekat Area Perakit"]');
    expect(html).toContain('r5:0');
    expect(html).not.toContain('RAK-TV-AREA');
    expect(html).toContain('const code="R"+r+"-S"+sn+"-"+level[0]');
    expect(html).toContain('["LANTAI","Lantai 1"]');
    expect(html).toContain('["T1","Tingkat 1"]');
    expect(html).toContain('["T2","Tingkat 2"]');
  });

  it('menampilkan generator dan pencetak barcode kembali di Kelola Lokasi tanpa jumlah perkiraan', () => {
    expect(html).toContain('const LOCGEN={counts:{kasur:0,r1:0,kulkas:0,r2:0,r3:0,r4:0,r5:0,mesincuci:0,display:0,perakit:0},preview:null}');
    expect(locationModule).toContain('locGenSettingsHtml()');
    expect(locationModule).toContain('data-lr-action="label"');
    expect(locationModule).toContain('window.__lrAction');
    expect(locationModule).toContain('printLocationBarcodes()');
    expect(locationModule).toContain('title:"Area Display"');
    expect(locationModule).toContain('title:"Area Perakit"');
    expect(locationModule).toContain('Cetak semua label master');
    expect(locationModule).toContain('Cetak barcode dari SO');
    expect(locationModule).toContain('Cetak semua sekat tingkat ini');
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
    expect(html).toContain('const KINDS=["items","suppliers","soSchedules","cats","locs"');
  });

  it('generator benar-benar membentuk sekat untuk Display dan Perakit', () => {
    const countFn = extractFunction(html, 'locGenCount');
    const buildFn = extractFunction(html, 'locGenBuild');
    const build = new Function('LOCGEN', countFn + '\n' + buildFn + '\nreturn locGenBuild();');
    const generated = build({ counts: { kasur: 0, r1: 0, kulkas: 0, r2: 0, r3: 0, r4: 0, r5: 0, mesincuci: 0, display: 2, perakit: 1 } });
    const codes = generated.map(x => x.kode);
    expect(codes).toContain('DISPLAY-S01');
    expect(codes).toContain('DISPLAY-S02');
    expect(codes).toContain('PERAKIT-S01');
    expect(generated.find(x => x.kode === 'DISPLAY-S01')).toMatchObject({ area: 'Area Display', tingkat: 'Lantai 1' });
    expect(generated.find(x => x.kode === 'PERAKIT-S01')).toMatchObject({ area: 'Area Perakit', tingkat: 'Lantai 1' });
  });

  it('kelompok lokasi utama mencakup seluruh rak dan area yang disetujui', () => {
    for (const title of ['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4', 'Rak 5', 'Area Kasur', 'Area Kulkas', 'Area Mesin Cuci', 'Area Display', 'Area Perakit']) {
      expect(locationModule).toContain('title:"' + title + '"');
    }
    expect(locationModule).toContain('prefix:"MESIN-CUCI"');
    expect(locationModule).toContain('MESIN-?CUCI-');
  });

  it('mengedit nama dan keterangan tanpa mengubah kode lokasi', () => {
    const S = { locs: [{ id: 'L1', kode: 'R1-S01-LANTAI', nama: 'Nama lama', ket: 'Catatan lama', tingkat: 'Lantai 1' }], items: [], sos: [] };
    const a = locationActions({ S, prompts: ['Nama baru', 'Catatan baru'] });
    a.locEdit('L1');
    expect(S.locs[0]).toMatchObject({ kode: 'R1-S01-LANTAI', nama: 'Nama baru', ket: 'Catatan baru' });
    expect(a.saves).toContain('edit_lokasi');
    expect(a.audits[0][0]).toBe('edit');
  });

  it('melindungi lokasi yang sudah dipakai dan hanya menghapus master yang belum terpakai', () => {
    const S = {
      locs: [{ id: 'USED', kode: 'R1-S01-LANTAI', nama: 'Dipakai' }, { id: 'FREE', kode: 'R1-S02-LANTAI', nama: 'Kosong' }],
      items: [{ id: 'I1', lokasiId: 'USED' }],
      sos: [{ lines: [{ locationCounts: [{ locationId: 'USED' }] }] }]
    };
    const a = locationActions({ S, confirms: [true] });
    a.locDelete('USED');
    expect(S.locs).toHaveLength(2);
    expect(a.alerts.join(' ')).toContain('tidak dapat dihapus');
    a.locDelete('FREE');
    expect(S.locs.map(x => x.id)).toEqual(['USED']);
    expect(a.saves).toContain('hapus_lokasi');
  });

  it('menambah tingkat berikutnya dan sekat tanpa menggandakan kode lama', () => {
    const S = {
      locs: [
        { id: 'L1', kode: 'R1-S01-LANTAI', nama: 'Sekat 1', tingkat: 'Lantai 1' },
        { id: 'L2', kode: 'R1-S01-T1', nama: 'Sekat 1', tingkat: 'Tingkat 1' }
      ],
      items: [], sos: []
    };
    const a = locationActions({ S, prompts: ['2'], confirms: [true] });
    a.locAddTier('R1', 'Rak 1', 'Rak 1', '1', 'Rak');
    expect(S.locs.filter(x => x.tingkat === 'Tingkat 2').map(x => x.kode)).toEqual(['R1-S01-T2', 'R1-S02-T2']);
    expect(a.saves).toContain('tambah_sekat_lokasi');
  });

  it('melanjutkan nomor sekat pada tingkat yang dipilih', () => {
    const S = { locs: [{ id: 'L1', kode: 'DISPLAY-S01-LANTAI', nama: 'Sekat 1', tingkat: 'Lantai 1' }], items: [], sos: [] };
    const a = locationActions({ S, prompts: ['1'] });
    a.locAddSections('DISPLAY', 'Area Display', 'Lantai 1', 'Area Display', '', 'Lantai');
    expect(S.locs.map(x => x.kode)).toEqual(['DISPLAY-S01-LANTAI', 'DISPLAY-S02-LANTAI']);
  });

  it('menolak perubahan master lokasi oleh akun non-Admin', () => {
    const S = { locs: [{ id: 'L1', kode: 'R1-S01-LANTAI', nama: 'Nama' }], items: [], sos: [] };
    const a = locationActions({ S, admin: false });
    a.locEdit('L1');
    expect(S.locs[0].nama).toBe('Nama');
    expect(a.alerts.join(' ')).toContain('Hanya Admin');
  });

});
