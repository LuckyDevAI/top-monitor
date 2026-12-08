import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { DESKTOP_ACTIONS } from "@/lib/virtual-desktops";
import { createDefaultSettings } from "@/lib/xc-bridge";
import { MODULE_TILE_SIZE } from "@/lib/window-geometry";
import { normalizeLayoutHistory } from "@/lib/module-layout";
const require = createRequire(import.meta.url);

describe("Desktop Virtuali", () => {
  it("provides all nine distinct reference commands in a single square reduced by default", () => {
    expect(DESKTOP_ACTIONS.map((a) => a.id)).toEqual(["task-view", "new", "settings", "previous", "switch-window", "next", "snap-left", "snap-layouts", "snap-right"]);
    expect(MODULE_TILE_SIZE.virtualDesktops).toBe(1);
    expect(createDefaultSettings().enabledModules.virtualDesktops).toBe(false);
  });
  it("adds the module to old layouts without losing order or timestamps", () => {
    const history = normalizeLayoutHistory({ entries: [{ order: ["weather", "clock"], savedAt: 1000 }], index: 0 });
    expect(history.entries[0]?.order.slice(0, 2)).toEqual(["weather", "clock"]);
    expect(history.entries[0]?.order.at(-2)).toBe("virtualDesktops");
    expect(history.entries[0]?.savedAt).toBe(1000);
  });
  for (const file of ["../../electron/windows-shortcuts.cjs", "../../desktop/windows-shortcuts.cjs"]) {
    const native = require(file);
    it(`${file}: accepts only allowlisted commands and maps exact Windows key combinations`, () => {
      expect(native.SHORTCUTS).toEqual({ "task-view": [91, 9], new: [17, 91, 68], previous: [17, 91, 37], next: [17, 91, 39], "switch-window": [18, 9], "snap-left": [91, 37], "snap-right": [91, 39], "snap-layouts": [91, 90], settings: null });
      expect(native.shortcutScript("settings")).toBe("Start-Process 'ms-settings:multitasking'");
      expect(native.shortcutScript("not-a-command;Start-Process calc")).toBeNull();
    });
    it(`${file}: refuses non-Windows and restores the monitor without stealing focus`, async () => {
      const events: string[] = [];
      const window = { isDestroyed: () => false, isMinimized: () => false, minimize: () => events.push("minimize"), showInactive: () => events.push("inactive") };
      const execute = (_command: string, _args: string[], _options: unknown, callback: (error: null) => void) => { events.push("execute"); callback(null); };
      expect(await native.runDesktopShortcut("new", { platform: "linux", window, execute })).toEqual({ ok: false });
      expect(events).toEqual([]);
      expect(await native.runDesktopShortcut("new", { platform: "win32", window, execute })).toEqual({ ok: true });
      expect(events).toEqual(["minimize", "execute", "inactive"]);
    });
  }
});
