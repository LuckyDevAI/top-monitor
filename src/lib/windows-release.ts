import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.12.zip.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.12.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.12.zip.asset.json";
import linux from "@/assets/linux-v1.0.12.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string): DesktopRelease => ({
  version: "1.0.12",
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "f61a011672fc02930a330b8f7b8a35495cc3ad2a28aa12d4c6490f8c2391505d");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "macos-arm64": release(macArm, "1eee835c2aaa3d99e39bf5bd661b60acc22bcb6b55991ed553c89d821ec4c985"),
  "macos-x64": release(macIntel, "1c6eebe58afe965a2106eebd25aeba0b0f8afe10a777322bb4653cdbc3dcb2f7"),
  linux: release(linux, "cf4656b8ece06110a8a8d6bb042edad2054294844d37cae7199a7271dfb3a431"),
} as const;
