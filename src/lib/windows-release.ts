import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.26.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.26.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.26.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.26.zip.asset.json";
import linux from "@/assets/linux-v1.0.26.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.26"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "42cdb369d7530ea6e83ceef34bf4392d4ad39143f525cc9a9351f34fd9fc721f", "1.0.26");
export const WINDOWS_SETUP_RELEASE = release(setup, "2078bb4340e0ee618833adf68ece8f1912d4f9714f6b6ed5445135ae189dc0f3", "1.0.26");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "75f2e8da57cfc7ed3414705fa32b1ed7569a9d76a13c66505336dec0b7a17cfa"),
  "macos-x64": release(macIntel, "5ecff0f5dfcdef4dc5c7b5ed6199ca94afefd6917e6322c28212bfcc90466a63"),
  linux: release(linux, "b1eccf88bfedcee4874d18cc10b8cc7351cdd04ee5fbefeb08678faf27aafdd9"),
} as const;
