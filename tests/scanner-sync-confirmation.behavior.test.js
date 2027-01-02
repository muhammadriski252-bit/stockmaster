import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const admin = readFileSync('index.html', 'utf8');
const scanner = readFileSync('scanner.js', 'utf8');
const phone = readFileSync('scanner-phone.html', 'utf8');
const edge = readFileSync('supabase/functions/scanner-access/index.ts', 'utf8');
const migration = readFileSync('supabase/migrations/20261227140802_scanner_sync_confirmation.sql', 'utf8');

function extractDoneSO() {
  const start = admin.indexOf('async function doneSO(');
  const open = admin.indexOf('{', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = open; i < admin.length; i++) {
    const c = admin[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return admin.slice(start, i + 1);
  }
  throw new Error('Batas doneSO tidak ditemukan');
}
function runDoneSO(sessions, fail = false) {
  const alerts = [], asks = [];
  const so = { id: 'SO-1', no: 'SO-1', done: false, lines: [
    { nama: 'Barang Uji', sys: 1, final: 0, rounds: [{ v: 1 }], recount: false, auto: false }
  ] };
  const sandbox = {
    S: { sos: [so] }, pendamping: () => false, aktif: s => s.lines, selisihBelumPutus: () => false, selPutusan: () => null,
    soEligibility: () => ({ blocking: [], warnings: [], counts: { barang: 1, selisih: 0, tidakDitemukan: 0, nolOtomatis: 0, nomorSeri: 0, aksesoriTidakLengkap: 0 } }),
    scannerAdminAccessCall: async () => { if (fail) throw new Error('offline'); return { sessions }; },
    alert: m => alerts.push(m), ask: (...a) => asks.push(a), AU: { email: 'admin@test' }
  };
  const fn = extractDoneSO();
  return new Script(/\/\* hp-lepas:mulai \*\/[\s\S]*?hp-lepas:selesai \*\//.exec(admin)[0] + 'const phys=l=>l.auto?0:eff(l)?.v??null,eff=l=>l.final!=null?l.rounds[l.final]:(l.rounds||[]).at(-1);' + /\/\* final-massal:mulai \*\/[\s\S]*?final-massal:selesai \*\//.exec(admin)[0] + fn + '\ndoneSO(0);').runInNewContext(sandbox).then(() => ({ alerts, asks }));
}
describe('Konfirmasi sinkronisasi Scanner lintas perangkat', () => {
  it('memblokir finalisasi jika ada kode perangkat belum mengonfirmasi', async () => {
    const { alerts, asks } = await runDoneSO([{ sync_confirmed: true }, { sync_confirmed: false, connected_at: '2026-12-27T00:00:00Z' }]);
    expect(alerts[0]).toContain('Finalisasi ditahan');
    expect(alerts[0]).toContain('belum mengonfirmasi sinkronisasi');
    expect(asks).toHaveLength(0);
  });
  it('memblokir finalisasi jika status server gagal diverifikasi', async () => {
    const { alerts, asks } = await runDoneSO([], true);
    expect(alerts[0]).toContain('Finalisasi ditahan');
    expect(asks).toHaveLength(0);
  });
  it('melanjutkan konfirmasi finalisasi jika semua kode sudah terkonfirmasi', async () => {
    const { alerts, asks } = await runDoneSO([{ sync_confirmed: true }]);
    expect(alerts).toHaveLength(0);
    expect(asks).toHaveLength(1);
  });
  it('server menyimpan heartbeat, jumlah antrean, dan konfirmasi selesai per kode', () => {
    for (const token of ['b.action==="heartbeat"', 'pending_count:pending', 'b.action==="finish"', 'sync_confirmed:true', 'sync_confirmed_at:now', 'b.action==="sync_status"', 'eq("so_id",soId)']) {
      expect(edge).toContain(token);
    }
    expect(edge).toContain('!target.connected_at?{sync_confirmed:true');
    expect(edge).toContain('connected_at:a.connected_at||now');
  });
  it('HP hanya mengonfirmasi selesai setelah antrean lokal kosong dan online', () => {
    expect(phone).toContain('async function finishScanner(lewati)');
    expect(phone).toContain('if(!navigator.onLine)');
    expect(phone).toContain('await syncPending()');
    expect(phone).toContain('const remaining=pendingRows().length');
    expect(phone).toContain('call({action:"finish",pendingCount:0})');
    expect(phone).toContain('setInterval(scannerHeartbeat,30000)');
  });
  it('Admin menampilkan status perangkat dan migrasi hanya menambah kolom', () => {
    expect(scanner).toContain('sync_confirmed');
    expect(scanner).toContain('pending_count');
    expect(migration).toContain('add column if not exists connected_at');
    expect(migration).toContain('add column if not exists sync_confirmed');
    expect(migration.toLowerCase()).not.toContain('delete from');
    expect(migration.toLowerCase()).not.toContain('drop table');
  });
});
