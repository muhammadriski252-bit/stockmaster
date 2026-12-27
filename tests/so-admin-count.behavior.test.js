import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Function ' + name + ' tidak ditemukan');
  const open = source.indexOf('{', start);
  let depth = 0, quote = '', escaped = false, lineComment = false, blockComment = false;
  for (let i = open; i < source.length; i++) {
    const c = source[i], next = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && next === '/') { blockComment = false; i++; } continue; }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (c === '\\') { escaped = true; continue; }
      if (c === quote) quote = '';
      continue;
    }
    if (c === '/' && next === '/') { lineComment = true; i++; continue; }
    if (c === '/' && next === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Batas function ' + name + ' tidak ditemukan');
}

const source = readFileSync('index.html', 'utf8');
const cntSource = extractFunction(source, 'cnt');

function runCount({ value, done = false, rounds = [] }) {
  const line = { rounds: structuredClone(rounds), recount: true, auto: true };
  const calls = { audit: [], save: [], alerts: [], renders: 0 };
  const sandbox = {
    S: { sos: [{ done, lines: [line] }] },
    $: id => id === 'c0' ? { value } : null,
    audit: (...args) => calls.audit.push(args),
    soKey: () => 'SO-UJI:0',
    save: (...args) => calls.save.push(args),
    render: () => calls.renders++,
    alert: message => calls.alerts.push(message),
    Date,
    Number,
    console
  };
  new Script(cntSource + '\n cnt(0,0);').runInNewContext(sandbox);
  return { line, calls };
}

describe('Input hitungan fisik Stock Opname Admin', () => {
  it('menyimpan angka fisik sebagai putaran baru dan mencatat audit', () => {
    const { line, calls } = runCount({ value: '7', rounds: [{ n: 1, v: 5 }] });
    expect(line.rounds).toHaveLength(2);
    expect(line.rounds[1].v).toBe(7);
    expect(line.rounds[1].n).toBe(2);
    expect(line.recount).toBe(false);
    expect(line.auto).toBe(false);
    expect(calls.audit).toHaveLength(1);
    expect(calls.audit[0][0]).toBe('hitung fisik');
    expect(calls.save).toEqual([['hitung']]);
    expect(calls.renders).toBe(1);
  });

  it('menolak nilai negatif dan tidak mengubah riwayat hitung', () => {
    const { line, calls } = runCount({ value: '-2', rounds: [{ n: 1, v: 5 }] });
    expect(line.rounds).toHaveLength(1);
    expect(calls.alerts[0]).toContain('0 atau lebih');
    expect(calls.audit).toHaveLength(0);
    expect(calls.save).toHaveLength(0);
  });

  it('menolak input bukan angka dan angka tak hingga', () => {
    for (const value of ['abc', 'Infinity']) {
      const { line, calls } = runCount({ value, rounds: [] });
      expect(line.rounds).toHaveLength(0);
      expect(calls.alerts).toHaveLength(1);
      expect(calls.save).toHaveLength(0);
    }
  });

  it('tidak mengubah sesi yang sudah selesai', () => {
    const { line, calls } = runCount({ value: '8', done: true, rounds: [{ n: 1, v: 3 }] });
    expect(line.rounds).toHaveLength(1);
    expect(calls.audit).toHaveLength(0);
    expect(calls.save).toHaveLength(0);
    expect(calls.renders).toBe(0);
  });

  it('mengabaikan input kosong tanpa membuat putaran baru', () => {
    const { line, calls } = runCount({ value: '', rounds: [] });
    expect(line.rounds).toHaveLength(0);
    expect(calls.alerts).toHaveLength(0);
    expect(calls.save).toHaveLength(0);
  });
});
