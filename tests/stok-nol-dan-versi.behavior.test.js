import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const hp = readFileSync('scanner-phone.html', 'utf8'), html = readFileSync('index.html', 'utf8');
describe('Stok sistem nol di HP petugas', () => {
  const esc = new Script(`${hp.split('\n').find(l => l.startsWith('function esc('))};esc`).runInNewContext();
  it('nol tampil sebagai 0, yang benar-benar kosong tetap kosong', () => {
    expect([esc(0), esc('0'), esc(3), esc(-2), esc(null), esc(undefined), esc('<b>')]).toEqual(['0', '0', '3', '-2', '', '', '&lt;b&gt;']);
  });
});
describe('Pemberitahuan versi baru', () => {
  const blok = /\/\* versi-baru:mulai \*\/([\s\S]*?)\/\* versi-baru:selesai \*\//.exec(html)[1];
  const jalan = controller => {
    const badan = []; let ganti;
    new Script(blok).runInNewContext({ $: id => badan.find(x => x.id === id), document: { createElement: () => ({ setAttribute() {}, style: {} }), body: { appendChild: x => badan.push(x) }, addEventListener() {} }, addEventListener() {}, setInterval() {}, location: {},
      navigator: { serviceWorker: { controller, addEventListener: (_, f) => { ganti = f; }, register: () => Promise.resolve({}) } } });
    return { badan, ganti };
  };
  it('muncul sekali saat versi baru menggantikan yang lama', () => { const t = jalan({}); t.ganti(); t.ganti(); expect(t.badan).toHaveLength(1); });
  it('tidak muncul saat aplikasi pertama kali dibuka', () => { const t = jalan(null); t.ganti(); expect(t.badan).toHaveLength(0); });
});
