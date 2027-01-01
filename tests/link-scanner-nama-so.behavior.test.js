import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const js = readFileSync('scanner.js', 'utf8'), hp = readFileSync('scanner-phone.html', 'utf8');
const ambil = n => { const m = new RegExp(`/\\* ${n}:mulai \\*/([\\s\\S]*?)/\\* ${n}:selesai \\*/`).exec(js + hp); return m[1]; };
const tautan = (so, code, href = 'https://contoh.test/stockmaster/index.html') => new Script(`(()=>{${ambil('link-so')};return{url:scannerTautan,pesan:scannerPesan}})()`).runInNewContext({ URL, location: { href } });
const judul = search => { const d = { title: 'Scanner Petugas' }; new Script(ambil('judul-so')).runInNewContext({ URLSearchParams, location: { search }, document: d }); return d.title; };

describe('Link Scanner memakai nama SO', () => {
  it('kode SO terbaca di link dan kode akses tetap utuh', () => {
    const u = tautan().url({ no: 'SO-DYNASTI-001' }, 'AB12');
    expect(u).toBe('https://contoh.test/stockmaster/scanner-phone.html?so=SO-DYNASTI-001&code=AB12');
    expect(new URL(u).searchParams.get('code')).toBe('AB12');
  });
  it('sesi tanpa nomor tetap mendapat link yang bisa dibuka', () => {
    expect(tautan().url({}, 'AB12')).toBe('https://contoh.test/stockmaster/scanner-phone.html?code=AB12');
  });
  it('pesan untuk petugas memuat kode SO, supplier, jumlah barang aktif, dan link di baris sendiri', () => {
    const t = tautan().pesan({ no: 'SO-DYNASTI-001', sup: 'Supplier: PT DYNASTI', lines: [{}, {}, { batal: true }] }, 'https://x.test/a', '');
    expect(t.split('\n')).toEqual(['Stock Opname SO-DYNASTI-001', 'Supplier: PT DYNASTI', '2 barang', 'https://x.test/a']);
  });
  it('judul di HP mengikuti kode SO; link lama dan isi aneh diabaikan', () => {
    expect(judul('?so=SO-DYNASTI-001&code=AB')).toBe('SO-DYNASTI-001 · Scanner Petugas');
    expect(judul('?code=AB')).toBe('Scanner Petugas');
    expect(judul('?so=' + encodeURIComponent('<b>Transfer ke sini</b>'))).toBe('Scanner Petugas');
  });
});
