import { MODULE_ORDER } from "./i18n";
import type { Language, ModuleId } from "./top-monitor-types";

export interface ModuleLayoutEntry {
  order: ModuleId[];
  savedAt: number | null;
}

export interface ModuleLayoutHistory {
  entries: ModuleLayoutEntry[];
  index: number;
}

export function normalizeOrder(value: unknown): ModuleId[] {
  const known = new Set<string>(MODULE_ORDER);
  const ids = Array.isArray(value)
    ? value.filter((id): id is ModuleId => typeof id === "string" && known.has(id))
    : [];
  const order = [...new Set(ids)];
  // Expand old combined compute entries in place without disturbing other modules.
  const cpuIndex = order.indexOf("cpu");
  if (cpuIndex >= 0) {
    if (!order.includes("gpu")) order.splice(cpuIndex + 1, 0, "gpu");
    if (!order.includes("ram")) order.splice(order.indexOf("gpu") + 1, 0, "ram");
  }
  return [...new Set([...order, ...MODULE_ORDER])];
}

function normalizeEntry(value: unknown): ModuleLayoutEntry | null {
  if (Array.isArray(value)) {
    return { order: normalizeOrder(value), savedAt: null };
  }
  if (!value || typeof value !== "object") return null;
  const raw = value as { order?: unknown; savedAt?: unknown };
  if (!Array.isArray(raw.order)) return null;
  const savedAt =
    typeof raw.savedAt === "number" && Number.isFinite(raw.savedAt) && raw.savedAt > 0
      ? raw.savedAt
      : null;
  return { order: normalizeOrder(raw.order), savedAt };
}

export function normalizeLayoutHistory(value: unknown): ModuleLayoutHistory {
  const fallback: ModuleLayoutHistory = {
    entries: [{ order: [...MODULE_ORDER], savedAt: null }],
    index: 0,
  };
  if (!value || typeof value !== "object") return fallback;
  const raw = value as { entries?: unknown; index?: unknown };
  const entries = Array.isArray(raw.entries)
    ? raw.entries
        .map(normalizeEntry)
        .filter((entry): entry is ModuleLayoutEntry => entry !== null)
        .slice(-10)
    : [];
  if (!entries.length) return fallback;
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

export function recordLayout(
  history: ModuleLayoutHistory,
  order: ModuleId[],
  savedAt = Date.now(),
): ModuleLayoutHistory {
  const normalized = normalizeOrder(order);
  const currentOrder = history.entries[history.index]?.order;
  if (JSON.stringify(currentOrder) === JSON.stringify(normalized)) return history;
  const nextEntry: ModuleLayoutEntry = { order: normalized, savedAt };
  const entries = [...history.entries.slice(0, history.index + 1), nextEntry].slice(-10);
  return { entries, index: entries.length - 1 };
}

export function resetLayout(
  history: ModuleLayoutHistory,
  savedAt = Date.now(),
): ModuleLayoutHistory {
  return recordLayout(history, [...MODULE_ORDER], savedAt);
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatLayoutTimestamp(savedAt: number | null, lang: Language): string {
  if (savedAt === null || !Number.isFinite(savedAt)) {
    return lang === "it" ? "Predefinito" : "Default";
  }
  const d = new Date(savedAt);
  const dd = pad2(d.getDate());
  const mm = pad2(d.getMonth() + 1);
  const yy = pad2(d.getFullYear() % 100);
  const hh = pad2(d.getHours());
  const min = pad2(d.getMinutes());
  const ss = pad2(d.getSeconds());
  return lang === "it"
    ? `${dd}/${mm}/${yy} ${hh}:${min}:${ss}`
    : `${mm}/${dd}/${yy} ${hh}:${min}:${ss}`;
}