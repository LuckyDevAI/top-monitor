import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.9.zip.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
export const WINDOWS_RELEASE: DesktopRelease = {
  version: "1.0.9",
  assetUrl: archive.url,
  filename: archive.original_filename,
  sizeBytes: archive.size,
  sha256: "c3535c90d2622db288e434961fc583aa17bd22ac58985610e0cabb16ef005672",
};