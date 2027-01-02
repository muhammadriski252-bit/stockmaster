import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { JSDOM } from 'jsdom';

const read = file => readFileSync(file, 'utf8');
const inlineScripts = html => [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];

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



  it('manualResult tersedia global untuk kartu lanjutkan SO dan Dashboard', () => {
    const html = read('index.html');
    expect(html).toContain('function manualResult(l){return !l.recount&&!l.auto&&!!eff(l)&&!takAda(l)}');
    expect(html).toContain('L.filter(l=>!manualResult(l))');
  });

  it('efek antarmuka menghormati reduced motion dan menyediakan navigasi aksesibel', () => {
    const html = read('index.html');
    expect(html).toContain('id="stockmaster-motion-effects"');
    expect(html).toContain('scroll-behavior:smooth');
    expect(html).toContain('::selection');
    expect(html).toContain(':focus-visible');
    expect(html).toContain('document.startViewTransition');
    expect(html).toContain('prefers-reduced-motion: reduce');
    expect(html).toContain('id="stockmaster-smart-back-top"');
    expect(html).toContain('y>420&&movingUp');
  });

  it('service worker valid secara sintaks dan melewati request Supabase', () => {
    const worker = read('sw.js');
    expect(() => new Script(worker, { filename: 'sw.js' })).not.toThrow();
    expect(worker.replace(/\\s+/g, '')).toContain('if(u.hostname.endsWith("supabase.co"))return');
  });
  it('cache lokal dipisahkan berdasarkan UID dan peran yang diverifikasi', () => {
    const html = read('index.html');
    expect(html).toContain('const storageKey=k=>k==="auth"?k:storageScope+":"+k;');
    expect(html).toContain('storageScope="u:"+user.id+":"+role;');
    expect(html).toContain('async function migrateLegacyForAdmin(uid)');
    expect(html).toContain('!k.startsWith("u:")&&!k.startsWith("guest:")');
    expect(html).toContain('if(role==="admin")await migrateLegacyForAdmin(user.id);');
    expect(html).toContain('const soScheduleStorageKey=()=>SO_SCHEDULE_KEY+":"+storageScope;');
    expect(html).toContain('async function bootStorage()');
    expect(html).not.toContain('open().then(load).then(()=>{nav();render()});');
  });

  it('sinkronisasi utama menampilkan tahap dan progres data/foto tanpa menghapus pemeriksaan master', () => {
    const html = read('index.html');
    for (const token of ['function syncProgress(stage,detail="")', 'Mengambil data dari server', 'Memeriksa master barang & supplier', 'Mengirim perubahan ke server', 'Menyinkronkan foto', 'Tidak ada foto tertunda']) expect(html).toContain(token);
    expect(html).toContain('async function reconcileMaster()');
    expect(html).toContain('const M=local(),server=new Set();let from=0,changed=false;');
    expect(html).toContain('if(SY.cur&&!hasMasterConf){');
    expect(html).toContain('perubahan sudah diperiksa saat pengambilan data');
    expect(html).toContain('syncStartedAt=Date.now()');
    expect(html).toContain('syncStartedAt=0;syShow()');
  });

  it('sinkronisasi foto memakai antrean paralel terbatas dan tetap mencatat progres serta kegagalan', () => {
    const html = read('index.html');
    const start = html.indexOf('async function photoSync(){');
    const end = html.indexOf('async function sync()', start);
    const photo = html.slice(start, end);
    expect(photo).toContain('concurrency=4');
    expect(photo).toContain('Math.min(concurrency,total)');
    expect(photo).toContain('Promise.all(Array.from');
    expect(photo).toContain('gagal');
    expect(photo).toContain('tersisa');
    expect(photo).toContain('await put("sync",SY)');
    expect(photo).toContain('SY.up[k]=1');
  });

  it('cache legacy tidak dimuat ke sesi guest dan tidak dimigrasikan ke Pendamping', () => {
    const html = read('index.html');
    expect(html).toContain('storageScope="guest";');
    expect(html).toContain('if(role==="admin")await migrateLegacyForAdmin(user.id);');
    expect(html).toContain('if(saved?.access&&saved?.uid&&["admin","pendamping"].includes(saved.role))');
    expect(html).toContain('storageScope="u:"+saved.uid+":"+saved.role;');
  });

  it('Stock Opname menyediakan filter barang minus tanpa mengubah rumus selisih', () => {
    const html = read('index.html');
    expect(html).toContain('["minus","Barang Minus saja"]');
    expect(html).toContain('p.md==="minus"&&!(Number(l.stok)<0)');
    expect(html).toContain('p.md==="ada"&&Number(l.stok)===0');
    expect(html).toContain('const d=p-l.sys');
  });
});

