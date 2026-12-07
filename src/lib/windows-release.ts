import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.3.zip.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
export const WINDOWS_RELEASE: DesktopRelease = {
  version: "1.0.3",
  assetUrl: archive.url,
  filename: archive.original_filename,
  sizeBytes: archive.size,
  sha256: "ff32f517e2002dbbc1b3f42e33cb8d92ea73fce6176f278a78431c79f867ab49",
};