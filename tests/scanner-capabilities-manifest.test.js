import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('Scanner capability manifest', () => {
  const doc = readFileSync('docs/SCANNER_CAPABILITIES_100.md', 'utf8');
  const rows = [...doc.matchAll(/^\| (\d+) \| ([^|]+) \|/gm)];
  it('memuat tepat 100 kemampuan unik dan berurutan', () => {
    expect(rows).toHaveLength(100);
    expect(rows.map(x => Number(x[1]))).toEqual(Array.from({length:100}, (_,i)=>i+1));
  });
  it('memuat sepuluh kelompok kemampuan yang disetujui', () => {
    const groups = [...new Set(rows.map(x => x[2].trim()))];
    expect(groups).toHaveLength(10);
  });
});
