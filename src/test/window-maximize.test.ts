import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

for (const path of ["electron/main.cjs", "desktop/main.js"]) {
 describe(`${path}: maximize IPC`, () => {
  function setup() {
   let maximized = false;
   const mainFrame = {};
   const webContents = { mainFrame };
   const win = { webContents, isDestroyed: () => false, isMaximized: () => maximized,
    maximize: vi.fn(() => { maximized = true; }), unmaximize: vi.fn(() => { maximized = false; }) };
   let handler: (event: unknown) => boolean = () => false;
   const source = readFileSync(path, "utf8");
   const start = source.indexOf('ipcMain.handle("xc:window-maximize"');
   const end = source.indexOf('\n});', start) + 4;
   runInNewContext(source.slice(start, end), { mainWindow: win, ipcMain: { handle: (_name: string, fn: typeof handler) => { handler = fn; } } });
   return { handler, win, event: { sender: webContents, senderFrame: mainFrame } };
  }
  it("maximizes and restores the previous native state", () => { const { handler, event, win } = setup(); expect(handler(event)).toBe(true); expect(handler(event)).toBe(false); expect(win.maximize).toHaveBeenCalledOnce(); expect(win.unmaximize).toHaveBeenCalledOnce(); });
  it("rejects another window and a subframe", () => { const { handler, event, win } = setup(); expect(handler({ ...event, sender: {} })).toBe(false); expect(handler({ ...event, senderFrame: {} })).toBe(false); expect(win.maximize).not.toHaveBeenCalled(); });
 });
}
