describe('Pusat Berbagi — sinkronisasi master hilang',()=>{
  it('mendeteksi master supplier/kategori yang hilang di server dan menghapus penanda rev lama agar diunggah ulang',()=>{
    const start=app.indexOf('async function pbResyncMissingMasters()');
    const end=app.indexOf('async function pbEnsureSourceSynced()',start);
    const sync=app.slice(start,end);
    expect(sync).toContain('for(const kind of ["suppliers","cats"])');
    expect(sync).toContain('/rest/v1/records?select=id&kind=eq.');
    expect(sync).toContain('delete SY.rev[kind+"|"+id]');
    expect(sync).toContain('await put("sync",SY)');
    const ensureStart=app.indexOf('async function pbEnsureSourceSynced()');
    const ensureEnd=app.indexOf('async function pbLoad()',ensureStart);
    expect(app.slice(ensureStart,ensureEnd)).toContain('await pbResyncMissingMasters()');
    const loadStart=app.indexOf('async function pbLoad()');
    const loadEnd=app.indexOf('async function pbCreate',loadStart);
    expect(app.slice(loadStart,loadEnd)).toContain('await pbResyncMissingMasters()');
  });
});

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const page=readFileSync('katalog.html','utf8');
const app=readFileSync('index.html','utf8');
const edge=readFileSync('supabase/functions/public-share/index.ts','utf8');
describe('Pusat Berbagi — pencarian supplier katalog',()=>{
  it('menyediakan satu kolom pencarian supplier dengan saran khusus dan jumlah barang',()=>{
    expect(page).toContain('id="supSearch"');
    expect(page).toContain('id="supSuggest"');
    expect(page).toContain('pb-supplier-option');
    expect(page).toContain('toLocaleString("id-ID")');
    expect(page).not.toContain('<select id="sup" hidden>');
  });
  it('menghitung jumlah barang supplier dari master barang termasuk data supplier lama berbasis nama',()=>{
    const start=edge.indexOf('const supplierCountRows');
    const end=edge.indexOf('return {\n    total: count',start);
    const block=edge.slice(start,end);
    expect(block).toContain('supplierId');
    expect(block).toContain('namaSupplier');
    expect(block).toContain('jumlah');
    expect(block).toContain("const supplierMap = new Map");
    expect(block).toContain("const itemCounts = new Map");
    expect(block).toContain("const name = String(d.supplier ?? d.namaSupplier ?? d.supplierName ?? \"\")");
    expect(block).toContain("supplierMap.set(key");
  });
  it('jumlah supplier tidak ikut menyempit saat pencarian nama barang digunakan',()=>{
    expect(edge).toContain('const supplierCountRows = term(b)');
    expect(edge).toContain('const supplierCountRows = term(b)');
  });
});

describe('Pusat Berbagi — sumber data utama',()=>{
  it('menyinkronkan data aplikasi utama ke Supabase sebelum memperbarui daftar link dan metadata katalog',()=>{
    const start=app.indexOf('async function pbLoad()');
    const end=app.indexOf('async function pbCreate',start);
    const block=app.slice(start,end);
    expect(block).toContain('await sync()');
    expect(block.indexOf('await sync()')).toBeLessThan(block.indexOf('pbCall({action:"list"})'));
    expect(block).toContain('pbCatalogMeta()');
    expect(block).toContain('Object.keys(SY.conf||{}).length');
  });
});

describe('Pusat Berbagi — pratinjau menunggu sinkronisasi lengkap',()=>{
  it('tidak membuka pratinjau sebelum semua data lokal terverifikasi tersinkron ke server',()=>{
    const start=app.indexOf('async function pbEnsureSourceSynced()');
    const end=app.indexOf('async function pbLoad()',start);
    const block=app.slice(start,end);
    expect(block).toContain('await sync()');
    expect(block).toContain('while(syBusy');
    expect(block).toContain('Object.keys(SY.conf||{}).length');
    expect(block).toContain('local().forEach');
    expect(block).toContain('SY.rev[key]');
  });
  it('memastikan pratinjau menunggu sinkronisasi dan memakai metadata master aplikasi',()=>{
    const start=app.indexOf('async function pbPreview()');
    const end=app.indexOf('async function pbLogs',start);
    const block=app.slice(start,end);
    expect(block).toContain('await pbEnsureSourceSynced()');
    expect(block.indexOf('await pbEnsureSourceSynced()')).toBeLessThan(block.indexOf('pbOverlay('));
    expect(block).toContain('const meta=pbCatalogMeta()');
    expect(block).toContain('action:"preview"');
  });
});

describe('Pusat Berbagi — live link',()=>{
  it('mempertahankan peta ID-nama lama saat master belum tersinkron, dan mengutamakan master server jika tersedia',()=>{
    expect(edge).toContain('const names = async (db: any, kind: string, fallback: any[] = [])');
    expect(edge).toContain('return live.length ? live : fallback');
    expect(edge).toContain('await names(db, "suppliers", meta.catalogSuppliers)');
    expect(edge).toContain('await names(db, "cats", meta.catalogCats)');
    expect(edge).toContain('await names(db, "suppliers", b._catalogMaster?.catalogSuppliers)');
    expect(edge).toContain('await names(db, "cats", b._catalogMaster?.catalogCats)');
    const start=edge.indexOf('async function view(db: any, b: any)');
    const end=edge.indexOf('export default',start);
    const block=edge.slice(start,end);
    expect(block).toContain('b._catalogMaster = link.permissions?._pb_meta ?? {}');
    expect(block).not.toContain('b._catalogMaster = liveMeta');
    expect(block).toContain('await render(db, b, p, dl, link.title');
  });
});
