// Telemetry uses binary KB/s; network link speeds use decimal bits/s.
const BITS_PER_KB = 1024 * 8;
const SCALE_GBPS = [0.01, 0.025, 0.1, 0.25, 1, 2.5, 10];

export function getNetworkScale(download: number[], upload: number[]): { maxKbPerSec: number; label: string } {
  const peak = Math.max(0, ...[...download, ...upload].filter(Number.isFinite));
  const peakGbps = peak * BITS_PER_KB / 1_000_000_000;
  const gbps = SCALE_GBPS.find((scale) => scale >= peakGbps)
    ?? Math.ceil(peakGbps / 10) * 10;
  return {
    maxKbPerSec: gbps * 1_000_000_000 / BITS_PER_KB,
    label: gbps < 1 ? `${gbps * 1000} Mb/s` : `${String(gbps).replace(".", ",")} Gb/s`,
  };
}