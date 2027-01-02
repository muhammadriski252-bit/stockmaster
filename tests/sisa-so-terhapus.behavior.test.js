import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const blok = html.slice(html.indexOf('/* hapus-so:mulai */'), html.indexOf('/* hapus-so:selesai */'));
const inti = html.split('\n').filter(l => /^function (nisan|buang)\(/.test(l)).join('\n');
const jalan = S => new Script(`${inti}\n${blok}\nsoSisaBersih()`).runInNewContext({ S, rid: x => x.id, put: () => {} });

describe('sisa data SO yang sudah dihapus permanen', () => {
  it('menghapus catatan dan hitungan yang tertinggal, lalu diam pada putaran berikutnya', () => {
    const S = { purged: [{ kind: 'sos', id: 'a', del: 'x' }], sos: [{ id: 'b' }, { id: 'c', del: 'x' }],
      notes: [{ id: 'n1', sourceSOId: 'a' }, { id: 'n2', sourceSOId: 'b' }, { id: 'n3', sourceSOId: 'c' }, { id: 'n4' }],
      scans: [{ id: 's1', soId: 'a', entries: [] }, { id: 's2', soId: 'b', entries: [] }], pairs: [], photos: [] };
    expect(jalan(S)).toBe(2);
    expect(S.notes.map(x => x.id)).toEqual(['n2', 'n3', 'n4']);
    expect(S.scans.map(x => x.id)).toEqual(['s2']);
    expect(S.purged.map(t => t.kind + t.id).sort()).toEqual(['notesn1', 'scanss1', 'sosa']);
    expect(jalan(S)).toBe(0);
  });
  it('tidak menyentuh apa pun bila SO hilang tanpa jejak hapus permanen', () => {
    const S = { purged: [{ kind: 'snaps', id: 'a' }], sos: [], notes: [{ id: 'n1', sourceSOId: 'a' }], scans: [], pairs: [], photos: [] };
    expect(jalan(S)).toBe(0);
    expect(S.notes).toHaveLength(1);
  });
  it('dijalankan saat sinkron, setelah mengambil data dan sebelum mengirim, hanya oleh Admin', () => {
    const s = html.slice(html.indexOf('async function sync()'));
    expect(s.indexOf('await pull()')).toBeLessThan(s.indexOf('soSisaBersih()'));
    expect(s.indexOf('soSisaBersih()')).toBeLessThan(s.indexOf('await push()'));
    expect(s).toMatch(/verifiedRole==="admin"\)\{[^}]*soSisaBersih\(\)/);
  });
});
