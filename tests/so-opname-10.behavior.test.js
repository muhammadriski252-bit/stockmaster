import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const inline = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]).join('\n');
const insights = readFileSync('so-insights.js', 'utf8');
const advanced = readFileSync('so-opname-100.js', 'utf8');

function extract(source, name) {
  const re = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\(');
  const m = re.exec(source);
  if (!m) throw new Error('Function ' + name + ' tidak ditemukan');
  const start = source.indexOf('{', m.index);
  let depth = 0, quote = '', escaped = false, lineComment = false, blockComment = false;
  for (let i = start; i < source.length; i++) {
    const c = source[i], next = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && next === '/') { blockComment = false; i++; } continue; }
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === '/' && next === '/') { lineComment = true; i++; continue; }
    if (c === '/' && next === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return source.slice(m.index, i + 1);
  }
  throw new Error('Batas fungsi ' + name + ' tidak ditemukan');
}

function fixture() {
  const lines = [
    { itemId: 'A-1', nama: 'Kulkas Alpha', sku: 'KA-1', supplier: 'Alpha', sys: 10, final: 0,
      item: { id: 'A-1', kategoriId: 'C-1', sku: 'KA-1' },
      rounds: [{ n: 1, v: 13, at: '2026-12-20' }, { n: 2, v: 99, void: true }, { n: 3, v: 12, at: '2026-12-22' }],
      locationCounts: [{ quantity: 2, locationCode: 'R1', locationName: 'Rak 1' }] },
    { itemId: 'B-1', nama: 'Speaker Beta', sku: 'SB-1', supplier: 'Beta', sys: -2, final: 0,
      item: { id: 'B-1', kategoriId: 'C-2', sku: 'SB-1' },
      rounds: [{ n: 1, v: -1, at: '2026-12-21' }] },
    { itemId: 'C-1', nama: 'TV Recount', sku: 'TR-1', supplier: 'Alpha', sys: 5, final: 0, recount: true,
      item: { id: 'C-1', kategoriId: 'C-1', sku: 'TR-1' },
      rounds: [{ n: 1, v: 5 }, { n: 2, v: 4 }] }
  ];
  const so = { id: 'SO-CURRENT', no: 'SO-CURRENT', sup: 'Semua supplier', lines };
  const previous = { id: 'SO-OLD', no: 'SO-OLD', done: true, doneAt: '2026-12-20',
    lines: [{ itemId: 'A-1', nama: 'Kulkas Alpha', supplier: 'Alpha', sku: 'KA-1', sys: 10, final: 0, rounds: [{ n: 1, v: 8 }] }] };
  return { so, lines, previous };
}
function baseSandbox(so, extras = {}) {
  const { lines, previous } = fixture();
  const S = extras.S || { cats: [{ id: 'C-1', nama: 'Elektronik' }, { id: 'C-2', nama: 'Audio' }],
    sos: [so, previous], audit: [], queue: [{ status: 'Menunggu Sinkronisasi' }, { status: 'Gagal' }] };
  return {
    S, so, ui: extras.ui || {}, SY: { conf: {} }, syMsg: 'Antrean lokal',
    aktif: s => s.lines || [], itemForSnap: l => l.item || {},
    supOf: (s, l) => l.supplier || s.sup || 'Tanpa supplier',
    phys: l => l.final == null || !l.rounds?.[l.final] || l.rounds[l.final].void || l.rounds[l.final].nf ? null : l.rounds[l.final].v,
    rnd: Math.round, stat: l => [l.nf ? 'Tidak ditemukan' : 'Diperiksa'],
    eff: l => ({ nf: !!l.nf }), takAda: l => !!l.nf && !(l.sys <= 0), shouldLoc: () => 'Rak Uji',
    itemBarcodes: () => [], photos: () => [], soKey: () => 'SO:LINE',
    table: (headers, rows) => '<table><thead>' + headers.join('|') + '</thead><tbody>' + rows + '</tbody></table>',
    esc: v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    ...extras.bindings
  };
}
function renderAdvanced(filters = {}) {
  const { so } = fixture();
  const sandbox = baseSandbox(so, { ui: { so100: filters } });
  const htmlOut = new Script(advanced + '\nso100Panel(0, so);').runInNewContext(sandbox);
  return { html: htmlOut, sandbox };
}
function renderInsight(ui = {}) {
  const { so, previous } = fixture();
  const S = { cats: [{ id: 'C-1', nama: 'Elektronik' }, { id: 'C-2', nama: 'Audio' }],
    sos: [so, previous], audit: [], queue: [{ status: 'Menunggu Sinkronisasi' }, { status: 'Gagal' }] };
  const sandbox = baseSandbox(so, { S, ui });
  const htmlOut = new Script(insights + '\nsoInsightPanel(0, so);').runInNewContext(sandbox);
  return { html: htmlOut, sandbox };
}

