import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.24.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.24.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.24.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.24.zip.asset.json";
import linux from "@/assets/linux-v1.0.24.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.24"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "9d9922c3b5e3e19cf0cb087505dd9c427f4ff8a9a79c626f1bbd637761164029", "1.0.24");
export const WINDOWS_SETUP_RELEASE = release(setup, "d5f866fcfd4676f85fec83a0816e714835bc2ced129c5843de45c1a2c6a0e6ff", "1.0.24");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "c85db966f9af54e89159834d21241f86d1bd73797d33c5914236252aa513a51f"),
  "macos-x64": release(macIntel, "46021133cb712f7585ce9d56b6e45d39f43170035552a0f4746fb3898cdd8579"),
  linux: release(linux, "a34553321ddaa6b4b016f74da63b5681c7156f85848fdf62c5b07306fe4daab7"),
} as const;
