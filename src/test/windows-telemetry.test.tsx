import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DisksTile } from "@/components/widget/StorageThermalTiles";

const require = createRequire(import.meta.url);
const winTelemetry = require("../../electron/windows-telemetry.cjs") as {
  TELEMETRY_POLL_MS: number;
  mhzToGhz: (value: unknown) => number | null;
  normalizeBusType: (bus: string, media: string) => "NVMe" | "SATA" | "SSD" | "HDD";
  parseNvidiaSmiCsv: (stdout: string) => {
    clockGhz: number | null;
    name: string;
    loadPercent: number;
    vramUsedGb: number;
    vramTotalGb: number;
    tempC: number | null;
  } | null;
  parseWindowsStaticHardware: (stdout: string) => {
    cpu: { name: string; cores: number; threads: number; maxClockGhz: number } | null;
    gpu: { name: string; vramTotalGb: number } | null;
  };
  parseWindowsDisksPayload: (stdout: string, defaultLabel: string) => {
    disks: Array<{ letter: string; label: string; usedGb: number; totalGb: number; freeGb: number; usedPercent: number; removable: boolean; smartDriveId?: string }>;
    smart: Array<{ id: string; name: string; bus: "NVMe" | "SATA" | "SSD" | "HDD"; tempC: number | null; health: "OK" | "WARN" }>;
  };
  parseThermalKelvin: (values: number[]) => number | null;
  pickHardwareMonitorTemps: (values: unknown) => { cpuTempC: number | null; gpuTempC: number | null };
  createDiskIoTracker: () => {
    reset: () => void;
    compute: (
      samples: Array<{ name: string; readBytes: number; writeBytes: number }>,
      now: number,
      labels?: Record<string, string>,
    ) => {
      active: boolean;
      totalReadMbPerSec: number;
      totalWriteMbPerSec: number;
      drives: Array<{ device: string; readMbPerSec: number; writeMbPerSec: number }>;
    };
  };
};

