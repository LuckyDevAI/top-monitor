import { describe, expect, it } from "vitest";
import { checkDesktopUpdate, DESKTOP_DOWNLOAD_URL, DESKTOP_UPDATE_URL, desktopUpdateUrl, isNewerVersion, WINDOWS_DOWNLOAD_URL, WINDOWS_SETUP_URL, windowsDownloadResponse, type DesktopRelease } from "@/lib/desktop-release";

const release: DesktopRelease = { version: "1.0.3", assetUrl: "/__l5e/assets-v1/test/TOP-MONITOR.zip", filename: "TOP-MONITOR.zip", sizeBytes: 100, sha256: "test" };

describe("desktop update check", () => {
  it("uses GitHub latest for initial downloads and keeps update destinations independent of the retired domain", () => {
    expect(DESKTOP_DOWNLOAD_URL).toBe("https://github.com/LuckyDevAI/top-monitor/releases/latest");
    expect(DESKTOP_UPDATE_URL).toBe("https://apprentice.technology/download/topmonitor");
    expect(WINDOWS_DOWNLOAD_URL).toBe("https://project--e03cf778-f7dd-4016-9c71-7019b40f6101.lovable.app/api/public/download/windows");
    expect(WINDOWS_SETUP_URL).toBe("https://project--e03cf778-f7dd-4016-9c71-7019b40f6101.lovable.app/api/public/download/windows-setup");
  });
  it("uses the Windows Setup for update downloads and keeps other platforms on Apprentice", () => {
    expect(desktopUpdateUrl("win32")).toBe(WINDOWS_SETUP_URL);
    expect(desktopUpdateUrl("darwin")).toBe(DESKTOP_UPDATE_URL);
    expect(desktopUpdateUrl("linux")).toBe(DESKTOP_UPDATE_URL);
    expect(desktopUpdateUrl()).toBe(DESKTOP_UPDATE_URL);
  });
  it("offers only versions newer than the installed app", () => {
    expect(isNewerVersion("1.0.6", "1.0.5")).toBe(true);
    expect(isNewerVersion("1.0.5", "1.0.5")).toBe(false);
    expect(isNewerVersion("1.0.4", "1.0.5")).toBe(false);
    expect(isNewerVersion("1.0.10", "1.0.9")).toBe(true);
  });
  it("checks the public version without caching", async () => {
    const fetcher: typeof fetch = async (url, options) => {
      expect(String(url)).toBe("https://project--e03cf778-f7dd-4016-9c71-7019b40f6101.lovable.app/api/public/version");
      expect(options?.cache).toBe("no-store");
      return Response.json({ windows: "1.0.6" });
    };
    expect(await checkDesktopUpdate("1.0.5", fetcher)).toEqual({ latest: "1.0.6", available: true });
  });
  it("never claims up-to-date when metadata is absent or the request fails", async () => {
    for (const response of [Response.json({}), Response.json({ windows: "broken" }), new Response(null, { status: 503 })]) {
      await expect(checkDesktopUpdate("1.0.5", async () => response)).rejects.toThrow();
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
