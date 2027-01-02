import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync('index.html', 'utf8'), scanner = readFileSync('scanner.js', 'utf8');
const blok = /\/\* lipat:mulai \*\/([\s\S]*?)\/\* lipat:selesai \*\//.exec(html)[1];
const potong = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error(a); return html.slice(i, j); };

describe('Layar pendek, fungsi tetap lengkap', () => {
  it('lipatan mengikuti nilai awal sampai pengguna memilih, lalu pilihannya diingat', () => {
    const c = createContext({ ui: {}, esc: String }); runInContext(blok, c);
    expect(c.lipat('a', 'J', 'ISI')).not.toContain(' open>'); expect(c.lipat('a', 'J', 'ISI', true)).toContain(' open>');
    c.lipatIngat('a', false); expect(c.lipat('a', 'J', 'ISI', true)).not.toContain(' open>'); expect(c.lipat('a', 'J', 'ISI')).toContain('ISI');
    c.lipatIngat('b', true); expect(c.lipat('b', 'J', '')).toContain(' open>');
  });
  it('rincian SO tetap memuat semua alat lama', () => {
    const r = potong('else{const i=ui.so,s=S.sos[i]', '\nelse if(m==="');
    for (const x of ['cekHasil(', 'autoZero(', 'finTombol(i,s)', 'soTutupTombol(i,s)', 'soInsightPanel(i,s)', 'so100Panel(i,s)', 'addBox(i)', 'scannerAdminSOCard(s)', 'soLocationProgress(i,s)', 'soBar(s)', 'notFound(', 'buktiBox(', 'registerTempOut(', 'cancelOut(', 'dsKartu(s.id)', 'ui.so=null;render()']) expect(r).toContain(x);
  });
  it('Lihat barang memasang saringan dan membuka daftarnya, juga saat SO baru pertama dibuka', () => {
    const log = [], so = { id: 's', lines: [] }, ui = { sid: 'lain' };
    const c = createContext({ ui, S: { sos: [so] }, esc: String, $: () => ({ scrollIntoView: () => log.push('gulir') }), render: () => log.push(ui.sst) });
    runInContext(blok + potong('function kerjaBuka(', '\n}') + '\n}', c); c.kerjaBuka('s', 'ulang');
    expect(log).toEqual(['recount', 'gulir']); expect(ui.sid).toBe('s'); expect(ui.lipat.barang_s).toBe(true);
  });
  it('menu Scanner tetap memuat semua bagian yang dilipat', () => {
    for (const x of ['Peta progres lokasi', 'sc_new_code', 'scannerPrintQR()', 'scannerAdminLoadPhotos()', 'scanner-operator-dashboard', 'Ambil foto lokasi', 'Aturan hitung Scanner']) expect(scanner).toContain(x);
    expect(scanner.match(/scLipat\('|scLipat\("/g).length).toBe(8);
  });
});
