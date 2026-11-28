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
    expect(getNetworkScale([1720], [371]).label).toBe("5 MB/s");
    expect(getNetworkScale([], []).maxKbPerSec).toBeGreaterThan(0);
  });
  it("uses the minimum 5 MB/s tier, including idle", () => {
    expect(getNetworkScale([0, 10, 5 * 1024], []).maxKbPerSec).toBe(5120);
    expect(getNetworkScale([], []).label).toBe("5 MB/s");
  });
  it("uses 50 MB/s above 5 MB/s", () => {
    expect(getNetworkScale([5121, 50 * 1024], []).maxKbPerSec).toBe(51200);
  });
  it("uses 500 MB/s for readings above 2.5 Gb/s", () => {
    expect(getNetworkScale([], [450 * 1024, 500 * 1024])).toEqual({ maxKbPerSec: 512000, label: "500 MB/s" });
  });
  it("uses 5 Gb/s above 500 MB/s", () => {
    expect(getNetworkScale([512001], []).label).toBe("5 Gb/s");
  });
  it("ignores invalid values and expands beyond 10 Gb/s without clipping", () => {
    expect(getNetworkScale([NaN, Infinity, -1], []).maxKbPerSec).toBe(5120);
    expect(getNetworkScale([kbps(11)], []).maxKbPerSec).toBe(kbps(20));
  });
});