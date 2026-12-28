import { describe, expect, it } from "vitest";
import { checkDesktopUpdate, DESKTOP_DOWNLOAD_URL, desktopUpdateUrl, GITHUB_LATEST_RELEASE_API, isNewerVersion, WINDOWS_DOWNLOAD_URL, WINDOWS_SETUP_URL, windowsDownloadResponse, type DesktopRelease } from "@/lib/desktop-release";

const release: DesktopRelease = { version: "1.0.3", assetUrl: "/__l5e/assets-v1/test/TOP-MONITOR.zip", filename: "TOP-MONITOR.zip", sizeBytes: 100, sha256: "test" };

describe("desktop update check", () => {
  it("uses GitHub latest for initial downloads", () => {
    expect(DESKTOP_DOWNLOAD_URL).toBe("https://github.com/LuckyDevAI/top-monitor/releases/latest");
    expect(WINDOWS_DOWNLOAD_URL).toBe("https://project--e03cf778-f7dd-4016-9c71-7019b40f6101.lovable.app/api/public/download/windows");
    expect(WINDOWS_SETUP_URL).toBe("https://project--e03cf778-f7dd-4016-9c71-7019b40f6101.lovable.app/api/public/download/windows-setup");
  });
  it("opens the GitHub latest release for update downloads on every platform", () => {
    expect(desktopUpdateUrl()).toBe("https://github.com/LuckyDevAI/top-monitor/releases/latest");
  });
  it("offers only versions newer than the installed app", () => {
    expect(isNewerVersion("1.0.6", "1.0.5")).toBe(true);
    expect(isNewerVersion("1.0.5", "1.0.5")).toBe(false);
    expect(isNewerVersion("1.0.4", "1.0.5")).toBe(false);
    expect(isNewerVersion("1.0.10", "1.0.9")).toBe(true);
  });
  it("reads the latest version from the GitHub release tag without caching", async () => {
    const fetcher: typeof fetch = async (url, options) => {
      expect(String(url)).toBe("https://api.github.com/repos/LuckyDevAI/top-monitor/releases/latest");
      expect(GITHUB_LATEST_RELEASE_API).toBe(String(url));
      expect(options?.cache).toBe("no-store");
      return Response.json({ tag_name: "v1.0.6" });
    };
    expect(await checkDesktopUpdate("1.0.5", fetcher)).toEqual({ latest: "1.0.6", available: true });
    expect(await checkDesktopUpdate("1.0.6", fetcher)).toEqual({ latest: "1.0.6", available: false });
  });
  it("falls back to the hosted version when GitHub is unreachable or malformed", async () => {
    for (const github of [new Response(null, { status: 403 }), Response.json({ tag_name: "nightly" })]) {
      const fetcher: typeof fetch = async (url) => (String(url).startsWith("https://api.github.com/") ? github.clone() : Response.json({ windows: "1.0.7" }));
      expect(await checkDesktopUpdate("1.0.5", fetcher)).toEqual({ latest: "1.0.7", available: true });
    }
  });
  it("never claims up-to-date when both sources are absent or fail", async () => {
    for (const response of [Response.json({}), Response.json({ windows: "broken" }), new Response(null, { status: 503 })]) {
      await expect(checkDesktopUpdate("1.0.5", async () => response.clone())).rejects.toThrow();
    }
  });
});

describe("permanent Windows download", () => {
  it("redirects to the current release without caching an old destination", () => {
    const old = windowsDownloadResponse(release);
    const next = windowsDownloadResponse({ ...release, version: "1.0.4", assetUrl: "/__l5e/assets-v1/new/TOP-MONITOR.zip" });
    expect(old.status).toBe(302);
    expect(old.headers.get("Location")).toBe(release.assetUrl);
    expect(next.headers.get("Location")).toBe("/__l5e/assets-v1/new/TOP-MONITOR.zip");
    expect(next.headers.get("Cache-Control")).toContain("no-store");
  });
  it("does not offer an unavailable package", () => {
    expect(windowsDownloadResponse(null).status).toBe(503);
  });
  it("does not redirect visitors to external or protocol-relative URLs", () => {
    for (const assetUrl of ["https://example.com/file.zip", "//example.com/file.zip", "/download.zip", "/__l5e/assets-v1/\\evil", "/__l5e/assets-v1/test\r\nLocation: other"]) {
      expect(windowsDownloadResponse({ ...release, assetUrl }).status).toBe(503);
    }
  });
});
