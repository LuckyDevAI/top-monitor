import type { ReactNode } from "react";
import { Cpu, Gpu, MemoryStick } from "lucide-react";
import type { Language, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { getTempSeverity } from "@/lib/formatters";
import { formatSensorClock } from "@/lib/compute-sensors";
import { type SensorTone, WaveFillBackdrop } from "./DigitalSensors";
import { ModuleCollapseButton } from "./ModuleControls";

type CommonProps = { lang: Language; isElectron: boolean; onCollapse: () => void };

function ComputeFrame({ lang, isElectron, onCollapse, name, icon, children }: CommonProps & { name: string; icon: ReactNode; children: ReactNode }) {
  const t = getStrings(lang);
  return (
    <section aria-label={name} className="widget-tile flex h-full min-w-0 flex-col gap-0.5 overflow-hidden p-1.5">
      <div className="flex min-w-0 items-center justify-between gap-0.5">
        <span className="flex items-center gap-0.5 text-[9px] font-medium text-muted-foreground">{icon}{name}</span>
        <ModuleCollapseButton label={t.collapseModule} moduleName={name} onClick={onCollapse} />
      </div>
      {children}
      <span className="text-[7px] leading-[8px] text-muted-foreground">{isElectron ? "Desktop" : t.networkSimulated}</span>
    </section>
  );
}

export function CpuTile({ cpu, ...props }: CommonProps & { cpu: TelemetrySnapshot["cpu"] }) {
  const tone: SensorTone = cpu.loadPercent >= 90 ? "crit" : cpu.loadPercent >= 75 ? "warn" : "ok";
  return (
    <ComputeFrame {...props} name="CPU" icon={<Cpu className="size-2.5 shrink-0" />}>
      <div className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-sm" title={`${cpu.name} · ${cpu.cores}C/${cpu.threads}T`}>
        <WaveFillBackdrop percent={cpu.loadPercent} tone={tone} />
        <span className="relative z-10 text-[9px] font-semibold leading-3 tabular-nums-mono">CPU / {formatSensorClock(props.isElectron ? cpu.clockGhz : null)}</span>
        <span className="relative z-10 text-xl font-bold leading-none tabular-nums-mono">{cpu.loadPercent}%</span>
        <span className="relative z-10 truncate text-[7px] leading-[9px]">{cpu.name}</span>
      </div>
    </ComputeFrame>
  );
}

export function GpuTile({ gpu, ...props }: CommonProps & { gpu: TelemetrySnapshot["gpu"] }) {
  const tone: SensorTone = gpu.loadPercent >= 90 ? "crit" : gpu.loadPercent >= 80 ? "warn" : "accent";
  const severity = getTempSeverity(gpu.tempC, "gpu");
  const tempClass = gpu.tempC === null ? "text-muted-foreground" : severity === "critical" ? "text-status-crit" : severity === "warning" ? "text-status-warn" : "text-metric-ok";
  return (
    <ComputeFrame {...props} name="GPU" icon={<Gpu className="size-2.5 shrink-0" />}>
      <div className="relative flex min-h-0 flex-1 flex-col justify-between gap-0 overflow-hidden rounded-sm" role="meter" aria-label="GPU" aria-valuenow={gpu.loadPercent} aria-valuemin={0} aria-valuemax={100}>
        <WaveFillBackdrop percent={gpu.loadPercent} tone={tone} />
        <span className="relative z-10 text-[9px] font-semibold leading-3 tabular-nums-mono">GPU / {formatSensorClock(props.isElectron ? gpu.clockGhz : null)}</span>
        <div className="relative z-10 flex items-end justify-between tabular-nums-mono"><span className="text-xl font-bold leading-none">{gpu.loadPercent}%</span><span className={`text-[8px] ${tempClass}`}>{gpu.tempC === null ? "—°C" : `${gpu.tempC}°C`}</span></div>
        <span className="relative z-10 truncate text-[7px] leading-[9px] tabular-nums-mono">VRAM {gpu.vramTotalGb > 0 ? `${gpu.vramUsedGb.toFixed(1)}/${gpu.vramTotalGb.toFixed(1)} GB` : "— GB"}</span>
        <span className="relative z-10 truncate text-[7px] leading-[9px]" title={gpu.name}>{gpu.name}</span>
      </div>
    </ComputeFrame>
  );
}

export function RamTile({ ram, ...props }: CommonProps & { ram: TelemetrySnapshot["ram"] }) {
  const tone: SensorTone = ram.usedPercent >= 90 ? "crit" : ram.usedPercent >= 80 ? "warn" : "ok";
  return (
    <ComputeFrame {...props} name="RAM" icon={<MemoryStick className="size-2.5 shrink-0" />}>
      <div className="relative flex min-h-0 flex-1 flex-col justify-between gap-0.5 overflow-hidden rounded-sm" role="meter" aria-label="RAM" aria-valuenow={ram.usedPercent} aria-valuemin={0} aria-valuemax={100}>
        <WaveFillBackdrop percent={ram.usedPercent} tone={tone} />
        <span className="relative z-10 text-[8px] leading-[9px] text-muted-foreground">{props.lang === "it" ? "Memoria in uso" : "Memory in use"}</span>
        <span className="relative z-10 text-xl font-bold leading-none tabular-nums-mono">{ram.usedPercent}%</span>
        <span className="relative z-10 text-[9px] leading-[10px] tabular-nums-mono">{ram.usedGb.toFixed(1)} / {ram.totalGb.toFixed(0)} GB</span>
      </div>
    </ComputeFrame>
  );
}
