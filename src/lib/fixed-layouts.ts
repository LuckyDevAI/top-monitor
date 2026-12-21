import { MODULE_ORDER } from "./i18n";
import type { FixedLayoutPreset, ModuleId, WidgetSettings } from "./top-monitor-types";

/** Sensors and reading order shown in the user's reference screenshot. */
export const SCREENSHOT_MODULE_ORDER: ModuleId[] = [
  "clock",
  "analogClock",
  "weather",
  "cpu",
  "gpu",
  "ram",
  "network",
  "thermals",
  "calendar",
  "diskIo",
  "disks",
  "streamDeck",
  "virtualDesktops",
  "sensorStatus",
  "monthCalendar",
  "privacy",
];

const SCREENSHOT_OPEN_MODULES: ReadonlySet<ModuleId> = new Set([
  "clock",
  "analogClock",
  "weather",
  "cpu",
  "gpu",
  "ram",
  "network",
  "thermals",
  "calendar",
]);

export function isSingleTrackPreset(preset: FixedLayoutPreset): boolean {
  return preset === "vertical-1" || preset === "horizontal-1";
}

export function createScreenshotSensorLayout(): {
  order: ModuleId[];
  enabledModules: WidgetSettings["enabledModules"];
} {
  return {
    order: [...SCREENSHOT_MODULE_ORDER],
    enabledModules: Object.fromEntries(
      MODULE_ORDER.map((id) => [id, SCREENSHOT_OPEN_MODULES.has(id)]),
    ) as WidgetSettings["enabledModules"],
  };
}
