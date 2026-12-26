import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.23.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.23.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.23.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.23.zip.asset.json";
import linux from "@/assets/linux-v1.0.23.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.23"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "e3eebb4545f457d80f61be25d7514b3cbc5ffbc7981ec40f94395df266f7d11f", "1.0.23");
export const WINDOWS_SETUP_RELEASE = release(setup, "dcaf3fbdd3e454bde842396bcf35072224ba0cf8ba52ba100f01ccb3918a064f", "1.0.23");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "8a3b5108af35a807a6d022fbfae9a076c59aade6725830c2cd27819665a3b1ea"),
  "macos-x64": release(macIntel, "a3969261d46bc6a6a8ba16ae404445d0fc70792c4d2de4aab394c6a517a1432f"),
  linux: release(linux, "e0df6306b8bea7e1f4168a4710bd81f77bbabf10b97febb2b8f004fbd106186c"),
} as const;
