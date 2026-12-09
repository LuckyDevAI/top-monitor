import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.8.zip.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
export const WINDOWS_RELEASE: DesktopRelease = {
  version: "1.0.8",
  assetUrl: archive.url,
  filename: archive.original_filename,
  sizeBytes: archive.size,
  sha256: "fb244f0adeb8b518b15f0fe15af44d6259119f4f3ba32ce51e2320258ce0eaa6",
};