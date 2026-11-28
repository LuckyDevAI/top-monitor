import { describe, expect, it } from "vitest";
import { getNetworkScale } from "@/lib/network-scale";

const kbps = (gbps: number) => gbps * 1_000_000_000 / 8192;

describe("automatic network graph scale", () => {
  it("uses 1 Gb/s when recent readings fit within 1 Gb/s", () => {
    expect(getNetworkScale([kbps(0.8)], [kbps(0.4)])).toEqual({ maxKbPerSec: kbps(1), label: "1 Gb/s" });
  });
  it("uses 2.5 Gb/s above 1 Gb/s, including upload readings", () => {
    expect(getNetworkScale([kbps(1)], [kbps(2.5)])).toEqual({ maxKbPerSec: kbps(2.5), label: "2,5 Gb/s" });
  });
  it("uses 10 Gb/s above 2.5 Gb/s", () => {
    expect(getNetworkScale([kbps(2.51), kbps(10)], [])).toEqual({ maxKbPerSec: kbps(10), label: "10 Gb/s" });
  });
  it("shrinks when the recent high readings leave the window and keeps low traffic visible", () => {
    expect(getNetworkScale([kbps(8), kbps(0.8)], []).label).toBe("10 Gb/s");
    expect(getNetworkScale([kbps(0.8)], []).label).toBe("1 Gb/s");
    expect(getNetworkScale([1720], [371]).label).toBe("25 Mb/s");
    expect(getNetworkScale([], []).maxKbPerSec).toBeGreaterThan(0);
  });
});