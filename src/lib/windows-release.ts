import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.27.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.27.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.27.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.27.zip.asset.json";
import linux from "@/assets/linux-v1.0.27.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.27"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "cd59e9c10d80c8210f84b30e191d6426eb65a06b50af2aafb4608baf2c5b0590", "1.0.27");
export const WINDOWS_SETUP_RELEASE = release(setup, "2aa6b84cbc0eeed57cb7235a8575b73930ce508cabf587ca36ff48f8d88b9c9a", "1.0.27");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "fbad4e90f60cbd2fd5b36e47a14a2980b29aa7ef044ca7775bb98abbeecc258b"),
  "macos-x64": release(macIntel, "64138b2b052be5e2b543161dc2279b006c872935933f6a2dd118f434342d3fac"),
  linux: release(linux, "0d83b1cdb9b7d27a3c2e28feed6e21dbd1b4c4f1b5b32c0a4748e60079200c98"),
} as const;
