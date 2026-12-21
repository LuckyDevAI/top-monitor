export type PrivacyLevel = "ok" | "warn" | "crit" | "unknown";
export interface PrivacyCheck {
  id: "devices" | "camera" | "microphone" | "location" | "firewall" | "protection" | "encryption" | "identifiers";
  level: PrivacyLevel;
  /** No device names, serial numbers, addresses or app paths. */
  count?: number;
}
export interface PrivacyReport {
  source: "desktop" | "browser";
  scannedAt: number;
  checks: PrivacyCheck[];
}
export const PRIVACY_CHECK_IDS: PrivacyCheck["id"][] = ["devices", "camera", "microphone", "location", "firewall", "protection", "encryption", "identifiers"];
export function unavailablePrivacyReport(source: PrivacyReport["source"]): PrivacyReport {
  return { source, scannedAt: Date.now(), checks: PRIVACY_CHECK_IDS.map((id) => ({ id, level: "unknown" })) };
}
/** Unknown or missing checks never produce a green reassurance. */
export function privacySummary(report: PrivacyReport | null): "ok" | "warn" | "crit" {
  if (report?.checks.some((check) => check.level === "crit")) return "crit";
  if (!report || report.source !== "desktop" || PRIVACY_CHECK_IDS.some((id) => !report.checks.some((check) => check.id === id && check.level === "ok"))) return "warn";
  return "ok";
}
export const privacyLabels = {
  it: { ok: "Tutto OK", warn: "Attenzione", crit: "Controlla subito", unknown: "Non verificabile", devices: "Dispositivi audio/video e USB", camera: "Permessi fotocamera", microphone: "Permessi microfono", location: "Permessi posizione", firewall: "Firewall", protection: "Protezione del sistema", encryption: "Cifratura disco di sistema", identifiers: "Identificativi hardware" },
  en: { ok: "All OK", warn: "Attention", crit: "Check now", unknown: "Unavailable", devices: "Audio/video and USB devices", camera: "Camera permissions", microphone: "Microphone permissions", location: "Location permissions", firewall: "Firewall", protection: "System protection", encryption: "System disk encryption", identifiers: "Hardware identifiers" },
};