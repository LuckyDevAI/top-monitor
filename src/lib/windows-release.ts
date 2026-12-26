import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.25.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.25.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.25.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.25.zip.asset.json";
import linux from "@/assets/linux-v1.0.25.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.25"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "49ac73446b0ce90489f3592e612de93ac00156650ab09b646c0bb59fd02ab95b", "1.0.25");
export const WINDOWS_SETUP_RELEASE = release(setup, "300b6bedc0594f1bc3a38f962005def77afa633ec871a422f91fb5a8ab4d46b8", "1.0.25");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "baa2d54b0d58c8e518934f643fa3989e1cfb01e70caad6979fa938b44529bd6e"),
  "macos-x64": release(macIntel, "0622107f6b86d7b8c5c24dfca533d9505e2180daf09dcb20da44d17b51b92984"),
  linux: release(linux, "bd92584f0bcccb6268f85d21d23a529536603ac9144a91538f5caad1465959a6"),
} as const;
