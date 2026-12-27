const { app, BrowserWindow, Menu, Tray, dialog, ipcMain, nativeImage, net, screen, shell } = require("electron");
const { execFile } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const {
  TELEMETRY_POLL_MS,
  DISK_REFRESH_TICKS,
  createDiskIoTracker,
  queryNvidiaSmi,
  queryWindowsStaticHardware,
  queryWindowsDisksAndPhysical,
  queryWindowsLiveMetrics,
} = require("./windows-telemetry.cjs");

const { createPrivacyScanHandler } = require("./hardware-privacy.cjs");
const { createSlowSensorCache } = require("./slow-sensors.cjs");
const { runDesktopShortcut } = require("./windows-shortcuts.cjs");
const { createHardwareStartup } = require("./hardware-startup.cjs");
const { createLaunchTargetHandler } = require("./launch-target.cjs");
const { createStartupLogger, createLoopbackHandler, listenLoopback } = require("./loopback-server.cjs");

let PORT = 20000 + ([...app.getName()].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0) % 12000);
let HOST = `127.0.0.1:${PORT}`;
const DIST = path.join(__dirname, "dist");
const SERVER = ["index.mjs", "index.js"].map((f) => path.join(DIST, "server", f)).find((f) => fs.existsSync(f));
const CLIENT = SERVER ? path.join(DIST, "client") : DIST;
const startupLog = createStartupLogger(() => path.join(app.getPath("userData"), "startup.log"));

process.on("uncaughtException", (err) => startupLog.error("uncaughtException", err));
process.on("unhandledRejection", (reason) => startupLog.error("unhandledRejection", reason));

const DEFAULT_SETTINGS = {
  expandedModules: [],
  layoutHistory: { entries: [{ order: ["analogClock", "weather", "cpu", "gpu", "ram", "network", "calendar", "monthCalendar", "clock", "virtualDesktops", "sensorStatus", "thermals", "diskIo", "disks", "streamDeck", "privacy"], savedAt: null }], index: 0 },
  language: "it",
  accentColor: "#EAB308",
  verticalColumns: 1,
  horizontalRows: 2,
  enabledModules: {
    clock: true,
    analogClock: true,
    weather: true,
    cpu: true,
    gpu: true,
    ram: true,
    network: true,
    thermals: false,
    disks: false,
    diskIo: false,
    calendar: true,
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
    { id: "sd-1", label: "Terminal", kind: "app", target: process.platform === "win32" ? "wt.exe" : process.platform === "darwin" ? "/System/Applications/Utilities/Terminal.app" : "x-terminal-emulator" },
    { id: "sd-2", label: "Apprentice", kind: "url", target: "https://apprentice.technology" },
    ...(process.platform === "win32" ? [{ id: "sd-run", label: "Esegui", kind: "app", target: "win+r" }] : []),
  ],
  wizardCompleted: false,
};

let settings = { ...DEFAULT_SETTINGS, enabledModules: { ...DEFAULT_SETTINGS.enabledModules } };
let mainWindow = null;
let tray = null;
let isQuitting = false;
let pollTimer = null;
let pollInFlight = false;
let pollTickCount = 0;
let latestDisks = [];
let latestSmart = [];
let staticWindowsHw = null;
let latestTelemetry = null;
const windowsDiskIoTracker = createDiskIoTracker();
let prevCpuTimes = null;
let prevNetSample = null;
let audioState = { volume: 65, muted: false, playing: false, trackLabel: "System Audio" };

function settingsPath() {
  return path.join(app.getPath("userData"), "top-monitor-settings.json");
}

function loadSettings() {
  try {
    const raw = fs.readFileSync(settingsPath(), "utf8");
    const parsed = JSON.parse(raw);
    settings = {
      ...DEFAULT_SETTINGS,
      ...parsed,
      enabledModules: { ...DEFAULT_SETTINGS.enabledModules, ...(parsed.enabledModules || {}) },
    };
  } catch {
    settings = { ...DEFAULT_SETTINGS, enabledModules: { ...DEFAULT_SETTINGS.enabledModules } };
  }
}

