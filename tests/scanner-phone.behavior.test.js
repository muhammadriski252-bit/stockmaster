// Regression coverage for Scanner HP OCR and barcode-photo flows.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html = readFileSync('scanner-phone.html', 'utf8');
async function phone() {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://stockmaster.test/scanner-phone.html' });
  const script = [...dom.window.document.scripts].find(x => x.textContent.includes('const API='));
  if (!script) throw new Error('Scanner HP script tidak ditemukan');
  dom.window.eval(script.textContent);
  const openData = {ok:true,so:{id:'SO-1',no:'SO-1'},suppliers:[],categories:[],locations:[{id:'L1',nama:'Rak 1',kode:'R1'},{id:'L2',nama:'Rak 2',kode:'R2',barcode:'LOC-R2'}],items:[
    {id:'A',nama:'Barang A',barcode:'111',barcodes:[],supplierId:'S1',categoryId:'C1',supplierName:'Supplier Satu',categoryName:'Kategori A'},
    {id:'B',nama:'Barang B',barcode:'222',barcodes:[],supplierId:'S1',categoryId:'C1'}
  ]};
  dom.window.__scannerOpenData = openData;
  dom.window.fetch = async () => ({ ok:true, json:async()=>openData });
  dom.window.document.querySelector('#code').value = '0123456789ABCDEF';
  await dom.window.document.querySelector('#connect').onclick();
  dom.window.document.querySelector('#petugas').value = 'Petugas Uji';
  dom.window.document.querySelector('#location').value = 'L1';
  return dom;
}

