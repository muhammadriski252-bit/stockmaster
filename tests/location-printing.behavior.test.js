import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
const locationSource = readFileSync('lokasi-rak.js', 'utf8');
const indexSource = readFileSync('index.html', 'utf8');
function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('Function ' + name + ' not found');
  const brace = source.indexOf('{', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = brace; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch.charCodeAt(0) === 96) { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Function ' + name + ' is incomplete');
}
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function manageHtml(locs) {
  const funcs = ['rootSpecs', 'tierOf', 'sectionOf', 'manage'].map(name => extractFunction(locationSource, name)).join('\n');
  return new Function('S', 'CURRENT', 'locationBarcodeData', 'locGenSettingsHtml', 'E', 'tile',
    funcs + '\nreturn manage();')({locs,items:[],sos:[]},()=>[],()=>[],()=>'<div>Generator</div>',esc,(title,count)=>'<div>'+title+':'+count+'</div>');
}
function masterPrint(ids) {
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>');
  const rows = [
    {id:'L1',kode:'R1-S01-LANTAI',nama:'Sekat Satu',status:'Aktif'},
    {id:'L2',kode:'R1-S02-LANTAI',nama:'Sekat Dua',status:'Aktif'},
    {id:'OFF',kode:'R1-S03-LANTAI',nama:'Nonaktif',status:'Nonaktif'}
  ];
  const fn = new Function('window','document','live','c128','esc','alert',extractFunction(indexSource,'cetakLabel')+'\nreturn cetakLabel;')
    (dom.window,dom.window.document,()=>rows,code=>'<svg aria-label="'+code+'"></svg>',esc,()=>{});
  fn(...(ids || []));
  return dom;
}
describe('Tujuh kemampuan struktur dan pencetakan lokasi', () => {
  it('11 — menampilkan kelompok area/rak master yang disetujui', () => {
    const text = new JSDOM(manageHtml([
      {id:'R1',kode:'R1-S01-LANTAI',nama:'Sekat 1',area:'Rak 1',rak:'1',tingkat:'Lantai 1'},
      {id:'R2',kode:'R2-S01-LANTAI',nama:'Sekat 1',area:'Rak 2',rak:'2',tingkat:'Lantai 1'},
      {id:'D1',kode:'DISPLAY-S01-LANTAI',nama:'Sekat 1',area:'Area Display',tingkat:'Lantai 1'},
      {id:'P1',kode:'PERAKIT-S01-LANTAI',nama:'Sekat 1',area:'Area Perakit',tingkat:'Lantai 1'}
    ])).window.document.body.textContent;
    for (const group of ['Rak 1','Rak 2','Area Display','Area Perakit']) expect(text).toContain(group);
  });
  it('12 — mengurutkan Lantai, Tingkat 1, Tingkat 2 dan nomor sekat', () => {
    const dom = new JSDOM(manageHtml([
      {id:'T2',kode:'R1-S01-T2',nama:'Sekat 1',area:'Rak 1',rak:'1',tingkat:'Tingkat 2'},
      {id:'T10',kode:'R1-S10-T1',nama:'Sekat 10',area:'Rak 1',rak:'1',tingkat:'Tingkat 1'},
      {id:'F1',kode:'R1-S01-LANTAI',nama:'Sekat 1',area:'Rak 1',rak:'1',tingkat:'Lantai 1'},
      {id:'T1S2',kode:'R1-S02-T1',nama:'Sekat 2',area:'Rak 1',rak:'1',tingkat:'Tingkat 1'}
    ]));
    const summaries=[...dom.window.document.querySelectorAll('details details > summary')].map(x=>x.textContent.trim());
    expect(summaries.slice(0,3).map(x=>x.split(/\s+/).slice(0,2).join(' '))).toEqual(['Lantai 1','Tingkat 1','Tingkat 2']);
    const tier=[...dom.window.document.querySelectorAll('details details')].find(x=>x.querySelector('summary')?.textContent.includes('Tingkat 1'));
    expect(tier.textContent.indexOf('Sekat 2')).toBeLessThan(tier.textContent.indexOf('Sekat 10'));
    dom.window.close();
  });
  it('13 — menempatkan sekat di bawah tingkat yang sesuai', () => {
    const dom=new JSDOM(manageHtml([
      {id:'L1',kode:'R1-S01-LANTAI',nama:'Sekat 1',area:'Rak 1',rak:'1',tingkat:'Lantai 1'},
      {id:'L2',kode:'R1-S02-LANTAI',nama:'Sekat 2',area:'Rak 1',rak:'1',tingkat:'Lantai 1'},
      {id:'T1',kode:'R1-S01-T1',nama:'Sekat 1',area:'Rak 1',rak:'1',tingkat:'Tingkat 1'}
    ]));
    const tier=[...dom.window.document.querySelectorAll('details details')].find(x=>x.querySelector('summary')?.textContent.includes('Lantai 1'));
    expect(tier.textContent).toContain('Sekat 1');
    expect(tier.textContent).toContain('Sekat 2');
    expect(tier.textContent).not.toContain('R1-S01-T1');
    dom.window.close();
  });
  it('18 — mencetak tepat satu label berdasarkan ID lokasi', () => {
    const dom=masterPrint(['L2']);
    expect(dom.window.document.querySelectorAll('#lr-print-root .label')).toHaveLength(1);
    expect(dom.window.document.querySelector('#lr-print-root').textContent).toContain('R1-S02-LANTAI');
    dom.window.close();
  });
  it('19 — tombol cetak tingkat mengirim seluruh ID sekat pada tingkat itu', () => {
    const dom=new JSDOM(manageHtml([
      {id:'L1',kode:'R1-S01-LANTAI',nama:'Sekat 1',area:'Rak 1',rak:'1',tingkat:'Lantai 1'},
      {id:'L2',kode:'R1-S02-LANTAI',nama:'Sekat 2',area:'Rak 1',rak:'1',tingkat:'Lantai 1'},
      {id:'T1',kode:'R1-S01-T1',nama:'Sekat 1',area:'Rak 1',rak:'1',tingkat:'Tingkat 1'}
    ]));
    const tier=[...dom.window.document.querySelectorAll('details details')].find(x=>x.querySelector('summary')?.textContent.includes('Lantai 1'));
    const button=[...tier.querySelectorAll('button[data-lr-action="label"]')].find(x=>x.textContent.includes('Cetak semua sekat tingkat ini'));
    expect(JSON.parse(decodeURIComponent(button.dataset.lrArgs))).toEqual(['L1','L2']);
    dom.window.close();
  });
  it('20 — tombol cetak kelompok mengirim semua ID lokasi pada kelompok itu', () => {
    const dom=new JSDOM(manageHtml([
      {id:'R1A',kode:'R1-S01-LANTAI',nama:'Sekat 1',area:'Rak 1',rak:'1',tingkat:'Lantai 1'},
      {id:'R1B',kode:'R1-S02-T1',nama:'Sekat 2',area:'Rak 1',rak:'1',tingkat:'Tingkat 1'},
      {id:'R2A',kode:'R2-S01-LANTAI',nama:'Sekat 1',area:'Rak 2',rak:'2',tingkat:'Lantai 1'}
    ]));
    const group=[...dom.window.document.querySelectorAll('details')].find(x=>x.querySelector(':scope > summary')?.textContent.includes('Rak 1'));
    const button=[...group.querySelectorAll('button[data-lr-action="label"]')].find(x=>x.textContent.trim()==='Cetak semua');
    expect(JSON.parse(decodeURIComponent(button.dataset.lrArgs))).toEqual(['R1A','R1B']);
    dom.window.close();
  });
  it('21 — mencetak semua master aktif dan tidak mencetak lokasi nonaktif', () => {
    const dom=masterPrint([]);
    expect(dom.window.document.querySelectorAll('#lr-print-root .label')).toHaveLength(2);
    expect(dom.window.document.querySelector('#lr-print-root').textContent).not.toContain('Nonaktif');
    dom.window.close();
  });
  it('21 — mencetak barcode SO yang terpakai, unik per lokasi dan tanpa jumlah nol', () => {
    const printed=new JSDOM('<!doctype html><html><head></head><body></body></html>');
    printed.window.focus=()=>{};
    const current=[
      {locId:'L2',code:'R1-S02-LANTAI',loc:'Sekat 2',qty:2},
      {locId:'L1',code:'R1-S01-LANTAI',loc:'Sekat 1',qty:1},
      {locId:'L1',code:'R1-S01-LANTAI',loc:'Sekat 1',qty:3},
      {locId:'L3',code:'R1-S03-LANTAI',loc:'Sekat 3',qty:0}
    ];
    const api=new Function('CURRENT','c128','window','alert','E',
      extractFunction(locationSource,'locationBarcodeData')+'\n'+extractFunction(locationSource,'printLocationBarcodes')+
      '\nreturn {locationBarcodeData,printLocationBarcodes};'
    )(()=>current,code=>'<svg aria-label="'+code+'"></svg>',{open:()=>printed.window},()=>{},esc);
    api.printLocationBarcodes();
    const output=printed.window.document.body.textContent;
    expect(output).toContain('2 lokasi dari Stock Opname selesai');
    expect(output).toContain('R1-S01-LANTAI');
    expect(output).toContain('R1-S02-LANTAI');
    expect(output).not.toContain('R1-S03-LANTAI');
    printed.window.close();
  });
});
