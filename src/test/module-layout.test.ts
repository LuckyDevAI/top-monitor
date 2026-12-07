import { describe, expect, it } from "vitest";
import { MODULE_ORDER } from "@/lib/i18n";
import {
  formatLayoutTimestamp,
  moveModule,
  normalizeLayoutHistory,
  normalizeOrder,
  recordLayout,
} from "@/lib/module-layout";

describe("module layout history", () => {
  it("moves any module while retaining all modules exactly once", () => {
    const next = moveModule(MODULE_ORDER, "cpu", "clock");
    expect(next[0]).toBe("cpu");
    expect(next[1]).toBe("clock");
    expect(new Set(next).size).toBe(10);
  });

  it("remembers precisely the last 10 positions including the current one with date and time", () => {
    let history = normalizeLayoutHistory(null);
    let order = [...MODULE_ORDER];
    const recorded: Array<{ order: typeof MODULE_ORDER; savedAt: number | null }> = [
      { order, savedAt: null },
    ];
    for (let i = 0; i < 14; i += 1) {
      const first = order[0];
      const last = order[order.length - 1];
      if (!first || !last) throw new Error("Missing modules");
      order = moveModule(order, first, last);
      const ts = Date.UTC(2026, 11, 7, 9, 0, i + 1);
      recorded.push({ order, savedAt: ts });
      history = recordLayout(history, order, ts);
    }
    expect(history.entries).toHaveLength(10);
    expect(history.entries).toEqual(recorded.slice(-10));
    expect(history.index).toBe(9);
  });

  it("restores the selected position and timestamp after saving and reloading", () => {
    const initial = normalizeLayoutHistory(null);
    const savedAt = new Date(2026, 11, 7, 9, 45, 20).getTime();
    const next = recordLayout(initial, moveModule(MODULE_ORDER, "cpu", "clock"), savedAt);
    const restored = normalizeLayoutHistory(JSON.parse(JSON.stringify({ ...next, index: 0 })));
    expect(restored.index).toBe(0);
    expect(restored.entries[0]?.order).toEqual(MODULE_ORDER);
    expect(restored.entries[1]?.order[0]).toBe("cpu");
    expect(restored.entries[1]?.savedAt).toBe(savedAt);
    expect(formatLayoutTimestamp(savedAt, "it")).toBe("07/12/26 09:45:20");
    expect(formatLayoutTimestamp(null, "it")).toBe("Predefinito");
  });

  it("discards the forward branch on a new move but does not duplicate unchanged positions", () => {
    let history = normalizeLayoutHistory(null);
    history = recordLayout(history, moveModule(MODULE_ORDER, "cpu", "clock"), 1000);
    history = recordLayout({ ...history, index: 0 }, moveModule(MODULE_ORDER, "network", "clock"), 2000);
    expect(history.entries).toHaveLength(2);
    expect(history.entries[1]?.order[0]).toBe("network");
    expect(history.entries[1]?.savedAt).toBe(2000);
    expect(recordLayout(history, history.entries[1]?.order ?? [], 3000)).toBe(history);
  });

  it("merges legacy CPU and GPU positions without losing other modules", () => {
    const order = normalizeOrder(["gpu", "clock", "cpu", "network"]);
    expect(order.slice(0, 3)).toEqual(["cpu", "clock", "network"]);
    expect(order.filter((id) => id === "cpu")).toHaveLength(1);
    expect(order).not.toContain("gpu");
  });

  it("migrates legacy array-only history and invalid stored module orders safely", () => {
    expect(normalizeOrder(["cpu", "cpu", "removed"])).toHaveLength(10);
    expect(normalizeOrder(["cpu", "cpu", "removed"])[0]).toBe("cpu");
    expect(normalizeLayoutHistory({ entries: [], index: 99 }).index).toBe(0);
    const legacy = normalizeLayoutHistory({ entries: [MODULE_ORDER, moveModule(MODULE_ORDER, "cpu", "clock")], index: 1 });
    expect(legacy.entries).toHaveLength(2);
    expect(legacy.entries[1]?.order[0]).toBe("cpu");
    expect(legacy.entries[1]?.savedAt).toBeNull();
  });
});