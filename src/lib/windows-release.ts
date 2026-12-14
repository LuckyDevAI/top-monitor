import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.11.zip.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.11.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.11.zip.asset.json";
import linux from "@/assets/linux-v1.0.11.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string): DesktopRelease => ({
  version: "1.0.11",
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "36b85f934248495416dcd7ab8ff75f5735d309ebffb6e82066f0f98eb57de309");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "macos-arm64": release(macArm, "0a0d59dc8de9c96a3d16820f6b344a417af5d39d29747fa9ae8553e8d5632a1a"),
  "macos-x64": release(macIntel, "41e3bb3449c99f8466c81e07aee003b104cab6f66cad10a125fa56f9124cceb9"),
  linux: release(linux, "c0e2aad3a98555be111a960485a1e6516a51d86b8ed708ce0d236b8c327fdaac"),
} as const;