describe("Windows native telemetry (electron/windows-telemetry.cjs)", () => {
  it("converts measured MHz to GHz without guessing missing clocks", () => {
    expect(winTelemetry.mhzToGhz(3500)).toBe(3.5);
    expect(winTelemetry.mhzToGhz(2475)).toBe(2.475);
    for (const value of [null, undefined, 0, -1, "[N/A]"]) expect(winTelemetry.mhzToGhz(value)).toBeNull();
  });

  it("polls fast telemetry every second (1000 ms)", () => {
    expect(winTelemetry.TELEMETRY_POLL_MS).toBe(1000);
  });

  it("parses nvidia-smi CSV and selects the discrete GPU with largest VRAM", () => {
    const csv = [
      "NVIDIA Quadro T400, 5, 512, 2048, 39",
      "NVIDIA GeForce RTX 4070 SUPER, 34, 3072, 12288, 52, 2475",
    ].join("\n");
    expect(winTelemetry.parseNvidiaSmiCsv(csv)).toEqual({
      name: "NVIDIA GeForce RTX 4070 SUPER",
      loadPercent: 34,
      vramUsedGb: 3,
      vramTotalGb: 12,
      tempC: 52,
      clockGhz: 2.475,
    });

    expect(winTelemetry.parseNvidiaSmiCsv("NVIDIA GeForce RTX 4060, [N/A], 1024, 8192, [N/A]")).toEqual({
      name: "NVIDIA GeForce RTX 4060",
      loadPercent: 0,
      vramUsedGb: 1,
      vramTotalGb: 8,
      tempC: null,
      clockGhz: null,
    });
  });

  it("parses 64-bit GPU VRAM and real CPU core/thread counts from Windows WMI/registry JSON", () => {
    const raw = JSON.stringify({
      cpu: { name: "AMD  Ryzen  9 7900X", cores: 12, threads: 24, maxClockMhz: 4700 },
      gpu: { name: "AMD Radeon RX 7900 XTX", vramBytes: 24 * 1073741824 },
    });
    expect(winTelemetry.parseWindowsStaticHardware(raw)).toEqual({
      cpu: { name: "AMD Ryzen 9 7900X", cores: 12, threads: 24, maxClockGhz: 4.7 },
      gpu: { name: "AMD Radeon RX 7900 XTX", vramTotalGb: 24 },
    });
  });

  it("maps Windows logical drives to NVMe/SATA/HDD physical disks and keeps null temp when unavailable", () => {
    const payload = JSON.stringify({
      logical: [
        { DeviceID: "C:", Label: "Windows110", Size: 1853 * 1073741824, FreeSpace: 452 * 1073741824, DriveType: 3, DiskNumber: 0 },
        { DeviceID: "A:", Label: "Archivio2T", Size: 1905 * 1073741824, FreeSpace: 156 * 1073741824, DriveType: 3, DiskNumber: 1 },
        { DeviceID: "H:", Label: "Chiavetta", Size: 64 * 1073741824, FreeSpace: 32 * 1073741824, DriveType: 2, DiskNumber: 2 },
      ],
      physical: [
        { DeviceId: "0", FriendlyName: "Samsung SSD 990 PRO 2TB", BusType: "NVMe", MediaType: "SSD", HealthStatus: "Healthy", Temperature: 41 },
        { DeviceId: "1", FriendlyName: "WDC WD20EZBX", BusType: "SATA", MediaType: "HDD", HealthStatus: "Healthy", Temperature: null },
        { DeviceId: "2", FriendlyName: "SanDisk Ultra", BusType: "USB", MediaType: "Unspecified", HealthStatus: "Healthy", Temperature: null },
      ],
    });
    const parsed = winTelemetry.parseWindowsDisksPayload(payload, "Disco locale");
    expect(parsed.disks[0]).toMatchObject({ letter: "C:", label: "Windows110", smartDriveId: "disk-0" });
    expect(parsed.disks[1]).toMatchObject({ letter: "A:", label: "Archivio2T", smartDriveId: "disk-1" });
    expect(parsed.smart).toEqual([
      { id: "disk-0", name: "Samsung SSD 990 PRO 2TB", bus: "NVMe", tempC: 41, health: "OK" },
      { id: "disk-1", name: "WDC WD20EZBX", bus: "HDD", tempC: null, health: "OK" },
    ]);
  });

  it("computes real Disk I/O MB/s over a 5-second window and clamps counter resets", () => {
    const tracker = winTelemetry.createDiskIoTracker();
    const labels = { "C:": "Windows110", "A:": "Archivio2T" };
    const first = tracker.compute(
      [
        { name: "_Total", readBytes: 1000, writeBytes: 2000 },
        { name: "C:", readBytes: 1000, writeBytes: 2000 },
      ],
      10_000,
      labels,
    );
    expect(first).toEqual({ active: true, totalReadMbPerSec: 0, totalWriteMbPerSec: 0, drives: [] });

    // 5 seconds later: +50 MB read, +10 MB write -> 10 MB/s read, 2 MB/s write
    const second = tracker.compute(
      [
        { name: "_Total", readBytes: 1000 + 50 * 1048576, writeBytes: 2000 + 10 * 1048576 },
        { name: "C:", readBytes: 1000 + 50 * 1048576, writeBytes: 2000 + 10 * 1048576 },
      ],
      15_000,
      labels,
    );
    expect(second.totalReadMbPerSec).toBe(10);
    expect(second.totalWriteMbPerSec).toBe(2);
    expect(second.drives[0]).toEqual({ device: "C: Windows110", readMbPerSec: 10, writeMbPerSec: 2 });

    // Counter wrap returns 0 instead of negative rate
    const wrapped = tracker.compute(
      [{ name: "_Total", readBytes: 100, writeBytes: 100 }],
      20_000,
      labels,
    );
    expect(wrapped.totalReadMbPerSec).toBe(0);
    expect(wrapped.totalWriteMbPerSec).toBe(0);
  });

  it("converts Windows ThermalZoneInformation Kelvin readings safely", () => {
    expect(winTelemetry.parseThermalKelvin([318, 325])).toBe(52);
    expect(winTelemetry.parseThermalKelvin([3182])).toBe(45);
    expect(winTelemetry.parseThermalKelvin([0, 9999])).toBeNull();
  });

  it("reads AMD CPU and Radeon GPU temperatures from LibreHardwareMonitor sensors", () => {
    const temps = winTelemetry.pickHardwareMonitorTemps([
      { id: "/amdcpu/0/temperature/2", name: "Core (Tctl/Tdie)", value: 61.4 },
      { id: "/amdcpu/0/temperature/3", name: "CCD1 (Tdie)", value: 55 },
      { id: "/gpu-amd/0/temperature/0", name: "GPU Core", value: 48.6 },
      { id: "/gpu-amd/0/temperature/1", name: "GPU Hot Spot", value: 70 },
      { id: "/nvme/0/temperature/0", name: "Temperature", value: 40 },
    ]);
    expect(temps).toEqual({ cpuTempC: 61, gpuTempC: 49 });
    expect(winTelemetry.pickHardwareMonitorTemps([])).toEqual({ cpuTempC: null, gpuTempC: null });
  });

  it("renders physical disk type in DisksTile even when SMART temperature is null", () => {
    render(
      <DisksTile
        lang="it"
        disks={[{ letter: "C:", label: "Windows110", usedGb: 100, totalGb: 500, freeGb: 400, usedPercent: 20, removable: false, smartDriveId: "disk-0" }]}
        smartDrives={[{ id: "disk-0", name: "Samsung SSD 990 PRO 2TB", bus: "NVMe", tempC: null, health: "OK" }]}
        smartEnabled={true}
        includeRemovable={false}
        onToggleRemovable={() => {}}
        onToggleSmart={() => {}}
        onRefresh={() => {}}
        onOpenDrive={() => {}}
        onCollapse={() => {}}
      />,
    );
    expect(screen.getByText("NVMe")).toBeInTheDocument();
    expect(screen.queryByText(/null°C|0°C/)).not.toBeInTheDocument();
  });
});