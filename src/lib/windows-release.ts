import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.13.zip.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.13.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.13.zip.asset.json";
import linux from "@/assets/linux-v1.0.13.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string): DesktopRelease => ({
  version: "1.0.13",
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "d7fcfaed0baded2ebcd40fff07c07d8eee754aab7b4302fbe1195e0444c39f43");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "macos-arm64": release(macArm, "73f02c84484d2ea56d1ad4d8bb1cfaf0188f4f154c17ef7cf3f1b8f2b1cf2580"),
  "macos-x64": release(macIntel, "1e050ac06e4b5e7f2ebf002d3021e4ea7df4446f52b972e1450c38d251473019"),
  linux: release(linux, "4c43a040d8786c4238a270efd2807334f012e48e659860f8cd740227e49bcab1"),
} as const;
