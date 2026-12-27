import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const source = readFileSync('so-insights.js', 'utf8');
function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Function ' + name + ' tidak ditemukan');
  const open = source.indexOf('{', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = open; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Batas fungsi tidak ditemukan');
}
function renderInsight() {
  const so = { id: 'SO-UJI', no: 'SO-001', lines: [
    { itemId: 'I-1', nama: 'Kursi Uji', sku: 'K-1', sys: 5, final: 0, rounds: [{ n: 1, v: 4 }] }
  ] };
  const S = {
    cats: [{ id: 'C-1', nama: 'Perabot' }], items: [], sos: [so], audit: [],
    queue: [{ status: 'Menunggu Sinkronisasi' }, { status: 'Gagal' }, { status: 'Tersinkronisasi' }]
  };
  const calls = { save: [], audit: [] };
  const before = JSON.stringify(S);
  const sandbox = {
    S, ui: {}, SY: { conf: { one: true } }, syMsg: 'Antrean lokal',
    aktif: s => s.lines, itemForSnap: () => ({ kategoriId: 'C-1' }),
    supOf: () => 'Supplier Uji', phys: l => l.rounds[l.final]?.v ?? null,
    rnd: n => Math.round(n), stat: () => ['Selisih'], eff: () => ({ nf: false }),
    esc: v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    table: (h, rows) => '<table>' + h.join('|') + rows + '</table>',
    save: (...a) => calls.save.push(a), audit: (...a) => calls.audit.push(a)
  };
  const fn = extractFunction('soInsightPanel');
  const html = new Script(fn + '\nsoInsightPanel(0, so);').runInNewContext({ ...sandbox, so });
  return { html, calls, before, after: JSON.stringify(S) };
}
describe('Dashboard analisis dan antrean sinkron lokal', () => {
  it('menampilkan antrean lokal tertunda dan gagal dengan batasan yang jelas', () => {
    const { html } = renderInsight();
    expect(html).toContain('Status antrean sinkronisasi');
    expect(html).toContain('Ini antrean lokal aplikasi, bukan konfirmasi setiap HP petugas sudah mengirim data.');
    expect(html).toContain('2</b><span>Belum tersinkron</span>');
    expect(html).toContain('1</b><span>Gagal tercatat</span>');
  });
  it('membaca panel tanpa mengubah sesi atau memanggil simpan/audit', () => {
    const { calls, before, after } = renderInsight();
    expect(after).toBe(before);
    expect(calls.save).toHaveLength(0);
    expect(calls.audit).toHaveLength(0);
  });
});
