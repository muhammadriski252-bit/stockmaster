import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { JSDOM } from 'jsdom';

const read = file => readFileSync(file, 'utf8');
const inlineScripts = html => [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)];

describe('STOCKMASTER PRO - pemeriksaan dasar', () => {
  for (const file of ['index.html', 'katalog.html']) {
    it(`${file} memiliki dokumen HTML yang terbaca`, () => {
      const dom = new JSDOM(read(file));
      expect(dom.window.document.body).not.toBeNull();
      expect(dom.window.document.title).toContain('STOCKMASTER PRO');
      dom.window.close();
    });

    it(`seluruh JavaScript inline pada ${file} valid secara sintaks`, () => {
      const scripts = inlineScripts(read(file));
      expect(scripts.length).toBeGreaterThan(0);
      scripts.forEach((match, index) => {
        expect(() => new Script(match[1], { filename: `${file}:inline-script-${index + 1}` }))
          .not.toThrow();
      });
    });
  }

  it('halaman utama memiliki kerangka aplikasi dan navigasi', () => {
    const dom = new JSDOM(read('index.html'));
    expect(dom.window.document.querySelector('#app')).not.toBeNull();
    expect(dom.window.document.querySelector('#nav')).not.toBeNull();
    expect(dom.window.document.querySelector('main')).not.toBeNull();
    dom.window.close();
  });

  it('Pusat Berbagi memiliki elemen pencarian dan daftar', () => {
    const dom = new JSDOM(read('katalog.html'));
    expect(dom.window.document.querySelector('#q')).not.toBeNull();
    expect(dom.window.document.querySelector('#list')).not.toBeNull();
    expect(dom.window.document.querySelector('#msg')).not.toBeNull();
    dom.window.close();
  });

  it('service worker valid secara sintaks dan melewati request Supabase', () => {
    const worker = read('sw.js');
    expect(() => new Script(worker, { filename: 'sw.js' })).not.toThrow();
    expect(worker).toContain('if (u.hostname.endsWith("supabase.co")) return');
  });
});
