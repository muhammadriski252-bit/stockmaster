import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const source = readFileSync('scanner.js', 'utf8');
const start = source.indexOf('async function scannerAdminListCodes(){');
const end = source.indexOf('\nasync function scannerAdminRevoke', start);
if (start < 0 || end < 0) throw new Error('Fungsi riwayat kode Scanner tidak ditemukan.');
const adminListFunction = source.slice(start, end);

describe('Scanner Admin — riwayat dan pencabutan kode', () => {
  it('memanggil aksi revoke yang sesungguhnya dari tombol Cabut dan memperbarui status', async () => {
    const parent = new JSDOM('', { runScripts: 'outside-only', url: 'https://stockmaster.test/' });
    const popup = new JSDOM('', { runScripts: 'dangerously', url: 'https://stockmaster.test/scanner-history' });
    const calls = [];
    const alerts = [];
    parent.window.scannerAdminAccessCall = async payload => {
      calls.push(payload);
      return { ok: true };
    };
    parent.window.esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[c]);
    parent.window.alert = message => alerts.push(message);
    Object.defineProperty(popup.window, 'opener', { configurable: true, value: parent.window });
    popup.window.confirm = () => true;
    parent.window.open = () => popup.window;
    parent.window.scannerAdminAccessCall = vi.fn(parent.window.scannerAdminAccessCall);
    parent.window.eval(adminListFunction);
    parent.window.scannerAdminAccessCall.mockResolvedValue({ ok: true });

    parent.window.scannerAdminAccessCall = vi.fn(async payload => {
      calls.push(payload);
      return { ok: true };
    });
    parent.window.eval('window.scannerAdminAccessCall = window.scannerAdminAccessCall');
    parent.window.scannerAdminAccessCall = async payload => {
      calls.push(payload);
      return { ok: true };
    };
    parent.window.scannerAdminAccessCall = vi.fn(async payload => {
      calls.push(payload);
      return { ok: true };
    });
    parent.window.eval('window.scannerAdminListCodes = window.scannerAdminListCodes');

    // The extracted function is evaluated after all browser dependencies are installed.
    parent.window.eval(adminListFunction);
    parent.window.scannerAdminAccessCall = async payload => {
      if (payload.action === 'list') return { sessions: [{
        id: 'session-123', so_id: 'SO-TEST', is_active: true,
        expires_at: '2027-01-01T00:00:00.000Z'
      }] };
      calls.push(payload);
      return { ok: true };
    };
    await parent.window.scannerAdminListCodes();

    const button = popup.window.document.querySelector('[data-revoke="session-123"]');
    expect(button).not.toBeNull();
    button.click();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(calls).toContainEqual({ action: 'revoke', id: 'session-123' });
    expect(popup.window.document.querySelector('[data-status]').textContent).toBe('Dicabut');
    expect(popup.window.document.querySelector('[data-revoke]')).toBeNull();
    parent.window.close();
    popup.window.close();
  });

  it('menampilkan keadaan kosong tanpa membuat tombol cabut palsu', async () => {
    const parent = new JSDOM('', { runScripts: 'outside-only', url: 'https://stockmaster.test/' });
    const popup = new JSDOM('', { runScripts: 'dangerously', url: 'https://stockmaster.test/scanner-history' });
    Object.defineProperty(popup.window, 'opener', { configurable: true, value: parent.window });
    parent.window.esc = value => String(value ?? '');
    parent.window.alert = () => {};
    parent.window.scannerAdminAccessCall = async () => ({ sessions: [] });
    parent.window.open = () => popup.window;
    parent.window.eval(adminListFunction);
    await parent.window.scannerAdminListCodes();
    expect(popup.window.document.body.textContent).toContain('Belum ada riwayat kode Scanner');
    expect(popup.window.document.querySelector('[data-revoke]')).toBeNull();
    parent.window.close();
    popup.window.close();
  });
});
