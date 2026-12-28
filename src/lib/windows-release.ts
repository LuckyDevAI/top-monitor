import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.31.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.31.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.31.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.31.zip.asset.json";
import linux from "@/assets/linux-v1.0.31.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.31"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "b4a51e33552e63058caf7608ca9c55ecf637d3950505dc0e350a118f48f38948", "1.0.31");
export const WINDOWS_SETUP_RELEASE = release(setup, "6716f632b2c14ad268d396547d2a29a1d729fa6705dcab8443a2527ced3b6c88", "1.0.31");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "731ff136de0aa1bb25853372d5cb8c01f3b5cb89f866bee8d7ed1487f093c1d3"),
  "macos-x64": release(macIntel, "eb69ed50477f66b718575089c429b1ba1385056661cd5cf90dffbfa1e9d7b40b"),
  linux: release(linux, "9f955bdaea1506307c1df222f66a4294a0b5945961fafcead592837a68b544db"),
} as const;
