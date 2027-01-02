import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const ambil = n => new RegExp(`/\\* ${n}:mulai \\*/([\\s\\S]*?)/\\* ${n}:selesai \\*/`).exec(html)[1];
const lama = '2020-01-01', nanti = '2999-01-01';

function jalur() {
  return new Script(`(()=>{const aktif=s=>s.lines,phys=l=>l.v??null,kerjaSesi=(s)=>s.lines.some(l=>l.v==null)?[{k:"hitung",n:1,teks:""}]:[],soIsLocked=()=>false;${ambil('hp-lepas')};${ambil('jalur-tahap')};return{jalurTahap,hpMenahan}})()`).runInNewContext({});
}
describe('Kode HP habis tidak mengunci SO', () => {
  const hp = (id, x = {}) => ({ id, connected_at: lama, is_active: true, expires_at: lama, sync_confirmed: false, pending_count: 0, ...x });
  const so = x => ({ id: 's', lines: [{ v: null }], ...x });
  it('HP yang habis mendapat langkah sendiri; HP yang masih jalan tidak', () => {
    const { jalurTahap } = jalur();
    expect(jalurTahap(so(), [hp('a')])).toMatchObject({ n: 3, k: 'habis' });
    expect(jalurTahap(so(), [hp('a'), hp('b', { expires_at: nanti })])).toMatchObject({ n: 3, k: 'lihat' });
    expect(jalurTahap(so(), [hp('a'), hp('b', { sync_confirmed: true })])).toMatchObject({ n: 3, k: 'cek' });
  });
  it('setelah dilepas SO lanjut; HP lain tetap menahan', () => {
    const { jalurTahap, hpMenahan } = jalur(), s = so({ hpLepas: [{ id: 'a' }] });
    expect(jalurTahap(s, [hp('a')])).toMatchObject({ n: 2, k: 'link' });
    expect(jalurTahap({ ...s, lines: [{ v: 1 }] }, [hp('a')])).toMatchObject({ n: 4, k: 'selesai' });
    expect(hpMenahan(s, [hp('a'), hp('b')]).map(x => x.id)).toEqual(['b']);
    expect(hpMenahan(s, [hp('c', { connected_at: null, is_active: false })])).toEqual([]);
  });
  it('penutupan sesi memakai aturan yang sama', () => {
    const f = html.slice(html.indexOf('async function doneSO('), html.indexOf('Finalisasi ditahan: "'));
    expect(f).toContain('hpMenahan(s,sync.sessions)');
  });
});

function lokasi(sos, items, { ya = true } = {}) {
  const log = { save: [], audit: 0 }, S = { sos, items, locs: [{ id: 'r1', kode: 'R1', nama: 'Rak 1' }, { id: 'r2', kode: 'R2', nama: 'Rak 2' }, { id: 'rx', kode: 'RX', nama: 'x', status: 'Nonaktif' }] };
  const ctx = { S, AU: { role: 'admin' }, log, ui: {}, esc: String, $: () => ({}), pal() {}, render() {}, toast() {}, doneList: () => S.sos.filter(s => s.done), soIsLocked: s => s.sah, fleksi: l => S.items.find(i => i.id === l.itemId)?.flex === 'Ya', save: t => log.save.push(t), audit: () => log.audit++ };
  return { ...new Script(`(()=>{${ambil('lokasi-so')};return{lsUsulan,lsBuka,lsSimpan,LS}})()`).runInNewContext(ctx), S, log };
}
const L = (id, ...c) => ({ itemId: id, nama: id, locationCounts: c.map(([locationId, quantity, complete]) => ({ locationId, quantity, complete })) });
const sah = (id, lines, x = {}) => ({ id, no: 'SO-' + id, done: true, sah: true, lines, ...x });
const brg = (...a) => a.map(id => ({ id, nama: id, lokasiId: '' }));

describe('Lokasi rak dari SO yang sudah sah', () => {
  it('mengusulkan rak dengan jumlah terbanyak; yang kosong, belum selesai, atau rak nonaktif diabaikan', () => {
    const a = lokasi([sah('1', [L('a', ['r1', 1], ['r2', 5]), L('b', ['r1', 0]), L('c', ['r1', 3, false]), L('d', ['rx', 2])])], brg('a', 'b', 'c', 'd'));
    expect(a.lsUsulan().map(x => [x.it.id, x.loc.id, x.rak])).toEqual([['a', 'r2', 2]]);
  });
  it('"Belum ada rak" tidak pernah diusulkan dan tidak dianggap salah lokasi', () => {
    const t = 'loc_auto_belum_ada_rak', a = lokasi([sah('1', [L('a', [t, 9]), L('b', [t, 9], ['r1', 1])])], brg('a', 'b')); a.S.locs.push({ id: t });
    expect(a.lsUsulan().map(x => [x.it.id, x.loc.id])).toEqual([['b', 'r1']]);
    const salah = new Script(/const salahLok=([\s\S]*?\});?\n/.exec(html)[1].replace(/;$/, '')).runInNewContext({ fleksi: () => false, shouldLoc: () => 'Rak 1' });
    const l = n => ({ locationCounts: [{ locationName: n }] });
    expect([salah({}, l('Belum ada rak')), salah({}, l('Rak 2')), salah({}, l('Rak 1'))]).toEqual([false, true, false]);
  });
  it('hanya dari SO sah, memakai SO terbaru, dan barang fleksibel dilewati', () => {
    const I = brg('a', 'b'); I[1].flex = 'Ya';
    const a = lokasi([sah('1', [L('a', ['r1', 1]), L('b', ['r1', 1])]), sah('2', [L('a', ['r2', 1])]), sah('3', [L('a', ['r1', 9])], { sah: false })], I);
    expect(a.lsUsulan().map(x => [x.it.id, x.loc.id])).toEqual([['a', 'r2']]);
  });
  it('menyimpan hanya yang dicentang; semuanya tidak ditanya lagi sampai SO berikutnya', () => {
    const a = lokasi([sah('1', [L('a', ['r1', 1]), L('b', ['r2', 1])])], brg('a', 'b'));
    a.lsBuka(); a.LS.pilih.delete('b'); a.lsSimpan();
    expect(a.S.items.map(i => i.lokasiId)).toEqual(['r1', '']);
    expect(a.lsUsulan()).toEqual([]); expect(a.log.audit).toBe(1); expect(a.log.save).toHaveLength(1);
    a.S.sos.push(sah('2', [L('b', ['r2', 1])])); expect(a.lsUsulan()).toHaveLength(1);
  });
  it('lokasi yang sudah diisi berbeda, dan SO yang semua barangnya di satu rak, tidak dicentang otomatis', () => {
    const I = brg('a', 'b'); I[0].lokasiId = 'r2';
    let a = lokasi([sah('1', [L('a', ['r1', 1]), L('b', ['r1', 1])])], I); a.lsBuka(); expect([...a.LS.pilih]).toEqual(['b']);
    const ids = Array.from({ length: 10 }, (_, i) => 'x' + i);
    a = lokasi([sah('1', ids.map(i => L(i, ['r1', 1])))], brg(...ids)); a.lsBuka();
    expect(a.lsUsulan()).toHaveLength(10); expect(a.LS.pilih.size).toBe(0);
  });
});
