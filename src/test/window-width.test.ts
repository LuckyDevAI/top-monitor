import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

it("temporarily expands narrow desktop settings to 200px for the 190px menu and restores the previous width", () => {
 const source = readFileSync("src/routes/index.tsx", "utf8");
 const start = source.indexOf("  useEffect(() => {", source.indexOf("const settingsOriginalWidth"));
 const end = source.indexOf("  const [wizardOpen", start);
 const original = { current: null as number | null };
 const resizeWidth = vi.fn();
 const run = (width: number, open: boolean) => runInNewContext(source.slice(start, end), {
  useEffect: (effect: () => void) => effect(), isElectron: true,
  menuOpen: open, settingsOpen: false, sensorsMenuOpen: false, window: { innerWidth: width },
  settingsOriginalWidth: original, getXcBridge: () => ({ resizeWidth }),
 });
 run(114, true);
 expect(resizeWidth).toHaveBeenLastCalledWith(200, true);
 expect(original.current).toBe(114);
 run(200, false);
 expect(resizeWidth).toHaveBeenLastCalledWith(114, false);
 expect(original.current).toBeNull();
 resizeWidth.mockClear();
 run(221, true);
 expect(resizeWidth).not.toHaveBeenCalled();
});

it("an intentional preset width supersedes temporary settings expansion", () => {
 const source = readFileSync("src/routes/index.tsx", "utf8");
 const start = source.indexOf("  const applyWindowSize =");
 const end = source.indexOf("  /** Six fixed layouts", start);
 const original = { current: 221 as number | null };
 const resizeWidth = vi.fn();
 const apply = runInNewContext(`${source.slice(start, end).replace(/: number/g, "")}; applyWindowSize`, {
  window: {}, isElectron: true, settingsOriginalWidth: original,
  WIDGET_MIN_WIDTH: 221, getXcBridge: () => ({ resizeWidth }),
 }) as (width: number) => void;
 apply(327);
 expect(original.current).toBeNull();
 expect(resizeWidth).toHaveBeenCalledWith(327);
});

for (const path of ["electron/main.cjs", "desktop/main.js"]) {
  describe(`${path}: width IPC`, () => {
    function setup() {
      const mainFrame = {};
      const webContents = { mainFrame };
      const display = { workArea: { x: 0, y: 0, width: 800, height: 900 } };
      let bounds = { x: 0, y: 0, width: 600, height: 640 };
      const win = {
        webContents,
        isDestroyed: () => false,
        getSize: () => [bounds.width, bounds.height],
        getBounds: () => bounds,
        setSize: vi.fn(),
        setBounds: vi.fn((next: typeof bounds) => { bounds = next; }),
      };
      let handler: (event: unknown, width: unknown, temporary?: boolean) => void = () => undefined;
      const source = readFileSync(path, "utf8");
      const start = source.indexOf("let menuWindowBounds = null;");
      const nextHandler = source.indexOf('ipcMain.handle("xc:sensors-elevate"', start);
      const end = source.lastIndexOf("});", nextHandler) + 3;
      expect(start).toBeGreaterThanOrEqual(0);
      expect(nextHandler).toBeGreaterThan(start);
      expect(end).toBeGreaterThan(start);
      runInNewContext(source.slice(start, end), {
        mainWindow: win,
        screen: { getDisplayMatching: () => display },
        ipcMain: {
          handle: (_name: string, fn: typeof handler) => {
            handler = fn;
          },
        },
      });
      return { handler, win, display, position: (x: number) => { bounds = { ...bounds, x, width: 114 }; }, event: { sender: webContents, senderFrame: mainFrame } };
    }

    it("resizes the trusted main frame within the actual monitor work area", () => {
      const { handler, win, display, event } = setup();
      handler(event, 114);
      expect(win.setSize).toHaveBeenLastCalledWith(114, 640, true);
      handler(event, 2000);
      expect(win.setSize).toHaveBeenLastCalledWith(784, 640, true);
      handler(event, -20);
      expect(win.setSize).toHaveBeenLastCalledWith(114, 640, true);
      handler(event, Number.NaN);
      expect(win.setSize).toHaveBeenLastCalledWith(600, 640, true);
      display.workArea.width = 1920;
      handler(event, 2000);
      expect(win.setSize).toHaveBeenLastCalledWith(1400, 640, true);
    });

    it("keeps a temporarily widened menu inside the right screen edge and restores position", () => {
      const { handler, win, event, position } = setup();
      position(681);
      handler(event, 200, true);
      expect(win.getBounds()).toEqual({ x: 595, y: 0, width: 200, height: 640 });
      handler(event, 200, true); // A second menu must not overwrite the snapshot.
      handler(event, 114, false);
      expect(win.getBounds()).toEqual({ x: 681, y: 0, width: 114, height: 640 });
    });

    it("uses monitor coordinates and does not undo an explicit preset selection", () => {
      const { handler, win, display, event, position } = setup();
      display.workArea.x = -800;
      position(-119);
      handler(event, 200, true);
      expect(win.getBounds().x).toBe(-205);
      handler(event, 327);
      win.setBounds.mockClear();
      handler(event, 114, false);
      expect(win.setBounds).not.toHaveBeenCalled();
    });

    it("rejects another window and a subframe", () => {
      const { handler, win, event } = setup();
      handler({ ...event, sender: {} }, 115);
      handler({ ...event, senderFrame: {} }, 115);
      expect(win.setSize).not.toHaveBeenCalled();
      expect(win.setBounds).not.toHaveBeenCalled();
    });
  });
}
