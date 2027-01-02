import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync('scanner-phone.html', 'utf8'), app = readFileSync('index.html', 'utf8');
function hp(simpan = {}) {
  const sel = { value: 'r1' }, log = [];
  const c = createContext({ ctx: { so: { id: 's' } }, $: () => sel, localStorage: { getItem: k => simpan[k] ?? null, setItem: (k, v) => { simpan[k] = v; } }, updateActiveLocation: () => log.push('gambar'), flushPhysicalSaves: async () => log.push('simpan') });
  runInContext(/\/\* rak-hp:mulai \*\/([\s\S]*?)\/\* rak-hp:selesai \*\//.exec(html)[1], c);
  return { c, sel, log, simpan };
}
const R = n => ({ locations: [...Array(n)].map((_, i) => ({ id: 'r' + (i + 1) })) });

describe('Rak di HP petugas', () => {
  it('rak tidak pernah terpilih sendiri; kecuali hanya ada satu', () => {
    const a = hp(); a.c.rakPulih(R(3)); expect(a.sel.value).toBe(''); a.c.rakPulih(R(1)); expect(a.sel.value).toBe('r1');
  });
  it('rak yang dipilih diingat per SO, dan hitungan disimpan dulu sebelum rak berganti', async () => {
    const a = hp(); a.sel.value = 'r2'; await a.c.rakGanti(); expect(a.log).toEqual(['simpan', 'gambar']);
    const b = hp(a.simpan); b.c.rakPulih(R(3)); expect(b.sel.value).toBe('r2'); b.c.rakPulih({ locations: [{ id: 'x' }, { id: 'y' }] }); expect(b.sel.value).toBe('');
  });
  it('menekan kotak terkunci membawa petugas ke pilihan rak; setelah rak dipilih tidak mengganggu', () => {
    const a = hp(); Object.assign(a.c, { scannerFinished: false }); a.sel.scrollIntoView = a.sel.focus = () => a.log.push('ke rak');
    a.sel.value = ''; expect(a.c.rakMinta()).toBe(true); expect(a.log).toContain('ke rak'); expect(a.sel.textContent).toContain('Pilih rak dulu');
    a.sel.value = 'r1'; expect(a.c.rakMinta()).toBe(false);
  });
  it('"Belum ada rak" paling atas; tombolnya hanya muncul bila lokasinya ada', async () => {
    const a = hp(); let sembunyi; a.sel.classList = { toggle: (_, v) => { sembunyi = v; } }; a.c.scannerFinished = false;
    expect(Array.from(a.c.rakUrut([{ id: 'r1' }, { id: 'loc_auto_belum_ada_rak' }]), x => x.id)).toEqual(['loc_auto_belum_ada_rak', 'r1']); expect(sembunyi).toBe(false);
    a.c.rakUrut([{ id: 'r1' }]); expect(sembunyi).toBe(true);
    await a.c.rakTanpa(); expect(a.sel.value).toBe('loc_auto_belum_ada_rak'); expect(a.simpan['stockmaster_scanner_rak_v1:s']).toBe('loc_auto_belum_ada_rak');
  });
  it('daftar rak terlihat dan kamera tidak menyala sendiri', () => {
    expect(html.indexOf('<select id="location"')).toBeLessThan(html.indexOf('id="legacyControls"'));
    expect(html.match(/startCamera\("location"\)/g)).toHaveLength(1);
  });
});
describe('Arsip memakai kartu langkah yang sama', () => {
  it('semua alat arsip tetap ada', () => {
    const r = app.slice(app.indexOf('function arcDetail(i)'), app.indexOf('function arcPage()'));
    for (const x of ['soLangkah(s)', 'approvalPanel(i,s)', 'Filter barang arsip', 'periksaSelesaikanBox(', 'buktiBox(', 'ui.arc=null;render()']) expect(r).toContain(x);
  });
});
describe('Lokasi "Belum ada rak"', () => {
  it('dibuat sekali saja, dan tidak kembali setelah dihapus', () => {
    const c = createContext({ S: { locs: [{ id: 'r1', kode: 'R1' }] }, audit() {} });
    runInContext(/\/\* tanpa-rak:mulai \*\/([\s\S]*?)\/\* tanpa-rak:selesai \*\//.exec(app)[1], c);
    expect(c.tanpaRakBuat()).toBe(true); expect(c.tanpaRakBuat()).toBe(false); expect(c.S.locs).toHaveLength(2);
    c.S.locs.pop(); expect(c.tanpaRakBuat()).toBe(false);
    c.S.meta = {}; c.S.locs.push({ id: 'loc_auto_belum_ada_rak', del: 'x' }); expect(c.tanpaRakBuat()).toBe(false);
  });
});
