const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawn, execFile } = require("node:child_process");
const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  nativeImage,
  ipcMain,
  shell,
  screen,
} = require("electron");
const Store = require("electron-store");
const si = require("systeminformation");
const ical = require("node-ical");
const sensors = require("./sensors");
const { createPrivacyScanHandler } = require("./hardware-privacy.cjs");
const { createSlowSensorCache } = require("./slow-sensors.cjs");
const { runDesktopShortcut } = require("./windows-shortcuts.cjs");
const { createHardwareStartup } = require("./hardware-startup.cjs");
const { createLaunchTargetHandler } = require("./launch-target.cjs");

const store = new Store({
  name: "top-monitor-settings",
  defaults: {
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
      { id: "sd-1", label: "Terminal", kind: "app", target: "wt.exe" },
      { id: "sd-2", label: "Task Mgr", kind: "app", target: "taskmgr.exe" },
      { id: "sd-3", label: "Apprentice", kind: "url", target: "https://apprentice.technology" },
      { id: "sd-4", label: "Explorer", kind: "app", target: "explorer.exe" },
      { id: "sd-run", label: "Esegui", kind: "app", target: "win+r" },
    ],
    wizardCompleted: false,
    bounds: { width: 114, height: 740 },
  },
});

let mainWindow = null;
let trustedRendererUrl = null;
let tray = null;
let isQuitting = false;
let pollTimer = null;
let isWindowVisible = true;
let diskIoWorker = null;
let latestDisks = [];
let latestDiskIo = { active: false, totalReadMbPerSec: 0, totalWriteMbPerSec: 0, drives: [] };
let latestSmart = [];
let smartCounter = 0;
let cachedStaticInfo = null;
let latestTelemetry = null;
let pollInFlight = false;

function isTrustedLaunchUrl(value) {
  if (!trustedRendererUrl || typeof value !== "string") return false;
  try {
    const actual = new URL(value);
    const expected = new URL(trustedRendererUrl);
    if (expected.protocol === "file:") {
      return actual.protocol === "file:" && actual.pathname === expected.pathname;
    }
    return actual.origin === expected.origin;
  } catch {
    return false;
  }
}

function startDiskIoWorker() {
  if (diskIoWorker || !store.get("diskIoEnabled")) return;
  const psScript = `
    while ($true) {
      try {
        $samples = (Get-Counter '\\PhysicalDisk(*)\\Disk Read Bytes/sec','\\PhysicalDisk(*)\\Disk Write Bytes/sec' -ErrorAction SilentlyContinue).CounterSamples
        $map = @{}
        foreach ($s in $samples) {
          $inst = $s.InstanceName
          if (-not $map.ContainsKey($inst)) { $map[$inst] = @{ read = 0.0; write = 0.0 } }
          if ($s.Path -like '*Read Bytes*') { $map[$inst].read = [math]::Round($s.CookedValue / 1MB, 2) }
          if ($s.Path -like '*Write Bytes*') { $map[$inst].write = [math]::Round($s.CookedValue / 1MB, 2) }
        }
        $map | ConvertTo-Json -Compress
      } catch {}
      Start-Sleep -Seconds 5
    }
  `;
  diskIoWorker = spawn(
    "powershell.exe",
    ["-NoProfile", "-WindowStyle", "Hidden", "-Command", psScript],
    { windowsHide: true },
  );
  let buffer = "";
  diskIoWorker.stdout.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (!line.trim().startsWith("{")) continue;
      try {
        const parsed = JSON.parse(line);
        const total = parsed._Total || { read: 0, write: 0 };
        const drives = Object.entries(parsed)
          .filter(([name]) => name !== "_Total")
          .map(([device, vals]) => ({
            device,
            readMbPerSec: Number(vals.read || 0),
            writeMbPerSec: Number(vals.write || 0),
          }));
        latestDiskIo = {
          active: true,
          totalReadMbPerSec: Number(total.read || 0),
          totalWriteMbPerSec: Number(total.write || 0),
          drives,
        };
      } catch {
        // ignore malformed sample
      }
    }
  });
  diskIoWorker.on("exit", () => {
    diskIoWorker = null;
    latestDiskIo = { active: false, totalReadMbPerSec: 0, totalWriteMbPerSec: 0, drives: [] };
  });
}