function saveSettings(patch) {
  settings = {
    ...settings,
    ...patch,
    enabledModules: { ...settings.enabledModules, ...(patch.enabledModules || {}) },
  };
  try {
    fs.mkdirSync(app.getPath("userData"), { recursive: true });
    fs.writeFileSync(settingsPath(), JSON.stringify(settings, null, 2), "utf8");
  } catch {
    // ignore disk write errors
  }
  if (typeof patch.autoStartWindows === "boolean" && (process.platform === "win32" || process.platform === "darwin")) {
    try {
      app.setLoginItemSettings({ openAtLogin: patch.autoStartWindows });
    } catch {
      // ignore login item errors
    }
  }
  if (typeof patch.includeRemovableDisks === "boolean") {
    void queryDisks();
  }
  if (patch.diskIoEnabled === false) {
    windowsDiskIoTracker.reset();
  }
  return settings;
}

function sampleCpuPercent() {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    idle += cpu.times.idle;
    total += cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.irq + cpu.times.idle;
  }
  let load = 0;
  if (prevCpuTimes && total > prevCpuTimes.total) {
    const dIdle = idle - prevCpuTimes.idle;
    const dTotal = total - prevCpuTimes.total;
    load = Math.max(0, Math.min(100, Math.round((1 - dIdle / dTotal) * 100)));
  }
  prevCpuTimes = { idle, total };
  const first = cpus[0];
  return {
    name: staticWindowsHw?.cpu?.name || (first ? first.model.trim() : "CPU"),
    loadPercent: load,
    clockGhz: process.platform === "win32" ? null : (first && first.speed > 0 ? first.speed / 1000 : null),
    cores: staticWindowsHw?.cpu?.cores || cpus.length || 1,
    threads: staticWindowsHw?.cpu?.threads || cpus.length || 1,
  };
}

function getPrimaryNetInterface() {
  const ifaces = os.networkInterfaces();
  for (const [name, list] of Object.entries(ifaces)) {
    if (!list) continue;
    for (const addr of list) {
      if (addr.family === "IPv4" && !addr.internal) {
        return { interfaceName: name, localIp: addr.address };
      }
    }
  }
  return { interfaceName: "LAN", localIp: "127.0.0.1" };
}

let previousWindowsNetwork = null;

function queryWindowsNetwork() {
  const script = `
    [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
    $adapters = @(Get-NetAdapter | Where-Object { $_.Status -eq 'Up' })
    $routes = @(Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Sort-Object @{Expression={ $_.RouteMetric + $_.InterfaceMetric }})
    $adapter = $null
    foreach ($route in $routes) {
      $adapter = $adapters | Where-Object { $_.ifIndex -eq $route.ifIndex } | Select-Object -First 1
      if ($adapter) { break }
    }
    if (-not $adapter) { $adapter = $adapters | Sort-Object @{Expression={ -not $_.HardwareInterface }}, ifIndex | Select-Object -First 1 }
    if ($adapter) {
      $stats = $adapter | Get-NetAdapterStatistics
      [PSCustomObject]@{ id=$adapter.ifIndex; name=$adapter.Name; description=$adapter.InterfaceDescription; rx=$stats.ReceivedBytes; tx=$stats.SentBytes } | ConvertTo-Json -Compress
    }
  `;
  return new Promise((resolve) => {
    execFile("powershell.exe", ["-NoProfile", "-WindowStyle", "Hidden", "-Command", script], { windowsHide: true, timeout: 5000 }, (error, stdout) => {
      const offline = { interfaceName: "LAN —", localIp: "", downloadKbPerSec: 0, uploadKbPerSec: 0 };
      try {
        if (error) throw error;
        const adapter = JSON.parse(stdout);
        const now = Date.now();
        let downloadKbPerSec = 0;
        let uploadKbPerSec = 0;
        if (previousWindowsNetwork?.id === adapter.id && now > previousWindowsNetwork.ts) {
          const seconds = (now - previousWindowsNetwork.ts) / 1000;
          downloadKbPerSec = Math.max(0, (adapter.rx - previousWindowsNetwork.rx) / 1024 / seconds);
          uploadKbPerSec = Math.max(0, (adapter.tx - previousWindowsNetwork.tx) / 1024 / seconds);
        }
        previousWindowsNetwork = { id: adapter.id, rx: adapter.rx, tx: adapter.tx, ts: now };
        resolve({
          interfaceName: [adapter.name, adapter.description].filter(Boolean).join(" · "),
          localIp: "",
          downloadKbPerSec: Math.round(downloadKbPerSec),
          uploadKbPerSec: Math.round(uploadKbPerSec),
        });
      } catch {
        previousWindowsNetwork = null;
        resolve(offline);
      }
    });
  });
}

