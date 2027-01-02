// Telemetry uses KiB/s; the LAN graph displays decimal bits per second.
const BITS_PER_KB = 1024 * 8;
const SCALES = [
  { maxKbPerSec: 10e6 / BITS_PER_KB, label: "10 Mb/s" },
  { maxKbPerSec: 50e6 / BITS_PER_KB, label: "50 Mb/s" },
  { maxKbPerSec: 100e6 / BITS_PER_KB, label: "100 Mb/s" },
  { maxKbPerSec: 1e9 / BITS_PER_KB, label: "1 Gb/s" },
  { maxKbPerSec: 2.5e9 / BITS_PER_KB, label: "2,5 Gb/s" },
  { maxKbPerSec: 10e9 / BITS_PER_KB, label: "10 Gb/s" },
];

export function formatNetworkBitRate(kbPerSec: number, lang: "it" | "en" = "it", compact = false): string {
  const bits = Number.isFinite(kbPerSec) ? Math.max(0, kbPerSec) * BITS_PER_KB : 0;
  const gigabit = bits >= 1e9;
  const value = bits / (gigabit ? 1e9 : 1e6);
  // Compact readouts always carry one decimal, e.g. "2.1 Mb" or "1.5 Gb".
  const number = value.toLocaleString(lang, compact
    ? { minimumFractionDigits: 1, maximumFractionDigits: 1 }
    : { maximumFractionDigits: 1 });
  return `${number} ${gigabit ? "Gb" : "Mb"}${compact ? "" : "/s"}`;
}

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

// Full-duplex directions share a scale, but must not be added together.
export function getNetworkWavePercent(download: number, upload: number, maxKbPerSec: number): number {
  if (!Number.isFinite(maxKbPerSec) || maxKbPerSec <= 0) return 0;
  const safe = (value: number) => Number.isFinite(value) ? Math.max(0, value) : 0;
  return Math.min(100, Math.max(safe(download), safe(upload)) / maxKbPerSec * 100);
}