describe('Scanner HP — perilaku input dan kamera', () => {
  it('menyimpan snapshot sesi dan dapat membuka Scanner kembali dari cache saat offline', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sessionKey = 'stockmaster_offline_v2:session:0123456789ABCDEF';
    expect(w.localStorage.getItem(sessionKey)).not.toBeNull();
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:false});
    w.fetch = async () => { throw new w.TypeError('offline'); };
    await d.querySelector('#connect').onclick();
    expect(d.querySelector('#work').classList.contains('hidden')).toBe(false);
    expect(d.querySelector('#saveMsg').textContent).toContain('MODE OFFLINE AKTIF');
    expect(d.querySelectorAll('#items .item')).toHaveLength(2);
    w.close();
  });


  it('menggunakan tema putih terang dengan kontras stok sistem yang jelas', async () => {
    expect(html).toContain(':root{color-scheme:light;--bg:#f4f7fb');
    expect(html).toContain('.item-row .system-stock{background:#e4f5fb');
    expect(html).toContain('content="#ffffff"');
  });
  it('menampilkan daftar barang Scanner dalam baris ringkas agar gulir HP lebih pendek', async () => {
    const dom = await phone(), d = dom.window.document;
    const row = d.querySelector('#items .item-row');
    expect(row).not.toBeNull();
    expect(row.querySelector('.system-stock').textContent).toContain('Sistem');
    expect(d.querySelector('.system-stock').textContent).not.toContain('Stok Sistem');
    expect(html).toContain('.item-row{padding:6px 8px');
    expect(html).toContain('.system-stock{display:inline-block');
    expect(html).toContain('.item-row .system-stock{display:inline-flex');
    expect(html).toContain('background:#102b3c');
    dom.window.close();
  });

  it('mereset jumlah dan catatan ketika barang berganti, tetapi tidak saat barang sama dipilih ulang', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    w.pick('A');
    d.querySelector('#qty').value = '7';
    d.querySelector('#note').value = 'catatan barang A';
    w.pick('B');
    expect(d.querySelector('#qty').value).toBe('0');
    expect(d.querySelector('#note').value).toBe('');
    d.querySelector('#qty').value = '3';
    w.pick('B');
    expect(d.querySelector('#qty').value).toBe('3');
    w.close();
  });

  it('setiap scan barcode otomatis menyimpan snapshot hitungan berurutan ke sesi SO', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => {
      sent.push(JSON.parse(options.body));
      return {ok:true,json:async()=>({ok:true,itemKey:'item:A'})};
    };
    w.scanUnit('111');
    w.scanUnit('111');
    await w.flushScanSaves();
    expect(d.querySelector('#qty').value).toBe('2');
    expect(sent.map(x=>x.quantity)).toEqual([1,2]);
    expect(sent.every(x=>x.action==='save'&&x.itemId==='A'&&x.locationId==='L1')).toBe(true);
    expect(d.querySelector('#saveMsg').textContent).toContain('tersimpan otomatis');
    w.close();
  });

  it('scan saat offline otomatis masuk antrean lokal dan hanya versi jumlah terbaru disinkronkan', async () => {
    const dom = await phone(), w = dom.window;
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:false});
    w.scanUnit('111');
    w.scanUnit('111');
    await w.flushScanSaves();
    const key='stockmaster_scanner_pending_v1:SO-1';
    const queued=JSON.parse(w.localStorage.getItem(key));
    expect(queued).toHaveLength(1);
    expect(queued[0].quantity).toBe(2);
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:true});
    const sent=[];
    w.fetch=async(_url,options)=>{sent.push(JSON.parse(options.body));return {ok:true,json:async()=>({ok:true})}};
    await w.syncPending();
    expect(sent).toHaveLength(1);
    expect(sent[0].quantity).toBe(2);
    expect(w.localStorage.getItem(key)).toBeNull();
    w.close();
  });

  it('scan alat fisik menambah satu unit untuk setiap pemicu scan', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    w.scanUnit('111');
    expect(d.querySelector('#selectedName').textContent).toBe('Barang A');
    expect(d.querySelector('#qty').value).toBe('1');
    w.scanUnit('111');
    expect(d.querySelector('#qty').value).toBe('2');
    w.close();
  });

  it('menampilkan nama barang dan jumlah setelah barcode dikenali tanpa memilih dari daftar', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    w.scanUnit('111');
    expect(d.querySelector('#scanResult').textContent).toContain('Barang A');
    expect(d.querySelector('#scanResult').textContent).toContain('1 unit');
    expect(d.querySelector('#manualPicker').open).toBe(false);
    await w.flushScanSaves();
    w.close();
  });

  it('barang tanpa barcode dapat dipilih dari pencarian lalu disimpan melalui hitungan manual', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => {
      sent.push(JSON.parse(options.body));
      return {ok:true,json:async()=>({ok:true,itemKey:'item:A'})};
    };
    const picker = d.querySelector('#manualPicker');
    expect(picker.querySelector('summary').textContent).toContain('tanpa barcode');
    expect(picker.textContent).toContain('Simpan Hitungan Manual');
    picker.open = true;
    w.pick('A');
    d.querySelector('#petugas').value = 'Petugas Uji';
    d.querySelector('#location').value = 'L1';
    d.querySelector('#qty').value = '3';
    await d.querySelector('#save').onclick();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({action:'save',itemId:'A',quantity:3,locationId:'L1',device:'HP Petugas · Petugas Uji'});
    expect(d.querySelector('#saveMsg').textContent).toContain('Tersimpan: Barang A · 3 unit');
    w.close();
  });

  it('membuka pilihan manual hanya jika barcode tidak dikenali', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    w.scanUnit('KODE-TIDAK-DIKENAL');
    expect(d.querySelector('#manualPicker').open).toBe(true);
    expect(d.querySelector('#scanResult').textContent).toContain('Barcode tidak dikenali');
    expect(d.querySelector('#saveMsg').textContent).toContain('Cari barang secara manual');
    expect(d.querySelector('#qty').value).toBe('0');
    w.close();
  });

  it('kamera mengabaikan barcode sama yang terus terlihat dan membuka ulang setelah barcode hilang', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    w.__clock=1000; w.Date.now=()=>w.__clock;
    expect(w.handleCameraResult('111')).toBe(true);
    expect(d.querySelector('#qty').value).toBe('1');
    expect(w.handleCameraResult('111')).toBe(false);
    expect(d.querySelector('#qty').value).toBe('1');
    w.__clock=2000;
    w.handleCameraMiss();
    w.__clock=3001;
    w.handleCameraMiss();
    expect(w.handleCameraResult('111')).toBe(true);
    expect(d.querySelector('#qty').value).toBe('2');
    w.close();
  });
  it('menyimpan hitungan offline per barang/lokasi dan menyinkronkan versi terbaru saat online', async () => {
    const dom = await phone(), w = dom.window;
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:false});
    expect(w.queuePending({action:'save',itemId:'A',locationId:'L1',quantity:4})).toBe(1);
    expect(w.queuePending({action:'save',itemId:'A',locationId:'L1',quantity:8})).toBe(1);
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:true});
    const sent = [];
    w.fetch = async (_url, options) => {
      sent.push(JSON.parse(options.body));
      return {ok:true,json:async()=>({ok:true})};
    };
    expect(await w.syncPending()).toBe(1);
    expect(sent).toHaveLength(1);
    expect(sent[0].quantity).toBe(8);
    expect(w.localStorage.getItem('stockmaster_scanner_pending_v1:SO-1')).toBeNull();
    w.close();
  });

  it('mewajibkan nama petugas dan menyimpan identitasnya pada hitungan yang dikirim', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => {
      sent.push(JSON.parse(options.body));
      return {ok:true,json:async()=>({ok:true})};
    };
    d.querySelector('#petugas').value = '';
    w.pick('A');
    d.querySelector('#location').value = 'L1';
    d.querySelector('#qty').value = '2';
    await d.querySelector('#save').onclick();
    expect(d.querySelector('#saveMsg').textContent).toContain('Nama petugas wajib diisi');
    expect(sent).toHaveLength(0);
    d.querySelector('#petugas').value = 'Petugas Uji';
    d.querySelector('#petugas').dispatchEvent(new w.Event('input'));
    await d.querySelector('#save').onclick();
    expect(w.localStorage.getItem('stockmaster_scanner_petugas')).toBe('Petugas Uji');
    expect(sent[0].device).toBe('HP Petugas · Petugas Uji');
    expect(sent[0].quantity).toBe(2);
    w.close();
  });

  it('mewajibkan catatan untuk barang tidak ditemukan dengan jumlah nol', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => {
      sent.push(JSON.parse(options.body));
      return {ok:true,json:async()=>({ok:true})};
    };
    w.pick('A');
    d.querySelector('#location').value = 'L1';
    d.querySelector('#petugas').value = 'Petugas Uji';
    d.querySelector('#qty').value = '0';
    await d.querySelector('#save').onclick();
    expect(d.querySelector('#saveMsg').textContent).toContain('Catatan wajib diisi');
    expect(sent).toHaveLength(0);
    d.querySelector('#note').value = 'Barang tidak ditemukan';
    await d.querySelector('#save').onclick();
    expect(sent[0].quantity).toBe(0);
    expect(sent[0].note).toBe('Barang tidak ditemukan');
    w.close();
  });


  it('mengirim kondisi, jumlah Service/Retur, status parsial, dan lokasi luar gudang', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => { sent.push(JSON.parse(options.body)); return {ok:true,json:async()=>({ok:true})}; };
    w.pick('A'); d.querySelector('#location').value = 'L1'; d.querySelector('#petugas').value = 'Petugas Uji';
    d.querySelector('#qty').value = '5'; d.querySelector('#serviceQty').value = '2';
    d.querySelector('#condition').value = 'Kemasan rusak'; d.querySelector('#partial').checked = true;
    d.querySelector('#outsideWarehouse').checked = true;
    await d.querySelector('#save').onclick();
    expect(sent[0]).toMatchObject({quantity:5,serviceQty:2,condition:'Kemasan rusak',partial:true,outsideWarehouse:true});
    w.close();
  });

  it('menolak jumlah Service/Retur yang melebihi jumlah fisik', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => { sent.push(JSON.parse(options.body)); return {ok:true,json:async()=>({ok:true})}; };
    w.pick('A'); d.querySelector('#location').value = 'L1'; d.querySelector('#petugas').value = 'Petugas Uji';
    d.querySelector('#qty').value = '1'; d.querySelector('#serviceQty').value = '2';
    await d.querySelector('#save').onclick();
    expect(d.querySelector('#saveMsg').textContent).toContain('Jumlah Service/Retur');
    expect(sent).toHaveLength(0); w.close();
  });


  it('menampilkan identitas supplier dan kategori pada hasil barang Scanner HP', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    w.document.querySelector('#search').value = 'Barang';
    w.document.querySelector('#search').dispatchEvent(new w.Event('input'));
    const card = d.querySelector('#items .item');
    expect(card.textContent).toContain('Supplier Satu');
    expect(card.textContent).toContain('Kategori A');
    w.close();
  });


  it('menyimpan barang temuan tambahan ke sesi SO tanpa membuat item katalog', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => { sent.push(JSON.parse(options.body)); return {ok:true,json:async()=>({ok:true})}; };
    d.querySelector('#showAdditional').click();
    d.querySelector('#additionalName').value = 'Kursi lipat temuan';
    d.querySelector('#additionalCode').value = 'TEMUAN-001';
    d.querySelector('#useAdditional').click();
    d.querySelector('#location').value = 'L1';
    d.querySelector('#petugas').value = 'Petugas Uji';
    d.querySelector('#qty').value = '2';
    await d.querySelector('#save').onclick();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({action:'save',itemId:null,additional:true,name:'Kursi lipat temuan',itemCode:'TEMUAN-001',quantity:2,locationId:'L1'});
    expect(sent[0].itemKey).toContain('temp:');
    w.close();
  });

  it('membedakan antrean offline untuk dua barang temuan yang berbeda', async () => {
    const dom = await phone(), w = dom.window;
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:false});
    expect(w.queuePending({action:'save',itemId:null,name:'Barang A',itemCode:'A-1',locationId:'L1',quantity:1})).toBe(1);
    expect(w.queuePending({action:'save',itemId:null,name:'Barang B',itemCode:'B-1',locationId:'L1',quantity:1})).toBe(2);
    const rows = JSON.parse(w.localStorage.getItem('stockmaster_scanner_pending_v1:SO-1'));
    expect(rows).toHaveLength(2);
    w.close();
  });


  it('mengirim foto bukti ke sesi SO setelah hitungan berhasil disimpan', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:true});
    const sent = [];
    w.fetch = async (_url, options) => {
      const body = JSON.parse(options.body); sent.push(body);
      return {ok:true,json:async()=>body.action==='save'?({ok:true,itemKey:'item:A'}):({ok:true,previewUrl:'https://example.test/signed-photo'})};
    };
    w.pick('A'); d.querySelector('#location').value='L1'; d.querySelector('#petugas').value='Petugas Uji';
    d.querySelector('#qty').value='2';
    await d.querySelector('#save').onclick();
    expect(d.querySelector('#photoBox').classList.contains('hidden')).toBe(false);
    w.photoDataUrl='data:image/jpeg;base64,ZmFrZQ==';
    await d.querySelector('#uploadPhoto').onclick();
    expect(sent[1]).toMatchObject({action:'photo',locationId:'L1',itemKey:'item:A',mime:'image/jpeg'});
    expect(sent[1].imageBase64).toContain('data:image/jpeg;base64,');
    expect(d.querySelector('#photoMsg').textContent).toContain('berhasil disimpan');
    w.close();
  });

  it('tidak mengirim foto saat offline dan tetap memberi peringatan', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => { sent.push(JSON.parse(options.body)); return {ok:true,json:async()=>({ok:true,itemKey:'item:A'})}; };
    w.pick('A'); d.querySelector('#location').value='L1'; d.querySelector('#petugas').value='Petugas Uji';
    d.querySelector('#qty').value='1'; await d.querySelector('#save').onclick();
    w.photoDataUrl='data:image/jpeg;base64,ZmFrZQ==';
    Object.defineProperty(w.navigator,'onLine',{configurable:true,value:false});
    await d.querySelector('#uploadPhoto').onclick();
    expect(sent).toHaveLength(1);
    expect(d.querySelector('#photoMsg').textContent).toContain('koneksi internet');
    w.close();
  });


  it('tombol Scan Lokasi tampil di area utama dan mengaktifkan mode QR tanpa membuka fitur tambahan', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const button = d.querySelector('#locationScanQuick');
    expect(button).not.toBeNull();
    expect(button.closest('details')).toBeNull();
    expect(button.textContent).toContain('Scan QR rak');
    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.textContent).toContain('Arahkan kamera');
    expect(d.querySelector('#activeLocation').textContent).toContain('Rak 1');
    w.close();
  });

  it('scan QR lokasi dari HP memilih rak tanpa menambah jumlah barang', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    
    w.setLocationScanMode(true);
    expect(w.scanLocationCode('LOC-R2')).toBe(true);
    expect(d.querySelector('#location').value).toBe('L2');
    expect(d.querySelector('#qty').value).toBe('0');
    expect(d.querySelector('#locationScanQuick').getAttribute('aria-pressed')).toBe('false');
    expect(d.querySelector('#cameraMsg').textContent).toContain('Hitungan barang tidak berubah');
    w.close();
  });

  it('kode lokasi yang tidak dikenal tidak mengubah lokasi atau jumlah', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    d.querySelector('#location').value='L1';
    w.setLocationScanMode(true);
    expect(w.scanLocationCode('LOC-TIDAK-ADA')).toBe(false);
    expect(d.querySelector('#location').value).toBe('L1');
    expect(d.querySelector('#qty').value).toBe('0');
    expect(d.querySelector('#cameraMsg').textContent).toContain('tidak ditemukan');
    w.close();
  });

  it('foto QR lokasi memilih rak aktif tanpa menambah jumlah barang', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    Object.defineProperty(w,'BarcodeDetector',{configurable:true,value:class{async detect(){return [{rawValue:'R2'}]}}});
    w.createImageBitmap=async()=>({close(){}});
    w.setLocationScanMode(true);
    const file=new w.File(['image'],'rack.jpg',{type:'image/jpeg'});
    await w.readBarcodePhoto(file);
    expect(d.querySelector('#location').value).toBe('L2');
    expect(d.querySelector('#qty').value).toBe('0');
    expect(d.querySelector('#barcodePhotoMsg').textContent).toContain('QR lokasi terbaca');
    w.close();
  });

  it('OCR label mengisi kata kunci pencarian tanpa menambah hitungan', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const calls=[];
    w.renderItems=()=>calls.push('render');
    Object.defineProperty(w,'TextDetector',{configurable:true,value:class{
      async detect(){return [{rawValue:'KULKAS 2 PINTU'},{rawValue:'MODEL ABC'}]}
    }});
    w.createImageBitmap=async()=>({close(){}});
    const file=new w.File(['image'],'label.jpg',{type:'image/jpeg'});
    await w.readLabelOCR(file);
    expect(d.querySelector('#search').value).toBe('KULKAS 2 PINTU MODEL ABC');
    expect(calls).toEqual(['render']);
    expect(d.querySelector('#labelOCRMsg').textContent).toContain('tidak menambah hitungan');
    expect(d.querySelector('#qty').value).toBe('0');
    w.close();
  });

  it('OCR memberi petunjuk jika browser tidak mendukung TextDetector', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    delete w.TextDetector;
    const file=new w.File(['image'],'label.jpg',{type:'image/jpeg'});
    await w.readLabelOCR(file);
    expect(d.querySelector('#labelOCRMsg').textContent).toContain('belum didukung browser');
    expect(d.querySelector('#qty').value).toBe('0');
    w.close();
  });

  it('membaca barcode dari foto pada Scanner HP lalu memakai alur scan barang biasa', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const fileInput=d.querySelector('#barcodePhoto');
    expect(fileInput).not.toBeNull();
    const calls=[];
    w.scanUnit=code=>calls.push(code);
    Object.defineProperty(w,'BarcodeDetector',{configurable:true,value:class{
      async detect(){return [{rawValue:'111'}]}
    }});
    w.createImageBitmap=async()=>({close(){}});
    Object.defineProperty(w,'File',{configurable:true,value:class extends w.Blob{constructor(parts,name,opts){super(parts,opts);this.name=name;this.lastModified=1}}});
    const file=new w.File(['image'],'barcode.jpg',{type:'image/jpeg'});
    Object.defineProperty(fileInput,'files',{configurable:true,value:[file]});
    await w.readBarcodePhoto(file);
    expect(calls).toEqual(['111']);
    expect(d.querySelector('#barcodePhotoMsg').textContent).toContain('Barcode terbaca: 111');
    expect(fileInput.value).toBe('');
    w.close();
  });

  it('memberi pesan yang jelas jika foto tidak memuat barcode yang dikenali', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const fileInput=d.querySelector('#barcodePhoto');
    Object.defineProperty(w,'BarcodeDetector',{configurable:true,value:class{
      async detect(){return []}
    }});
    w.createImageBitmap=async()=>({close(){}});
    w.URL.createObjectURL=()=> 'blob:test-image'; w.URL.revokeObjectURL=()=>{};
    w.ZXing={BrowserMultiFormatReader:class{async decodeFromImageUrl(){throw new Error('NotFoundException')}}};
    Object.defineProperty(w,'File',{configurable:true,value:class extends w.Blob{constructor(parts,name,opts){super(parts,opts);this.name=name;this.lastModified=1}}});
    const file=new w.File(['image'],'empty.jpg',{type:'image/jpeg'});
    Object.defineProperty(fileInput,'files',{configurable:true,value:[file]});
    await w.readBarcodePhoto(file);
    expect(d.querySelector('#barcodePhotoMsg').textContent).toContain('Barcode tidak terbaca');
    w.close();
  });

  it('membatalkan hanya pemindaian barcode terakhir tanpa menyentuh hitungan manual', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    w.scanUnit('111');
    w.scanUnit('111');
    expect(d.querySelector('#qty').value).toBe('2');
    expect(d.querySelector('#undoScan').disabled).toBe(false);
    d.querySelector('#undoScan').click();
    expect(d.querySelector('#qty').value).toBe('1');
    expect(d.querySelector('#undoScan').disabled).toBe(true);
    w.scanUnit('111');
    d.querySelector('#qty').value = '9';
    d.querySelector('#qty').dispatchEvent(new w.Event('input'));
    expect(d.querySelector('#undoScan').disabled).toBe(true);
    expect(d.querySelector('#qty').value).toBe('9');
    expect(d.querySelector('#saveMsg').textContent).toContain('Jumlah diubah manual');
    w.close();
  });


  it('mereset semua atribut hitungan ketika memilih barang yang berbeda', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    w.pick('A');
    d.querySelector('#qty').value = '6';
    d.querySelector('#serviceQty').value = '2';
    d.querySelector('#condition').value = 'Barang rusak';
    d.querySelector('#partial').checked = true;
    d.querySelector('#outsideWarehouse').checked = true;
    d.querySelector('#note').value = 'catatan A';
    w.pick('B');
    expect(d.querySelector('#qty').value).toBe('0');
    expect(d.querySelector('#serviceQty').value).toBe('0');
    expect(d.querySelector('#condition').value).toBe('Normal');
    expect(d.querySelector('#partial').checked).toBe(false);
    expect(d.querySelector('#outsideWarehouse').checked).toBe(false);
    expect(d.querySelector('#note').value).toBe('');
    w.close();
  });

  it('kategori tetap bisa dipilih dan daftar barang mengikuti kategori yang tercakup dalam SO', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const category = d.querySelector('#category');
    expect(category.disabled).toBe(false);
    expect([...category.options].some(x => x.value === 'C1' && x.textContent === 'Kategori A')).toBe(true);
    category.value = 'C1';
    category.dispatchEvent(new w.Event('change'));
    expect([...d.querySelectorAll('#items .item')]).toHaveLength(2);
    expect(d.querySelector('#categoryInfo').textContent).toContain('bebas memilih urutan kategori');
    w.close();
  });


  it('mengurutkan nama barang A-Z secara alami tanpa mengubah data hitungan', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    w.__scannerOpenData.items = [
      {id:'Z',nama:'Zebra',categoryId:'C1'},
      {id:'N10',nama:'Rak 10',categoryId:'C1'},
      {id:'A',nama:'Angsa',categoryId:'C1'},
      {id:'N2',nama:'Rak 2',categoryId:'C1'}
    ];
    w.renderItems();
    expect([...d.querySelectorAll('#items .item b')].map(x=>x.textContent))
      .toEqual(['Angsa','Rak 2','Rak 10','Zebra']);
    w.close();
  });


  it('setelah QR lokasi dipindai, kamera otomatis kembali ke mode barang dan scan berikutnya memakai lokasi terpilih', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => {
      sent.push(JSON.parse(options.body));
      return {ok:true,json:async()=>({ok:true,itemKey:'item:A'})};
    };
    w.setLocationScanMode(true);
    expect(w.handleCameraResult('LOC-R2')).toBe(true);
    expect(d.querySelector('#location').value).toBe('L2');
    expect(d.querySelector('#locationScanQuick').getAttribute('aria-pressed')).toBe('false');
    expect(w.handleCameraResult('111')).toBe(true);
    await w.flushScanSaves();
    expect(d.querySelector('#qty').value).toBe('1');
    expect(sent[0]).toMatchObject({action:'save',itemId:'A',locationId:'L2',quantity:1});
    w.close();
  });

  it('hitungan manual juga memakai lokasi terakhir yang dipilih melalui QR lokasi', async () => {
    const dom = await phone(), w = dom.window, d = w.document;
    const sent = [];
    w.fetch = async (_url, options) => {
      sent.push(JSON.parse(options.body));
      return {ok:true,json:async()=>({ok:true,itemKey:'item:B'})};
    };
    w.setLocationScanMode(true);
    expect(w.scanLocationCode('LOC-R2')).toBe(true);
    w.pick('B');
    d.querySelector('#qty').value = '4';
    await d.querySelector('#save').onclick();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({action:'save',itemId:'B',locationId:'L2',quantity:4});
    w.close();
  });

});
