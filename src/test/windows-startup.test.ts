import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

for (const path of ["electron/main.cjs", "desktop/main.js"]) {
  describe(`${path}: Windows startup`, () => {
    const source = readFileSync(path, "utf8");
    function configure(platform: string, enabled: boolean, fail = false) {
      const start = source.indexOf('if (process.platform === "win32") {', source.indexOf("app.whenReady()"));
      const end = source.indexOf("\n    }", start) >= 0 && path.startsWith("desktop/")
        ? source.indexOf("\n    }", start) + 6
        : source.indexOf("\n  }", start) + 4;
      expect(start).toBeGreaterThan(-1);
      expect(end).toBeGreaterThan(start);
      const setLoginItemSettings = vi.fn(() => { if (fail) throw new Error("OS unavailable"); });
      const error = vi.fn();
      runInNewContext(source.slice(start, end), {
        process: { platform },
        app: { setLoginItemSettings },
        settings: { autoStartWindows: enabled },
        store: { get: () => enabled },
        startupLog: { error },
        console: { error },
      });
      return { setLoginItemSettings, error };
    }

    it("registers Windows login and respects a saved opt-out", () => {
      expect(configure("win32", true).setLoginItemSettings).toHaveBeenCalledWith({ openAtLogin: true });
      expect(configure("win32", false).setLoginItemSettings).toHaveBeenCalledWith({ openAtLogin: false });
    });
    it("does not change Mac or Linux login settings", () => {
      for (const platform of ["darwin", "linux"]) {
        expect(configure(platform, true).setLoginItemSettings).not.toHaveBeenCalled();
      }
    });
    it("allows startup to continue when Windows registration fails", () => {
      expect(configure("win32", true, true).error).toHaveBeenCalledOnce();
    });
    it("hides only the Windows taskbar button while retaining the tray", () => {
      const option = source.match(/skipTaskbar: ([^,]+),/)?.[1];
      expect(option).toBeDefined();
      for (const platform of ["win32", "darwin", "linux"]) {
        expect(runInNewContext(option!, { process: { platform } })).toBe(platform === "win32");
      }
      expect(source).toContain("new Tray(");
    });
    it("enables login by default for new installations", () => {
      expect(source.match(/autoStartWindows: (true|false),/)?.[1]).toBe("true");
    });
  });
}