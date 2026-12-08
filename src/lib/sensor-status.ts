import type { TelemetrySnapshot } from "./top-monitor-types";

export type StatusLevel = "ok" | "warn" | "crit";

/** Refresh interval of the summary tile: one reading per minute. */
export const STATUS_SAMPLE_MS = 60_000;

const rank: Record<StatusLevel, number> = { ok: 0, warn: 1, crit: 2 };
const worst = (levels: StatusLevel[]): StatusLevel =>
  levels.reduce<StatusLevel>((a, b) => (rank[b] > rank[a] ? b : a), "ok");

/** Disks: green up to 80%, yellow 80–90%, red above 90%; a SMART warning is red. */
export function diskStatus(t: Pick<TelemetrySnapshot, "disks" | "smart">): StatusLevel {
  const usage = t.disks.map((d): StatusLevel => (d.usedPercent > 90 ? "crit" : d.usedPercent >= 80 ? "warn" : "ok"));
  const smart = t.smart.map((s): StatusLevel => (s.health === "WARN" ? "crit" : "ok"));
  return worst([...usage, ...smart]);
}

/** I/O: green below 300 MB/s, yellow 300–900 MB/s, red above 900 MB/s. */
export function ioStatus(totalMbPerSec: number): StatusLevel {
  if (totalMbPerSec > 900) return "crit";
  if (totalMbPerSec >= 300) return "warn";
  return "ok";
}

/** Temperature: green below 75 °C, yellow 75–88 °C, red above 88 °C (hottest of CPU, GPU and drives). */
export function tempStatus(temps: Array<number | null>): StatusLevel {
  const max = Math.max(-Infinity, ...temps.filter((v): v is number => v !== null));
  if (max > 88) return "crit";
  if (max >= 75) return "warn";
  return "ok";
}
