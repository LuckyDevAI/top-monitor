import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.17.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.17.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.17.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.17.zip.asset.json";
import linux from "@/assets/linux-v1.0.17.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string): DesktopRelease => ({
  version: "1.0.17",
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "4ef7371954d588dfd5d49c2b9158ad72c6cec5e8195ff556f2fcb9bf68cbdd91");
export const WINDOWS_SETUP_RELEASE = release(setup, "158808e0d3772dd6040e285300e2fff1e6fb29e57e57ea017ee33cfa7bcccb7a");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "3adfb4d6a5acac45a4f968dcae2b69abb3513129a338291ff76d876d76e9697c"),
  "macos-x64": release(macIntel, "ea688e63feae6951409003545603fa8e462ceb6769aa37cc4bc8f75ae3d15a20"),
  linux: release(linux, "346b5c329292cd9a420462aa7fd15c81b2cc13b46116d99f124d887fe25c9a21"),
} as const;
