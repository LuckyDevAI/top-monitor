import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.22.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.22.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.22.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.22.zip.asset.json";
import linux from "@/assets/linux-v1.0.22.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.22"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "43a39d42f52a9b64fecef96fced7bda3b2fbee40ab9899f366698baae6c81bf0", "1.0.22");
export const WINDOWS_SETUP_RELEASE = release(setup, "9532d55cc019b0cf33c6497ef3a0d038254610fa7d91dd42396da7c68d027469", "1.0.22");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "dc678c60e2a9811d004a8d5c3c5562588cd627f6f3959c4d8f9e152831714b4f"),
  "macos-x64": release(macIntel, "820ec72f1ad3ab99717d31667300a1756128da19d5a6c3ad1635f47c93baefff"),
  linux: release(linux, "c8c6104ab35e0687a74be4d98b0434ac2494be27bd32b9740219c143b42100ba"),
} as const;
