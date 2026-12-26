import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.21.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.21.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.21.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.21.zip.asset.json";
import linux from "@/assets/linux-v1.0.21.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.21"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "9b37cad0fbc574335dfe85c340bb693c2be5d71c0a140be3646924338f4e8a5e", "1.0.21");
export const WINDOWS_SETUP_RELEASE = release(setup, "0bf91b3859f2c3121a557ac9bf2802013684cde4cd22bb573aa74e1290d8bf8f", "1.0.21");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "c5841fb3ec7cc25d85f1f20c614e2b246bfe2b637dfd6da9379d5402c2878a14"),
  "macos-x64": release(macIntel, "617df0f97b436187913290a6c6595b2aa8ba6b36bfd43fdee6b44b110e9bb487"),
  linux: release(linux, "388c9e187af8c286dad64eca822cb81a55110838d6903d6c3b65a118ba6dfa75"),
} as const;
