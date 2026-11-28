import { MODULE_ORDER } from "./i18n";
import type { ModuleId } from "./top-monitor-types";

export interface ModuleLayoutHistory {
  entries: ModuleId[][];
  index: number;
}

export function normalizeOrder(value: unknown): ModuleId[] {
  const known = new Set<string>(MODULE_ORDER);
  const ids = Array.isArray(value)
    ? value.filter((id): id is ModuleId => typeof id === "string" && known.has(id))
    : [];
  return [...new Set([...ids, ...MODULE_ORDER])];
}

export function normalizeLayoutHistory(value: unknown): ModuleLayoutHistory {
  if (!value || typeof value !== "object") return { entries: [[...MODULE_ORDER]], index: 0 };
  const raw = value as { entries?: unknown; index?: unknown };
  const entries = Array.isArray(raw.entries)
    ? raw.entries.filter(Array.isArray).slice(-10).map(normalizeOrder)
    : [];
  if (!entries.length) return { entries: [[...MODULE_ORDER]], index: 0 };
  const index = typeof raw.index === "number" && Number.isInteger(raw.index)
    ? Math.max(0, Math.min(entries.length - 1, raw.index))
    : entries.length - 1;
  return { entries, index };
}

export function moveModule(order: ModuleId[], from: ModuleId, to: ModuleId): ModuleId[] {
  const next = [...order];
  const source = next.indexOf(from);
  const target = next.indexOf(to);
  if (source < 0 || target < 0 || source === target) return next;
  next.splice(source, 1);
  next.splice(target, 0, from);
  return next;
}

export function recordLayout(history: ModuleLayoutHistory, order: ModuleId[]): ModuleLayoutHistory {
  const normalized = normalizeOrder(order);
  if (JSON.stringify(history.entries[history.index]) === JSON.stringify(normalized)) return history;
  const entries = [...history.entries.slice(0, history.index + 1), normalized].slice(-10);
  return { entries, index: entries.length - 1 };
}