import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const blok = /\/\* saran-pasangan:mulai \*\/([\s\S]*?)\/\* saran-pasangan:selesai \*\//.exec(html)?.[1];
/* [sesi, sku, nama, kategori, harga, selisih] */
const B = (so, sku, nama, kat, beli, sel) => ({ so, sku, nama, kat, beli, sel });
const DATA = [
  B('d', 'GT58311', 'MT BEAUTYLAND COMFORT TOP 100X200 EPIGEA', 'MATRAS', 1380825, -1),
  B('d', 'GT38749', 'BED FRAME AMERICAN TEEN 120X200 STAMFORD', 'SPRINGBED', 4903282, -1),
  B('d', 'GT58312', 'MT BEAUTYLAND COMFORT TOP 100X200 LOTUS', 'MATRAS', 1380825, 1),
  B('i', 'GT68311', 'KULKAS MINI MDRD86FGG50ID', 'KULKAS', 1274619, -1),
  B('i', 'GT68310', 'KULKAS MDRT572EVF28', 'KULKAS', 4839919, -1),
  B('i', 'GT65863', 'MIDEA MSCE-10CRFN8 AC', 'AC', 3608400, -1),
  B('i', 'GT37288', 'MIDEA AC120-16F', 'AC', 1294704, -1),
  B('i', 'GT32894', 'MIDEA RC MB-YJ5030ID(BH)', 'RICE COOKER', 259629, -1),
  B('i', 'GT21590', 'L/ES TOSHIBA GR-RD235CC-DMF(37)', 'KULKAS', 2207568, -1),
  B('i', 'GT25066', 'LE/S MIDEA MDRS710FGF02ID', 'KULKAS', 7014590, -1),
  B('i', 'GT21872', 'DISPENSER TOSHIBA RWF-W1830BN(W)', 'DISPENSER', 3078560, -1),
  B('i', 'GT45975', 'MIDEA RC MB-YJ5030ID (WG)', 'RICE COOKER', 240000, 1),
  B('i', 'GT37630', 'KIPAS ANGIN MIDEA FS40-19K', 'KIPAS', 358530, 1),
  B('i', 'GT37287', 'MIDEA AC120-16AR', 'AC', 1294704, 1),
  B('i', 'GT21870', 'DISPENSER TOSHIBA RWF-W1669BID(K)', 'DISPENSER', 2552100, 1),
  B('i', 'GT32904', 'MIDEA MDRT572EVF50ID', 'KULKAS', 4750245, 1),
  B('i', 'GT32897', 'MIDEA MFS160MOBDW', 'KIPAS', 217005, 1),
  B('i', 'GT30366', 'LE/S MIDEA MDRS710FGF28ID', 'KULKAS', 6757680, 1),
  B('s', 'UA32H5001HKXXD', "LED SAMSUNG 32'' SMART", 'TV', 2725000, -1),
  B('s', 'UA75U8500HKXXD', 'LED SG 75" CRYSTAL UHD NEW UA75U8500', 'TV', 12300000, 1),
  B('s', 'UA32H5000FKLXD', 'LED SG 32" SMART UA32H5', 'TV', 2275000, 1)
];
function app(data, pakai = {}, tolak = []) {
  const S = { items: data.map(x => ({ id: x.sku, kategoriId: x.kat, hargaBeli: x.beli })) };
  const src = data.map((x, j) => ({ key: `so:${x.so}:${j}`, src: 'so', soNo: x.so, itemId: x.sku, nama: x.nama, sku: x.sku, sel: x.sel }));
  const ctx = { S, pairSources: () => src, freeOf: s => Math.abs(s.sel) - (pakai[s.sku] || 0), rnd: Number, localStorage: { getItem: () => JSON.stringify(tolak), setItem() {} } };
  return new Script(`(()=>{${blok};return pairSaran})()`).runInNewContext(ctx);
}
const ringkas = L => Array.from(L, x => [x.a.sku, x.b.sku, x.kuat ? 'kuat' : 'mungkin', x.jumlah].join(' '));

describe('Saran pasangan selisih', () => {
  it('mengusulkan barang serupa dan membiarkan yang tidak punya lawan', () => {
    expect(ringkas(app(DATA)()).sort()).toEqual([
      'GT21872 GT21870 mungkin 1', 'GT25066 GT30366 kuat 1', 'GT32894 GT45975 kuat 1', 'GT37288 GT37287 kuat 1',
      'GT58311 GT58312 kuat 1', 'GT68310 GT32904 kuat 1', 'UA32H5001HKXXD UA32H5000FKLXD kuat 1'
    ]);
  });
  it('tidak mengusulkan selisih yang sudah dipasangkan atau sudah ditolak', () => {
    expect(ringkas(app(DATA, { GT58311: 1, GT32904: 1 })()).join()).not.toMatch(/GT5831|GT68310|GT32904/);
    const semua = app(DATA)(), t = semua.find(x => x.a.sku === 'GT21872').id;
    expect(ringkas(app(DATA, {}, [t])()).join()).not.toContain('GT21872');
  });
  it('tidak memasangkan beda sesi, beda kategori, atau arah selisih yang sama', () => {
    const a = (so, kat, sel, sku) => B(so, sku, 'MIDEA MB-YJ5030ID', kat, 1, sel);
    expect(app([a('x', 'RC', -1, 'A'), a('y', 'RC', 1, 'B')])()).toHaveLength(0);
    expect(app([a('x', 'RC', -1, 'A'), a('x', 'AC', 1, 'B')])()).toHaveLength(0);
    expect(app([a('x', 'RC', 1, 'A'), a('x', 'RC', 1, 'B')])()).toHaveLength(0);
  });
  it('membagi jumlah ke beberapa barang tanpa melebihi selisih', () => {
    const a = (sel, sku, w) => B('x', sku, `MIDEA MB-YJ5030ID (${w})`, 'RC', 1, sel);
    const L = app([a(-3, 'A', 'BH'), a(1, 'B', 'WG'), a(5, 'C', 'RD')])();
    expect(L.reduce((n, x) => n + x.jumlah, 0)).toBe(3);
  });
  it('ukuran yang berbeda tidak pernah dianggap sangat mirip', () => {
    const a = (sel, sku, u) => B('x', sku, `MT BEAUTYLAND COMFORT TOP PLUSH LOTUS ${u}`, 'MATRAS', 1, sel);
    expect(app([a(-1, 'GT1', '100X200'), a(1, 'GT2', '160X200')])().every(x => !x.kuat)).toBe(true);
  });
});
