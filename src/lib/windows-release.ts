import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.14.zip.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.14.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.14.zip.asset.json";
import linux from "@/assets/linux-v1.0.14.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string): DesktopRelease => ({
  version: "1.0.14",
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "0db3916f7235d5f9ec991118e997f0fe5996ad5e23fa5f788b3dd26312396766");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "macos-arm64": release(macArm, "47060924e307a8926c4bed1878a25f411dfa1056ba1c30e972f032488c97deac"),
  "macos-x64": release(macIntel, "202971b60bd82c1245f0e080724b731cc5a7be01025f6f71230954b6b04e0959"),
  linux: release(linux, "1eae6ed41994265d18c58115ef7c908bf58b36063e7b2189a80d40e5c1221646"),
} as const;
