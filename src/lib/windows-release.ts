import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.5.zip.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
export const WINDOWS_RELEASE: DesktopRelease = {
  version: "1.0.5",
  assetUrl: archive.url,
  filename: archive.original_filename,
  sizeBytes: archive.size,
  sha256: "85056b7ae3b8ea5df74648323ace5650dbbfc2b1fd8a43ffad3ed081c7429246",
};