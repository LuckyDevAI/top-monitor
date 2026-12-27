import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.29.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.29.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.29.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.29.zip.asset.json";
import linux from "@/assets/linux-v1.0.29.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.29"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "8026c26ddf30826cd92f153c6c5b3b6f49c4d7f06ee99c752db48dec4c5ebd64", "1.0.29");
export const WINDOWS_SETUP_RELEASE = release(setup, "e3bef54f5180094b46d1a489a881950f3a65f036951934a36132e463839700a3", "1.0.29");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "fa59805cf1bd87c5d63d1284f6eee22ce514c9f5e682e47a37a5727bfeda7624"),
  "macos-x64": release(macIntel, "1784203d6d15fc880da6622f4b23fd7688259ba1809c0356c470e6b9149354e6"),
  linux: release(linux, "14229164dcf21306e1e39f664dc4b1b34db0295fc28a2c818077116b39e0587b"),
} as const;
