import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.10.zip.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
export const WINDOWS_RELEASE: DesktopRelease = {
  version: "1.0.10",
  assetUrl: archive.url,
  filename: archive.original_filename,
  sizeBytes: archive.size,
  sha256: "3e34c11d31033e73dcab4cd18af78d0dfaf5a1b1558e64b0b353bb3f58122047",
};