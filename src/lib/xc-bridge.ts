import type {
  DiskInfo,
  SensorStatus,
  TelemetrySnapshot,
  WidgetSettings,
  XcApi,
} from "./top-monitor-types";

const SETTINGS_STORAGE_KEY = "top-monitor-settings-v1";

export function createDefaultSettings(): WidgetSettings {
  return {
    layoutOrientation: "vertical",
    language: "it",
    accentColor: "#38bdf8",
    enabledModules: {
      clock: true,
      analogClock: true,
      weather: true,
      cpu: true,
      gpu: true,
      network: true,
      thermals: true,
      disks: true,
      diskIo: true,
      calendar: true,
      streamDeck: true,
    },
    advancedSensors: true,
    sensorsWithoutUac: false,
    smartEnabled: true,
    includeRemovableDisks: false,
    diskIoEnabled: true,
    autoStartWindows: true,
    minimizeToTray: true,
    weatherMode: "auto",
    weatherCity: "Milano",
    timeZones: [
      { id: "tz-utc", label: "UTC", timeZone: "UTC" },
      { id: "tz-ny", label: "New York", timeZone: "America/New_York" },
    ],
    calendarMode: "none",
    calendarUrl: "",
    calendarFileName: "",
    calendarIcsContent: "",
    calendarLinkUrl: "https://calendar.google.com",
    streamDeckButtons: [
      { id: "sd-1", label: "Terminal", kind: "app", target: "wt.exe" },
      { id: "sd-2", label: "Task Mgr", kind: "app", target: "taskmgr.exe" },
      { id: "sd-3", label: "Apprentice", kind: "url", target: "https://apprentice.technology" },
      { id: "sd-4", label: "Explorer", kind: "app", target: "explorer.exe" },
    ],
    wizardCompleted: false,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createBrowserSimulator(): XcApi {
  let settings: WidgetSettings = loadStoredSettings();
  const listeners = new Set<(snap: TelemetrySnapshot) => void>();

  let cpuLoad = 28;
  let gpuLoad = 22;
  let ramUsed = 14.4;
  let dlKb = 1420;
  let ulKb = 240;
  let cpuTemp = 54;
  let gpuTemp = 48;
  let smartTick = 0;
  let smartTemps = [
    { id: "nvme0", name: "Samsung 990 PRO 2TB", bus: "NVMe" as const, tempC: 41, health: "OK" as const },
    { id: "nvme1", name: "WD Black SN850X 500GB", bus: "NVMe" as const, tempC: 38, health: "OK" as const },
    { id: "sata0", name: "Crucial MX500 2TB", bus: "SATA" as const, tempC: 33, health: "OK" as const },
    { id: "sata1", name: "WD Blue 2TB", bus: "SATA" as const, tempC: 31, health: "OK" as const },
  ];
  let audioState = {
    volume: 64,
    muted: false,
    playing: true,
    trackLabel: "Lo-Fi Focus Radio",
  };
  let timer: ReturnType<typeof setInterval> | null = null;

  function loadStoredSettings(): WidgetSettings {
    const defaults = createDefaultSettings();
    if (typeof window === "undefined") return defaults;
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<WidgetSettings>;
      return {
        ...defaults,
        ...parsed,
        enabledModules: {
          ...defaults.enabledModules,
          ...(parsed.enabledModules ?? {}),
        },
      };
    } catch {
      return defaults;
    }
  }

  function persistSettings(next: WidgetSettings) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }

  function buildDisks(): DiskInfo[] {
    const fixed: DiskInfo[] = [
      { letter: "A:", label: "Archivio2T", usedGb: 1749, totalGb: 1905, freeGb: 156, usedPercent: 92, removable: false, smartDriveId: "sata0" },
      { letter: "B:", label: "BakUp2Tera", usedGb: 706, totalGb: 1853, freeGb: 1147, usedPercent: 38, removable: false, smartDriveId: "sata1" },
      { letter: "C:", label: "Windows110", usedGb: 1401, totalGb: 1853, freeGb: 452, usedPercent: 76, removable: false, smartDriveId: "nvme0" },
      { letter: "F:", label: "APPRENTICE", usedGb: 77, totalGb: 464, freeGb: 387, usedPercent: 17, removable: false, smartDriveId: "nvme1" },
    ];
    const removable: DiskInfo[] = [
      { letter: "H:", label: "Unità USB", usedGb: 148, totalGb: 238, freeGb: 90, usedPercent: 62, removable: true },
    ];
    return settings.includeRemovableDisks ? [...fixed, ...removable] : fixed;
  }

  function getSensorStatus(): SensorStatus {
    if (!settings.advancedSensors) return "offline";
    return settings.sensorsWithoutUac || settings.advancedSensors ? "elevated" : "basic";
  }

  let forcedStatus: SensorStatus | null = null;

  function currentStatus(): SensorStatus {
    if (!settings.advancedSensors) return "offline";
    return forcedStatus ?? getSensorStatus();
  }

  function buildSnapshot(): TelemetrySnapshot {
    const status = currentStatus();
    const elevated = status === "elevated";
    const readC = settings.diskIoEnabled ? Number((Math.random() * 48 + 3.2).toFixed(2)) : 0;
    const writeC = settings.diskIoEnabled ? Number((Math.random() * 24 + 1.1).toFixed(2)) : 0;
    const readD = settings.diskIoEnabled ? Number((Math.random() * 16 + 0.4).toFixed(2)) : 0;
    const writeD = settings.diskIoEnabled ? Number((Math.random() * 9 + 0.2).toFixed(2)) : 0;

    return {
      timestamp: Date.now(),
      sensorStatus: status,
      cpu: {
        name: "AMD Ryzen 9 7900X",
        loadPercent: Math.round(cpuLoad),
        clockGhz: Number((3.8 + (cpuLoad / 100) * 1.6).toFixed(2)),
        cores: 12,
        threads: 24,
      },
      gpu: {
        name: "NVIDIA RTX 4070 SUPER",
        loadPercent: Math.round(gpuLoad),
        vramUsedGb: Number((3.1 + (gpuLoad / 100) * 5.2).toFixed(1)),
        vramTotalGb: 12.0,
        tempC: elevated ? Math.round(gpuTemp) : null,
      },
      ram: {
        usedGb: Number(ramUsed.toFixed(1)),
        totalGb: 32.0,
        usedPercent: Math.round((ramUsed / 32) * 100),
      },
      network: {
        interfaceName: "Ethernet · Realtek PCIe 5GbE Family Controller",
        localIp: "192.168.1.42",
        downloadKbPerSec: Math.round(dlKb),
        uploadKbPerSec: Math.round(ulKb),
      },
      thermals: {
        cpuTempC: elevated ? Math.round(cpuTemp) : null,
        gpuTempC: elevated ? Math.round(gpuTemp) : null,
        fans: elevated
          ? [
              { label: "CPU Fan", rpm: Math.round(920 + cpuTemp * 11) },
              { label: "GPU Fan", rpm: Math.round(1050 + gpuTemp * 14) },
              { label: "Chassis", rpm: Math.round(780 + cpuLoad * 4) },
            ]
          : [],
      },
      disks: buildDisks(),
      smart: settings.smartEnabled ? smartTemps : [],
      diskIo: {
        active: settings.diskIoEnabled,
        totalReadMbPerSec: Number((readC + readD).toFixed(2)),
        totalWriteMbPerSec: Number((writeC + writeD).toFixed(2)),
        drives: settings.diskIoEnabled
          ? [
              { device: "C: Windows110", readMbPerSec: readC, writeMbPerSec: writeC },
              { device: "A: Archivio2T", readMbPerSec: readD, writeMbPerSec: writeD },
            ]
          : [],
      },
      audio: { ...audioState },
    };
  }

  function tick() {
    cpuLoad = clamp(cpuLoad + (Math.random() - 0.48) * 14, 6, 94);
    gpuLoad = clamp(gpuLoad + (Math.random() - 0.5) * 12, 4, 92);
    ramUsed = clamp(ramUsed + (Math.random() - 0.5) * 0.4, 8.2, 28.5);
    dlKb = clamp(dlKb + (Math.random() - 0.46) * 950, 18, 18500);
    ulKb = clamp(ulKb + (Math.random() - 0.5) * 280, 8, 4200);
    cpuTemp = clamp(44 + cpuLoad * 0.42 + (Math.random() - 0.5) * 2, 36, 86);
    gpuTemp = clamp(39 + gpuLoad * 0.36 + (Math.random() - 0.5) * 2, 34, 82);

    smartTick += 1;
    if (smartTick >= 5 && settings.smartEnabled) {
      smartTick = 0;
      smartTemps = smartTemps.map((d) => ({
        ...d,
        tempC: clamp(d.tempC + Math.round((Math.random() - 0.5) * 2), 29, 64),
      }));
    }

    const snap = buildSnapshot();
    listeners.forEach((cb) => cb(snap));
  }

  function ensureRunning() {
    if (!timer) {
      timer = setInterval(tick, 1000);
    }
  }

  function emitNow() {
    const snap = buildSnapshot();
    listeners.forEach((cb) => cb(snap));
  }

  return {
    isElectron: false,
    async getSettings() {
      return settings;
    },
    async saveSettings(patch) {
      settings = {
        ...settings,
        ...patch,
        enabledModules: patch.enabledModules
          ? { ...settings.enabledModules, ...patch.enabledModules }
          : settings.enabledModules,
      };
      if (patch.advancedSensors === false) forcedStatus = "offline";
      if (patch.advancedSensors === true && forcedStatus === "offline") forcedStatus = "elevated";
      persistSettings(settings);
      emitNow();
      return settings;
    },
    async getTelemetry() {
      return buildSnapshot();
    },
    onTelemetry(cb) {
      listeners.add(cb);
      ensureRunning();
      cb(buildSnapshot());
      return () => {
        listeners.delete(cb);
        if (listeners.size === 0 && timer) {
          clearInterval(timer);
          timer = null;
        }
      };
    },
    async refreshDisks() {
      emitNow();
      return buildDisks();
    },
    async openDrive(letter) {
      return { ok: true, message: `Explorer → ${letter}\\` };
    },
    async setVolume(volume) {
      audioState.volume = clamp(Math.round(volume), 0, 100);
      if (audioState.volume > 0 && audioState.muted) audioState.muted = false;
      emitNow();
      return { volume: audioState.volume, muted: audioState.muted };
    },
    async toggleMute() {
      audioState.muted = !audioState.muted;
      emitNow();
      return { volume: audioState.volume, muted: audioState.muted };
    },
    async mediaControl(action) {
      const tracks = ["Lo-Fi Focus Radio", "Synthwave Coding Mix", "Ambient Telemetry 04"];
      const idx = tracks.indexOf(audioState.trackLabel);
      if (action === "playPause") {
        audioState.playing = !audioState.playing;
      } else if (action === "next") {
        audioState.trackLabel = tracks[(idx + 1) % tracks.length] ?? tracks[0]!;
        audioState.playing = true;
      } else if (action === "prev") {
        audioState.trackLabel = tracks[(idx - 1 + tracks.length) % tracks.length] ?? tracks[0]!;
        audioState.playing = true;
      }
      emitNow();
      return { playing: audioState.playing };
    },
    async launchTarget(kind, target) {
      if (kind === "url" && /^https?:\/\//i.test(target) && typeof window !== "undefined") {
        window.open(target, "_blank", "noopener,noreferrer");
      }
      return { ok: true, message: `${kind === "url" ? "URL" : "App"}: ${target}` };
    },
    async openExternal(url) {
      if (typeof window !== "undefined") {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    },
    async minimizeWindow() {},
    async closeToTray() {},
    async resizeHeight() {},
    async requestSensorElevation() {
      settings = { ...settings, advancedSensors: true };
      forcedStatus = "elevated";
      persistSettings(settings);
      emitNow();
      return { ok: true, status: "elevated" };
    },
    async setTaskScheduler(enabled) {
      settings = { ...settings, sensorsWithoutUac: enabled };
      persistSettings(settings);
      emitNow();
      return { ok: true };
    },
    async fetchCalendarUrl(url) {
      try {
        const res = await fetch(url);
        if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
        const ics = await res.text();
        return { ok: true, ics };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Network error" };
      }
    },
  };
}

let simulatorInstance: XcApi | null = null;

export function getXcBridge(): XcApi {
  if (typeof window !== "undefined" && window.xc) {
    return window.xc;
  }
  if (!simulatorInstance) {
    simulatorInstance = createBrowserSimulator();
  }
  return simulatorInstance;
}