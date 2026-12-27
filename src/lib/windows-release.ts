import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.28.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.28.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.28.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.28.zip.asset.json";
import linux from "@/assets/linux-v1.0.28.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.28"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "46cacc4ebdc46e29c56f95fbd33fd97613f8b1845b93ec2346584f52779d4c07", "1.0.28");
export const WINDOWS_SETUP_RELEASE = release(setup, "77aceaa9b982b68c99d40846c02b0e4f11d45ba612e69ba3fb5fea2c408b7b24", "1.0.28");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "fe150f39b9971345092611ff2cd56cd3ec96332245232ef6cf199d54451b8383"),
  "macos-x64": release(macIntel, "ce0bcb358683218b3714d93572179f094b12d367f59ade93a025782d8f923ff4"),
  linux: release(linux, "3e1daf588db61b0d17f223d5cddecc5a8f9a7220cd272e949864f7ac24737480"),
} as const;