function sampleLinuxNetKb(interfaceName) {
  try {
    const text = fs.readFileSync("/proc/net/dev", "utf8");
    let rx = 0;
    let tx = 0;
    for (const line of text.split("\n").slice(2)) {
      const parts = line.trim().split(/[:\s]+/);
      if (parts.length < 10 || parts[0] !== interfaceName) continue;
      rx += Number(parts[1] || 0);
      tx += Number(parts[9] || 0);
    }
    const now = Date.now();
    let dl = 0;
    let ul = 0;
    if (prevNetSample?.interfaceName === interfaceName && now > prevNetSample.ts) {
      const dt = (now - prevNetSample.ts) / 1000;
      dl = Math.max(0, Math.round((rx - prevNetSample.rx) / 1024 / dt));
      ul = Math.max(0, Math.round((tx - prevNetSample.tx) / 1024 / dt));
    }
    prevNetSample = { rx, tx, ts: now, interfaceName };
    return { downloadKbPerSec: dl, uploadKbPerSec: ul };
  } catch {
    return { downloadKbPerSec: 0, uploadKbPerSec: 0 };
  }
}

function queryDisks() {
  const defaultLabel = settings.language === "it" ? "Disco locale" : "Local Disk";
  return new Promise((resolve) => {
    if (process.platform === "win32") {
      queryWindowsDisksAndPhysical(settings.includeRemovableDisks, defaultLabel).then((res) => {
        if (res) {
          if (res.disks.length > 0) latestDisks = res.disks;
          if (res.smart.length > 0) latestSmart = res.smart;
        }
        resolve(latestDisks);
      });
      return;
    }

    execFile("df", ["-kP"], { timeout: 4000 }, (_err, stdout) => {
      const seen = new Set();
      const result = [];
      for (const line of String(stdout || "").split("\n").slice(1)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 6) continue;
        const fsName = parts[0];
        const totalKb = Number(parts[1] || 0);
        const usedKb = Number(parts[2] || 0);
        const availKb = Number(parts[3] || 0);
        const mount = parts.slice(5).join(" ");
        if (!fsName.startsWith("/") || totalKb < 1048576 || seen.has(mount)) continue;
        if (mount.startsWith("/System/Volumes/") && mount !== "/System/Volumes/Data") continue;
        seen.add(mount);
        const totalGb = Math.round(totalKb / 1048576);
        const usedGb = Math.round(usedKb / 1048576);
        const freeGb = Math.round(availKb / 1048576);
        const label = mount === "/" ? (process.platform === "darwin" ? "Macintosh HD" : "Root") : path.basename(mount);
        const removable = mount.startsWith("/Volumes/") || mount.startsWith("/media/") || mount.startsWith("/run/media/");
        if (removable && !settings.includeRemovableDisks) continue;
        result.push({
          letter: mount,
          label,
          usedGb,
          totalGb,
          freeGb,
          usedPercent: totalGb > 0 ? Math.round((usedGb / totalGb) * 100) : 0,
          removable,
        });
      }
      if (result.length > 0) latestDisks = result;
      resolve(latestDisks);
    });
  });
}

