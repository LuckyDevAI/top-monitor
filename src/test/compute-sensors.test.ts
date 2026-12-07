import { describe, expect, it } from "vitest";
import { formatSensorClock } from "@/lib/compute-sensors";

describe("measured compute clocks", () => {
  it("shows the measured CPU frequency requested by the user", () => {
    expect(formatSensorClock(3.5)).toBe("3.5 GHz");
  });
  it("retains GPU clock precision", () => {
    expect(formatSensorClock(2.475)).toBe("2.475 GHz");
  });
  it("never substitutes an invented frequency for unavailable sensors", () => {
    for (const value of [null, undefined, 0, -1, NaN, Infinity]) expect(formatSensorClock(value)).toBe("— GHz");
  });
});
