const { execFile } = require("node:child_process");
const { readdir } = require("node:fs/promises");
const IDS = ["devices", "camera", "microphone", "location", "firewall", "protection", "encryption", "identifiers"];
function run(file, args) {
  return new Promise((resolve) => execFile(file, args, { windowsHide: true, timeout: 15000, maxBuffer: 256 * 1024, shell: false }, (error, stdout) => resolve(error ? null : stdout.trim())));
}
// Fixed read-only queries; return counts/states, never device identifiers or app paths.
const WINDOWS_QUERY = String.raw`
$r = @{}
try { $r.devices = @(Get-CimInstance Win32_PnPEntity -ErrorAction Stop | Where-Object { $_.PNPClass -in @('Camera','Image','AudioEndpoint','MEDIA','USB','Bluetooth') }).Count } catch {}
foreach ($pair in @(@('camera','webcam'),@('microphone','microphone'),@('location','location'))) {
  try {
    $path = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\' + $pair[1]
    $values = @((Get-ItemProperty $path -ErrorAction Stop).Value)
    $values += @(Get-ChildItem $path -Recurse -ErrorAction Stop | ForEach-Object { (Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue).Value })
    $known = @($values | Where-Object { $_ -in @('Allow','Deny') })
    if ($known.Count -gt 0) { $r[$pair[0]] = [bool]($known -contains 'Allow') }
  } catch {}
}
try { $profiles = @(Get-NetFirewallProfile -ErrorAction Stop); if ($profiles.Count -gt 0) { $r.firewall = [bool](@($profiles | Where-Object { -not $_.Enabled }).Count -eq 0) } } catch {}
try { $s = Get-MpComputerStatus -ErrorAction Stop; $r.protection = [bool]($s.AntivirusEnabled -and $s.RealTimeProtectionEnabled) } catch {}
try { $v = Get-BitLockerVolume -MountPoint $env:SystemDrive -ErrorAction Stop; if ($v) { $r.encryption = [bool]($v.ProtectionStatus -eq 'On') } } catch {}
$r | ConvertTo-Json -Compress
`;
function windowsChecks(raw) {
  return IDS.map((id) => {
    const value = raw?.[id];
    if (id === "devices" && Number.isInteger(value) && value >= 0) return { id, level: "ok", count: value };
    if (typeof value !== "boolean") return { id, level: "unknown" };
    if (["camera", "microphone", "location"].includes(id)) return { id, level: value ? "warn" : "ok" };
    return { id, level: value ? "ok" : id === "firewall" ? "crit" : "warn" };
  });
}
function binaryState(output, on, off, critical = false) {
  if (output && on.test(output)) return "ok";
  if (output && off.test(output)) return critical ? "crit" : "warn";
  return "unknown";
}
async function scanHardwarePrivacy(platform = process.platform) {
  let checks = IDS.map((id) => ({ id, level: "unknown" }));
  if (platform === "win32") {
    const output = await run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", WINDOWS_QUERY]);
    try { checks = windowsChecks(JSON.parse(output)); } catch {}
  } else if (platform === "darwin") {
    const [firewall, encryption, protection, devices] = await Promise.all([
      run("/usr/libexec/ApplicationFirewall/socketfilterfw", ["--getglobalstate"]),
      run("/usr/bin/fdesetup", ["status"]),
      run("/usr/sbin/spctl", ["--status"]),
      run("/usr/sbin/system_profiler", ["SPCameraDataType", "SPAudioDataType", "SPUSBDataType", "-json"]),
    ]);
    let count;
    try { const data = JSON.parse(devices); count = Object.values(data).reduce((n, items) => n + (Array.isArray(items) ? items.length : 0), 0); } catch {}
    checks = checks.map((c) => c.id === "firewall" ? { ...c, level: binaryState(firewall, /enabled|State = 1/i, /disabled|State = 0/i, true) }
      : c.id === "encryption" ? { ...c, level: binaryState(encryption, /FileVault is On/i, /FileVault is Off/i) }
      : c.id === "protection" ? { ...c, level: binaryState(protection, /assessments enabled/i, /assessments disabled/i) }
      : c.id === "devices" && count !== undefined ? { ...c, level: "ok", count } : c);
  } else if (platform === "linux") {
    const [ufw, firewalld, devices] = await Promise.all([
      run("ufw", ["status"]), run("firewall-cmd", ["--state"]),
      readdir("/sys/bus/usb/devices").catch(() => null),
    ]);
    // An absent/disabled firewall frontend does not prove there are no nftables rules.
    const firewall = (ufw && /Status: active/i.test(ufw)) || firewalld === "running" ? "ok" : "unknown";
    checks = checks.map((c) => c.id === "firewall" ? { ...c, level: firewall } : c.id === "devices" && devices ? { ...c, level: "ok", count: devices.filter((name) => !name.includes(":" ) && !name.startsWith("usb")).length } : c);
  }
  return { source: "desktop", scannedAt: Date.now(), checks };
}
function createPrivacyScanHandler(getWindow, isTrustedUrl, scan = scanHardwarePrivacy) {
  let pending = null;
  return (event) => {
    const win = getWindow();
    if (!win || win.isDestroyed() || event?.sender !== win.webContents || !event.senderFrame || event.senderFrame !== win.webContents.mainFrame || !isTrustedUrl(event.senderFrame.url)) throw new Error("Untrusted privacy scan caller");
    if (!pending) pending = Promise.resolve().then(() => scan()).finally(() => { pending = null; });
    return pending;
  };
}
module.exports = { scanHardwarePrivacy, createPrivacyScanHandler, windowsChecks, binaryState };