const fastWindowsNetwork = createSlowSensorCache(queryWindowsNetwork, 1000);
const slowWindowsSensors = createSlowSensorCache(async () => {
 const nvidiaGpu = await queryNvidiaSmi();
 const liveMetrics = await queryWindowsLiveMetrics({
  includeDiskIo: Boolean(settings.diskIoEnabled), includeGpuFallback: !nvidiaGpu,
  diskLabelsByLetter: Object.fromEntries(latestDisks.map(d => [d.letter, d.label])),
  diskIoTracker: windowsDiskIoTracker,
 });
 return { nvidiaGpu, liveMetrics };
});
const slowDiskScan = createSlowSensorCache(queryDisks);
async function buildTelemetry() {
  const cpu = sampleCpuPercent();
  const totalMemGb = Number((os.totalmem() / 1073741824).toFixed(1));
  const freeMemGb = Number((os.freemem() / 1073741824).toFixed(1));
  const usedMemGb = Number(Math.max(0, totalMemGb - freeMemGb).toFixed(1));
  const netInfo = getPrimaryNetInterface();

  let network;
  let gpu = {
    name: `${process.platform === "darwin" ? "Apple / Metal" : process.platform === "win32" ? "Windows" : "Linux"} GPU`,
    loadPercent: 0,
    vramUsedGb: 0,
    vramTotalGb: 0,
    tempC: null,
    clockGhz: null,
  };
  let thermals = { cpuTempC: null, gpuTempC: null, fans: [] };
  let diskIo = { active: settings.diskIoEnabled, totalReadMbPerSec: 0, totalWriteMbPerSec: 0, drives: [] };

  if (process.platform === "win32") {
    if (!staticWindowsHw) {
      staticWindowsHw = await queryWindowsStaticHardware();
    }
    const [winNet, { nvidiaGpu, liveMetrics }] = await Promise.all([
      fastWindowsNetwork.get(), slowWindowsSensors.get(),
    ]);
    cpu.name = staticWindowsHw?.cpu?.name || cpu.name;
    cpu.cores = staticWindowsHw?.cpu?.cores || cpu.cores;
    cpu.threads = staticWindowsHw?.cpu?.threads || cpu.threads;
    cpu.clockGhz = liveMetrics.cpuClockGhz;
    network = winNet;
    diskIo = liveMetrics.diskIo;
    if (nvidiaGpu) {
      gpu = nvidiaGpu;
    } else {
      gpu = {
        name: staticWindowsHw?.gpu?.name || "Windows GPU",
        clockGhz: null,
        loadPercent: liveMetrics.gpuLoad ?? 0,
        vramUsedGb: liveMetrics.gpuVramUsedGb ?? 0,
        vramTotalGb: staticWindowsHw?.gpu?.vramTotalGb ?? 0,
        tempC: liveMetrics.gpuTempC ?? null,
      };
    }
    if (gpu.tempC == null && liveMetrics.gpuTempC != null) gpu.tempC = liveMetrics.gpuTempC;
    thermals = {
      cpuTempC: settings.advancedSensors ? liveMetrics.cpuTempC : null,
      gpuTempC: settings.advancedSensors ? gpu.tempC : null,
      fans: [],
    };
  } else {
    network = {
      ...netInfo,
      ...(process.platform === "linux" ? sampleLinuxNetKb(netInfo.interfaceName) : { downloadKbPerSec: 0, uploadKbPerSec: 0 }),
    };
  }

  if (cpu.name && totalMemGb > 0) {
    saveSettings({
      hardwareAutoDetected: true,
      simulatedHardware: {
        cpuName: cpu.name,
        cpuCores: cpu.cores,
        cpuThreads: cpu.threads,
        gpuName: gpu.name,
        gpuVramTotalGb: gpu.vramTotalGb || 0,
        ramTotalGb: totalMemGb,
        networkInterfaceName: network.interfaceName,
      },
    });
  }

  return {
    timestamp: Date.now(),
    sensorStatus: settings.advancedSensors ? "basic" : "offline",
    cpu,
    gpu,
    ram: {
      usedGb: usedMemGb,
      totalGb: totalMemGb,
      usedPercent: totalMemGb > 0 ? Math.round((usedMemGb / totalMemGb) * 100) : 0,
    },
    network,
    thermals,
    disks: latestDisks,
    smart: settings.smartEnabled ? latestSmart : [],
    diskIo,
    audio: { ...audioState },
  };
}

