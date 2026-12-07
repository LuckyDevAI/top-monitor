import { Cpu, Gpu, MemoryStick } from "lucide-react";
import type { Language, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { getTempSeverity } from "@/lib/formatters";
import { BatteryCapsuleGauge, type SensorTone, WaveFillBackdrop } from "./DigitalSensors";
import { ModuleCollapseButton } from "./ModuleControls";

interface CpuTileProps {
  lang: Language;
  cpu: TelemetrySnapshot["cpu"];
  history: number[];
  onCollapse: () => void;
}

export function CpuTile({ lang, cpu, onCollapse }: CpuTileProps) {
  const t = getStrings(lang);
  const tone: SensorTone =
    cpu.loadPercent >= 90 ? "crit" : cpu.loadPercent >= 75 ? "warn" : "ok";

  return (
    <section
      className="widget-tile relative flex h-full min-w-0 flex-col justify-between overflow-hidden p-1.5"
      title={`${cpu.name} · ${cpu.cores}C/${cpu.threads}T · ${cpu.clockGhz.toFixed(2)} GHz`}
    >
      <WaveFillBackdrop percent={cpu.loadPercent} tone={tone} />
      <div className="relative z-10 flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
          <Cpu className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.cpu}</span>
        </div>
        <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.cpu} onClick={onCollapse} />
      </div>

      <div className="relative z-10 flex flex-col">
        <span className="tabular-nums-mono text-xl font-bold leading-none text-foreground">
          {cpu.loadPercent}%
        </span>
        <span className="tabular-nums-mono mt-0.5 text-[9px] text-foreground/80">
          {cpu.clockGhz.toFixed(2)} GHz
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-1 text-[8px] font-medium text-foreground/90">
        <span className="truncate">{cpu.name}</span>
        <span className="tabular-nums-mono shrink-0 text-foreground/75">max 100%</span>
      </div>
    </section>
  );
}

interface GpuTileProps {
  lang: Language;
  gpu: TelemetrySnapshot["gpu"];
  ram: TelemetrySnapshot["ram"];
  onCollapse: () => void;
}

export function GpuTile({ lang, gpu, ram, onCollapse }: GpuTileProps) {
  const t = getStrings(lang);
  const freeGb = Math.max(0, ram.totalGb - ram.usedGb);
  const ramTone: SensorTone =
    ram.usedPercent >= 90 ? "crit" : ram.usedPercent >= 80 ? "warn" : "ok";
  const gpuTone: SensorTone =
    gpu.loadPercent >= 90 ? "crit" : gpu.loadPercent >= 80 ? "warn" : "accent";

  const gpuTempSev = getTempSeverity(gpu.tempC, "gpu");
  const gpuTempClass =
    gpu.tempC === null
      ? "text-muted-foreground"
      : gpuTempSev === "critical"
        ? "text-status-crit"
        : gpuTempSev === "warning"
          ? "text-status-warn"
          : "text-metric-ok";

  return (
    <section
      className="widget-tile flex h-full min-w-0 flex-col justify-between gap-1 p-1.5"
      title={`${gpu.name} · VRAM ${gpu.vramUsedGb.toFixed(1)}/${gpu.vramTotalGb.toFixed(0)} GB · RAM ${ram.usedGb.toFixed(1)}/${ram.totalGb.toFixed(0)} GB (${freeGb.toFixed(1)} GB ${t.freeSpace})`}
    >
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
          <Gpu className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.gpu}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <span className={`tabular-nums-mono text-[9px] font-semibold ${gpuTempClass}`}>
            {gpu.tempC !== null ? `${gpu.tempC}°C` : "—°C"}
          </span>
          <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.gpu} onClick={onCollapse} />
        </div>
      </div>

      <div className="space-y-0.5">
        <div className="flex items-baseline justify-between gap-1">
          <span className="tabular-nums-mono text-[11px] font-bold leading-none text-foreground">
            GPU {gpu.loadPercent}%
          </span>
          <span className="tabular-nums-mono truncate text-[8px] text-muted-foreground">
            /{gpu.vramTotalGb.toFixed(0)}G
          </span>
        </div>
        <BatteryCapsuleGauge percent={gpu.loadPercent} tone={gpuTone} ariaLabel={`GPU ${gpu.loadPercent}%`} />
      </div>

      <div className="space-y-0.5">
        <div className="flex items-baseline justify-between gap-1">
          <span className="flex shrink-0 items-center gap-0.5 tabular-nums-mono text-[11px] font-bold leading-none text-foreground">
            <MemoryStick className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
            {ram.usedPercent}%
          </span>
          <span className="tabular-nums-mono truncate text-[8px] text-muted-foreground">
            max {ram.totalGb.toFixed(0)}G
          </span>
        </div>
        <BatteryCapsuleGauge percent={ram.usedPercent} tone={ramTone} ariaLabel={`RAM ${ram.usedPercent}%`} />
      </div>
    </section>
  );
}