describe('Stock Opname insight dashboard', () => {
  it('menyediakan analisis baca-saja, filter, rekomendasi, riwayat, dan ekspor CSV', () => {
    const html = read('index.html');
    const module = read('so-insights.js');
    for (const feature of [
      'function soOverviewPanel()',
      'Dashboard Kondisi Stock Opname',
      'function soInsightPanel(i,so)',
      'Dashboard & Pusat Analisis SO',
      'Progres per supplier',
      'Rekomendasi Recount',
      'Selisih berulang antar sesi selesai',
      'Riwayat aktivitas sesi',
      'Status antrean sinkronisasi',
      'function soInsightExport(i)',
      'Ekspor laporan CSV',
      'Peta progres lokasi'
    ]) expect(module).toContain(feature);
    expect(html).toContain('<details class="so-fold"><summary>Analisis & fitur lanjutan</summary>');
    expect(html).toContain('${soInsightPanel(i,s)}${so100Panel(i,s)}');
    expect(html).toContain('${addBox(i)}${typeof scannerAdminSOCard==="function"?scannerAdminSOCard(s):""}');
    expect(html).toContain('${soBar(s)}');
    expect(html).toContain('${soLocationProgress(i,s)}');
    expect(html).toContain('./so-insights.js');
    expect(() => new Script(module, { filename: 'so-insights.js' })).not.toThrow();
  });
});


describe('Stock Opname 100 — pusat pemeriksaan lanjutan', () => {
  it('menyediakan filter supplier, kategori, merek, lokasi, status dan pencarian', () => {
    const module = read('so-opname-100.js');
    for (const token of ['function so100Panel(i,so)', 'aria-label="Filter ${label}"', 'supplier', 'category',
      'brand', 'location', 'Belum diperiksa', 'Barang minus',
      'Riwayat putaran Recount', 'Progres per kategori', 'Progres per merek',
      'Progres per lokasi/rak', 'PEMANTAUAN BACA-SAJA']) {
      expect(module).toContain(token);
    }
    expect(() => new Script(module, { filename: 'so-opname-100.js' })).not.toThrow();
    expect(read('index.html')).toContain('${so100Panel(i,s)}');
    expect(read('index.html')).toContain('./so-opname-100.js');
  });
  it('perbandingan sesi SO menyediakan filter kategori/merek dan ekspor CSV', () => {
    expect(read('index.html')).toContain('Filter kategori perbandingan');
    expect(read('index.html')).toContain('Filter merek perbandingan');
    expect(read('index.html')).toContain('function anCompareExport()');
    expect(read('index.html')).toContain('perbandingan-');
  });

});
  it('perbandingan sesi menampilkan kategori, merek, dan ekspor CSV dengan pemisah baris nyata', () => {
    const html = read('index.html');
    const start = html.indexOf('function anBandingkan(){');
    const end = html.indexOf('function anBody()', start);
    const compare = html.slice(start, end);
    expect(compare).toContain('"Kategori"');
    expect(compare).toContain('"Merek"');
    expect(compare).toContain('function anCompareExport');
    expect(compare).toContain('const csv=rows.map');
    expect(compare).not.toContain('replace(/\\\\\\"/g');
    const exportBlock = html.slice(html.indexOf('function anCompareExport(){'), html.indexOf('function anBody()', html.indexOf('function anCompareExport(){')));
    expect(exportBlock).toContain('"Alasan tidak masuk A"');
    expect(exportBlock).toContain('"Alasan tidak masuk B"');
    expect(exportBlock).toContain('if(!changed)continue;');
    expect(exportBlock).toContain('alasanTakMasuk(a,y)');
    expect(exportBlock).toContain('alasanTakMasuk(b,x)');
  });

describe('Ekspor laporan SO lanjutan', () => {
  it('menyertakan jumlah putaran Recount, foto bukti, dan catatan pada CSV hasil filter', () => {
    const module = read('so-opname-100.js');
    expect(module).toContain('roundCount=(l.rounds||[]).filter(r=>!r.void).length');
    expect(module).toContain('photoCount=photos(soKey(so,j)).length');
    expect(module).toContain('"Jumlah Putaran Recount"');
    expect(module).toContain('"Jumlah Foto Bukti"');
    expect(module).toContain('"Catatan"');
    expect(module).toContain('x.roundCount,x.photoCount,x.l.note||""');
    expect(() => new Script(module, { filename: 'so-opname-100.js' })).not.toThrow();
  });
});


describe('Ekspor laporan SO — status turunan', () => {
  it('CSV memakai status hasil perhitungan yang sama dengan tampilan SO', () => {
    const module = read('so-opname-100.js');
    expect(module).toContain('status=typeof stat==="function"?stat(l)[0]:(l.status||"")');
    expect(module).toContain('roundCount,photoCount,status};');
    expect(module).toContain('x.status||""');
    expect(module).not.toContain('x.l.status||"",x.roundCount');
    expect(() => new Script(module, { filename: 'so-opname-100.js' })).not.toThrow();
  });
});
