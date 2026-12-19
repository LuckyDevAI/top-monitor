const { execFile } = require("node:child_process");
const fs = require("node:fs");

const TELEMETRY_POLL_MS = 1000;
const DISK_REFRESH_TICKS = 5;

function runPowerShell(script, timeout = 5000) {
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-WindowStyle", "Hidden", "-Command", script],
      { windowsHide: true, timeout },
      (error, stdout) => {
        if (error || !stdout) resolve("");
        else resolve(stdout.trim());
      },
    );
  });
}

function normalizeBusType(busType, mediaType) {
  const bus = String(busType || "");
  const media = String(mediaType || "");
  if (/nvme/i.test(bus)) return "NVMe";
  if (/hdd/i.test(media)) return "HDD";
  if (/sata/i.test(bus)) return "SATA";
  if (/ssd/i.test(media)) return "SSD";
  return "SATA";
}

function mhzToGhz(value) {
  const mhz = Number(value);
  return Number.isFinite(mhz) && mhz > 0 ? mhz / 1000 : null;
}

function parseNvidiaSmiCsv(stdout) {
  const lines = String(stdout || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  let best = null;
  for (const line of lines) {
    const parts = line.split(",").map((p) => p.trim());
    if (parts.length < 5) continue;
    const name = parts[0];
    const loadRaw = Number(parts[1]);
    const usedMiB = Number(parts[2]);
    const totalMiB = Number(parts[3]);
    const tempRaw = Number(parts[4]);
    if (!name || !Number.isFinite(totalMiB) || totalMiB <= 0) continue;
    const candidate = {
      name,
      loadPercent: Number.isFinite(loadRaw) ? Math.max(0, Math.min(100, Math.round(loadRaw))) : 0,
      vramUsedGb: Number.isFinite(usedMiB) && usedMiB >= 0 ? Number((usedMiB / 1024).toFixed(1)) : 0,
      vramTotalGb: Number((totalMiB / 1024).toFixed(1)),
      tempC: Number.isFinite(tempRaw) && tempRaw > 0 && tempRaw < 130 ? Math.round(tempRaw) : null,
      clockGhz: mhzToGhz(parts[5]),
      _totalMiB: totalMiB,
    };
    if (!best || candidate._totalMiB > best._totalMiB) best = candidate;
  }
  if (!best) return null;
  const { _totalMiB, ...gpu } = best;
  return gpu;
}

function parseWindowsStaticHardware(stdout) {
  try {
    const data = JSON.parse(stdout || "{}");
    const cpu = data.cpu
      ? {
          name: String(data.cpu.name || "").replace(/\s+/g, " ").trim(),
          cores: Number(data.cpu.cores) > 0 ? Math.round(Number(data.cpu.cores)) : 0,
          threads: Number(data.cpu.threads) > 0 ? Math.round(Number(data.cpu.threads)) : 0,
          maxClockGhz: Number(data.cpu.maxClockMhz) > 0 ? Number((Number(data.cpu.maxClockMhz) / 1000).toFixed(2)) : 0,
        }
      : null;
    const vramBytes = Number(data.gpu?.vramBytes || 0);
    const gpu = data.gpu?.name
      ? {
          name: String(data.gpu.name).trim(),
          vramTotalGb: vramBytes > 0 ? Number((vramBytes / 1073741824).toFixed(1)) : 0,
        }
      : null;
    return { cpu, gpu };
  } catch {
    return { cpu: null, gpu: null };
  }
}

function parseWindowsDisksPayload(stdout, defaultLabel) {
  const parsed = JSON.parse(stdout || "{}");
  const logicalRaw = Array.isArray(parsed.logical) ? parsed.logical : parsed.logical ? [parsed.logical] : [];
  const physicalRaw = Array.isArray(parsed.physical) ? parsed.physical : parsed.physical ? [parsed.physical] : [];

  const disks = logicalRaw
    .filter((d) => d && Number(d.Size) > 0)
    .map((d) => {
      const totalGb = Math.round(Number(d.Size) / 1073741824);
      const freeGb = Math.round(Number(d.FreeSpace || 0) / 1073741824);
      const usedGb = Math.max(0, totalGb - freeGb);
      const hasDiskNum = d.DiskNumber !== null && d.DiskNumber !== undefined && d.DiskNumber !== "";
      return {
        letter: String(d.DeviceID).toUpperCase(),
        label: (d.Label && String(d.Label).trim()) || defaultLabel,
        usedGb,
        totalGb,
        freeGb,
        usedPercent: totalGb > 0 ? Math.round((usedGb / totalGb) * 100) : 0,
        removable: Number(d.DriveType) === 2,
        ...(hasDiskNum ? { smartDriveId: `disk-${d.DiskNumber}` } : {}),
      };
    });

  const smart = physicalRaw
    .filter((p) => p && p.FriendlyName && !/^usb$/i.test(String(p.BusType || "")))
    .map((p, idx) => {
      const tempVal = p.Temperature !== null && p.Temperature !== undefined ? Number(p.Temperature) : NaN;
      return {
        id: `disk-${p.DeviceId ?? idx}`,
        name: String(p.FriendlyName).trim(),
        bus: normalizeBusType(p.BusType, p.MediaType),
        tempC: Number.isFinite(tempVal) && tempVal > 0 && tempVal < 120 ? Math.round(tempVal) : null,
        health: /healthy|ok/i.test(String(p.HealthStatus || "Healthy")) ? "OK" : "WARN",
      };
    });

  return { disks, smart };
}

function parseThermalKelvin(values) {
  const list = Array.isArray(values) ? values : values ? [values] : [];
  let maxC = null;
  for (const raw of list) {
    let k = Number(raw);
    if (!Number.isFinite(k) || k <= 0) continue;
    if (k > 1000) k /= 10;
    const c = Math.round(k - 273.15);
    if (c >= 20 && c <= 115 && (maxC === null || c > maxC)) maxC = c;
  }
  return maxC;
}

function pickHardwareMonitorTemps(values) {
  const list = (Array.isArray(values) ? values : values ? [values] : [])
    .map((v) => ({ id: String(v?.id ?? "").toLowerCase(), name: String(v?.name ?? ""), value: Number(v?.value) }))
    .filter((v) => Number.isFinite(v.value) && v.value >= 10 && v.value <= 125);
  const pick = (match, preferred) => {
    const group = list.filter((v) => match.test(v.id));
    if (!group.length) return null;
    const best = group.filter((v) => preferred.test(v.name));
    return Math.round(Math.max(...(best.length ? best : group).map((v) => v.value)));
  };
  return {
    cpuTempC: pick(/\/(amdcpu|intelcpu|cpu)\//, /package|tctl|tdie|cpu/i),
    gpuTempC: pick(/\/(gpu-amd|gpu-nvidia|gpu-intel|atigpu|nvidiagpu|gpu)\//, /gpu core|core|edge/i),
  };
}

function createDiskIoTracker() {
  let previous = null;
  return {
    reset() {
      previous = null;
    },
    compute(samples, now, labelsByLetter = {}) {
      const list = Array.isArray(samples) ? samples : samples ? [samples] : [];
      const current = new Map();
      for (const item of list) {
        if (!item || !item.name) continue;
        const readBytes = Number(item.readBytes);
        const writeBytes = Number(item.writeBytes);
        if (!Number.isFinite(readBytes) || !Number.isFinite(writeBytes)) continue;
        current.set(String(item.name), { readBytes, writeBytes });
      }
      if (!previous || now <= previous.ts) {
        previous = { ts: now, byName: current };
        return { active: true, totalReadMbPerSec: 0, totalWriteMbPerSec: 0, drives: [] };
      }
      const seconds = (now - previous.ts) / 1000;
      const calcRate = (curr, prev) => {
        if (!curr || !prev || curr < prev) return 0;
        return Number(((curr - prev) / 1048576 / seconds).toFixed(2));
      };
      const prevTotal = previous.byName.get("_Total");
      const currTotal = current.get("_Total");
      let totalRead = calcRate(currTotal?.readBytes, prevTotal?.readBytes);
      let totalWrite = calcRate(currTotal?.writeBytes, prevTotal?.writeBytes);

      const drives = [];
      for (const [name, vals] of current.entries()) {
        if (!/^[A-Za-z]:$/.test(name)) continue;
        const prev = previous.byName.get(name);
        if (!prev) continue;
        const readMbPerSec = calcRate(vals.readBytes, prev.readBytes);
        const writeMbPerSec = calcRate(vals.writeBytes, prev.writeBytes);
        const upper = name.toUpperCase();
        const label = labelsByLetter[upper];
        drives.push({
          device: label ? `${upper} ${label}` : upper,
          readMbPerSec,
          writeMbPerSec,
        });
      }
      if (!currTotal && drives.length > 0) {
        totalRead = Number(drives.reduce((acc, d) => acc + d.readMbPerSec, 0).toFixed(2));
        totalWrite = Number(drives.reduce((acc, d) => acc + d.writeMbPerSec, 0).toFixed(2));
      }
      drives.sort((a, b) => (b.readMbPerSec + b.writeMbPerSec) - (a.readMbPerSec + a.writeMbPerSec) || a.device.localeCompare(b.device));
      previous = { ts: now, byName: current };
      return {
        active: true,
        totalReadMbPerSec: totalRead,
        totalWriteMbPerSec: totalWrite,
        drives: drives.slice(0, 4),
      };
    },
  };
}

let nvidiaSmiPath;

function resolveNvidiaSmiPath() {
  if (nvidiaSmiPath !== undefined) return nvidiaSmiPath;
  const candidates = [
    "C:\\Windows\\System32\\nvidia-smi.exe",
    "C:\\Program Files\\NVIDIA Corporation\\NVSMI\\nvidia-smi.exe",
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      nvidiaSmiPath = candidate;
      return nvidiaSmiPath;
    }
  }
  nvidiaSmiPath = "nvidia-smi";
  return nvidiaSmiPath;
}

function queryNvidiaSmi() {
  const bin = resolveNvidiaSmiPath();
  if (!bin) return Promise.resolve(null);
  return new Promise((resolve) => {
    execFile(
      bin,
      ["--query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu,clocks.current.graphics", "--format=csv,noheader,nounits"],
      { windowsHide: true, timeout: 3000 },
      (error, stdout) => {
        if (error) {
          if (error.code === "ENOENT") nvidiaSmiPath = null;
          resolve(null);
          return;
        }
        resolve(parseNvidiaSmiCsv(stdout));
      },
    );
  });
}

async function queryWindowsStaticHardware() {
  const script = `
    [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
    $cpu = Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1
    $gpus = @()
    try {
      Get-ItemProperty 'HKLM:\\SYSTEM\\ControlSet001\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}\\0*' -ErrorAction SilentlyContinue | ForEach-Object {
        $n = $_.DriverDesc
        $mem = $_.'HardwareInformation.qwMemorySize'
        if ($mem -is [byte[]] -and $mem.Length -ge 8) { $mem = [BitConverter]::ToUInt64($mem, 0) }
        if (-not $mem) {
          $m32 = $_.'HardwareInformation.MemorySize'
          if ($m32 -is [byte[]] -and $m32.Length -ge 4) { $mem = [BitConverter]::ToUInt32($m32, 0) }
          elseif ($m32) { $mem = [double]$m32 }
        }
        if ($n) { $gpus += [PSCustomObject]@{ name = [string]$n; vramBytes = [double]($mem -as [double]) } }
      }
    } catch {}
    if ($gpus.Count -eq 0) {
      Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | ForEach-Object {
        if ($_.Name) { $gpus += [PSCustomObject]@{ name = [string]$_.Name; vramBytes = [double]($_.AdapterRAM -as [double]) } }
      }
    }
    $bestGpu = $gpus | Where-Object { $_.name -notmatch 'Microsoft Basic|Indirect|Virtual|Parsec|Citrix' } | Sort-Object vramBytes -Descending | Select-Object -First 1
    if (-not $bestGpu) { $bestGpu = $gpus | Sort-Object vramBytes -Descending | Select-Object -First 1 }
    [PSCustomObject]@{
      cpu = if ($cpu) { [PSCustomObject]@{ name = [string]$cpu.Name; cores = [int]$cpu.NumberOfCores; threads = [int]$cpu.NumberOfLogicalProcessors; maxClockMhz = [int]$cpu.MaxClockSpeed } } else { $null }
      gpu = $bestGpu
    } | ConvertTo-Json -Depth 4 -Compress
  `;
  return parseWindowsStaticHardware(await runPowerShell(script, 6000));
}

async function queryWindowsDisksAndPhysical(includeRemovable, defaultLabel) {
  const filter = includeRemovable ? "DriveType=2 OR DriveType=3" : "DriveType=3";
  const script = `
    [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
    $shellNames = @{}
    try {
      $sh = New-Object -ComObject Shell.Application
      foreach ($it in $sh.NameSpace(17).Items()) {
        if ($it.Path -match '^([A-Za-z]:)\\\\?$') {
          $shellNames[$Matches[1].ToUpper()] = ($it.Name -replace '\\s*\\([A-Za-z]:\\)\\s*$','').Trim()
        }
      }
    } catch {}
    $partMap = @{}
    try {
      Get-Partition -ErrorAction SilentlyContinue | Where-Object { $_.DriveLetter } | ForEach-Object {
        $partMap[($_.DriveLetter.ToString().ToUpper() + ':')] = [int]$_.DiskNumber
      }
    } catch {}
    $physical = @()
    try {
      Get-PhysicalDisk -ErrorAction SilentlyContinue | ForEach-Object {
        $temp = $null
        try {
          $rel = $_ | Get-StorageReliabilityCounter -ErrorAction SilentlyContinue
          if ($rel -and $rel.Temperature -gt 0 -and $rel.Temperature -lt 120) { $temp = [int]$rel.Temperature }
        } catch {}
        $physical += [PSCustomObject]@{
          DeviceId = [string]$_.DeviceId
          FriendlyName = [string]$_.FriendlyName
          BusType = [string]$_.BusType
          MediaType = [string]$_.MediaType
          HealthStatus = [string]$_.HealthStatus
          Temperature = $temp
        }
      }
    } catch {}
    if ($physical.Count -eq 0) {
      try {
        Get-Disk -ErrorAction SilentlyContinue | ForEach-Object {
          $physical += [PSCustomObject]@{
            DeviceId = [string]$_.Number
            FriendlyName = [string]$_.FriendlyName
            BusType = [string]$_.BusType
            MediaType = ''
            HealthStatus = [string]$_.HealthStatus
            Temperature = $null
          }
        }
      } catch {}
    }
    $logical = @(Get-CimInstance Win32_LogicalDisk -Filter "${filter}" -ErrorAction SilentlyContinue | ForEach-Object {
      $id = $_.DeviceID.ToUpper()
      $lbl = if ($shellNames.ContainsKey($id) -and $shellNames[$id]) { $shellNames[$id] } elseif ($_.VolumeName) { $_.VolumeName } else { '' }
      $dn = if ($partMap.ContainsKey($id)) { $partMap[$id] } else { $null }
      [PSCustomObject]@{ DeviceID = $id; Label = $lbl; Size = [double]$_.Size; FreeSpace = [double]$_.FreeSpace; DriveType = [int]$_.DriveType; DiskNumber = $dn }
    })
    [PSCustomObject]@{ logical = $logical; physical = $physical } | ConvertTo-Json -Depth 4 -Compress
  `;
  const out = await runPowerShell(script, 8000);
  if (!out) return null;
  try {
    return parseWindowsDisksPayload(out, defaultLabel);
  } catch {
    return null;
  }
}

async function queryWindowsLiveMetrics({ includeDiskIo, includeGpuFallback, diskLabelsByLetter, diskIoTracker }) {
  const script = `
    [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
    $diskIo = @()
    if (${includeDiskIo ? "$true" : "$false"}) {
      try {
        $diskIo = @(Get-CimInstance Win32_PerfRawData_PerfDisk_LogicalDisk -ErrorAction SilentlyContinue | ForEach-Object {
          [PSCustomObject]@{ name = [string]$_.Name; readBytes = [double]$_.DiskReadBytesPersec; writeBytes = [double]$_.DiskWriteBytesPersec }
        })
      } catch {}
    }
    $gpuLoad = $null
    $gpuVramBytes = $null
    if (${includeGpuFallback ? "$true" : "$false"}) {
      try {
        $eng = @(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction SilentlyContinue)
        if ($eng.Count -gt 0) {
          $byType = @{}
          foreach ($e in $eng) {
            if ($e.Name -match 'engtype_([^_]+)') { $k = $Matches[1] } else { $k = 'other' }
            if (-not $byType.ContainsKey($k)) { $byType[$k] = 0.0 }
            $byType[$k] += [double]$e.UtilizationPercentage
          }
          $maxPct = ($byType.Values | Measure-Object -Maximum).Maximum
          if ($null -ne $maxPct) { $gpuLoad = [math]::Min(100, [math]::Max(0, [math]::Round($maxPct))) }
        }
        $mem = @(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUAdapterMemory -ErrorAction SilentlyContinue)
        if ($mem.Count -gt 0) {
          $gpuVramBytes = [double](($mem | Measure-Object -Property DedicatedUsage -Sum).Sum)
        }
      } catch {}
    }
    $cpuClockMhz = $null
    try { $cpuClockMhz = (Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1).CurrentClockSpeed } catch {}
    $temps = @()
    try {
      $temps = @(Get-CimInstance Win32_PerfFormattedData_Counters_ThermalZoneInformation -ErrorAction SilentlyContinue | ForEach-Object { [double]$_.Temperature })
    } catch {}
    try {
      $temps += @(Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction SilentlyContinue | ForEach-Object { [double]$_.CurrentTemperature })
    } catch {}
    $hwTemps = @()
    foreach ($ns in @('root/LibreHardwareMonitor', 'root/OpenHardwareMonitor')) {
      try {
        $hwTemps += @(Get-CimInstance -Namespace $ns -ClassName Sensor -Filter "SensorType='Temperature'" -ErrorAction SilentlyContinue | ForEach-Object { [PSCustomObject]@{ id = [string]$_.Identifier; name = [string]$_.Name; value = [double]$_.Value } })
      } catch {}
    }
    [PSCustomObject]@{ cpuClockMhz = $cpuClockMhz; diskIo = $diskIo; gpuLoad = $gpuLoad; gpuVramBytes = $gpuVramBytes; temps = $temps; hwTemps = $hwTemps } | ConvertTo-Json -Depth 4 -Compress
  `;
  const out = await runPowerShell(script, 5000);
  const emptyDiskIo = { active: includeDiskIo, totalReadMbPerSec: 0, totalWriteMbPerSec: 0, drives: [] };
  if (!out) return { diskIo: emptyDiskIo, gpuLoad: null, gpuVramUsedGb: null, cpuTempC: null, gpuTempC: null, cpuClockGhz: null };
  try {
    const parsed = JSON.parse(out);
    const diskIo = includeDiskIo
      ? diskIoTracker.compute(parsed.diskIo, Date.now(), diskLabelsByLetter)
      : { active: false, totalReadMbPerSec: 0, totalWriteMbPerSec: 0, drives: [] };
    const vramBytes = Number(parsed.gpuVramBytes);
    const hw = pickHardwareMonitorTemps(parsed.hwTemps);
    return {
      diskIo,
      cpuClockGhz: mhzToGhz(parsed.cpuClockMhz),
      gpuLoad: parsed.gpuLoad !== null && parsed.gpuLoad !== undefined && Number.isFinite(Number(parsed.gpuLoad))
        ? Math.max(0, Math.min(100, Math.round(Number(parsed.gpuLoad))))
        : null,
      gpuVramUsedGb: Number.isFinite(vramBytes) && vramBytes >= 0
        ? Number((vramBytes / 1073741824).toFixed(1))
        : null,
      cpuTempC: hw.cpuTempC ?? parseThermalKelvin(parsed.temps),
      gpuTempC: hw.gpuTempC,
    };
  } catch {
    return { diskIo: emptyDiskIo, gpuLoad: null, gpuVramUsedGb: null, cpuTempC: null, gpuTempC: null, cpuClockGhz: null };
  }
}

module.exports = {
  mhzToGhz,
  TELEMETRY_POLL_MS,
  DISK_REFRESH_TICKS,
  normalizeBusType,
  parseNvidiaSmiCsv,
  parseWindowsStaticHardware,
  parseWindowsDisksPayload,
  parseThermalKelvin,
  pickHardwareMonitorTemps,
  createDiskIoTracker,
  queryNvidiaSmi,
  queryWindowsStaticHardware,
  queryWindowsDisksAndPhysical,
  queryWindowsLiveMetrics,
};