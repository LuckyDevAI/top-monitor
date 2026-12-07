/** Missing or invalid clock readings must never look like measured GHz. */
export function formatSensorClock(ghz: number | null | undefined): string {
  if (typeof ghz !== "number" || !Number.isFinite(ghz) || ghz <= 0) return "— GHz";
  return `${Number(ghz.toFixed(3))} GHz`;
}
