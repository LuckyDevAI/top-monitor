import { describe, expect, it } from "vitest";
import {
  createScreenshotSensorLayout,
  isSingleTrackPreset,
  SCREENSHOT_MODULE_ORDER,
} from "@/lib/fixed-layouts";
import { createDefaultSettings } from "@/lib/xc-bridge";
import type { ModuleId } from "@/lib/top-monitor-types";
import {
  getHorizontalLayout,
  getHorizontalPresetWidth,
  getModuleDimensions,
  getSingleRowTileSize,
  getTileSize,
  getVerticalLayout,
  getVerticalPresetWidth,
  getWindowWidthForColumns,
  WIDGET_SINGLE_COLUMN_WIDTH,
} from "@/lib/window-geometry";

const OPEN_IN_SCREENSHOT: ModuleId[] = [
  "clock",
  "analogClock",
  "weather",
  "cpu",
  "gpu",
  "ram",
  "network",
  "thermals",
  "calendar",
];

const COLLAPSED_IN_SCREENSHOT: ModuleId[] = [
  "diskIo",
  "disks",
  "streamDeck",
  "virtualDesktops",
  "sensorStatus",
];

describe("single-track fixed layouts", () => {
  it("restores exactly the reference screenshot sensors and reading order", () => {
    const screenshot = createScreenshotSensorLayout();
    expect(screenshot.order).toEqual(SCREENSHOT_MODULE_ORDER);
    expect(screenshot.order.slice(0, 9)).toEqual(OPEN_IN_SCREENSHOT);
    for (const id of OPEN_IN_SCREENSHOT) expect(screenshot.enabledModules[id]).toBe(true);
    for (const id of COLLAPSED_IN_SCREENSHOT) expect(screenshot.enabledModules[id]).toBe(false);
  });

  it("applies the screenshot sensors only to the two new single-track presets", () => {
    expect(isSingleTrackPreset("vertical-1")).toBe(true);
    expect(isSingleTrackPreset("horizontal-1")).toBe(true);
    for (const preset of ["vertical-2", "vertical-3", "horizontal-2", "horizontal-3"] as const) {
      expect(isSingleTrackPreset(preset)).toBe(false);
    }
  });

  it("starts with the nine SS1 modules in one column while keeping two horizontal rows", () => {
    const defaults = createDefaultSettings();
    expect(defaults.verticalColumns).toBe(1);
    expect(defaults.horizontalRows).toBe(2);
    expect(defaults.enabledModules.thermals).toBe(false);
    expect(defaults.enabledModules.virtualDesktops).toBe(false);
    expect(defaults.enabledModules.sensorStatus).toBe(false);
    expect(Object.keys(defaults.enabledModules).filter((id) => defaults.enabledModules[id as ModuleId]).sort()).toEqual(["analogClock", "weather", "cpu", "gpu", "ram", "network", "calendar", "monthCalendar", "clock"].sort());
  });

  it("uses a compact 114 px window and exact 100 px modules in one vertical column", () => {
    const screenshot = createScreenshotSensorLayout();
    const active = screenshot.order.filter((id) => screenshot.enabledModules[id]);
    const layout = getVerticalLayout(active, 1);
    expect(WIDGET_SINGLE_COLUMN_WIDTH).toBe(114);
    expect(getVerticalPresetWidth(1)).toBe(114);
    expect(getVerticalPresetWidth(2)).toBe(221);
    expect(getWindowWidthForColumns(1)).toBe(115);
    expect(getTileSize(WIDGET_SINGLE_COLUMN_WIDTH - 14, 1)).toBe(100);
    expect(layout.columns).toBe(1);
    expect(layout.rows).toBe(10);
    expect(layout.placements.get("network")).toMatchObject({ row: 7, col: 1, rowSpan: 1 });
    expect(layout.placements.get("thermals")).toMatchObject({ row: 8, col: 1, rowSpan: 1 });
    expect(layout.placements.get("calendar")).toMatchObject({ row: 9, col: 1, rowSpan: 2 });
  });

  it("places every screenshot sensor in one horizontal row without overlap", () => {
    const screenshot = createScreenshotSensorLayout();
    const active = screenshot.order.filter((id) => screenshot.enabledModules[id]);
    const layout = getHorizontalLayout(active, 1);
    expect(layout.rows).toBe(1);
    expect(layout.columns).toBe(9);
    expect(getHorizontalPresetWidth(active, 1)).toBe(getWindowWidthForColumns(9));
    active.forEach((id, index) => {
      expect(layout.placements.get(id)).toEqual({ row: 1, col: index + 1, span: 1, rowSpan: 1 });
    });
    expect(getModuleDimensions("network")).toEqual({ width: 100, height: 100 });
    expect(getModuleDimensions("calendar")).toEqual({ width: 100, height: 200 });
  });

  it("scales the single row to wide and narrow monitors without overflowing", () => {
    const wideTile = getSingleRowTileSize(1250, 9);
    const narrowTile = getSingleRowTileSize(422, 9);
    expect(wideTile).toBe(133);
    expect(narrowTile).toBe(41);
    expect(9 * wideTile + 8 * 6).toBeLessThanOrEqual(1250);
    expect(9 * narrowTile + 8 * 6).toBeLessThanOrEqual(422);
  });
});
