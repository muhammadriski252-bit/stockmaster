import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const ambil = n => html.slice(html.indexOf(`/* ${n}:mulai */`), html.indexOf(`/* ${n}:selesai */`));
const G = 'Retur/Service ke gudang';
const jalan = (S, kode, beda = {}) => {
  const simpanan = new Map(), pesan = [], simpan = [];
  const ctx = { S: { notes: [], suppliers: [{ id: 's1', nama: 'PT A' }, { id: 's2', nama: 'PT B' }], sos: [], scans: [], items: [{ id: 'i1', nama: 'Kipas Angin Besar', sku: 'GT1', supplierId: 's1' }, { id: 'i2', nama: 'Kipas Dinding', sku: 'GT12', supplierId: 's2' }, { id: 'i3', nama: 'Lampu', sku: 'GT3' }], ...S },
    localStorage: { getItem: k => simpanan.get(k) ?? null, setItem: (k, v) => simpanan.set(k, v), removeItem: k => simpanan.delete(k) },
    Date, JSON, day: () => '2027-01-02', uid: (n => () => 'u' + ++n)(0), skey: s => String(s ?? '').trim().toLowerCase(), itemBarcodes: () => [], live: k => ctx.S[k].filter(x => !x.del),
    supName: id => ctx.S.suppliers.find(s => s.id === id)?.nama || '', alert: t => pesan.push(t), toast: () => {}, audit: () => {}, save: t => simpan.push(t), render: () => {}, pal: () => {}, pendamping: () => false, $: () => null, isSel: () => false, ...beda };
  const hasil = new Script(`${ambil('penanganan-status')}\n${ambil('retur-gudang')}\n${kode}`).runInNewContext(ctx);
  return { hasil, S: ctx.S, pesan, simpan, simpanan };
};
const g = (id, itemId, jumlah, n = {}) => ({ id, jenis: G, itemId, jumlah, tanggal: '2027-01-01', status: 'Baru', ...n });

describe('catat retur dari buku', () => {
  it('kode persis didahulukan, selain itu semua kata harus cocok', () => {
    const c = t => [...jalan({}, `bukuCari(${JSON.stringify(t)}).map(x=>x.id)`).hasil];
    expect([c('gt1'), c('besar kipas'), c('kipas'), c('tidak ada'), c(' ')]).toEqual([['i1'], ['i1'], ['i1', 'i2'], [], []]);
  });
  it('banyak barang dari supplier berbeda tersimpan sekali, lengkap dengan asal dan tanggal buku', () => {
    const a = jalan({}, `bukuMuat();BK.tanggal='2026-12-20';bukuPilih('i1');BK.jumlah='2';BK.alasan='Mati';bukuTambah();BK.asal='Customer';BK.pelanggan='Bu Ani';bukuPilih('i2');BK.alasan='Retak';bukuTambah();bukuSimpan();BK.tanggal`);
    expect(a.S.notes.map(n => [n.jenis, n.nama, n.supplier, n.jumlah, n.asal, n.metode, n.kerusakan, n.tanggal, n.status])).toEqual([[G, 'Kipas Angin Besar', 'PT A', 2, 'Toko', 'Retur', 'Mati', '2026-12-20', 'Baru'], [G, 'Kipas Dinding', 'PT B', 1, 'Bu Ani', 'Retur', 'Retak', '2026-12-20', 'Baru']]);
    expect(a.simpan).toHaveLength(1);
    expect(a.hasil).toBe('2026-12-20');
    expect(a.simpanan.size).toBe(0);
  });
  it('isian kurang ditolak, dan daftar yang belum disimpan tidak hilang', () => {
    const a = jalan({}, `bukuMuat();bukuPilih('i1');BK.jumlah='0';bukuTambah();BK.jumlah='1';bukuTambah();BK.alasan='Mati';bukuTambah();BK=null;bukuMuat().rows.length`);
    expect(a.pesan).toHaveLength(2);
    expect(a.hasil).toBe(1);
    expect(jalan({}, `bukuMuat();bukuPilih('i1');BK.alasan='x';bukuTambah();bukuPilih('i2');bukuSimpan();S.notes.length`).hasil).toBe(0);
  });
});

describe('dari gudang ke supplier', () => {
  it('dikelompokkan per supplier, hanya sisa yang belum dikirim', () => {
    const notes = [g('a', 'i1', 3, { jumlahDiserahkan: 1 }), g('b', 'i1', 2, { jumlahDiserahkan: 2 }), g('c', 'i2', 1), g('d', 'i3', 1), g('e', 'i2', 5, { status: 'Selesai' }), g('f', 'i2', 5, { del: 'x' })];
    expect(jalan({ notes }, 'JSON.stringify(gudangSiap().map(x=>[x.nama,x.rows.length,x.unit]))').hasil).toBe('[["PT A",1,2],["PT B",1,1],["Belum ada supplier",1,1]]');
  });
  it('hasil SO hanya pengingat dan tidak menambah isi gudang', () => {
    const e = n => ({ itemId: 'i1', name: 'Kipas', quantity: 4, condition: 'Normal', ...n });
    const S = { sos: [{ id: 'x', no: 'SO-1' }, { id: 'y', no: 'SO-2', del: 'z' }], scans: [{ soId: 'x', entries: [e({ serviceQty: 2 }), e({ condition: 'Barang rusak', note: '1 unit' }), e({}), e({ serviceQty: 1, deletedAt: 'z' })] }, { soId: 'y', entries: [e({ serviceQty: 1 })] }] };
    const a = jalan(S, 'JSON.stringify(soRetur().map(x=>[x.unit,x.jenis]))');
    expect(a.hasil).toBe('[[2,"Service/retur"],[1,"Barang rusak"]]');
    expect(a.S.notes).toHaveLength(0);
  });
  it('nomor RET mengikuti supplier tujuan', () => expect(html).toContain('sid=ND.supplierId&&ND.supplierId!=="__none__"?ND.supplierId:firstItem?.supplierId;'));
});
