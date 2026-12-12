import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, it, expect } from 'vitest';
import { MODULE_ORDER } from '@/lib/i18n';

describe('Windows calendar fetch', () => {
  for (const path of ['electron/main.cjs', 'desktop/main.js']) {
    const source = readFileSync(path, 'utf8');
    it(`${path} refuses Google HTML and accepts VCALENDAR`, async () => {
      const start = source.indexOf('ipcMain.handle("xc:calendar-fetch-url"');
      const end = source.indexOf('\n});', start);
      const desktopEnd = source.indexOf('\n  });', start);
      const stop = path.startsWith('desktop') ? desktopEnd + 6 : end + 4;
      const registration = source.slice(start, stop);
      let handler: ((event: unknown, url: string) => Promise<{ok: boolean}>) | undefined;
      let text = '<html>Google sign in</html>';
      const fetch = async () => ({ ok: true, text: async () => text });
      vm.runInNewContext(registration, { ipcMain: { handle: (_: string, fn: typeof handler) => { handler = fn; } }, net: {fetch}, fetch, ical: {sync: {parseICS: () => ({})}} });
      expect(handler).toBeDefined();
      expect((await handler!(null, 'https://example.com')).ok).toBe(false);
      text = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n';
      expect((await handler!(null, 'https://example.com')).ok).toBe(true);
    });
    it(`${path} shares the default module order`, () => {
      const order = source.match(/order: (\[[^\]]+\])/);
      expect(JSON.parse(order?.[1] ?? '[]')).toEqual(MODULE_ORDER);
    });
  }
});
