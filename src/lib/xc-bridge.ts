import type {
  DiskInfo,
  SensorStatus,
  SimulatedHardwareProfile,
  TelemetrySnapshot,
  WidgetSettings,
  XcApi,
} from "./top-monitor-types";
import { calendarUrlIssue, isCalendarContent } from "./calendar-source";
import { unavailablePrivacyReport } from "./hardware-privacy";
import { detectBrowserHardwareProfile } from "./hardware-detect";

const SETTINGS_STORAGE_KEY = "top-monitor-settings-v1";

export const DEFAULT_SIMULATED_HARDWARE: SimulatedHardwareProfile = {
  cpuName: "AMD Ryzen 9 7900X",
  cpuCores: 12,
  cpuThreads: 24,
  gpuName: "NVIDIA RTX 4070 SUPER",
  gpuVramTotalGb: 12,
  ramTotalGb: 32,
  networkInterfaceName: "Ethernet · Realtek PCIe 5GbE Family Controller",
};

export function normalizeSimulatedHardware(
  input?: Partial<SimulatedHardwareProfile> | null,
): SimulatedHardwareProfile {
  const cpuCores = Math.max(1, Math.min(256, Math.round(Number(input?.cpuCores) || DEFAULT_SIMULATED_HARDWARE.cpuCores)));
  const rawThreads = Math.round(Number(input?.cpuThreads) || DEFAULT_SIMULATED_HARDWARE.cpuThreads);
  const cpuThreads = Math.max(cpuCores, Math.min(512, rawThreads));
  const gpuVramTotalGb = Math.max(1, Math.min(192, Number(input?.gpuVramTotalGb) || DEFAULT_SIMULATED_HARDWARE.gpuVramTotalGb));
  const ramTotalGb = Math.max(2, Math.min(1024, Number(input?.ramTotalGb) || DEFAULT_SIMULATED_HARDWARE.ramTotalGb));
  return {
    cpuName: input?.cpuName?.trim() || DEFAULT_SIMULATED_HARDWARE.cpuName,
    cpuCores,
    cpuThreads,
    gpuName: input?.gpuName?.trim() || DEFAULT_SIMULATED_HARDWARE.gpuName,
    gpuVramTotalGb: Number(gpuVramTotalGb.toFixed(1)),
    ramTotalGb: Number(ramTotalGb.toFixed(1)),
    networkInterfaceName:
      input?.networkInterfaceName?.trim() || DEFAULT_SIMULATED_HARDWARE.networkInterfaceName,
  };
}

