import type { SimulatedHardwareProfile } from "./top-monitor-types";

export function cleanWebGlRenderer(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const angleMatch = /^ANGLE\s*\(([^,]+),\s*([^,()]+?)(?:\s*\([^)]*\))?(?:\s+Direct3D[^,)]*|\s+OpenGL[^,)]*|\s+Vulkan[^,)]*|\s+vs_\d+[^,)]*)*(?:,|\))/i.exec(trimmed);
  const candidate = (angleMatch?.[2] ?? trimmed)
    .replace(/\s+Direct3D\d+.*$/i, "")
    .replace(/\s+vs_\d+_\d+.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!candidate || /swiftshader|llvmpipe|basic render driver/i.test(candidate)) return null;
  return candidate;
}

export function detectWebGlGpuName(): string | null {
  if (typeof document === "undefined") return null;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl") as WebGLRenderingContext | null) ??
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
    if (!gl) return null;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return null;
    const raw = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    return cleanWebGlRenderer(typeof raw === "string" ? raw : null);
  } catch {
    return null;
  }
}

export function detectBrowserHardwareProfile(
  fallback: SimulatedHardwareProfile,
): SimulatedHardwareProfile {
  if (typeof navigator === "undefined") return { ...fallback };

  const threads =
    typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency >= 1
      ? Math.round(navigator.hardwareConcurrency)
      : fallback.cpuThreads;
  const cores = Math.max(1, threads >= 4 ? Math.round(threads / 2) : threads);

  const navWithExtras = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { type?: string; effectiveType?: string };
    userAgentData?: { platform?: string };
  };

  const platformLabel =
    navWithExtras.userAgentData?.platform ||
    (/Windows/i.test(navigator.userAgent)
      ? "Windows"
      : /Mac/i.test(navigator.userAgent)
        ? "macOS"
        : /Linux/i.test(navigator.userAgent)
          ? "Linux"
          : "PC");

  const detectedGpu = detectWebGlGpuName();
  const detectedRam =
    typeof navWithExtras.deviceMemory === "number" && navWithExtras.deviceMemory >= 2
      ? navWithExtras.deviceMemory
      : fallback.ramTotalGb;

  const connType = navWithExtras.connection?.type;
  const detectedNet =
    connType === "ethernet"
      ? "Ethernet (rilevata)"
      : connType === "wifi"
        ? "Wi-Fi (rilevata)"
        : fallback.networkInterfaceName;

  return {
    cpuName: `${platformLabel} CPU (${threads} thread)`,
    cpuCores: cores,
    cpuThreads: threads,
    gpuName: detectedGpu ?? fallback.gpuName,
    gpuVramTotalGb: fallback.gpuVramTotalGb,
    ramTotalGb: detectedRam,
    networkInterfaceName: detectedNet,
  };
}