const server = http.createServer(
  createLoopbackHandler({
    host: () => HOST,
    clientDir: CLIENT,
    serverEntry: SERVER,
    logger: startupLog,
    localHome: true,
  }),
);

function setupTray() {
  const iconDataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAWElEQVR42mNgGAWjYBSMglEwCogF/xkYGP4Tqm4/sQYQBv8ZGBj+E6puP7EGEAb/GRgY/hOqbj+xBhAG/xkYGP4Tqm4/sQYQBv8ZGBj+E6puP7EGEAb/GRgY/gMApA4g2eR6xF0AAAAASUVORK5CYII=";
  try {
    const fileIcon = nativeImage.createFromPath(path.join(__dirname, "assets", process.platform === "win32" ? "tray-icon.ico" : "tray-icon.png"));
    tray = new Tray(fileIcon.isEmpty() ? nativeImage.createFromDataURL(iconDataUrl) : fileIcon);
    tray.setToolTip("TOP MONITOR");
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: "Mostra TOP MONITOR", click: () => { mainWindow?.show(); mainWindow?.focus(); } },
        { type: "separator" },
        { label: "Esci", click: () => { isQuitting = true; app.quit(); } },
      ]),
    );
    tray.on("click", () => {
      if (mainWindow?.isVisible()) mainWindow.hide();
      else { mainWindow?.show(); mainWindow?.focus(); }
    });
  } catch {
    tray = null;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    // Compact first run; keep the previous launch width for saved multi-column layouts.
    width: settings.verticalColumns === 1 ? 114 : 221,
    height: 640,
    minWidth: 114,
    minHeight: 170,
    frame: false,
    resizable: true,
    skipTaskbar: process.platform === "win32",
    backgroundColor: "#12151e",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadURL(`http://${HOST}/`);
  mainWindow.webContents.on("did-fail-load", (_event, code, desc, url) => {
    startupLog.error(`did-fail-load (${code}): ${desc} @ ${url}`);
  });
  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    startupLog.error(`render-process-gone: ${details.reason} (exitCode=${details.exitCode})`);
  });
  mainWindow.webContents.on("console-message", (_event, level, message, line, sourceId) => {
    if (level >= 2) startupLog.error(`renderer console[${level}]: ${message} (${sourceId}:${line})`);
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith("https://top-monitor.lovable.app/support")) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });
  mainWindow.on("close", (event) => {
    if (!isQuitting && settings.minimizeToTray && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  const pushTelemetry = async () => {
    if (pollInFlight || !mainWindow || mainWindow.isDestroyed()) return;
    pollInFlight = true;
    try {
      pollTickCount += 1;
      if (pollTickCount % DISK_REFRESH_TICKS === 0) {
        void slowDiskScan.get().catch(() => {});
      }
      const snapshot = latestTelemetry = await buildTelemetry();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("xc:telemetry", snapshot);
      }
    } catch {
      // ignore transient telemetry errors
    } finally {
      pollInFlight = false;
    }
  };
  try { if (settings.showOnAllDesktops) mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true }); } catch {}
  mainWindow.webContents.on("did-finish-load", () => {
    void pushTelemetry();
  });
  pollTimer = setInterval(() => {
    void pushTelemetry();
  }, TELEMETRY_POLL_MS);
}

