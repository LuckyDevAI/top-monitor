import { Cpu, Gpu, MemoryStick } from "lucide-react";
import type { Language, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { getTempSeverity } from "@/lib/formatters";
import { formatSensorClock } from "@/lib/compute-sensors";
import { BatteryCapsuleGauge, type SensorTone, WaveFillBackdrop } from "./DigitalSensors";
import { ModuleCollapseButton } from "./ModuleControls";

export function ComputeTile({ lang, cpu, gpu, ram, isElectron, stacked = false, onCollapse }: {
  lang: Language;
  cpu: TelemetrySnapshot["cpu"];
  gpu: TelemetrySnapshot["gpu"];
  ram: TelemetrySnapshot["ram"];
  isElectron: boolean;
  stacked?: boolean;
  onCollapse: () => void;
}) {
  const t = getStrings(lang);
  const cpuTone: SensorTone = cpu.loadPercent >= 90 ? "crit" : cpu.loadPercent >= 75 ? "warn" : "ok";
  const gpuTone: SensorTone = gpu.loadPercent >= 90 ? "crit" : gpu.loadPercent >= 80 ? "warn" : "accent";
  const ramTone: SensorTone = ram.usedPercent >= 90 ? "crit" : ram.usedPercent >= 80 ? "warn" : "ok";
  const tempSeverity = getTempSeverity(gpu.tempC, "gpu");
  const tempClass = gpu.tempC === null ? "text-muted-foreground" : tempSeverity === "critical" ? "text-status-crit" : tempSeverity === "warning" ? "text-status-warn" : "text-metric-ok";
  const unavailable = lang === "it" ? "Frequenza non disponibile dal dispositivo" : "Clock unavailable from device";
  return (
    <section aria-label={t.modules.cpu} className="widget-tile flex h-full min-w-0 flex-col overflow-hidden p-1.5">
      <div className="flex items-center justify-between gap-1">
        <span className="truncate text-[9px] font-medium uppercase tracking-wide text-muted-foreground">{t.modules.cpu}</span>
        <div className="flex shrink-0 items-center gap-1">
          <span className="text-[7px] text-muted-foreground">{isElectron ? "Desktop" : lang === "it" ? "Simulata" : "Simulated"}</span>
          <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.cpu} onClick={onCollapse} />
        </div>
      </div>
      <div className={`grid min-h-0 flex-1 gap-2 ${stacked ? "grid-cols-1 grid-rows-2" : "grid-cols-2"}`}>
        <div className="relative flex min-w-0 flex-col justify-between overflow-hidden rounded" title={`${cpu.name} · ${cpu.cores}C/${cpu.threads}T`}>
          <WaveFillBackdrop percent={cpu.loadPercent} tone={cpuTone} />
          <div className="relative z-10 flex items-center gap-0.5 text-[9px] font-semibold text-foreground" title={cpu.clockGhz ? undefined : unavailable}>
            <Cpu className="size-2.5 shrink-0 text-widget-accent" />
            <span className="tabular-nums-mono">CPU / {formatSensorClock(isElectron ? cpu.clockGhz : null)}</span>
          </div>
          <span className="tabular-nums-mono relative z-10 text-xl font-bold leading-none text-foreground">{cpu.loadPercent}%</span>
          <span className="relative z-10 truncate text-[8px] text-foreground/80">{cpu.name}</span>
        </div>
        <div className="flex min-w-0 flex-col justify-between gap-0.5 leading-none [&_[role=meter]>div]:h-2">
          <div className="flex items-center gap-0.5 text-[9px] font-semibold text-foreground" title={gpu.clockGhz ? gpu.name : `${gpu.name} · ${unavailable}`}>
            <Gpu className="size-2.5 shrink-0 text-widget-accent" />
            <span className="tabular-nums-mono">GPU / {formatSensorClock(isElectron ? gpu.clockGhz : null)}</span>
          </div>
          <div className="flex items-center justify-between tabular-nums-mono text-[9px]">
            <span className="font-bold">{gpu.loadPercent}%</span>
            <span className={tempClass}>{gpu.tempC === null ? "—°C" : `${gpu.tempC}°C`}</span>
          </div>
          <BatteryCapsuleGauge percent={gpu.loadPercent} tone={gpuTone} ariaLabel={`GPU ${gpu.loadPercent}%`} />
          <div className="truncate tabular-nums-mono text-[8px] text-muted-foreground" title={gpu.name}>VRAM {gpu.vramUsedGb.toFixed(1)}/{gpu.vramTotalGb.toFixed(1)} GB</div>
          <div className="flex items-center justify-between gap-0.5 tabular-nums-mono text-[9px]">
            <span className="flex items-center gap-0.5 font-semibold"><MemoryStick className="size-2.5" />RAM {ram.usedPercent}%</span>
            <span className="text-[8px] text-muted-foreground">/{ram.totalGb.toFixed(0)} GB</span>
          </div>
          <BatteryCapsuleGauge percent={ram.usedPercent} tone={ramTone} ariaLabel={`RAM ${ram.usedPercent}%`} />
        </div>
      </div>
    </section>
  );
}
