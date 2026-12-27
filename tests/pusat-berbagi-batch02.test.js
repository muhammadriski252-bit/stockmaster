import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const source = readFileSync('pusat-berbagi-batch02.js', 'utf8');
function boot(overrides = {}) {
  const calls = [];
  const sandbox = {
    window: {}, document: { createElement: () => ({ id:'', textContent:'' }), head:{appendChild(){} } },
    PB: { links: [{ id:'L1', title:'Link Lama', is_active:true, download:true, expires_at:null,
      permissions:{ katalog:{foto:true,kode:true,deskripsi:true,supplier:true,kategori:false} },
      pb_meta:{} }], local:{} },
    PBM: { katalog:['Katalog Foto',[['foto','Foto'],['kode','Kode barang'],['deskripsi','Deskripsi'],['supplier','Supplier'],['kategori','Kategori']]] },
    AU:{role:'admin'}, pendamping:()=>false, pbPage:()=>'<main>lama</main>',
    pbCall:async body=>{calls.push(body);return {ok:true,id:'L2',token:'a'.repeat(64)}},
    pbLoad:async()=>{}, toast:()=>{}, getK:async()=>({}), put:async()=>true,
    render:()=>{}, prompt:()=>null, confirm:()=>true, Date, Math, Number, String, Object, Array, Set,
    ...overrides
  };
  sandbox.window=sandbox;
  new Script(source).runInNewContext(sandbox);
  return {sandbox,calls};
}

describe('Pusat Berbagi PRO — batch fitur 11–20',()=>{
  it('11 — duplikasi membuat link baru dengan izin yang sama dan token baru',async()=>{
    const {sandbox,calls}=boot({prompt:()=> 'Salinan Link'});
    await sandbox.pbDuplicate2('L1');
    expect(calls[0].action).toBe('create');
    expect(calls[0].permissions.katalog.foto).toBe(true);
    expect(calls[0].title).toBe('Salinan Link');
  });
  it('12 — ubah judul mengirim pembaruan judul saja',async()=>{
    const {sandbox,calls}=boot({prompt:()=> 'Judul Baru'});
    await sandbox.pbRename2('L1');
    expect(calls[0]).toMatchObject({action:'update',id:'L1',title:'Judul Baru'});
  });
  it('13 — edit izin mempertahankan menu yang dipilih dan mengirim izin eksplisit',async()=>{
    const answers=['katalog','ya','ya','tidak','ya','tidak'];
    const {sandbox,calls}=boot({prompt:()=>answers.shift()});
    await sandbox.pbEditPerms2('L1');
    expect(calls[0].action).toBe('update');
    expect(calls[0].permissions.katalog.foto).toBe(true);
    expect(calls[0].permissions.katalog.kategori).toBe(false);
  });
  it('14 — perpanjang masa berlaku menambah hari dari tanggal akhir atau sekarang',async()=>{
    const {sandbox,calls}=boot({prompt:()=> '14'});
    await sandbox.pbExtend2('L1');
    expect(calls[0].action).toBe('update');
    expect(Date.parse(calls[0].expires_at)).toBeGreaterThan(Date.now());
  });
  it('15 — batas akses disimpan sebagai metadata numerik',async()=>{
    const {sandbox,calls}=boot({prompt:()=> '25'});
    await sandbox.pbMaxAccess2('L1');
    expect(calls[0].meta.maxAccess).toBe(25);
  });
  it('16 — jadwal aktivasi dikirim sebagai metadata',async()=>{
    const {sandbox,calls}=boot({prompt:()=> '2027-01-01T09:00:00+08:00'});
    await sandbox.pbSchedule2('L1','startsAt','Jadwal aktif');
    expect(calls[0].meta.startsAt).toContain('2027-01-01');
  });
  it('17 — jadwal nonaktif dikirim sebagai metadata',async()=>{
    const {sandbox,calls}=boot({prompt:()=> '2027-01-02T09:00:00+08:00'});
    await sandbox.pbSchedule2('L1','endsAt','Jadwal nonaktif');
    expect(calls[0].meta.endsAt).toContain('2027-01-02');
  });
  it('18 — kelompok link disimpan',async()=>{
    const {sandbox,calls}=boot({prompt:()=> 'Supplier A'});
    await sandbox.pbGroup2('L1');
    expect(calls[0].meta.group).toBe('Supplier A');
  });
  it('19 — favorit dapat diaktifkan',async()=>{
    const {sandbox,calls}=boot();
    await sandbox.pbFavorite2('L1');
    expect(calls[0].meta.favorite).toBe(true);
  });
  it('20 — arsip hanya mengubah metadata, tidak mencabut link',async()=>{
    const {sandbox,calls}=boot();
    await sandbox.pbArchive2('L1');
    expect(calls[0].meta.archived).toBe(true);
    expect(calls[0].action).toBe('update');
  });
});
