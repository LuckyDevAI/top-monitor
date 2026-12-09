import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.7.zip.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
export const WINDOWS_RELEASE: DesktopRelease = {
  version: "1.0.7",
  assetUrl: archive.url,
  filename: archive.original_filename,
  sizeBytes: archive.size,
  sha256: "16cba4786f7cecdae86b9457bae8bff5235c7d48c17168049df27d6670cb5461",
};