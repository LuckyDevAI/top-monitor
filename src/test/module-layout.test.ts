import { describe, expect, it } from "vitest";
import { MODULE_ORDER } from "@/lib/i18n";
import {
  formatLayoutTimestamp,
  moveModule,
  normalizeLayoutHistory,
  normalizeOrder,
  recordLayout,
  resetLayout,
} from "@/lib/module-layout";

describe("module layout history", () => {
  it("moves any module while retaining all modules exactly once", () => {
    const next = moveModule(MODULE_ORDER, "cpu", "analogClock");
    expect(next[0]).toBe("cpu");
    expect(next[1]).toBe("analogClock");
    expect(new Set(next).size).toBe(16);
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
    const next = recordLayout(initial, moveModule(MODULE_ORDER, "cpu", "analogClock"), savedAt);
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
    history = recordLayout(history, moveModule(MODULE_ORDER, "cpu", "analogClock"), 1000);
    history = recordLayout({ ...history, index: 0 }, moveModule(MODULE_ORDER, "network", "analogClock"), 2000);
    expect(history.entries).toHaveLength(2);
    expect(history.entries[1]?.order[0]).toBe("network");
    expect(history.entries[1]?.savedAt).toBe(2000);
    expect(recordLayout(history, history.entries[1]?.order ?? [], 3000)).toBe(history);
  });

  it("preserves separate CPU and GPU positions and inserts missing RAM", () => {
    const order = normalizeOrder(["gpu", "clock", "cpu", "network"]);
    expect(order.slice(0, 5)).toEqual(["gpu", "ram", "clock", "cpu", "network"]);
    expect(order.filter((id) => id === "cpu")).toHaveLength(1);
    expect(order.filter((id) => id === "gpu")).toHaveLength(1);
    expect(order.filter((id) => id === "ram")).toHaveLength(1);
  });

  it("expands an old combined tile into three adjacent independent modules", () => {
    expect(normalizeOrder(["clock", "cpu", "network"]).slice(0, 5)).toEqual(["clock", "cpu", "gpu", "ram", "network"]);
    const history = normalizeLayoutHistory({ entries: [{ order: ["cpu", "network"], savedAt: 1000 }], index: 0 });
    expect(history.entries[0]?.order.slice(0, 4)).toEqual(["cpu", "gpu", "ram", "network"]);
    expect(history.entries[0]?.savedAt).toBe(1000);
  });

  it("restores the initial module order and keeps the previous layout reachable", () => {
    let history = normalizeLayoutHistory(null);
    history = recordLayout(history, moveModule(MODULE_ORDER, "cpu", "analogClock"), 1000);
    const reset = resetLayout(history, 2000);
    expect(reset.entries.at(-1)?.order).toEqual(MODULE_ORDER);
    expect(reset.entries.at(-1)?.savedAt).toBe(2000);
    expect(reset.index).toBe(reset.entries.length - 1);
    expect(reset.entries[1]?.order[0]).toBe("cpu");
    expect(resetLayout(reset, 3000)).toBe(reset);
  });

  it("migrates legacy array-only history and invalid stored module orders safely", () => {
    expect(normalizeOrder(["cpu", "cpu", "removed"])).toHaveLength(16);
    expect(normalizeOrder(["cpu", "cpu", "removed"])[0]).toBe("cpu");
    expect(normalizeLayoutHistory({ entries: [], index: 99 }).index).toBe(0);
    const legacy = normalizeLayoutHistory({ entries: [MODULE_ORDER, moveModule(MODULE_ORDER, "cpu", "analogClock")], index: 1 });
    expect(legacy.entries).toHaveLength(2);
    expect(legacy.entries[1]?.order[0]).toBe("cpu");
    expect(legacy.entries[1]?.savedAt).toBeNull();
  });
});