const ensureHardwareReady = createHardwareStartup({
  scanHardware: async () => {
    sampleCpuPercent();
    if (process.platform === "win32") staticWindowsHw = await queryWindowsStaticHardware();
  },
  scanDisks: queryDisks,
  primeNetwork: () => process.platform === "win32" ? fastWindowsNetwork.get() : Promise.resolve(),
  collectTelemetry: async () => latestTelemetry = await buildTelemetry(),
  onError: (error) => startupLog.error("Initial telemetry unavailable; polling will retry", error),
});

ipcMain.handle("xc:privacy-scan", createPrivacyScanHandler(() => mainWindow, isTrustedLaunchUrl));
ipcMain.handle("xc:get-settings", async () => {
  await ensureHardwareReady();
  return settings;
});
ipcMain.handle("xc:save-settings", (_e, patch) => saveSettings(patch || {}));
ipcMain.handle("xc:get-telemetry", async () => {
  await ensureHardwareReady();
  return latestTelemetry;
});
ipcMain.handle("xc:refresh-disks", () => queryDisks());
ipcMain.handle("xc:open-drive", async (_e, letter) => {
  const target = process.platform === "win32" && /^[A-Za-z]:$/.test(letter) ? `${letter}\\` : letter;
  const err = await shell.openPath(target);
  return { ok: !err, message: err || undefined };
});
ipcMain.handle("xc:open-external", (_e, url) => {
  if (/^https?:\/\//i.test(url)) return shell.openExternal(url);
  return Promise.resolve();
});
function isTrustedLaunchUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" && url.hostname === "127.0.0.1" && url.port === String(PORT);
  } catch {
    return false;
  }
}

