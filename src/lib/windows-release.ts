import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.6.zip.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
export const WINDOWS_RELEASE: DesktopRelease = {
  version: "1.0.6",
  assetUrl: archive.url,
  filename: archive.original_filename,
  sizeBytes: archive.size,
  sha256: "989a6549bde4e3e367470f0bd4e5109d9d5950c7771442bfbce9a57c5371fdfe",
};