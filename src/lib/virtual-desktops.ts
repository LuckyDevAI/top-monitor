import type { Language } from "./top-monitor-types";

// One entry per distinct command in the reference; Win+Tab is not duplicated.
export const DESKTOP_ACTIONS = [
  { id: "task-view", keys: "Win + Tab", it: "Vista attività", en: "Task View", icon: "view" },
  { id: "new", keys: "Ctrl + Win + D", it: "Nuovo desktop", en: "New desktop", icon: "new" },
  { id: "settings", keys: "Impostazioni Multitasking", it: "Impostazioni", en: "Settings", icon: "settings" },
  { id: "previous", keys: "Ctrl + Win + ←", it: "Desktop ←", en: "Desktop ←", icon: "left" },
  { id: "switch-window", keys: "Alt + Tab", it: "Finestre", en: "Windows", icon: "windows" },
  { id: "next", keys: "Ctrl + Win + →", it: "Desktop →", en: "Desktop →", icon: "right" },
  { id: "snap-left", keys: "Win + ←", it: "Aggancia ←", en: "Snap ←", icon: "snap-left" },
  { id: "snap-layouts", keys: "Win + Z", it: "Layout Snap", en: "Snap layouts", icon: "layout" },
  { id: "snap-right", keys: "Win + →", it: "Aggancia →", en: "Snap →", icon: "snap-right" },
] as const;

export function desktopActionLabel(action: typeof DESKTOP_ACTIONS[number], lang: Language) {
  return action[lang];
}
