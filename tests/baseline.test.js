import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { JSDOM } from 'jsdom';

describe('STOCKMASTER PRO - pemeriksaan dasar', () => {
  for (const file of ['index.html', 'katalog.html']) {
    it(`${file} memiliki dokumen HTML yang terbaca`, () => {
      const html = readFileSync(file, 'utf8');
      const dom = new JSDOM(html);

      expect(dom.window.document.body).not.toBeNull();
      expect(dom.window.document.title).toContain('STOCKMASTER PRO');

      dom.window.close();
    });
  }

  it('halaman utama memiliki kerangka aplikasi dan navigasi', () => {
    const html = readFileSync('index.html', 'utf8');
    const dom = new JSDOM(html);

    expect(dom.window.document.querySelector('#app')).not.toBeNull();
    expect(dom.window.document.querySelector('#nav')).not.toBeNull();
    expect(dom.window.document.querySelector('main')).not.toBeNull();

    dom.window.close();
  });

  it('halaman Pusat Berbagi memiliki elemen pencarian dan daftar', () => {
    const html = readFileSync('katalog.html', 'utf8');
    const dom = new JSDOM(html);

    expect(dom.window.document.querySelector('#q')).not.toBeNull();
    expect(dom.window.document.querySelector('#list')).not.toBeNull();
    expect(dom.window.document.querySelector('#msg')).not.toBeNull();

    dom.window.close();
  });

  it('seluruh blok JavaScript inline pada halaman utama valid secara sintaks', () => {
    const html = readFileSync('index.html', 'utf8');
    const scripts = [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)];

    expect(scripts.length).toBeGreaterThan(0);
    scripts.forEach((match, index) => {
      expect(() => new Script(match[1], { filename: `index.html:inline-script-${index + 1}` }))
        .not.toThrow();
    });
  });
});
