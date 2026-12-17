import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.15.zip.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.15.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.15.zip.asset.json";
import linux from "@/assets/linux-v1.0.15.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string): DesktopRelease => ({
  version: "1.0.15",
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "ea596138dedd4e3ebf2e7d44360224b84966d52c997526f4f909eb051af188e6");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "macos-arm64": release(macArm, "e8ac43ed67a4a15df55caa0c6fbe76c72c136a61daff9e1fff6f6354925f4f11"),
  "macos-x64": release(macIntel, "21b22f9dabb0e17ea65026eb88833be741b743124fd51fdaa1b5ca7e28a5dd22"),
  linux: release(linux, "69f1c000f3dad7b7748a127dced218a3b771a601e6c868b98a0a97c3d6a91fa6"),
} as const;
