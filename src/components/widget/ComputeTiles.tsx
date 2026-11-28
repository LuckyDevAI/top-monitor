import { ArrowDown, ArrowUp, Cpu, Gpu, MemoryStick, Network } from "lucide-react";
import type { Language, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { formatNetworkSpeed, getTempSeverity } from "@/lib/formatters";
import { Sparkline } from "./Sparkline";
import { getNetworkScale } from "@/lib/network-scale";
import { ModuleCollapseButton } from "./ModuleControls";

interface CpuTileProps {
  lang: Language;
  cpu: TelemetrySnapshot["cpu"];
  history: number[];
  onCollapse: () => void;
}

export function CpuTile({ lang, cpu, history, onCollapse }: CpuTileProps) {
  const t = getStrings(lang);
  return (
    <section className="widget-tile flex h-full min-w-0 flex-col justify-between gap-1 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Cpu className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.cpu}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="tabular-nums-mono text-[10px] text-muted-foreground">
            {cpu.clockGhz.toFixed(2)}G
          </span>
          <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.cpu} onClick={onCollapse} />
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-1">
        <span className="tabular-nums-mono text-base font-semibold leading-none text-foreground">
          {cpu.loadPercent}%
        </span>
        <span className="truncate text-[9px] text-muted-foreground">
          {cpu.cores}C/{cpu.threads}T
        </span>
      </div>

      <Sparkline data={history} max={100} height={16} />
      <div className="truncate text-[9px] text-muted-foreground">{cpu.name}</div>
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
  const vramPct = gpu.vramTotalGb > 0 ? Math.round((gpu.vramUsedGb / gpu.vramTotalGb) * 100) : 0;
  const freeGb = Math.max(0, ram.totalGb - ram.usedGb);
  const ramBarColor =
    ram.usedPercent >= 90
      ? "var(--status-crit)"
      : ram.usedPercent >= 80
        ? "var(--status-warn)"
        : "var(--widget-accent)";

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
    <section className="widget-tile flex h-full min-w-0 flex-col justify-between gap-1 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Gpu className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.gpu}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className={`tabular-nums-mono text-[10px] font-medium ${gpuTempClass}`}>
            {gpu.tempC !== null ? `${gpu.tempC}°C` : "—°C"}
          </span>
          <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.gpu} onClick={onCollapse} />
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-baseline justify-between gap-1">
          <span className="tabular-nums-mono text-sm font-semibold leading-none text-foreground">
            GPU {gpu.loadPercent}%
          </span>
          <span className="tabular-nums-mono truncate text-[9px] text-muted-foreground">
            VRAM {gpu.vramUsedGb.toFixed(1)}/{gpu.vramTotalGb.toFixed(0)}G
          </span>
        </div>
        <div className="space-y-0.5">
          <div className="h-1 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${gpu.loadPercent}%`, backgroundColor: "var(--widget-accent)" }}
            />
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-secondary/70">
            <div
              className="h-full rounded-full bg-status-ok/80 transition-all duration-300"
              style={{ width: `${vramPct}%` }}
            />
          </div>
        </div>
        <div className="truncate text-[9px] text-muted-foreground">{gpu.name}</div>
      </div>

      <div className="space-y-1 border-t border-border/50 pt-1">
        <div className="flex items-baseline justify-between gap-1">
          <span className="flex shrink-0 items-center gap-1 tabular-nums-mono text-[11px] font-semibold leading-none text-foreground">
            <MemoryStick className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
            RAM {ram.usedPercent}%
          </span>
          <span
            className="tabular-nums-mono truncate text-[9px] text-muted-foreground"
            title={`${freeGb.toFixed(1)} GB ${t.freeSpace}`}
          >
            {ram.usedGb.toFixed(1)}/{ram.totalGb.toFixed(0)}G
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${ram.usedPercent}%`, backgroundColor: ramBarColor }}
          />
        </div>
      </div>
    </section>
  );
}

interface NetworkTileProps {
  lang: Language;
  network: TelemetrySnapshot["network"];
  dlHistory: number[];
  ulHistory: number[];
  onCollapse: () => void;
}

export function NetworkTile({ lang, network, dlHistory, ulHistory, onCollapse }: NetworkTileProps) {
  const t = getStrings(lang);
  const scale = getNetworkScale(dlHistory, ulHistory);
  return (
    <section className="widget-tile flex h-full min-w-0 flex-col justify-between gap-1 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Network className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.network}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="tabular-nums-mono text-[9px] text-muted-foreground">
            {network.localIp}
          </span>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.network}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="space-y-0.5">
        <div className="flex items-center justify-between gap-1">
          <span className="flex items-center gap-0.5 text-[9px] text-muted-foreground">
            <ArrowDown className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
            DL
          </span>
          <span className="tabular-nums-mono text-[11px] font-semibold leading-none text-foreground">
            {formatNetworkSpeed(network.downloadKbPerSec)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <span className="flex items-center gap-0.5 text-[9px] text-muted-foreground">
            <ArrowUp className="size-2.5 shrink-0 text-status-ok" />
            UL
          </span>
          <span className="tabular-nums-mono text-[11px] font-semibold leading-none text-foreground">
            {formatNetworkSpeed(network.uploadKbPerSec)}
          </span>
        </div>
      </div>

      <div className="min-w-0 space-y-0.5" role="img" aria-label={`${t.modules.network}: 0–${scale.label}`}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 text-[9px] text-muted-foreground">
          <span className="min-w-0 truncate">0</span>
          <span className="tabular-nums-mono shrink-0">{scale.label}</span>
        </div>
        <Sparkline data={dlHistory} secondaryData={ulHistory} max={scale.maxKbPerSec} height={24} />
      </div>
      <div className="truncate text-[9px] text-muted-foreground">{network.interfaceName}</div>
    </section>
  );
}