function stopDiskIoWorker() {
  if (diskIoWorker) {
    try {
      diskIoWorker.kill();
    } catch {
      // ignore
    }
    diskIoWorker = null;
  }
  latestDiskIo = { active: false, totalReadMbPerSec: 0, totalWriteMbPerSec: 0, drives: [] };
}

async function queryWindowsDisks() {
  const includeRemovable = Boolean(store.get("includeRemovableDisks"));
  const lang = store.get("language") || "it";
  const defaultLocalLabel = lang === "it" ? "Disco locale" : "Local Disk";
  return new Promise((resolve) => {
    const filter = includeRemovable ? "DriveType=2 OR DriveType=3" : "DriveType=3";
    const psScript = [
      "$shellNames = @{}",
      "try {",
      "  $sh = New-Object -ComObject Shell.Application",
      "  foreach ($it in $sh.NameSpace(17).Items()) {",
      "    if ($it.Path -match '^([A-Za-z]:)\\\\?$') {",
      "      $shellNames[$Matches[1].ToUpper()] = ($it.Name -replace '\\s*\\([A-Za-z]:\\)\\s*$','').Trim()",
      "    }",
      "  }",
      "} catch {}",
      "$physMap = @{}",
      "try {",
      "  Get-Partition | Where-Object { $_.DriveLetter } | ForEach-Object {",
      "    $d = Get-Disk -Number $_.DiskNumber -ErrorAction SilentlyContinue",
      "    if ($d) { $physMap[($_.DriveLetter.ToString().ToUpper() + ':')] = $d.FriendlyName }",
      "  }",
      "} catch {}",
      `Get-CimInstance Win32_LogicalDisk -Filter "${filter}" | ForEach-Object {`,
      "  $id = $_.DeviceID.ToUpper()",
      "  $label = if ($shellNames.ContainsKey($id) -and $shellNames[$id]) { $shellNames[$id] } elseif ($_.VolumeName) { $_.VolumeName } else { '' }",
      "  [PSCustomObject]@{ DeviceID=$id; Label=$label; Size=$_.Size; FreeSpace=$_.FreeSpace; DriveType=$_.DriveType; Model=$physMap[$id] }",
      "} | ConvertTo-Json -Compress",
    ].join("; ");
    const ps = spawn("powershell.exe", ["-NoProfile", "-WindowStyle", "Hidden", "-Command", psScript], {
      windowsHide: true,
    });
    let out = "";
    ps.stdout.on("data", (d) => (out += d.toString("utf8")));
    ps.on("close", () => {
      try {
        const parsed = JSON.parse(out || "[]");
        const list = Array.isArray(parsed) ? parsed : [parsed];
        latestDisks = list
          .filter((d) => d && d.Size > 0)
          .map((d) => {
            const totalGb = Math.round(d.Size / 1073741824);
            const freeGb = Math.round((d.FreeSpace || 0) / 1073741824);
            const usedGb = Math.max(0, totalGb - freeGb);
            const usedPercent = totalGb > 0 ? Math.round((usedGb / totalGb) * 100) : 0;
            return {
              letter: d.DeviceID,
              label: (d.Label && String(d.Label).trim()) || defaultLocalLabel,
              usedGb,
              totalGb,
              freeGb,
              usedPercent,
              removable: d.DriveType === 2,
              ...(d.Model ? { smartDriveId: String(d.Model).trim() } : {}),
            };
          });
      } catch {
        // keep previous disks
      }
      resolve(latestDisks);
    });
  });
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

async function queryStaticHardware() {
  if (!cachedStaticInfo) {
    const [cpuInfo, gpuInfo] = await Promise.all([
      si.cpu(),
      slowGraphics.get(),
    ]);
    const primaryGpu = gpuInfo.controllers?.[0];
    cachedStaticInfo = {
      cpuName: `${cpuInfo.manufacturer} ${cpuInfo.brand}`.trim(),
      cores: cpuInfo.physicalCores || cpuInfo.cores || 1,
      threads: cpuInfo.cores || 1,
      gpuName: primaryGpu?.model || "Windows GPU",
      vramTotalGb: primaryGpu?.vram ? Number((primaryGpu.vram / 1024).toFixed(1)) : 0,
    };
  }
}

const fastWindowsNetwork = createSlowSensorCache(queryWindowsNetwork, 1000);
const slowGraphics = createSlowSensorCache(() => si.graphics());
const slowSidecar = createSlowSensorCache(async () => {
  let sidecarSensors = null;
  let sidecarAudio = { volume: 50, muted: false, playing: false, trackLabel: "Windows Audio" };
  let sensorStatus = store.get("advancedSensors") ? "basic" : "offline";

  if (store.get("advancedSensors")) {
    try {
      sidecarSensors = await sensors.getSensors();
      sensorStatus = "elevated";
      const vol = await sensors.getVolume();
      if (typeof vol.volume === "number") {
        sidecarAudio = { ...sidecarAudio, volume: vol.volume, muted: Boolean(vol.muted) };
      }
      smartCounter += 1;
      if (store.get("smartEnabled") && (smartCounter >= 1 || latestSmart.length === 0)) {
        smartCounter = 0;
        const smartRes = await sensors.getSmart();
        if (Array.isArray(smartRes.drives)) latestSmart = smartRes.drives;
      }
    } catch {
      sensorStatus = "basic";
    }
  }

  return { sidecarSensors, sidecarAudio, sensorStatus };
});

async function collectTelemetry() {
  await queryStaticHardware();

  const activeIface = process.platform === "win32" ? null : await si.networkInterfaceDefault();
  const [load, speed, mem, network, graphics, netIfaces] = await Promise.all([
    si.currentLoad(),
    si.cpuCurrentSpeed(),
    si.mem(),
    process.platform === "win32" ? fastWindowsNetwork.get() : si.networkStats(activeIface),
    slowGraphics.get(),
    process.platform === "win32" ? Promise.resolve([]) : si.networkInterfaces(),
  ]);

  const primaryGpu = graphics.controllers?.[0];
  const net = Array.isArray(network) ? network[0] : null;
  const adapter = netIfaces.find((n) => n.iface === activeIface);
  const { sidecarSensors, sidecarAudio, sensorStatus } = await slowSidecar.get();

  const usedGb = Number(((mem.total - mem.available) / 1073741824).toFixed(1));
  const totalGb = Number((mem.total / 1073741824).toFixed(1));
  store.set("hardwareAutoDetected", true);
  store.set("simulatedHardware", {
    cpuName: cachedStaticInfo.cpuName,
    cpuCores: cachedStaticInfo.cores,
    cpuThreads: cachedStaticInfo.threads,
    gpuName: cachedStaticInfo.gpuName,
    gpuVramTotalGb: cachedStaticInfo.vramTotalGb,
    ramTotalGb: totalGb,
    networkInterfaceName: Array.isArray(network) ? activeIface || "LAN —" : network.interfaceName,
  });

  return {
    timestamp: Date.now(),
    sensorStatus,
    cpu: {
      name: cachedStaticInfo.cpuName,
      loadPercent: Math.round(load.currentLoad || 0),
      clockGhz: speed.avg > 0 ? speed.avg : null,
      cores: cachedStaticInfo.cores,
      threads: cachedStaticInfo.threads,
    },
    gpu: {
      name: cachedStaticInfo.gpuName,
      clockGhz: primaryGpu?.clockCore > 0 ? primaryGpu.clockCore / 1000 : null,
      loadPercent: Math.round(primaryGpu?.utilizationGpu || sidecarSensors?.gpuLoad || 0),
      vramUsedGb: primaryGpu?.memoryUsed
        ? Number((primaryGpu.memoryUsed / 1024).toFixed(1))
        : 0,
      vramTotalGb: cachedStaticInfo.vramTotalGb,
      tempC: sidecarSensors?.gpuTempC ?? primaryGpu?.temperatureGpu ?? null,
    },
    ram: {
      usedGb,
      totalGb,
      usedPercent: totalGb > 0 ? Math.round((usedGb / totalGb) * 100) : 0,
    },
    network: Array.isArray(network) ? {
      interfaceName: [activeIface, adapter?.ifaceName].filter(Boolean).filter((v, i, all) => all.indexOf(v) === i).join(" · ") || "LAN —",
      localIp: adapter?.ip4 || "",
      downloadKbPerSec: Math.round(Math.max(0, (net?.rx_sec || 0) / 1024)),
      uploadKbPerSec: Math.round(Math.max(0, (net?.tx_sec || 0) / 1024)),
    } : network,
    thermals: {
      cpuTempC: sidecarSensors?.cpuTempC ?? null,
      gpuTempC: sidecarSensors?.gpuTempC ?? null,
      fans: Array.isArray(sidecarSensors?.fans) ? sidecarSensors.fans : [],
    },
    disks: latestDisks,
    smart: store.get("smartEnabled") ? latestSmart : [],
    diskIo: latestDiskIo,
    audio: sidecarAudio,
  };
}

function schedulePolling() {
  if (pollTimer) clearInterval(pollTimer);
  const intervalMs = 1000;
  pollTimer = setInterval(async () => {
    if (pollInFlight || !mainWindow || mainWindow.isDestroyed()) return;
    pollInFlight = true;
    try {
      const snap = latestTelemetry = await collectTelemetry();
      mainWindow.webContents.send("xc:telemetry", snap);
    } catch {
      // ignore transient telemetry errors
    } finally {
      pollInFlight = false;
    }
  }, intervalMs);
}

function createWindow() {
  const savedBounds = store.get("bounds") || { width: 114, height: 740 };
  mainWindow = new BrowserWindow({
    width: savedBounds.width,
    height: savedBounds.height,
    ...(typeof savedBounds.x === "number" ? { x: savedBounds.x } : {}),
    ...(typeof savedBounds.y === "number" ? { y: savedBounds.y } : {}),
    minWidth: 114,
    maxWidth: 1600,
    minHeight: 170,
    frame: false,
    transparent: false,
    backgroundColor: "#14161c",
    resizable: true,
    skipTaskbar: process.platform === "win32",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const startUrl = process.env.TOP_MONITOR_URL;
  const rendererPath = path.join(__dirname, "renderer", "index.html");
  trustedRendererUrl = startUrl || pathToFileURL(rendererPath).href;
  if (startUrl) {
    mainWindow.loadURL(startUrl);
  } else {
    mainWindow.loadFile(rendererPath);
  }

  mainWindow.on("show", () => {
    isWindowVisible = true;
    schedulePolling();
  });

  mainWindow.on("hide", () => {
    isWindowVisible = false;
    schedulePolling();
  });

  mainWindow.on("close", (event) => {
    if (!isQuitting && store.get("minimizeToTray")) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  const saveBounds = () => {
    if (!mainWindow) return;
    const b = mainWindow.getBounds();
    store.set("bounds", { x: b.x, y: b.y, width: b.width, height: b.height });
  };

  mainWindow.on("resized", saveBounds);
  mainWindow.on("moved", saveBounds);
}

function createTray() {
  const iconPath = path.join(__dirname, "assets", "tray-icon.png");
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
  tray.setToolTip("TOP MONITOR");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: "Mostra TOP MONITOR",
        click: () => {
          mainWindow?.show();
          mainWindow?.focus();
        },
      },
      { type: "separator" },
      {
        label: "Esci",
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]),
  );
  tray.on("click", () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) mainWindow.hide();
    else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

const ensureHardwareReady = createHardwareStartup({
  scanHardware: queryStaticHardware,
  scanDisks: queryWindowsDisks,
  primeNetwork: () => process.platform === "win32" ? fastWindowsNetwork.get() : Promise.resolve(),
  collectTelemetry: async () => latestTelemetry = await collectTelemetry(),
});

function registerIpc() {
  ipcMain.handle("xc:privacy-scan", createPrivacyScanHandler(() => mainWindow, isTrustedLaunchUrl));
ipcMain.handle("xc:get-settings", async () => {
    await ensureHardwareReady();
    return store.store;
  });
  ipcMain.handle("xc:save-settings", async (_ev, patch) => {
    const next = { ...store.store, ...patch };
    if (patch.enabledModules) {
      next.enabledModules = { ...store.get("enabledModules"), ...patch.enabledModules };
    }
    store.store = next;

    if ("autoStartWindows" in patch) {
      app.setLoginItemSettings({ openAtLogin: Boolean(patch.autoStartWindows) });
    }
    if ("diskIoEnabled" in patch) {
      if (patch.diskIoEnabled) startDiskIoWorker();
      else stopDiskIoWorker();
    }
    if ("includeRemovableDisks" in patch) {
      await queryWindowsDisks();
    }
    if ("smartEnabled" in patch || "advancedSensors" in patch) {
      await sensors.configureSidecar({
        smartEnabled: Boolean(next.smartEnabled),
        hardwareEnabled: Boolean(next.advancedSensors),
      });
    }
    return store.store;
  });

  ipcMain.handle("xc:get-telemetry", async () => {
    await ensureHardwareReady();
    return latestTelemetry;
  });
  ipcMain.handle("xc:refresh-disks", () => queryWindowsDisks());
  ipcMain.handle("xc:open-drive", async (_ev, letter) => {
    if (!/^[A-Za-z]:$/.test(letter)) return { ok: false };
    await shell.openPath(`${letter}\\`);
    return { ok: true };
  });
  ipcMain.handle("xc:set-volume", (_ev, volume) => sensors.setVolume(volume, false));
  ipcMain.handle("xc:toggle-mute", async () => {
    const cur = await sensors.getVolume();
    return sensors.setVolume(cur.volume ?? 50, !cur.muted);
  });
  ipcMain.handle("xc:media-control", (_ev, action) => sensors.sendMediaKey(action));
  ipcMain.handle(
    "xc:launch-target",
    createLaunchTargetHandler({
      getWindow: () => mainWindow,
      isTrustedUrl: isTrustedLaunchUrl,
      runDesktopShortcut,
      shell,
    }),
  );
  ipcMain.handle("xc:open-external", (_ev, url) => {
    if (/^(https?:\/\/|outlookcal:)/i.test(url)) return shell.openExternal(url);
    return undefined;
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
    return { ok: true, native: process.platform !== "win32" };
  });
  ipcMain.handle("xc:window-tray", () => mainWindow?.hide());
  ipcMain.handle("xc:window-resize-height", (_ev, rawHeight) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const workArea = screen.getDisplayMatching(mainWindow.getBounds()).workArea;
    const [width] = mainWindow.getSize();
    const clampedHeight = Math.max(120, Math.min(workArea.height - 40, Math.ceil(rawHeight)));
    mainWindow.setSize(width, clampedHeight, true);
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
  ipcMain.handle("xc:sensors-elevate", () =>
    sensors.startSidecar({ preferScheduledTask: Boolean(store.get("sensorsWithoutUac")) }),
  );
  ipcMain.handle("xc:sensors-task-scheduler", (_ev, enabled) =>
    sensors.setTaskScheduler(Boolean(enabled)),
  );
  ipcMain.handle("xc:calendar-fetch-url", async (_ev, url) => {
    try {
      const res = await fetch(url);
      if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
      const ics = await res.text();
      if (!/^BEGIN:VCALENDAR\s*$/m.test(ics.replace(/\r/g, "")) || !/^END:VCALENDAR\s*$/m.test(ics.replace(/\r/g, ""))) return { ok: false, error: "Serve un indirizzo iCal, non la pagina del calendario." };
      // Validate with node-ical
      ical.sync.parseICS(ics);
      return { ok: true, ics };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    registerIpc();
    if (process.platform === "win32") {
      try {
        app.setLoginItemSettings({ openAtLogin: Boolean(store.get("autoStartWindows")) });
      } catch (error) {
        console.error("Could not configure Windows startup", error);
      }
    }
    if (store.get("advancedSensors")) {
      void sensors.startSidecar({
        preferScheduledTask: Boolean(store.get("sensorsWithoutUac")),
      });
    }
    await ensureHardwareReady();
    createWindow();
    createTray();
    const slowDisks = createSlowSensorCache(queryWindowsDisks);
    setInterval(() => void slowDisks.get().catch(() => {}), 5000);
    if (store.get("diskIoEnabled")) startDiskIoWorker();
    schedulePolling();
  });

  app.on("before-quit", async () => {
    isQuitting = true;
    if (pollTimer) clearInterval(pollTimer);
    stopDiskIoWorker();
    await sensors.stopSidecar();
  });
}