import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.4.zip.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
export const WINDOWS_RELEASE: DesktopRelease = {
  version: "1.0.4",
  assetUrl: archive.url,
  filename: archive.original_filename,
  sizeBytes: archive.size,
  sha256: "8444069d5807698e5f4967d8b1cf13cf8f909438b09b99aa2a40a9154354866b",
};