import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const scanner = readFileSync('scanner.js','utf8');

describe('Scanner Admin — foto bukti HP lintas perangkat',()=>{
  it('memuat foto melalui aksi khusus sesi dan menampilkan metadata',async()=>{
    const dom=new JSDOM('',{runScripts:'outside-only',url:'https://stockmaster.test/'});
    const w=dom.window,d=w.document,calls=[];
    w.pendamping=()=>false;w.scannerActiveSO=()=>({id:'SO-1'});
    w.scannerAdminAccessCall=async payload=>{calls.push(payload);return {photos:[{itemName:'Kulkas',sku:'SKU-1',quantity:2,locationCode:'R1',kind:'Bukti kondisi',at:'2026-12-27T00:00:00Z',by:'Petugas A',signedUrl:'https://storage.test/signed'}]}};
    d.body.innerHTML='<div id="scanner-admin-photo-results"></div>';
    w.esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const start=scanner.indexOf('async function scannerAdminLoadPhotos(){'),end=scanner.indexOf('\nconst scannerAdminPhotoPageBase=',start);
    w.eval(scanner.slice(start,end));
    await w.scannerAdminLoadPhotos();
    expect(calls).toEqual([{action:'photos',soId:'SO-1'}]);
    expect(d.querySelector('#scanner-admin-photo-results').textContent).toContain('Kulkas');
    expect(d.querySelector('#scanner-admin-photo-results img').getAttribute('src')).toBe('https://storage.test/signed');
    dom.window.close();
  });
  it('menyediakan panel khusus Admin dan tidak menampilkannya ke petugas HP',()=>{
    expect(scanner).toContain('if(pendamping()||!scannerActiveSO())return html;');
    expect(scanner).toContain('Bukti Foto dari HP Petugas');
    expect(scanner).toContain('scanner-admin-photo-results');
  });
});
