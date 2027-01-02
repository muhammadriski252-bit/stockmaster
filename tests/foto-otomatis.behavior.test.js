import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { transformWithOxc } from 'vite';

const html = readFileSync('scanner-phone.html', 'utf8');
const F = (id, itemId = 'A') => ({ id, itemId, itemKey: 'item:' + itemId, locationId: 'L', name: itemId, dataUrl: 'd' + id });
function hp(draf = [], { gagal = '', online = true } = {}) {
  const log = [], el = { classList: { remove() {}, toggle() {} } }; let no = 0;
  const c = createContext({ photoDrafts: [...draf], photoSent: [], scannerFinished: false, lastSavedItemKey: '', lastSavedLocationId: '', selected: null, navigator: { onLine: online }, newPhotoId: () => 'b' + ++no, persistOfflinePhotos: async () => {}, renderPhotoDrafts() {},
    ctx: { stagedEntries: [{ itemId: 'A', itemKey: 'item:A', locationId: 'L' }] }, $: () => el, msg: (_, t) => log.push(t), document: { querySelectorAll: () => [] },
    call: async b => { if (c.saat) await c.saat(b); if (gagal === b.action) throw new Error('putus'); log.push(b.action + ':' + (b.clientPhotoId || b.photoId)); return { photo: { id: b.clientPhotoId } }; } });
  runInContext(/\/\* foto-otomatis:mulai \*\/([\s\S]*?)\/\* foto-otomatis:selesai \*\//.exec(html)[1], c);
  return { c, log, kirim: () => log.filter(x => /^photo/.test(x)) };
}
describe('Foto bukti di HP petugas', () => {
  it('terkirim otomatis satu kali walau dipicu bersamaan, lalu tetap bisa dihapus', async () => {
    const a = hp([F('1'), F('2')]); await Promise.all([a.c.syncPendingPhotos(), a.c.syncPendingPhotos()]);
    expect(a.kirim()).toEqual(['photo:1', 'photo:2']); expect(a.c.fotoJumlah('A')).toBe(2);
    expect(await a.c.fotoHapus('1')).toBe(true); expect(a.kirim().at(-1)).toBe('photo_delete:1'); expect(a.c.fotoJumlah('A')).toBe(1);
  });
  it('diganti: yang lama dihapus, yang baru menempel pada barang yang sama', async () => {
    const a = hp([F('1')]); await a.c.syncPendingPhotos(); await a.c.fotoGantiDengan('1', 'baru'); await a.c.syncPendingPhotos();
    expect(a.kirim()).toEqual(['photo:1', 'photo_delete:1', 'photo:b1']); expect(a.c.photoSent[0]).toMatchObject({ itemKey: 'item:A', dataUrl: 'baru' });
  });
  it('dihapus selagi terkirim: ikut dihapus di server', async () => {
    const a = hp([F('1')]); a.c.saat = async b => { if (b.action === 'photo') await a.c.fotoHapus('1'); }; await a.c.syncPendingPhotos();
    expect(a.kirim()).toEqual(['photo:1', 'photo_delete:1']); expect(a.c.photoSent).toHaveLength(0);
  });
  it('gagal hapus: foto tetap tampil; setelah hasil dikirim tidak bisa dihapus', async () => {
    const a = hp([F('1')], { gagal: 'photo_delete' }); await a.c.syncPendingPhotos(); expect(await a.c.fotoHapus('1')).toBe(false); expect(a.c.photoSent).toHaveLength(1);
    a.c.scannerFinished = true; expect(await a.c.fotoHapus('1')).toBe(false);
  });
  it('foto gagal terkirim menahan hasil', async () => {
    const a = hp([F('1')], { gagal: 'photo' }); expect(await a.c.fotoSebelumKirim()).toBe(false); expect(a.log.at(-1)).toContain('1 foto belum terkirim');
    expect(await hp().c.fotoSebelumKirim()).toBe(true);
    const f = html.slice(html.indexOf('async function finishScanner(')); expect(f.indexOf('fotoSebelumKirim()')).toBeLessThan(f.indexOf('action:"finish"'));
    expect(html).not.toContain('photoDrafts=[];');
  });
});

describe('Fungsi server hapus foto', () => {
  async function server({ akses = {}, entri = {}, bentrok = 0, kode = '0123456789ABCDEF' } = {}) {
    const kodeJS = (await transformWithOxc(readFileSync('supabase/functions/scanner-photo-delete/index.ts', 'utf8').replace(/^import.*$/m, '').replace('export default', 'globalThis.hasil='), 'x.ts')).code;
    const p = id => ({ id, path: 'scanner/s/L/' + id + '.jpg' }), log = { hapus: [], coba: 0 };
    const scan = { rev: 3, data: { entries: [{ itemKey: 'item:A', accessId: 'a', photos: [p('1'), p('2')], ...entri }, { itemKey: 'item:B', photos: [p('3')] }] } };
    const db = { storage: { from: () => ({ remove: async x => { log.hapus.push(...x); return {}; } }) }, from: t => {
      const q = { w: {}, select: () => q, gte: () => q, eq: (k, v) => { q.w[k] = v; return q; }, insert: async () => { log.coba++; return {}; }, update: u => { q.u = u; return q; },
        maybeSingle: async () => ({ data: t === 'scanner_access' ? { id: 'a', so_id: 's', is_active: true, ...akses } : q.w.kind === 'sos' ? { id: 's', data: {} } : structuredClone(scan) }),
        then: f => { if (!q.u) return f({ count: 0 }); if (bentrok-- > 0) { scan.rev++; return f({ data: [] }); } if (q.w.rev !== scan.rev) return f({ data: [] }); Object.assign(scan, { rev: q.u.rev, data: q.u.data }); f({ data: [{}] }); } };
      return q; } };
    const c = createContext({ withSupabase: (_, f) => req => f(req, { supabaseAdmin: db }), Response, crypto, TextEncoder, console: { error() {} } }); runInContext(kodeJS, c);
    const res = await c.hasil.fetch(new Request('https://x.test', { method: 'POST', body: JSON.stringify({ code: kode, locationId: 'L', itemKey: 'item:A', photoId: '1' }) }));
    return { st: res.status, log, foto: scan.data.entries.map(e => e.photos.map(x => x.id).join()), rev: scan.rev };
  }
  it('menghapus hanya foto itu, dan mencoba lagi bila ada hitungan masuk bersamaan', async () => {
    const a = await server({ bentrok: 2 }); expect(a.st).toBe(200); expect(a.foto).toEqual(['2', '3']); expect(a.log.hapus).toEqual(['scanner/s/L/1.jpg']); expect(a.rev).toBe(6);
  });
  it('menolak kode salah, kode mati, hasil yang sudah dikirim, dan foto petugas lain', async () => {
    const R = [await server({ kode: 'x' }), await server({ akses: { is_active: false } }), await server({ akses: { sync_confirmed: true } }), await server({ entri: { accessId: 'lain' } })];
    expect(R.map(x => x.st)).toEqual([401, 401, 409, 403]); R.forEach(x => { expect(x.foto[0]).toBe('1,2'); expect(x.log.hapus).toEqual([]); }); expect(R[0].log.coba).toBe(1);
  });
});
