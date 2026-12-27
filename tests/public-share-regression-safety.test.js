import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const edge=readFileSync('supabase/functions/public-share/index.ts','utf8');
describe('Pusat Berbagi — regression safety',()=>{
 it('link lama tanpa permission tetap memakai izin katalog lama, tanpa merek baru',()=>{
  const start=edge.indexOf('function readPerms');
  const end=edge.indexOf('const term',start);
  const block=edge.slice(start,end);
  expect(block).toContain('["foto","kode","deskripsi","supplier","kategori"]');
  expect(block).not.toContain('PERMS.katalog.map');
 });
 it('penanda perubahan katalog menggunakan updated_at dari row yang sama',()=>{
  const start=edge.indexOf('async function katalog');
  const end=edge.indexOf('// Sama dengan hitungan di aplikasi utama.',start);
  const block=edge.slice(start,end);
  expect(block).toContain('data: d, updated_at');
  expect(block).toContain('b._shareCreatedAt && updated_at');
  expect(block).not.toContain('r.updated_at');
 });
 it('hash token tidak pernah masuk ke snapshot audit',()=>{
  const start=edge.indexOf('const auditSnapshot');
  const end=edge.indexOf('const writeAudit',start);
  const block=edge.slice(start,end);
  expect(block).not.toContain('token_hash');
  expect(block).not.toContain('_pin.hash');
 });
});
