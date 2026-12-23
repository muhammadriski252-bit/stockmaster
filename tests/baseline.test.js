import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

describe('STOCKMASTER PRO', () => {
  for (const file of ['index.html', 'katalog.html']) {
    it(`${file} memiliki struktur HTML`, () => {
      const html = readFileSync(file, 'utf8');
      const dom = new JSDOM(html);

      expect(dom.window.document.body).not.toBeNull();

      dom.window.close();
    });
  }
});