describe('10 uji perilaku Stock Opname sekaligus', () => {
  it('01 — dashboard menghitung progres per supplier dari barang aktif', () => {
    const { so } = fixture();
    const S = { sos: [so] };
    const sandbox = baseSandbox(so, { S });
    const out = new Script(insights + '\nsoOverviewPanel();').runInNewContext(sandbox);
    expect(out).toContain('Alpha');
    expect(out).toContain('Beta');
    expect(out).toContain('2 / 2');
    expect(out).toContain('1 / 1');
  });

  it('02 — nol otomatis melewati baris Recount dan hanya menandai baris yang layak', () => {
    const { so } = fixture();
    const waiting = [
      { nama: 'Belum dihitung', final: null, rounds: [], recount: false },
      { nama: 'Harus recount', final: null, rounds: [], recount: true }
    ];
    so.lines = waiting;
    let confirmAction, saved = 0, audited = 0;
    const sandbox = {
      S: { sos: [so] }, aktif: s => s.lines, phys: l => l.final == null ? null : l.rounds?.[l.final]?.v,
      ask: (_message, cb) => { confirmAction = cb; }, audit: () => audited++,
      save: () => saved++, render: () => {}, alert: () => {}
    };
    new Script(extract(inline, 'autoZero') + '\nautoZero(0);').runInNewContext(sandbox);
    expect(waiting[0].auto).toBeUndefined();
    expect(waiting[1].auto).toBeUndefined();
    expect(typeof confirmAction).toBe('function');
    confirmAction();
    expect(waiting[0].auto).toBe(true);
    expect(waiting[1].auto).toBeUndefined();
    expect(saved).toBe(1);
    expect(audited).toBe(1);
  });

  it('03 — selisih dihitung sebagai fisik dikurangi saldo sistem', () => {
    const { html } = renderAdvanced();
    expect(html).toContain('<td>13</td><td>+3</td>');
  });

  it('04 — saldo sistem negatif tetap masuk ringkasan dan daftar barang', () => {
    const { html } = renderAdvanced();
    expect(html).toContain('Saldo sistem minus');
    expect(html).toContain('<b>1</b>');
    expect(html).toContain('Speaker Beta');
  });

  it('05 — mendeteksi selisih berulang berdasarkan identitas barang pada SO selesai', () => {
    const { html } = renderInsight();
    expect(html).toContain('Selisih berulang antar sesi selesai (1)');
    expect(html).toContain('SO-OLD');
    expect(html).toContain('Kulkas Alpha');
  });

  it('06 — filter supplier dan kategori membatasi hasil analisis secara bersamaan', () => {
    const { html } = renderInsight({ soiSup: 'Beta', soiCat: 'Audio' });
    expect(html).toContain('Speaker Beta');
    expect(html).not.toContain('Kulkas Alpha');
    expect(html).not.toContain('TV Recount');
  });

  it('07 — riwayat Recount menampilkan putaran yang valid dan pilihan final', () => {
    const { html } = renderAdvanced();
    expect(html).toContain('Riwayat putaran Recount');
    expect(html).toContain('Kulkas Alpha');
    expect(html).not.toContain('<td>99</td>');
  });

  it('08 — ekspor menghitung putaran Recount tanpa memasukkan putaran void', () => {
    const { so } = fixture();
    const captured = { text: '', filename: '' };
    class MockBlob { constructor(parts) { this.parts = parts; } }
    const sandbox = baseSandbox(so, {
      bindings: {
        Blob: MockBlob,
        URL: { createObjectURL: blob => { captured.text = blob.parts.join(''); return 'blob:uji'; }, revokeObjectURL: () => {} },
        document: { createElement: () => ({ click() {}, set href(v) {}, set download(v) { captured.filename = v; } }) }
      }
    });
    new Script(advanced + '\nso100Export(0);').runInNewContext(sandbox);
    expect(captured.text).toContain('Jumlah Putaran Recount');
    expect(captured.text).toContain('"2"');
    expect(captured.filename).toContain('laporan-so-');
  });

  it('09 — rekomendasi Recount memuat barang dengan selisih, minus, atau tanda recount', () => {
    const { html } = renderAdvanced();
    expect(html).toContain('Daftar rekomendasi Recount');
    expect(html).toContain('Kulkas Alpha');
    expect(html).toContain('Speaker Beta');
    expect(html).toContain('TV Recount');
  });

  it('10 — finalisasi ditolak bila masih ada Recount atau hasil final belum dipilih', async () => {
    async function attempt(line) {
      const alerts = [], asks = [];
      const so = { id: 'SO-BLOCK', no: 'SO-BLOCK', done: false, lines: [line] };
      const sandbox = {
        S: { sos: [so] }, pendamping: () => false, aktif: s => s.lines, selisihBelumPutus: () => false, selPutusan: () => null,
        alert: m => alerts.push(m), ask: (...args) => asks.push(args),
        soEligibility: () => ({ blocking: [], warnings: [], counts: { barang: 1, selisih: 0, tidakDitemukan: 0, nolOtomatis: 0, nomorSeri: 0, aksesoriTidakLengkap: 0 } }),
        scannerAdminAccessCall: async () => ({ sessions: [] }),
        AU: { email: 'admin@test' }
      };
      await new Script(/\/\* hp-lepas:mulai \*\/[\s\S]*?hp-lepas:selesai \*\//.exec(inline)[0] + 'const phys=l=>l.auto?0:eff(l)?.v??null,eff=l=>l.final!=null?l.rounds[l.final]:(l.rounds||[]).at(-1);' + /\/\* final-massal:mulai \*\/[\s\S]*?final-massal:selesai \*\//.exec(inline)[0] + extract(inline, 'doneSO') + '\ndoneSO(0);').runInNewContext(sandbox);
      return { alerts, asks };
    }
    const recount = await attempt({ nama: 'Barang Recount', recount: true, final: 0, rounds: [{ v: 1 }] });
    expect(recount.alerts[0]).toContain('perlu hitung ulang');
    expect(recount.asks).toHaveLength(0);
    const unselected = await attempt({ nama: 'Barang belum final', recount: false, auto: false, final: null, rounds: [{ v: 1 }] });
    expect(unselected.alerts).toHaveLength(0);
    expect(unselected.asks).toHaveLength(1);
  });
});
