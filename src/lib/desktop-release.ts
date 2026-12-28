// The immutable production host bypasses primary-domain redirects.
export const MONITOR_WEB_URL = "https://project--e03cf778-f7dd-4016-9c71-7019b40f6101.lovable.app";
export const DESKTOP_UPDATE_URL = "https://apprentice.technology/download/topmonitor";
export const DESKTOP_DOWNLOAD_URL = "https://github.com/LuckyDevAI/top-monitor/releases/latest";
export const WINDOWS_DOWNLOAD_PATH = "/api/public/download/windows";
export const WINDOWS_DOWNLOAD_URL = `${MONITOR_WEB_URL}${WINDOWS_DOWNLOAD_PATH}`;
export const WINDOWS_SETUP_URL = `${MONITOR_WEB_URL}/api/public/download/windows-setup`;

export interface DesktopRelease {
  version: string;
  assetUrl: string;
  filename: string;
  sha256: string;
  sizeBytes: number;
}

/** Only a project-scoped asset path can be a release destination. */
export function desktopDownloadResponse(release: DesktopRelease | null, platform = "desktop"): Response {
  const headers = { "Cache-Control": "no-store, max-age=0" };
  if (!release) {
    return new Response(`Il pacchetto ${platform} non è ancora disponibile.`, { status: 503, headers });
  }
  if (!release.assetUrl.startsWith("/__l5e/assets-v1/") || release.assetUrl.includes("\\") || release.assetUrl.includes("\r") || release.assetUrl.includes("\n")) {
    return new Response("Pacchetto non disponibile.", { status: 503, headers });
  }
  return new Response(null, { status: 302, headers: { ...headers, Location: release.assetUrl } });
}

export function windowsDownloadResponse(release: DesktopRelease | null): Response {
  return desktopDownloadResponse(release, "Windows");
}
export const VERSION_CHECK_URL = `${MONITOR_WEB_URL}/api/public/version`;

/** Windows updates download the installer directly; other platforms use the release page. */
export function desktopUpdateUrl(platform?: string): string {
  return platform === "win32" ? WINDOWS_SETUP_URL : DESKTOP_UPDATE_URL;
}

/** An unavailable or malformed release must not be reported as up to date. */
export async function checkDesktopUpdate(current: string, fetcher: typeof fetch = fetch) {
  const response = await fetcher(VERSION_CHECK_URL, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Release check unavailable");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !("windows" in data) || typeof data.windows !== "string" || !/^\d+\.\d+\.\d+$/.test(data.windows)) {
    throw new Error("Invalid release metadata");
  }
  return { latest: data.windows, available: isNewerVersion(data.windows, current) };
}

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
