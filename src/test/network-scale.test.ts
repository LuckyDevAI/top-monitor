import { describe, expect, it } from "vitest";
import { formatNetworkBitRate, getNetworkScale, getNetworkWavePercent } from "@/lib/network-scale";

const kbps = (gbps: number) => gbps * 1_000_000_000 / 8192;

describe("network liquid wave", () => {
  it("shows 15% for 150 Mb/s on a 1 Gb/s scale", () => {
    expect(getNetworkWavePercent(kbps(0.15), kbps(0.0048), kbps(1))).toBeCloseTo(15);
  });
  it("shows 90% for 900 Mb/s on a 1 Gb/s scale", () => {
    expect(getNetworkWavePercent(kbps(0.9), 0, kbps(1))).toBeCloseTo(90);
  });
  it("uses the busiest direction without adding full-duplex traffic", () => {
    expect(getNetworkWavePercent(kbps(0.4), kbps(0.8), kbps(1))).toBeCloseTo(80);
  });
  it("keeps invalid, idle and overflowing readings within 0–100%", () => {
    expect(getNetworkWavePercent(0, 0, kbps(1))).toBe(0);
    expect(getNetworkWavePercent(NaN, -5, kbps(1))).toBe(0);
    expect(getNetworkWavePercent(kbps(2), Infinity, kbps(1))).toBe(100);
    expect(getNetworkWavePercent(10, 20, 0)).toBe(0);
  });
});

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
    expect(getNetworkScale([1720], [371]).label).toBe("50 Mb/s");
    expect(getNetworkScale([], []).maxKbPerSec).toBeGreaterThan(0);
  });
  it("uses the minimum 10 Mb/s tier, including idle", () => {
    expect(getNetworkScale([0, 10, kbps(0.01)], []).maxKbPerSec).toBe(kbps(0.01));
    expect(getNetworkScale([], []).label).toBe("10 Mb/s");
  });
  it("uses 50 Mb/s above 10 Mb/s", () => {
    expect(getNetworkScale([kbps(0.0101), kbps(0.05)], []).maxKbPerSec).toBe(kbps(0.05));
  });
  it("uses 100 Mb/s above 50 Mb/s, including upload", () => {
    expect(getNetworkScale([], [kbps(0.0501), kbps(0.1)])).toEqual({ maxKbPerSec: kbps(0.1), label: "100 Mb/s" });
  });
  it("uses 1 Gb/s above 100 Mb/s", () => {
    expect(getNetworkScale([kbps(0.1001)], []).label).toBe("1 Gb/s");
  });
  it("ignores invalid values and expands beyond 10 Gb/s without clipping", () => {
    expect(getNetworkScale([NaN, Infinity, -1], []).maxKbPerSec).toBe(kbps(0.01));
    expect(getNetworkScale([kbps(11)], []).maxKbPerSec).toBe(kbps(20));
  });
  it("converts byte counters into decimal bit-rate readouts", () => {
    expect(formatNetworkBitRate(kbps(0.05))).toBe("50 Mb/s");
    expect(formatNetworkBitRate(kbps(2.5))).toBe("2,5 Gb/s");
    expect(formatNetworkBitRate(kbps(2.5), "en")).toBe("2.5 Gb/s");
    expect(formatNetworkBitRate(NaN)).toBe("0 Mb/s");
  });
  it("formats compact readings with exactly one decimal and no per-second suffix", () => {
    expect(formatNetworkBitRate(300, "it", true)).toBe("2,5 Mb");
    expect(formatNetworkBitRate(150, "it", true)).toBe("1,2 Mb");
    expect(formatNetworkBitRate(kbps(2.5), "en", true)).toBe("2.5 Gb");
    expect(formatNetworkBitRate(NaN, "it", true)).toBe("0,0 Mb");
    expect(formatNetworkBitRate(0, "en", true)).toBe("0.0 Mb");
  });
});