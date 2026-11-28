// Telemetry and displayed MB/s use binary bytes; Ethernet tiers use decimal bits.
const BITS_PER_KB = 1024 * 8;
const SCALES = [
  { maxKbPerSec: 5 * 1024, label: "5 MB/s" },
  { maxKbPerSec: 50 * 1024, label: "50 MB/s" },
  { maxKbPerSec: 1e9 / BITS_PER_KB, label: "1 Gb/s" },
  { maxKbPerSec: 2.5e9 / BITS_PER_KB, label: "2,5 Gb/s" },
  { maxKbPerSec: 500 * 1024, label: "500 MB/s" },
  { maxKbPerSec: 5e9 / BITS_PER_KB, label: "5 Gb/s" },
  { maxKbPerSec: 10e9 / BITS_PER_KB, label: "10 Gb/s" },
];

export function getNetworkScale(download: number[], upload: number[]): { maxKbPerSec: number; label: string } {
  const peak = Math.max(0, ...[...download, ...upload].filter(Number.isFinite));
  const tier = SCALES.find((scale) => scale.maxKbPerSec >= peak);
  if (tier) return tier;
  const gbps = Math.ceil(peak * BITS_PER_KB / 10e9) * 10;
  return {
    maxKbPerSec: gbps * 1_000_000_000 / BITS_PER_KB,
    label: `${gbps} Gb/s`,
  };
}