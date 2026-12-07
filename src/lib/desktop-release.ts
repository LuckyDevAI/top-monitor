export const MONITOR_WEB_URL = "https://monitor.apprentice.technology";
export const WINDOWS_DOWNLOAD_PATH = "/api/public/download/windows";
export const WINDOWS_DOWNLOAD_URL = `${MONITOR_WEB_URL}${WINDOWS_DOWNLOAD_PATH}`;

export interface DesktopRelease {
  version: string;
  assetUrl: string;
  filename: string;
  sha256: string;
  sizeBytes: number;
}

/** Only a project-scoped asset path can be a release destination. */
export function windowsDownloadResponse(release: DesktopRelease | null): Response {
  const headers = { "Cache-Control": "no-store, max-age=0" };
  if (!release) {
    return new Response("Il pacchetto Windows non è ancora disponibile.", { status: 503, headers });
  }
  if (!release.assetUrl.startsWith("/__l5e/assets-v1/") || release.assetUrl.includes("\\") || release.assetUrl.includes("\r") || release.assetUrl.includes("\n")) {
    return new Response("Pacchetto non disponibile.", { status: 503, headers });
  }
  return new Response(null, { status: 302, headers: { ...headers, Location: release.assetUrl } });
}
export const VERSION_CHECK_URL = `${MONITOR_WEB_URL}/api/public/version`;

/** True when `latest` is a strictly higher dotted version than `current`. */
export function isNewerVersion(latest: string, current: string): boolean {
  const a = latest.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const b = current.split(".").map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return false;
}
