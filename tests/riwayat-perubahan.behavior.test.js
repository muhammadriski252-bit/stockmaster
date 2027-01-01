import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const sumber = /\/\* riwayat:mulai \*\/([\s\S]*?)\/\* riwayat:selesai \*\//.exec(html)?.[1];
const S = { suppliers: [{ id: 's1', nama: 'CV Lama' }, { id: 's2', nama: 'CV Baru' }], cats: [{ id: 'c1', nama: 'KULKAS' }], locs: [] };
const rp = n => n == null ? '-' : Number(n).toLocaleString('id-ID');
const ringkas = (a, maks) => JSON.parse(JSON.stringify(new Script(`(()=>{${sumber};return ringkasAudit})()`).runInNewContext({ S, rp, Number, JSON })(a, maks)));

const barang = { id: 'i1', sku: 'GT1', nama: 'Kulkas', kategoriId: 'c1', supplierId: 's1', hargaBeli: 3015000, alias: '', hd: { b: 'naik', j: null } };

describe('Riwayat perubahan', () => {
  it('konflik sinkronisasi hanya menampilkan kolom yang berbeda', () => {
    const server = { ...barang, hargaBeli: 3000000, supplierId: 's2' };
    const r = ringkas({ act: 'sync_conflict_resolved', old: { perangkat: barang, server }, neu: { ...barang, supplierId: 's2' } });
    expect(r.aksi).toBe('Konflik sinkronisasi diselesaikan');
    expect(r.lama).toBe('Kulkas · Supplier: CV Lama (perangkat), CV Baru (server) · Harga beli: 3.015.000 (perangkat), 3.000.000 (server)');
    expect(r.baru).toBe('Supplier: CV Baru · Harga beli: 3.015.000');
  });
  it('tidak pernah menulis [object Object], juga untuk data bersarang', () => {
    const r = ringkas({ act: 'edit', old: { hd: { b: 'naik' }, serialNumbers: [{ nomor: 'A1' }], aksesori: null }, neu: { hd: { b: 'turun' }, serialNumbers: ['A1', 'A2'], aksesori: { kabel: true } } });
    expect(JSON.stringify(r)).not.toContain('[object');
    expect(r.baru).toContain('A1, A2');
    expect(r.baru).toContain('Kabel: Ya');
  });
  it('perubahan biasa tetap menampilkan nama, angka nol, dan nilai kosong', () => {
    const r = ringkas({ act: 'edit', old: { supplierId: 's1', stok: 0, merek: '', del: 'x' }, neu: { supplierId: 's2', stok: 5, merek: 'AQUA' } });
    expect(r).toEqual({ aksi: 'edit', lama: 'Supplier: CV Lama · Stok: 0 · Merek: -', baru: 'Supplier: CV Baru · Stok: 5 · Merek: AQUA' });
  });
  it('konflik tanpa beda yang terlihat dan catatan kosong tetap aman', () => {
    expect(ringkas({ act: 'sync_conflict_resolved', old: { perangkat: barang, server: { ...barang, hd: null } }, neu: barang }).lama).toBe('Kulkas · Hanya data teknis yang berbeda');
    expect(ringkas({ act: 'hapus' })).toEqual({ aksi: 'hapus', lama: '', baru: '' });
  });
  it('kolom tanpa label dibuat terbaca dan kolom berlebih dihitung', () => {
    const r = ringkas({ act: 'ubah_penyerahan', neu: { jumlahSebelumnya: 1, putaran: 2, total: 3 } }, 2);
    expect(r.aksi).toBe('ubah penyerahan');
    expect(r.baru).toBe('Jumlah sebelumnya: 1 · Putaran: 2 · +1 kolom lain');
  });
  it('Audit Aktivitas memakai ringkasan yang sama, bukan JSON mentah', () => {
    const blok = html.slice(html.indexOf('else if(m==="Audit Aktivitas"){'), html.indexOf('Menampilkan maksimal 500 catatan'));
    expect(blok).toContain('ringkasAudit(a,6)');
    expect(blok).not.toContain('brief(');
  });
});
