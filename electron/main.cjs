const { app, BrowserWindow, Menu, Tray, dialog, ipcMain, nativeImage, net, shell } = require("electron");
const { execFile, spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { Readable, pipeline } = require("node:stream");
const { pathToFileURL } = require("node:url");
const {
  TELEMETRY_POLL_MS,
  DISK_REFRESH_TICKS,
  createDiskIoTracker,
  queryNvidiaSmi,
  queryWindowsStaticHardware,
  queryWindowsDisksAndPhysical,
  queryWindowsLiveMetrics,
} = require("./windows-telemetry.cjs");

const { runDesktopShortcut } = require("./windows-shortcuts.cjs");
const { createHardwareStartup } = require("./hardware-startup.cjs");

const PORT = 20000 + ([...app.getName()].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0) % 12000);
const HOST = `127.0.0.1:${PORT}`;
const DIST = path.join(__dirname, "dist");
const SERVER = ["index.mjs", "index.js"].map((f) => path.join(DIST, "server", f)).find((f) => fs.existsSync(f));
const CLIENT = SERVER ? path.join(DIST, "client") : DIST;

const DEFAULT_SETTINGS = {
  language: "it",
  accentColor: "#EAB308",
  verticalColumns: 2,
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
    streamDeck: false,
    virtualDesktops: false,
    sensorStatus: true,
  },
  advancedSensors: true,
  sensorsWithoutUac: false,
  smartEnabled: true,
  includeRemovableDisks: false,
  diskIoEnabled: true,
  autoStartWindows: false,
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
    const diskLabelsByLetter = Object.fromEntries(latestDisks.map((d) => [d.letter, d.label]));
    const nvidiaGpu = await queryNvidiaSmi();
    const [winNet, liveMetrics] = await Promise.all([
      queryWindowsNetwork(),
      queryWindowsLiveMetrics({
        includeDiskIo: Boolean(settings.diskIoEnabled),
        includeGpuFallback: !nvidiaGpu,
        diskLabelsByLetter,
        diskIoTracker: windowsDiskIoTracker,
      }),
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
        tempC: null,
      };
    }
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

async function fileResponse(file, range) {
  const { size } = fs.statSync(file);
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(range ?? "") ?? [];
  const start = from ? Number(from) : Math.max(size - Number(to || size), 0);
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  const partial = Boolean(from || to) && start <= end;
  const response = await net.fetch(pathToFileURL(file).href, partial ? { headers: { range: `bytes=${start}-${end}` } } : undefined);
  const type = response.headers.get("content-type") ?? "application/octet-stream";
  const headers = { "content-type": type, "accept-ranges": "bytes", "content-length": String(partial ? end - start + 1 : size) };
  if (partial) headers["content-range"] = `bytes ${start}-${end}/${size}`;
  return new Response(response.body, { status: partial ? 206 : 200, headers });
}

let appServer;
async function respond(req) {
  const url = new URL(req.url, `http://${HOST}`);
  // Support and managed sign-in require the published server, never local secrets.
  if (url.pathname === "/support" || url.pathname.startsWith("/support/")) {
    return Response.redirect(`https://monitor.apprentice.technology${url.pathname}${url.search}`, 302);
  }
  const file = path.join(CLIENT, decodeURIComponent(url.pathname));
  if (file.startsWith(CLIENT + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    return fileResponse(file, req.headers.range);
  }
  if (!SERVER) return fileResponse(path.join(CLIENT, "index.html"));
  appServer ??= (await import(pathToFileURL(SERVER).href)).default;
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) headers.set(name, String(value));
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request(url, { method: req.method, headers, body });
  const response = await appServer.fetch(request, {}, { waitUntil() {}, passThroughOnException() {} });
  const responseHeaders = new Headers(response.headers);
  for (const name of ["content-encoding", "content-length", "transfer-encoding"]) responseHeaders.delete(name);
  return new Response(response.body, { status: response.status, headers: responseHeaders });
}

const server = http.createServer(async (req, res) => {
  const site = req.headers["sec-fetch-site"];
  const navigation = req.method === "GET" && req.headers["sec-fetch-mode"] === "navigate" && req.headers["sec-fetch-dest"] === "document";
  if (req.headers.host !== HOST || (site && site !== "same-origin" && site !== "none" && !navigation)) return res.writeHead(403).end();
  try {
    const response = await respond(req);
    const headers = Object.fromEntries(response.headers);
    const cookies = response.headers.getSetCookie();
    if (cookies.length) headers["set-cookie"] = cookies;
    res.writeHead(response.status, headers);
    if (response.body) pipeline(Readable.fromWeb(response.body), res, () => {});
    else res.end();
  } catch (error) {
    console.error(error);
    res.writeHead(500).end(String(error));
  }
});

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
    // Default window: two 100 px squares, gap and chrome.
    width: 221,
    height: 640,
    minWidth: 221,
    minHeight: 170,
    frame: false,
    resizable: true,
    backgroundColor: "#12151e",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.loadURL(`http://${HOST}/`);
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith("https://monitor.apprentice.technology/support")) {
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
        void queryDisks();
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
  primeNetwork: () => process.platform === "win32" ? queryWindowsNetwork() : Promise.resolve(),
  collectTelemetry: async () => latestTelemetry = await buildTelemetry(),
});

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
ipcMain.handle("xc:launch-target", async (_e, { kind, target }) => {
  if (kind === "url") {
    if (/^https?:\/\//i.test(target)) await shell.openExternal(target);
    return { ok: true };
  }
  if (kind === "app" && String(target).startsWith("desktop:")) {
    return runDesktopShortcut(target.slice(8), { platform: process.platform, window: mainWindow });
  }
  try {
    if (process.platform === "win32" && String(target || "").trim().toLowerCase() === "win+r") {
      spawn("explorer.exe", ["shell:::{2559a1f3-21d7-11d4-bdaf-00c04f60b9f0}"], { detached: true, stdio: "ignore" }).unref();
      return { ok: true };
    }
    if (fs.existsSync(target)) {
      await shell.openPath(target);
    } else {
      spawn(target, [], { detached: true, stdio: "ignore", shell: process.platform === "win32" }).unref();
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, message: String(err) };
  }
});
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
ipcMain.handle("xc:sensors-elevate", () => ({ ok: false, status: "basic" }));
ipcMain.handle("xc:sensors-task-scheduler", () => ({ ok: true }));
ipcMain.handle("xc:calendar-fetch-url", async (_e, url) => {
  try {
    const res = await net.fetch(url);
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    return { ok: true, ics: await res.text() };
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
  loadSettings();
  await ensureHardwareReady();
  setupTray();
  server.once("error", (error) => {
    dialog.showErrorBox(app.getName(), `Could not start: port ${PORT} is in use (${error.code}).`);
    app.quit();
  });
  server.listen(PORT, "127.0.0.1", createWindow);
});