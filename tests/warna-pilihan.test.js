import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('Warna daftar pilihan', () => {
  it('tidak ada aturan yang memberi latar gelap pada option', () => {
    const semua = ['index.html', 'katalog.html', 'scanner-phone.html', 'tema.css'].map(f => readFileSync(f, 'utf8')).join('\n');
    expect(semua).not.toMatch(/select option\{background:#1/);
    expect(readFileSync('tema.css', 'utf8')).toMatch(/select :is\(option,optgroup\)\{background-color:#fff!important;color:#1f2a44!important\}/);
  });
});