ipcMain.handle(
  "xc:launch-target",
  createLaunchTargetHandler({
    getWindow: () => mainWindow,
    isTrustedUrl: isTrustedLaunchUrl,
    runDesktopShortcut,
    shell,
  }),
);
ipcMain.handle("xc:set-volume", (_e, volume) => {
  audioState.volume = Math.max(0, Math.min(100, Math.round(Number(volume) || 0)));
  if (audioState.volume > 0) audioState.muted = false;
  if (process.platform === "darwin") execFile("osascript", ["-e", `set volume output volume ${audioState.volume}`], () => {});
  else if (process.platform === "linux") execFile("pactl", ["set-sink-volume", "@DEFAULT_SINK@", `${audioState.volume}%`], () => {});
  return { volume: audioState.volume, muted: audioState.muted };
});
ipcMain.handle("xc:toggle-mute", () => {
  audioState.muted = !audioState.muted;
  if (process.platform === "darwin") execFile("osascript", ["-e", `set volume output muted ${audioState.muted}`], () => {});
  else if (process.platform === "linux") execFile("pactl", ["set-sink-mute", "@DEFAULT_SINK@", audioState.muted ? "1" : "0"], () => {});
  return { volume: audioState.volume, muted: audioState.muted };
});
ipcMain.handle("xc:media-control", (_e, action) => {
  if (action === "playPause") audioState.playing = !audioState.playing;
  return { playing: audioState.playing };
});
ipcMain.handle("xc:window-maximize", (event) => {
  if (!mainWindow || mainWindow.isDestroyed() || event.sender !== mainWindow.webContents || event.senderFrame !== mainWindow.webContents.mainFrame) return false;
  if (mainWindow.isMaximized()) mainWindow.unmaximize(); else mainWindow.maximize();
  return mainWindow.isMaximized();
});
ipcMain.handle("xc:window-minimize", () => mainWindow?.minimize());
ipcMain.handle("xc:set-all-desktops", (_e, enabled) => {
  const value = enabled === true;
  try { mainWindow?.setVisibleOnAllWorkspaces(value, { visibleOnFullScreen: true }); } catch {}
  saveSettings({ showOnAllDesktops: value });
  return { ok: true, native: process.platform !== "win32" };
});
ipcMain.handle("xc:window-tray", () => {
  if (settings.minimizeToTray && tray) mainWindow?.hide();
  else { isQuitting = true; app.quit(); }
});
ipcMain.handle("xc:window-resize-height", (_e, height) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const [w] = mainWindow.getSize();
  mainWindow.setSize(w, Math.max(170, Math.min(1100, Math.round(Number(height) || 640))));
});
let menuWindowBounds = null;
ipcMain.handle("xc:window-resize-width", (event, rawWidth, temporary) => {
  if (!mainWindow || mainWindow.isDestroyed() || event.sender !== mainWindow.webContents || event.senderFrame !== mainWindow.webContents.mainFrame) return;
  const bounds = mainWindow.getBounds();
  const [currentWidth, height] = mainWindow.getSize();
  const workArea = screen.getDisplayMatching(bounds).workArea;
  if (temporary === false && menuWindowBounds) {
    const original = menuWindowBounds;
    menuWindowBounds = null;
    mainWindow.setBounds({ ...original, height }, false);
    return;
  }
  if (temporary === true && !menuWindowBounds) menuWindowBounds = { ...bounds };
  if (temporary === undefined) menuWindowBounds = null; // Explicit layout choice wins.
  const requested = Number(rawWidth);
  const maxWidth = Math.max(114, Math.min(1400, workArea.width - 16));
  const width = Math.max(114, Math.min(maxWidth, Math.round(Number.isFinite(requested) ? requested : currentWidth)));
  if (temporary === true) {
    const x = Math.max(workArea.x + 5, Math.min(bounds.x, workArea.x + workArea.width - width - 5));
    mainWindow.setBounds({ ...bounds, x, width }, false);
  } else {
    mainWindow.setSize(width, height, true);
  }
});
ipcMain.handle("xc:sensors-elevate", () => ({ ok: false, status: "basic" }));
ipcMain.handle("xc:sensors-task-scheduler", () => ({ ok: true }));
ipcMain.handle("xc:calendar-fetch-url", async (_e, url) => {
  try {
    const res = await net.fetch(url);
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const ics = await res.text();
    if (!/^BEGIN:VCALENDAR\s*$/m.test(ics.replace(/\r/g, "")) || !/^END:VCALENDAR\s*$/m.test(ics.replace(/\r/g, ""))) return { ok: false, error: "Serve un indirizzo iCal, non la pagina del calendario." };
    return { ok: true, ics };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

app.on("web-contents-created", (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    const own = `${URL.parse(contents.getURL())?.origin}/`;
    if (url === "about:blank" || url.startsWith(own) || url.startsWith(`blob:${own}`)) return { action: "allow" };
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
});

if (!app.requestSingleInstanceLock()) app.exit(0);
app.on("second-instance", () => {
  if (mainWindow?.isMinimized()) mainWindow.restore();
  mainWindow?.show();
  mainWindow?.focus();
});
app.on("before-quit", () => {
  isQuitting = true;
  if (pollTimer) clearInterval(pollTimer);
});
app.on("window-all-closed", () => {
  if (isQuitting || !tray) app.quit();
});
app.whenReady().then(async () => {
  startupLog.info(`Starting TOP MONITOR v${app.getVersion()} on ${process.platform} ${os.release()} (server=${SERVER ? "yes" : "no"})`);
  loadSettings();
  if (process.platform === "win32") {
    try {
      app.setLoginItemSettings({ openAtLogin: Boolean(settings.autoStartWindows) });
    } catch (error) {
      startupLog.error("Could not configure Windows startup", error);
    }
  }
  void ensureHardwareReady();
  setupTray();
  try {
    PORT = await listenLoopback(server, PORT, startupLog);
    HOST = `127.0.0.1:${PORT}`;
    startupLog.info(`Loopback server listening on http://${HOST}/`);
    createWindow();
  } catch (error) {
    startupLog.error("Could not bind local server", error);
    dialog.showErrorBox(app.getName(), "Impossibile avviare il servizio locale. Chiudi TOP MONITOR e riprova. Il dettaglio è nel registro di avvio.");
    app.quit();
  }
});