export function createDefaultSettings(): WidgetSettings {
  return {
    expandedModules: [],
    layoutOrientation: "vertical",
    verticalColumns: 1,
    horizontalRows: 2,
    simulatedHardware: { ...DEFAULT_SIMULATED_HARDWARE },
    runShortcutMigrated: true,
    language: "it",
    accentColor: "#EAB308",
    enabledModules: {
      clock: true,
      analogClock: false,
      weather: true,
      cpu: true,
      gpu: true,
      ram: true,
      network: true,
      thermals: false,
      disks: false,
      diskIo: false,
      calendar: false,
      monthCalendar: true,
      privacy: false,
      streamDeck: false,
      virtualDesktops: false,
      sensorStatus: false,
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
      { id: "tz-sf", label: "San Francisco", timeZone: "America/Los_Angeles" },
      { id: "tz-macao", label: "Macao", timeZone: "Asia/Macau" },
      { id: "tz-ny", label: "New York", timeZone: "America/New_York" },
    ],
    calendarMode: "none",
    calendarUrl: "",
    calendarFileName: "",
    calendarIcsContent: "",
    calendarLinkUrl: "https://calendar.google.com",
    calendarAgendaDays: 1,
    showOnAllDesktops: false,
    streamDeckButtons: [
      { id: "sd-1", label: "Terminal", kind: "app", target: "wt.exe" },
      { id: "sd-2", label: "Task Mgr", kind: "app", target: "taskmgr.exe" },
      { id: "sd-3", label: "Apprentice", kind: "url", target: "https://apprentice.technology" },
      { id: "sd-4", label: "Explorer", kind: "app", target: "explorer.exe" },
      { id: "sd-run", label: "Esegui", kind: "app", target: "win+r" },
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
      if (!raw) {
        const detected = normalizeSimulatedHardware(
          detectBrowserHardwareProfile(DEFAULT_SIMULATED_HARDWARE),
        );
        const firstRun: WidgetSettings = {
          ...defaults,
          simulatedHardware: detected,
          hardwareAutoDetected: true,
        };
        persistSettings(firstRun);
        return firstRun;
      }
      const parsed = JSON.parse(raw) as Partial<WidgetSettings>;
      const baseButtons = Array.isArray(parsed.streamDeckButtons)
        ? parsed.streamDeckButtons
        : defaults.streamDeckButtons;
      const hasRun = baseButtons.some(
        (btn) => btn.id === "sd-run" || btn.target.trim().toLowerCase() === "win+r",
      );
      const streamDeckButtons =
        !parsed.runShortcutMigrated && !hasRun
          ? [...baseButtons, { id: "sd-run", label: "Esegui", kind: "app" as const, target: "win+r" }]
          : baseButtons;
      const needsAutoDetect = !parsed.hardwareAutoDetected && !parsed.simulatedHardware;
      const resolvedHardware = needsAutoDetect
        ? normalizeSimulatedHardware(detectBrowserHardwareProfile(DEFAULT_SIMULATED_HARDWARE))
        : normalizeSimulatedHardware(parsed.simulatedHardware);
      return {
        ...defaults,
        ...parsed,
        simulatedHardware: resolvedHardware,
        hardwareAutoDetected: true,
        streamDeckButtons,
        runShortcutMigrated: true,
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

  let lastSlowSnapshot: TelemetrySnapshot | null = null;
  let slowAt = -Infinity;
  function buildSnapshot(): TelemetrySnapshot {
    const status = currentStatus();
    const elevated = status === "elevated";
    const hw = normalizeSimulatedHardware(settings.simulatedHardware);
    const ramUsedClamped = clamp(ramUsed, hw.ramTotalGb * 0.18, hw.ramTotalGb * 0.92);
    const vramUsed = Number(
      clamp((0.22 + (gpuLoad / 100) * 0.56) * hw.gpuVramTotalGb, 0.4, hw.gpuVramTotalGb).toFixed(1),
    );
    const readC = settings.diskIoEnabled ? Number((Math.random() * 48 + 3.2).toFixed(2)) : 0;
    const writeC = settings.diskIoEnabled ? Number((Math.random() * 24 + 1.1).toFixed(2)) : 0;
    const readD = settings.diskIoEnabled ? Number((Math.random() * 16 + 0.4).toFixed(2)) : 0;
    const writeD = settings.diskIoEnabled ? Number((Math.random() * 9 + 0.2).toFixed(2)) : 0;

    const snapshot: TelemetrySnapshot = {
      timestamp: Date.now(),
      sensorStatus: status,
      cpu: {
        name: hw.cpuName,
        loadPercent: Math.round(cpuLoad),
        clockGhz: null,
        cores: hw.cpuCores,
        threads: hw.cpuThreads,
      },
      gpu: {
        name: hw.gpuName,
        clockGhz: null,
        loadPercent: Math.round(gpuLoad),
        vramUsedGb: vramUsed,
        vramTotalGb: hw.gpuVramTotalGb,
        tempC: elevated ? Math.round(gpuTemp) : null,
      },
      ram: {
        usedGb: Number(ramUsedClamped.toFixed(1)),
        totalGb: hw.ramTotalGb,
        usedPercent: Math.round((ramUsedClamped / hw.ramTotalGb) * 100),
      },
      network: {
        interfaceName: hw.networkInterfaceName,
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
    if (!lastSlowSnapshot || Date.now() - slowAt >= 5000) {
      slowAt = Date.now(); lastSlowSnapshot = snapshot;
    } else {
      snapshot.thermals = status === "offline" ? { cpuTempC: null, gpuTempC: null, fans: [] } : lastSlowSnapshot.thermals;
      snapshot.gpu.tempC = snapshot.thermals.gpuTempC;
      snapshot.disks = lastSlowSnapshot.disks;
      snapshot.smart = settings.smartEnabled ? lastSlowSnapshot.smart : [];
      snapshot.diskIo = settings.diskIoEnabled ? lastSlowSnapshot.diskIo : { active: false, totalReadMbPerSec: 0, totalWriteMbPerSec: 0, drives: [] };
    }
    return snapshot;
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
    async scanHardwarePrivacy() { return unavailablePrivacyReport("browser"); },
    async getSettings() {
      return settings;
    },
    async saveSettings(patch) {
      settings = {
        ...settings,
        ...patch,
        simulatedHardware: normalizeSimulatedHardware(
          patch.simulatedHardware ?? settings.simulatedHardware,
        ),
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
      if (kind === "app" && target.trim().toLowerCase() === "win+r") {
        return { ok: true, message: "Esegui (Win+R) · attivo su Windows Desktop" };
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
    async resizeWidth() {},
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
      if (calendarUrlIssue(url)) return { ok: false, error: "Serve un indirizzo iCal, non la pagina del calendario." };
      try {
        const res = await fetch(url);
        if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
        const ics = await res.text();
        if (!isCalendarContent(ics)) return { ok: false, error: "La risposta non è un calendario iCal." };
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