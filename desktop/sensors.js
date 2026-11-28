const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { spawn, execFile } = require("node:child_process");
const { app } = require("electron");

const SIDECAR_PORT = 47821;
const SIDECAR_HOST = "127.0.0.1";
const TASK_NAME = "TopMonitorSensors";

function getTokenPath() {
  const dir = path.join(process.env.APPDATA || app.getPath("appData"), "TopMonitor");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "sensor.token");
}

function ensureToken() {
  const tokenPath = getTokenPath();
  if (fs.existsSync(tokenPath)) {
    const existing = fs.readFileSync(tokenPath, "utf8").trim();
    if (existing.length >= 32) return existing;
  }
  const token = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(tokenPath, token, { mode: 0o600 });
  return token;
}

function getSidecarExePath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "sidecar", "XC.Sensors.exe");
  }
  return path.join(__dirname, "sidecar", "bin", "publish", "XC.Sensors.exe");
}

function requestSidecar(method, endpoint, body) {
  const token = ensureToken();
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: SIDECAR_HOST,
        port: SIDECAR_PORT,
        path: endpoint,
        method,
        timeout: 2500,
        headers: {
          "X-XC-Token": token,
          ...(payload
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(payload),
              }
            : {}),
        },
      },
      (res) => {
        let raw = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(raw ? JSON.parse(raw) : { ok: true });
            } catch {
              resolve({ ok: true });
            }
          } else {
            reject(new Error(`Sidecar HTTP ${res.statusCode}: ${raw}`));
          }
        });
      },
    );
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error("Sidecar timeout")));
    if (payload) req.write(payload);
    req.end();
  });
}

async function isSidecarAlive() {
  try {
    const res = await requestSidecar("GET", "/health");
    return Boolean(res && res.ok);
  } catch {
    return false;
  }
}

async function startSidecar({ preferScheduledTask = false } = {}) {
  ensureToken();
  if (await isSidecarAlive()) return { ok: true, status: "elevated" };

  const exePath = getSidecarExePath();
  if (!fs.existsSync(exePath)) {
    return { ok: false, status: "basic", reason: "XC.Sensors.exe not found" };
  }

  if (preferScheduledTask) {
    const startedByTask = await new Promise((resolve) => {
      execFile("schtasks.exe", ["/Run", "/TN", TASK_NAME], (err) => resolve(!err));
    });
    if (startedByTask) {
      await new Promise((r) => setTimeout(r, 1200));
      if (await isSidecarAlive()) return { ok: true, status: "elevated" };
    }
  }

  // Launch elevated via PowerShell Start-Process -Verb RunAs (UAC prompt)
  await new Promise((resolve) => {
    const ps = spawn(
      "powershell.exe",
      [
        "-NoProfile",
        "-WindowStyle",
        "Hidden",
        "-Command",
        `Start-Process -FilePath '${exePath.replace(/'/g, "''")}' -Verb RunAs -WindowStyle Hidden`,
      ],
      { windowsHide: true },
    );
    ps.on("exit", () => resolve());
    ps.on("error", () => resolve());
  });

  for (let i = 0; i < 8; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (await isSidecarAlive()) return { ok: true, status: "elevated" };
  }
  return { ok: false, status: "basic" };
}

async function configureSidecar(config) {
  try {
    return await requestSidecar("POST", "/config", config);
  } catch {
    return { ok: false };
  }
}

async function stopSidecar() {
  try {
    await requestSidecar("POST", "/shutdown");
  } catch {
    // sidecar already stopped
  }
}

module.exports = {
  ensureToken,
  getSidecarExePath,
  isSidecarAlive,
  startSidecar,
  configureSidecar,
  stopSidecar,
  getSensors: () => requestSidecar("GET", "/sensors"),
  getSmart: () => requestSidecar("GET", "/smart"),
  getVolume: () => requestSidecar("GET", "/volume"),
  setVolume: (volume, muted) => requestSidecar("POST", "/volume", { volume, muted }),
  sendMediaKey: (action) => requestSidecar("POST", "/media", { action }),
  setTaskScheduler: (enabled) =>
    requestSidecar("POST", "/task-scheduler", {
      action: enabled ? "install" : "remove",
      exePath: getSidecarExePath(),
    }),
};