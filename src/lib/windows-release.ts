import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.18.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.18.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.18.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.18.zip.asset.json";
import linux from "@/assets/linux-v1.0.18.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string): DesktopRelease => ({
  version: "1.0.18",
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "c40b5bae3dcafb24508811f3207f457872a3aa8e376df5f3cc7614ca9ecc0a5b");
export const WINDOWS_SETUP_RELEASE = release(setup, "58c58358cd2f1ca7ecd0d4fa1266a0cb0965c17575e623a4bdd276267afa5687");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "784223209033776deefc99bd8a933a50174ec2ff97ba8e9911a8c67df7590911"),
  "macos-x64": release(macIntel, "51ea29fcbde3340183c546d577fb08a7268f4efa19a97b3283c9e7bbc0962c72"),
  linux: release(linux, "2d7f2f67a6da580e389ccc6059c8ecd66b126b4341bca5d967f3dfef3bdba94b"),
} as const;
