import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.16.zip.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.16.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.16.zip.asset.json";
import linux from "@/assets/linux-v1.0.16.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string): DesktopRelease => ({
  version: "1.0.16",
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "561171c7cdbac449fc2a1442e513b509904064e37e47a88192645e58ab698ccd");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "macos-arm64": release(macArm, "e577672fbfe625974bfb371ba174629be68bcd480910544cc6540b51811e8aa1"),
  "macos-x64": release(macIntel, "b53d744ec7167bfaad1bfea57a8b7d9f7e21cfb44f1c80adb338525e5a3d6140"),
  linux: release(linux, "cc6303fc2bfef84aafe9ecdb97e72f1856d8c49551238988313c39e50219b2cc"),
} as const;
