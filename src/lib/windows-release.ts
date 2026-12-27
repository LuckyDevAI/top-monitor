import type { DesktopRelease } from "./desktop-release";
import archive from "@/assets/windows-v1.0.30.zip.asset.json";
import setup from "@/assets/windows-setup-v1.0.30.exe.asset.json";
import macArm from "@/assets/macos-apple-silicon-v1.0.30.zip.asset.json";
import macIntel from "@/assets/macos-intel-v1.0.30.zip.asset.json";
import linux from "@/assets/linux-v1.0.30.tar.gz.asset.json";

// Updated only after packaging, integrity checks and a successful asset upload.
const release = (a: { url: string; original_filename: string; size: number }, sha256: string, version = "1.0.30"): DesktopRelease => ({
  version,
  assetUrl: a.url,
  filename: a.original_filename,
  sizeBytes: a.size,
  sha256,
});

export const WINDOWS_RELEASE = release(archive, "a30f26571e27d962b64d9470499d32717c6350d40d12dfb1bb5ee4ae8ce8f21e", "1.0.30");
export const WINDOWS_SETUP_RELEASE = release(setup, "08339b17d323ff69911d554b5506f4e5ad21366989695909b592c6a18f0c876c", "1.0.30");
export const DESKTOP_RELEASES = {
  windows: WINDOWS_RELEASE,
  "windows-setup": WINDOWS_SETUP_RELEASE,
  "macos-arm64": release(macArm, "eeb808081ca6f2f0cdab1b2c615209697c58d90d259ca302c779eae5fbdf09d0"),
  "macos-x64": release(macIntel, "0d30c3f304ec9989c1e837919f03f739d39727d8f9b1c12244b42a11efc6323e"),
  linux: release(linux, "b53eac9b6a9e00ca96753dffc757493ab062405401fc5ff4b8d1c5c0e71b560e"),
} as const;
