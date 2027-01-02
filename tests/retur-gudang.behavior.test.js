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
    supName: id => ctx.S.suppliers.find(s => s.id === id)?.nama || '-', alert: t => pesan.push(t), toast: () => {}, audit: () => {}, save: t => simpan.push(t), render: () => {}, pal: () => {}, pendamping: () => false, $: () => null, isSel: () => false, ...beda };
  const hasil = new Script(`${ambil('penanganan-status')}\n${ambil('retur-gudang')}\n${kode}`).runInNewContext(ctx);
  return { hasil, S: ctx.S, pesan, simpan, simpanan };
};
const g = (id, itemId, jumlah, n = {}) => ({ id, jenis: G, itemId, jumlah, tanggal: '2027-01-01', status: 'Baru', ...n });

describe('catat retur dari buku', () => {
  it('kode persis didahulukan, selain itu semua kata harus cocok', () => {
    const c = t => [...jalan({}, `bukuCari(${JSON.stringify(t)}).map(x=>x.id)`).hasil];
    expect([c('gt1'), c('besar kipas'), c('kipas'), c('tidak ada'), c(' ')]).toEqual([['i1'], ['i1'], ['i1', 'i2'], [], []]);
  });
  it('barang milik supplier yang dipilih didahulukan, yang lain tetap bisa ditemukan', () => {
    expect([...jalan({}, `bukuCari('kipas','s2').map(x=>x.id)`).hasil]).toEqual(['i2', 'i1']);
  });
  const isi = `const isi=(x,v)=>{const r=barisBaru(x);BK.baris.push(r);if(v)barisPilih(r.id,'q',v);return r};bukuMuat();`;
  it('banyak barang dari supplier berbeda tersimpan sekali, supplier terisi sendiri', () => {
    const a = jalan({}, `${isi}BK.tanggal='2026-12-20';isi({jumlah:'2',alasan:'Mati',lain:['mati']},'i1');isi({});isi({alasan:'Retak',khusus:{tanggal:'2026-12-21',asal:'Customer',pelanggan:'Bu Ani',metode:'Service'}},'i2');bukuSimpan();BK.baris.length`);
    expect(a.S.notes.map(n => [n.jenis, n.nama, n.supplier, n.jumlah, n.asal, n.metode, n.kerusakan, n.tanggal, n.status])).toEqual([[G, 'Kipas Angin Besar', 'PT A', 2, 'Toko', 'Retur', 'Mati', '2026-12-20', 'Baru'], [G, 'Kipas Dinding', 'PT B', 1, 'Bu Ani', 'Service', 'Retak', '2026-12-21', 'Baru']]);
    expect(a.simpan).toHaveLength(1);
    expect(a.hasil).toBe(0);
    expect(a.simpanan.size).toBe(0);
  });
  it('satu baris kurang: tidak ada yang tersimpan, nomor barisnya disebut, dan draf tidak hilang', () => {
    const a = jalan({}, `${isi}isi({alasan:'Mati'},'i1');isi({q:'barang aneh',alasan:'x'});bukuSimpan();bukuSimpanDraf();BK=null;bukuIsi().length`);
    expect(a.pesan[0]).toContain('Baris 2: pilih barangnya');
    expect([a.S.notes.length, a.hasil]).toEqual([0, 2]);
    for (const [x, t] of [[`{jumlah:'0',alasan:'x'}`, 'qty'], [`{}`, 'kerusakannya']]) expect(jalan({}, `${isi}isi(${x},'i1');bukuSimpan()`).pesan[0]).toContain(t);
  });
  it('barang tanpa supplier meminta supplier, lalu masuk kelompok supplier itu', () => {
    const a = jalan({}, `${isi}const r=isi({alasan:'x'},'i3');bukuSimpan();barisPilih(r.id,'qs','s2');bukuSimpan();gudangSiap()[0].nama`);
    expect(a.pesan).toHaveLength(1);
    expect(a.hasil).toBe('PT B');
  });
  it('satu tabel boleh campur toko, customer, retur, dan service', () => {
    const a = jalan({}, `${isi}const A=['i1','i2','i1'].map((x,i)=>isi({alasan:'x'+i},x));barisKhusus(A[1].id,'asal','Customer');barisKhusus(A[1].id,'pelanggan','Bu Ani');barisKhusus(A[2].id,'metode','Service');BK.tanggal='2026-12-25';bukuSimpan()`);
    expect(a.S.notes.map(n => [n.asal, n.metode, n.tanggal])).toEqual([['Toko', 'Retur', '2026-12-25'], ['Bu Ani', 'Retur', '2026-12-25'], ['Toko', 'Service', '2026-12-25']]);
  });
  it('nama dan telepon customer boleh kosong, tidak tertukar, dan tidak menempel di barang toko', () => {
    const a = jalan({ notes: [g('lama', 'i2', 1, { asal: 'Bu Ani', telepon: '0812-3456' })] }, `${isi}BK.pelanggan='Pak Budi';BK.telepon='0899';const A=[0,1,2,3].map(i=>isi({alasan:'x'+i},'i1'));
      [0,1,2].forEach(i=>barisKhusus(A[i].id,'asal','Customer'));barisKhusus(A[0].id,'pelanggan','bu ani');teleponIsi(A[0].id);barisKhusus(A[1].id,'pelanggan','');barisKhusus(A[2].id,'telepon','+62 811<b>');bukuSimpan()`);
    expect(a.S.notes.slice(1).map(n => [n.asal, n.telepon])).toEqual([['bu ani', '0812-3456'], ['Customer', undefined], ['Pak Budi', '+62 811'], ['Toko', undefined]]);
  });
  it('link berbagi publik tidak mengirim telepon customer', () => {
    const f = readFileSync(new URL('../supabase/functions/public-share/index.ts', import.meta.url), 'utf8');
    expect(f).not.toContain('telepon');
  });
  it('draf bentuk lama tetap terbaca', () => {
    const a = jalan({}, `localStorage.setItem('sm-buku-retur',JSON.stringify({tanggal:'2027-01-01',rows:[{itemId:'i1',nama:'K',jumlah:2,alasan:'Mati',asal:'Bu Ani',metode:'Service',tanggal:'2026-12-30'}]}));bukuMuat();bukuSimpan()`);
    expect(a.S.notes.map(n => [n.jumlah, n.kerusakan, n.asal, n.metode, n.tanggal])).toEqual([[2, 'Mati', 'Bu Ani', 'Service', '2026-12-30']]);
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

describe('barang rusak adalah hasil SO', () => {
  const data = () => ({ sos: [{ id: 'x', no: 'SO-1', done: true }, { id: 'y', no: 'SO-2' }], scans: [{ soId: 'x', locationCode: 'R1', entries: [{ id: 'e1', itemId: 'i1', name: 'Kipas', quantity: 4, serviceQty: 2, condition: 'Normal', note: 'mati', by: 'Budi' }, { id: 'e2', itemId: 'i2', quantity: 3, condition: 'Barang rusak', note: '1 unit' }, { id: 'e3', itemId: 'i2', quantity: 3, condition: 'Normal' }] }, { soId: 'y', entries: [{ id: 'e4', itemId: 'i1', quantity: 1, condition: 'Barang rusak' }] }] });
  it('tercatat sekali per hitungan, hanya untuk SO yang selesai', () => {
    const a = jalan(data(), 'rusakSusul()+"/"+rusakSusul()');
    expect(a.hasil).toBe('2/0');
    expect(a.S.notes.map(n => [n.id, n.jenis, n.jumlah, n.supplier, n.sourceSONo, n.lokasi, n.status])).toEqual([['scanrusak_e1', 'Barang rusak', 2, 'PT A', 'SO-1', 'R1', 'Baru'], ['scanrusak_e2', 'Barang rusak', 1, 'PT B', 'SO-1', 'R1', 'Baru']]);
    expect(a.S.notes.every(n => !('sourceLineIndex' in n))).toBe(true);
  });
  it('mengikuti perubahan hasil SO, dan yang sengaja dihapus tidak muncul lagi', () => {
    const a = jalan(data(), 'rusakSusul();S.scans[0].entries[0].serviceQty=3;S.scans[0].entries[1].condition="Normal";syncSORusakNotes(S.sos[0]);JSON.stringify(S.notes.map(n=>[n.jumlah,!!n.del]))');
    expect(a.hasil).toBe('[[3,false],[1,true]]');
    expect(jalan(data(), 'rusakSusul();S.notes[0].del="z";rusakSusul();S.notes.length+"|"+S.notes[0].del').hasil).toBe('2|z');
  });
  it('tidak menambah isi gudang sampai dimasukkan, lalu catatan SO-nya tertutup dan bisa terbuka lagi', () => {
    const a = jalan(data(), 'bukuBox=()=>{};rusakSusul();const awal=gudangSiap().length;rusakKeGudang("scanrusak_e1");bukuSimpan();awal', {});
    expect(a.hasil).toBe(0);
    const [r1, r2, gd] = a.S.notes;
    expect([gd.jenis, gd.jumlah, gd.asalRusakId, r1.status, r1.hasil, r2.status]).toEqual([G, 2, 'scanrusak_e1', 'Selesai', 'Masuk Retur Gudang', 'Baru']);
    expect(jalan(a.S, `rusakMasukGudang(S.notes[2],false);S.notes[0].status+"|"+S.notes[0].hasil`).hasil).toBe('Menunggu Pemeriksaan|');
  });
});

describe('fisik tetap penuh, yang rusak hanya tidak bisa dijual', () => {
  const data = () => ({ sos: [{ id: 'x', no: 'SO-1', done: true }], scans: [{ soId: 'x', entries: [{ id: 'e1', itemId: 'i1', quantity: 3, condition: 'Barang rusak', note: '3 unit · retak' }] }] });
  it('fisik 2 dengan 1 rusak berarti 1 bisa dijual', () => {
    const S = { sos: [], scans: [{ soId: 'x', entries: [{ itemId: 'i1', quantity: 2, condition: 'Barang rusak', note: '1 unit · mati' }, { itemId: 'i2', quantity: 2, condition: 'Kemasan rusak', note: '1 unit' }] }] };
    expect(jalan(S, 'globalThis.phys=()=>2;globalThis.rnd=n=>n;JSON.stringify([rusakDiSO({id:"x"},{itemId:"i1"}),rusakDiSO({id:"x"},{itemId:"i2"})])').hasil).toBe('[{"rusak":1,"jual":1},null]');
  });
  it('unit yang dipecah tidak kembali menjadi dobel saat hasil SO disinkron lagi', () => {
    const a = jalan(data(), 'rusakSusul();S.notes[0].jumlah=2;S.notes.push({...S.notes[0],id:"p",jumlah:1,pecahDari:S.notes[0].id});const n=syncSORusakNotes(S.sos[0]);n+"|"+S.notes.map(x=>x.jumlah)');
    expect(a.hasil).toBe('0|2,1');
  });
});

describe('barang sama, kerusakan tiap unit boleh berbeda', () => {
  const e = { id: 'e1', itemId: 'i1', quantity: 5, serviceQty: 1, condition: 'Barang rusak', note: '4 unit · 1× Barang rusak: mati; 1× Servis / retur: kabel putus; 2× Kemasan rusak: penyok' };
  const so = () => ({ sos: [{ id: 'x', no: 'SO-1', done: true }], scans: [{ soId: 'x', entries: [e] }] });
  it('hasil SO menjadi satu catatan per kerusakan, dan kemasan rusak tetap bisa dijual', () => {
    const a = jalan(so(), 'const u=rusakJumlah(S.scans[0].entries[0]);rusakSusul();u+"/"+rusakSusul()');
    expect(a.hasil).toBe('2/0');
    expect(a.S.notes.map(n => [n.id, n.jumlah, n.kerusakanItem])).toEqual([['scanrusak_e1', 1, 'Barang rusak: mati'], ['scanrusak_e1_2', 1, 'Servis / retur: kabel putus']]);
  });
  it('buku meminta kerusakan tiap unit; yang sama digabung, yang berbeda dipisah', () => {
    const a = jalan({}, `bukuMuat();const r=barisBaru({jumlah:'3',alasan:'Mati'});BK.baris.push(r);barisPilih(r.id,'q','i1');bukuSimpan();const kosong=S.notes.length;r.lain=['retak','mati'];bukuSimpan();kosong`);
    expect(a.hasil).toBe(0);
    expect(a.pesan[0]).toContain('unit 2');
    expect(a.S.notes.map(n => [n.sku, n.jumlah, n.sisaPenampungan, n.kerusakan])).toEqual([['GT1', 2, 2, 'Mati'], ['GT1', 1, 1, 'retak']]);
  });
  it('catatan lama dapat dipisah tanpa mengubah jumlah, dan sinkron SO tidak menimpanya', () => {
    const lama = { sos: [{ id: 'x', no: 'SO-1', done: true }], scans: [{ soId: 'x', entries: [{ id: 'e1', itemId: 'i1', quantity: 3, condition: 'Barang rusak', note: '3 unit · rusak' }] }] };
    const a = jalan(lama, `rusakSusul();notePisahSimpan('scanrusak_e1',['mati','retak','']);const n=S.notes.length;notePisahSimpan('scanrusak_e1',['mati','retak','mati']);rusakSusul();n`);
    expect(a.hasil).toBe(1);
    expect(a.S.notes.map(n => [n.jumlah, n.kerusakanItem])).toEqual([[2, 'mati'], [1, 'retak']]);
    const b = jalan({ notes: [g('a', 'i1', 2, { kerusakan: 'x', sisaPenampungan: 2 })] }, `notePisahSimpan('a',['mati','retak']);gudangSiap()[0].unit`);
    expect(b.hasil).toBe(2);
    expect(b.S.notes.map(n => [n.jumlah, n.kerusakan])).toEqual([[1, 'mati'], [1, 'retak']]);
  });
});
