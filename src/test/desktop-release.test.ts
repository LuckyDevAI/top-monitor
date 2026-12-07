import { describe, expect, it } from "vitest";
import { windowsDownloadResponse, type DesktopRelease } from "@/lib/desktop-release";

const release: DesktopRelease = { version: "1.0.3", assetUrl: "/__l5e/assets-v1/test/TOP-MONITOR.zip", filename: "TOP-MONITOR.zip", sizeBytes: 100, sha256: "test" };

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