import { describe, expect, it } from "vitest";
import { MODULE_ORDER } from "@/lib/i18n";
import { moveModule, normalizeLayoutHistory, normalizeOrder, recordLayout } from "@/lib/module-layout";

describe("module layout history", () => {
  it("moves any module while retaining all modules exactly once", () => {
    const next = moveModule(MODULE_ORDER, "cpu", "clock");
    expect(next[0]).toBe("cpu");
    expect(next[1]).toBe("clock");
    expect(new Set(next).size).toBe(11);
  });

  it("remembers precisely the last 10 positions including the current one", () => {
    let history = normalizeLayoutHistory(null);
    let order = [...MODULE_ORDER];
    const recorded = [order];
    for (let i = 0; i < 14; i += 1) {
      const first = order[0];
      const last = order[order.length - 1];
      if (!first || !last) throw new Error("Missing modules");
      order = moveModule(order, first, last);
      recorded.push(order);
      history = recordLayout(history, order);
    }
    expect(history.entries).toHaveLength(10);
    expect(history.entries).toEqual(recorded.slice(-10));
    expect(history.index).toBe(9);
  });

  it("restores the selected position after saving and reloading", () => {
    const initial = normalizeLayoutHistory(null);
    const next = recordLayout(initial, moveModule(MODULE_ORDER, "cpu", "clock"));
    const restored = normalizeLayoutHistory(JSON.parse(JSON.stringify({ ...next, index: 0 })));
    expect(restored.index).toBe(0);
    expect(restored.entries[0]).toEqual(MODULE_ORDER);
    expect(restored.entries[1]?.[0]).toBe("cpu");
  });

  it("discards the forward branch on a new move but does not duplicate unchanged positions", () => {
    let history = normalizeLayoutHistory(null);
    history = recordLayout(history, moveModule(MODULE_ORDER, "cpu", "clock"));
    history = recordLayout({ ...history, index: 0 }, moveModule(MODULE_ORDER, "gpu", "clock"));
    expect(history.entries).toHaveLength(2);
    expect(history.entries[1]?.[0]).toBe("gpu");
    expect(recordLayout(history, history.entries[1] ?? [])).toBe(history);
  });

  it("migrates incomplete or invalid stored module orders safely", () => {
    expect(normalizeOrder(["cpu", "cpu", "removed"])).toHaveLength(11);
    expect(normalizeOrder(["cpu", "cpu", "removed"])[0]).toBe("cpu");
    expect(normalizeLayoutHistory({ entries: [], index: 99 }).index).toBe(0);
  });
});