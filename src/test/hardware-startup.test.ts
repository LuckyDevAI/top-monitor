import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const { createHardwareStartup } = require("../../electron/hardware-startup.cjs") as {
  createHardwareStartup: (tasks: {
    scanHardware: () => Promise<unknown>;
    scanDisks: () => Promise<unknown>;
    primeNetwork: () => Promise<unknown>;
    collectTelemetry: () => Promise<unknown>;
  }) => () => Promise<unknown>;
};

describe("native first startup", () => {
  it("the Windows wrapper replaces a saved demo profile with current native readings", async () => {
    const source = readFileSync("electron/main.cjs", "utf8");
    const start = source.indexOf("const fastWindowsNetwork =");
    const end = source.indexOf("\nconst server = http.createServer", start);
    const settings: Record<string, unknown> = { hardwareAutoDetected: true, advancedSensors: true, diskIoEnabled: true };
    const collect = runInNewContext(`${source.slice(start, end)}; buildTelemetry`, {
      process: { platform: "win32" }, Date,
      createSlowSensorCache: require("../../electron/slow-sensors.cjs").createSlowSensorCache,
      queryDisks: async () => [],
      settings, saveSettings: (patch: object) => Object.assign(settings, patch),
      os: { totalmem: () => 32 * 1073741824, freemem: () => 12 * 1073741824 },
      sampleCpuPercent: () => ({ name: "OS CPU", cores: 8, threads: 16, loadPercent: 5 }),
      getPrimaryNetInterface: () => ({}),
      staticWindowsHw: { cpu: { name: "Native CPU", cores: 8, threads: 16 }, gpu: { name: "Native GPU", vramTotalGb: 0 } },
      queryNvidiaSmi: async () => null,
      queryWindowsNetwork: async () => ({ interfaceName: "Native Ethernet", downloadKbPerSec: 10, uploadKbPerSec: 2 }),
      queryWindowsLiveMetrics: async () => ({ cpuClockGhz: 3.6, cpuTempC: null, gpuLoad: 20, gpuVramUsedGb: 0, diskIo: {} }),
      latestDisks: [{ letter: "C:", label: "Real disk" }], latestSmart: [], windowsDiskIoTracker: {}, audioState: {},
    }) as () => Promise<{ cpu: { name: string; clockGhz: number }; gpu: { vramTotalGb: number; tempC: null }; disks: object[] }>;
    const snapshot = await collect();
    expect(snapshot.cpu).toMatchObject({ name: "Native CPU", clockGhz: 3.6 });
    expect(snapshot.gpu).toMatchObject({ vramTotalGb: 0, tempC: null });
    expect(snapshot.disks).toEqual([{ letter: "C:", label: "Real disk" }]);
    expect(settings["simulatedHardware"]).toMatchObject({ cpuName: "Native CPU", gpuName: "Native GPU", ramTotalGb: 32, networkInterfaceName: "Native Ethernet" });
  });

  it("the advanced desktop never substitutes 8 GB for unavailable VRAM", async () => {
    const source = readFileSync("desktop/main.js", "utf8");
    const start = source.indexOf("async function queryStaticHardware()");
    const end = source.indexOf("\nfunction schedulePolling", start);
    const saved: Record<string, unknown> = {};
    const collect = runInNewContext(`let cachedStaticInfo = null; ${source.slice(start, end)}; collectTelemetry`, {
      process: { platform: "win32" }, Date,
      createSlowSensorCache: require("../../electron/slow-sensors.cjs").createSlowSensorCache,
      queryDisks: async () => [],
      store: { get: () => false, set: (key: string, value: unknown) => { saved[key] = value; } },
      si: {
        cpu: async () => ({ manufacturer: "Native", brand: "CPU", physicalCores: 6, cores: 12 }),
        graphics: async () => ({ controllers: [{ model: "Native GPU" }] }),
        currentLoad: async () => ({ currentLoad: 10 }), cpuCurrentSpeed: async () => ({ avg: 4 }),
        mem: async () => ({ total: 16 * 1073741824, available: 8 * 1073741824 }),
      },
      queryWindowsNetwork: async () => ({ interfaceName: "Real LAN" }),
      latestDisks: [{ letter: "C:" }], latestSmart: [], latestDiskIo: {},
    }) as () => Promise<{ gpu: { vramTotalGb: number }; cpu: { clockGhz: number } }>;
    expect(await collect()).toMatchObject({ gpu: { vramTotalGb: 0 }, cpu: { clockGhz: 4 } });
    expect(saved["simulatedHardware"]).toMatchObject({ gpuVramTotalGb: 0, cpuCores: 6, cpuThreads: 12, ramTotalGb: 16 });
  });

  it("waits for real hardware, disks and network before the first snapshot, sharing one scan", async () => {
    let releaseHardware!: () => void;
    const hardware = new Promise<void>((resolve) => { releaseHardware = resolve; });
    const state = { cpu: "", disks: [] as string[], network: "" };
    const scanHardware = vi.fn(async () => { await hardware; state.cpu = "Real CPU"; });
    const scanDisks = vi.fn(async () => { state.disks = ["C:", "D:"]; });
    const primeNetwork = vi.fn(async () => { state.network = "Real Ethernet"; });
    const collectTelemetry = vi.fn(async () => ({ ...state }));
    const ready = createHardwareStartup({ scanHardware, scanDisks, primeNetwork, collectTelemetry });
    const settingsRequest = ready();
    const telemetryRequest = ready();
    await Promise.resolve();
    expect(scanDisks).toHaveBeenCalledOnce();
    expect(primeNetwork).toHaveBeenCalledOnce();
    expect(collectTelemetry).not.toHaveBeenCalled();
    releaseHardware();
    expect(await telemetryRequest).toEqual({ cpu: "Real CPU", disks: ["C:", "D:"], network: "Real Ethernet" });
    expect(await settingsRequest).toEqual(await telemetryRequest);
    expect(scanHardware).toHaveBeenCalledOnce();
    expect(collectTelemetry).toHaveBeenCalledOnce();
  });

  it("a denied sensor does not block the available real readings or invent a value", async () => {
    const ready = createHardwareStartup({
      scanHardware: async () => { throw new Error("Sensor unavailable"); },
      scanDisks: async () => ["C:"],
      primeNetwork: async () => "Ethernet",
      collectTelemetry: async () => ({ cpuTempC: null, disks: ["C:"], ramTotalGb: 32 }),
    });
    expect(await ready()).toEqual({ cpuTempC: null, disks: ["C:"], ramTotalGb: 32 });
  });
});
it("both startup coordinators recover a failed final sample and retry without fabricated readings", async () => {
  for (const folder of ["electron", "desktop"]) {
    const { createHardwareStartup: create } = require(`../../${folder}/hardware-startup.cjs`);
    const onError = vi.fn();
    const collectTelemetry = vi.fn().mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValueOnce({ cpuTempC: null });
    const ready = create({ scanHardware: async () => {}, scanDisks: async () => {}, primeNetwork: async () => {}, collectTelemetry, onError });
    expect(await ready()).toBeUndefined();
    expect(onError).toHaveBeenCalledOnce();
    expect(await ready()).toEqual({ cpuTempC: null });
    expect(collectTelemetry).toHaveBeenCalledTimes(2);
  }
});

it("opens the loopback window even while the initial hardware scan is pending", async () => {
  const source = readFileSync("electron/main.cjs", "utf8");
  const createWindow = vi.fn();
  const ensureHardwareReady = vi.fn(() => new Promise(() => {}));
  let startup!: Promise<void>;
  runInNewContext(source.slice(source.indexOf("app.whenReady().then")), {
    app: { whenReady: () => ({ then: (callback: () => Promise<void>) => { startup = callback(); } }), getVersion: () => "test" },
    startupLog: { info: vi.fn(), error: vi.fn() },
    process: { platform: "linux" }, os: { release: () => "test" }, SERVER: true, PORT: 22000, HOST: "127.0.0.1:22000",
    loadSettings: vi.fn(), ensureHardwareReady, setupTray: vi.fn(), createWindow,
    server: { once: vi.fn(), listen: (_port: number, _host: string, callback: () => void) => callback() },
  });
  await startup;
  expect(ensureHardwareReady).toHaveBeenCalledOnce();
  expect(createWindow).toHaveBeenCalledOnce();
});
