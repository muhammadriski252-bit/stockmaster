import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script, createContext } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
function extractFunction(name) {
  const re = new RegExp('function ' + name + '\\s*\\([^)]*\\)\\s*\\{');
  const match = re.exec(html);
  if (!match) throw new Error('Function not found: ' + name);
  const start = match.index;
  const brace = html.indexOf('{', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = brace; i < html.length; i++) {
    const c = html[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\\\') escaped = true;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return html.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}
function buildLocations(counts) {
  const context = createContext({ LOCGEN: { counts } });
  new Script(extractFunction('locGenCount') + '\\n' + extractFunction('locGenBuild')).runInContext(context);
  return new Script('locGenBuild()').runInContext(context);
}

describe('Generator Lokasi & Rak fleksibel', () => {
  it('membuat kode dan ID stabil serta tidak mengunci zona yang belum diukur', () => {
    const counts = { kasur: 0, r1: 2, kulkas: 0, r2: 1, r3: 0, r4: 1, mesincuci: 0, tv: 0 };
    const first = buildLocations(counts);
    const second = buildLocations(counts);
    expect(first.map(x => x.kode)).toEqual(second.map(x => x.kode));
    expect(first.map(x => x.id)).toEqual(second.map(x => x.id));
    expect(new Set(first.map(x => x.kode)).size).toBe(first.length);
    expect(first.map(x => x.kode)).toContain('KASUR-AREA');
    expect(first.map(x => x.kode)).toContain('KULKAS-LANTAI');
    expect(first.map(x => x.kode)).toContain('MESIN-CUCI-LANTAI');
    expect(first.map(x => x.kode)).toContain('RAK-TV-AREA');
    expect(first.map(x => x.kode)).toContain('R1-S01-LANTAI');
    expect(first.map(x => x.kode)).toContain('R1-S01-T1');
    expect(first.map(x => x.kode)).toContain('R1-S01-T2');
    expect(first.map(x => x.kode)).not.toContain('KASUR-S01');
  });

  it('menambah sekat zona yang sebelumnya belum diketahui tanpa mengganti kode lama', () => {
    const initial = buildLocations({ kasur: 0, r1: 1, kulkas: 0, r2: 0, r3: 0, r4: 0, mesincuci: 0, tv: 0 });
    const expanded = buildLocations({ kasur: 3, r1: 2, kulkas: 2, r2: 0, r3: 0, r4: 0, mesincuci: 1, tv: 2 });
    const oldCodes = new Set(initial.map(x => x.kode));
    expect(expanded.map(x => x.kode)).toContain('KASUR-S03');
    expect(expanded.map(x => x.kode)).toContain('KULKAS-S02');
    expect(expanded.map(x => x.kode)).toContain('MESIN-CUCI-S01');
    expect(expanded.map(x => x.kode)).toContain('TV-S02');
    for (const code of oldCodes) expect(expanded.map(x => x.kode)).toContain(code);
  });

  it('penyimpanan melewati kode yang sudah ada dan tidak menimpa lokasi yang dikustomisasi', () => {
    const original = { id: 'existing-id', kode: 'KEEP-ME', nama: 'Nama kustom', area: 'Area kustom', status: 'Nonaktif' };
    const context = createContext({
      AU: { role: 'admin' },
      LOCGEN: { preview: { items: [
        { id: 'existing-id', kode: 'DIFFERENT-CODE', nama: 'Tidak boleh menimpa' },
        { id: 'new-id', kode: 'NEW-LOCATION', nama: 'Lokasi baru' }
      ] } },
      S: { locs: [original] },
      audit: () => {},
      save: () => {},
      render: () => {},
      toast: () => {},
      alert: () => {}
    });
    new Script(extractFunction('locGenCommit')).runInContext(context);
    new Script('locGenCommit()').runInContext(context);
    const locations = context.S.locs;
    expect(locations).toHaveLength(2);
    expect(locations[0]).toEqual(original);
    expect(locations[1].kode).toBe('NEW-LOCATION');
    expect(context.LOCGEN.preview).toBeNull();
  });
});
