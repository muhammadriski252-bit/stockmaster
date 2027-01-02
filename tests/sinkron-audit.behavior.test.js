import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const antara = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error(a); return html.slice(i, j); };
const kode = [
  antara('function audit(act,k,id', '/* Catatan lama memakai ID'),
  antara('function place(kind,data)', 'let syncStartedAt'),
  antara('/* audit-asli:mulai */', 'async function photoSync()'),
  antara('function mergeSO(', 'function gabungKonflik('),
].join('\n');

/* server tiruan dengan aturan asli: audit dan snapshot hanya boleh ditambah */
function buat() {
  const DB = new Map(), kirim = [];
  const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(n => [n, v[n]])) : v);
  const c = createContext({
    S: { items: [], audit: [], snaps: [], photos: [] }, SY: { rev: {}, conf: {} }, AU: { email: 'a', role: 'admin' }, canon, hsh: x => x, rid: x => x.id,
    lkey: l => l.sku, rkey: r => r.at + '|' + r.v, skey: x => String(x || '').toLowerCase(),
    pendamping: () => false, syncProgress() {}, put: async () => true, save() {}, buang() {}, encodeURIComponent, n: 0,
    api: async (path, opt) => {
      let out;
      if (path.includes('push_records')) {
        const p = JSON.parse(opt.body).p; kirim.push(p);
        out = p.map(t => {
          const key = t.kind + '|' + t.id, cur = DB.get(key);
          if (cur && canon(cur.data) === canon(t.data)) return { status: 'ok', kind: t.kind, id: t.id, rev: cur.rev };
          if (cur && ['audit', 'snaps'].includes(t.kind)) return { status: 'denied', kind: t.kind, id: t.id };
          DB.set(key, { data: t.data, rev: (cur?.rev || 0) + 1 }); return { status: 'ok', kind: t.kind, id: t.id, rev: DB.get(key).rev };
        });
      } else {
        const ids = [...decodeURIComponent(path).matchAll(/"([^"]+)"/g)].map(m => m[1]);
        out = ids.filter(i => DB.has('audit|' + i)).map(id => ({ id, ...JSON.parse(JSON.stringify(DB.get('audit|' + id))) }));
      }
      return { json: async () => out };
    },
  });
  runInContext('var uid=()=>"u"+(++n);' + kode + '\nvar local=()=>{const M=new Map();for(const k of ["items","audit","snaps"])S[k].forEach(x=>M.set(k+"|"+x.id,{kind:k,id:x.id,x}));return M};var tolakan=()=>syTolak;', c);
  return { c, DB, kirim };
}

describe('Sinkron catatan audit', () => {
  it('catatan audit tidak ikut berubah saat barangnya diubah kemudian', () => {
    const { c } = buat(), barang = { id: 'i1', hd: { b: 'naik' } };
    c.audit('sync_conflict_resolved', 'items', 'i1', { server: barang }, barang);
    barang.hd.b = 'tetap';
    expect(c.S.audit[0].neu.hd.b).toBe('naik');
    expect(c.S.audit[0].old.server.hd.b).toBe('naik');
    c.audit('hapus', 'items', 'i1', null, undefined);
    expect(c.S.audit[1].old).toBeNull();
  });
  it('audit lama yang telanjur berubah dipulihkan dari server, bukan ditolak terus', async () => {
    const { c, kirim } = buat();
    c.S.audit.push({ id: 'a1', neu: { hd: 'naik' } });
    expect(await c.push()).toBe(0);
    c.S.audit[0].neu.hd = 'tetap';
    c.S.items.push({ id: 'i1', nama: 'Baru' });
    expect(await c.push()).toBe(0);
    expect(c.S.audit[0].neu.hd).toBe('naik');
    const sebelum = kirim.length;
    expect(await c.push()).toBe(0);
    expect(kirim.length).toBe(sebelum);
    expect([...c.tolakan()]).toEqual([]);
  });
  it('penolakan lain tetap dihitung gagal dan disebut namanya', async () => {
    const { c } = buat();
    c.S.snaps.push({ id: 's1', nomor: 'SNP-001', lines: [1] });
    await c.push();
    c.S.snaps[0].lines = [2];
    expect(await c.push()).toBe(1);
    expect([...c.tolakan()]).toEqual(['snaps SNP-001']);
    expect(c.S.snaps[0].lines).toEqual([2]);
  });
  it('jawaban selisih dari dua perangkat sama-sama disimpan saat digabung', () => {
    const { c } = buat(), k = (at, catatan) => ({ at, status: 'Disetujui', catatan, fisik: 0 });
    const so = (...L) => ({ done: false, lines: [{ sku: 'A', rounds: [], keputusanAdmin: L }] });
    const m = c.mergeSO('x', so(k('1', 'a'), k('3', 'c')), so(k('1', 'a'), k('2', 'b')));
    expect(m.lines[0].keputusanAdmin.map(x => x.catatan).join()).toBe('a,b,c');
    const tanpa = c.mergeSO('x', { done: false, lines: [{ sku: 'A', rounds: [] }] }, { done: false, lines: [{ sku: 'A', rounds: [] }] });
    expect('keputusanAdmin' in tanpa.lines[0]).toBe(false);
  });
});
