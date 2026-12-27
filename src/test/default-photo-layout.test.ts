import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import { createDefaultSettings } from "@/lib/xc-bridge";
import { MODULE_ORDER } from "@/lib/i18n";
import { normalizeLayoutHistory } from "@/lib/module-layout";
import type { WidgetSettings } from "@/lib/top-monitor-types";

const active = ["analogClock", "weather", "cpu", "gpu", "ram", "network", "calendar", "monthCalendar", "clock"];
const check = (settings: WidgetSettings, order: string[]) => {
  expect(settings.verticalColumns).toBe(1);
  expect(settings.horizontalRows).toBe(2);
  expect(order.filter((id) => settings.enabledModules[id as keyof WidgetSettings["enabledModules"]])).toEqual(active);
  expect(Object.values(settings.enabledModules).filter(Boolean)).toHaveLength(9);
  expect(settings.timeZones).toEqual([
    { id: "tz-utc", label: "UTC", timeZone: "UTC" },
    { id: "tz-sf", label: "San Francisco", timeZone: "America/Los_Angeles" },
    { id: "tz-macao", label: "Macao", timeZone: "Asia/Macau" },
    { id: "tz-ny", label: "New York", timeZone: "America/New_York" },
  ]);
};
it("starts the browser with the exact nine SS1 modules in order", () => {
  check(createDefaultSettings(), normalizeLayoutHistory(undefined).entries[0]?.order ?? []);
  expect(MODULE_ORDER.slice(0, 9)).toEqual(active);
});
for (const file of ["electron/main.cjs", "desktop/main.js"]) {
  it(`${file} uses the same first-run photo configuration`, () => {
    const source = readFileSync(file, "utf8");
    let settings: WidgetSettings;
    if (file.startsWith("electron")) {
      const part = source.slice(source.indexOf("const DEFAULT_SETTINGS ="), source.indexOf("let settings ="));
      settings = runInNewContext(`${part}; DEFAULT_SETTINGS`, { process: { platform: "win32" } }) as WidgetSettings;
    } else {
      let defaults: WidgetSettings | undefined;
      const part = source.slice(source.indexOf("const store = new Store"), source.indexOf("let mainWindow ="));
      runInNewContext(part, { Store: class { constructor(options: { defaults: WidgetSettings }) { defaults = options.defaults; } } });
      if (!defaults) throw new Error("Missing native defaults");
      settings = defaults;
    }
    check(settings, normalizeLayoutHistory(settings.layoutHistory).entries[0]?.order ?? []);
  });
}
it("preserves an existing saved order and timestamp", () => {
  const old = ["clock", "cpu", "analogClock", "gpu", "weather", "ram", "calendar", "network", "virtualDesktops", "sensorStatus", "thermals", "diskIo", "disks", "streamDeck", "monthCalendar", "privacy"];
  const saved = normalizeLayoutHistory({ entries: [{ order: old, savedAt: 1234 }], index: 0 });
  expect(saved.entries[0]?.order).toEqual(old);
  expect(saved.entries[0]?.savedAt).toBe(1234);
});
