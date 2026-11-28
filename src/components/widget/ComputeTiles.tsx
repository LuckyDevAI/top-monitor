import { ArrowDown, ArrowUp, Cpu, Gpu, MemoryStick, Network } from "lucide-react";
import type { Language, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { formatNetworkSpeed } from "@/lib/formatters";
import { Sparkline } from "./Sparkline";

interface CpuTileProps {
  lang: Language;
  cpu: TelemetrySnapshot["cpu"];
  history: number[];
}

export function CpuTile({ lang, cpu, history }: CpuTileProps) {
  const t = getStrings(lang);
  return (
    <section className="widget-tile flex flex-col justify-between gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <Cpu className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.cpu}</span>
        </div>
        <span className="tabular-nums-mono text-xs text-muted-foreground">
          {cpu.clockGhz.toFixed(2)} GHz
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="tabular-nums-mono text-2xl font-semibold text-foreground">
          {cpu.loadPercent}%
        </span>
        <span className="truncate text-[11px] text-muted-foreground">
          {cpu.cores}C/{cpu.threads}T
        </span>
      </div>

      <Sparkline data={history} max={100} height={30} />
      <div className="truncate text-[11px] text-muted-foreground">{cpu.name}</div>
    </section>
  );
}

interface GpuTileProps {
  lang: Language;
  gpu: TelemetrySnapshot["gpu"];
}

export function GpuTile({ lang, gpu }: GpuTileProps) {
  const t = getStrings(lang);
  const vramPct = gpu.vramTotalGb > 0 ? Math.round((gpu.vramUsedGb / gpu.vramTotalGb) * 100) : 0;
  return (
    <section className="widget-tile flex flex-col justify-between gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <Gpu className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.gpu}</span>
        </div>
        <span className="tabular-nums-mono text-xs text-muted-foreground">
          {gpu.tempC !== null ? `${gpu.tempC}°C` : "—°C"}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="tabular-nums-mono text-2xl font-semibold text-foreground">
          {gpu.loadPercent}%
        </span>
        <span className="tabular-nums-mono text-[11px] text-muted-foreground">
          VRAM {gpu.vramUsedGb.toFixed(1)}/{gpu.vramTotalGb.toFixed(0)} GB
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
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
      <div className="truncate text-[11px] text-muted-foreground">{gpu.name}</div>
    </section>
  );
}

interface RamTileProps {
  lang: Language;
  ram: TelemetrySnapshot["ram"];
}

export function RamTile({ lang, ram }: RamTileProps) {
  const t = getStrings(lang);
  const freeGb = Math.max(0, ram.totalGb - ram.usedGb);
  const barColor =
    ram.usedPercent >= 90
      ? "var(--status-crit)"
      : ram.usedPercent >= 80
        ? "var(--status-warn)"
        : "var(--widget-accent)";

  return (
    <section className="widget-tile flex flex-col justify-between gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <MemoryStick className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.ram}</span>
        </div>
        <span className="tabular-nums-mono text-xs text-muted-foreground">
          {freeGb.toFixed(1)} GB {t.freeSpace}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="tabular-nums-mono text-2xl font-semibold text-foreground">
          {ram.usedPercent}%
        </span>
        <span className="tabular-nums-mono text-xs text-muted-foreground">
          {ram.usedGb.toFixed(1)} / {ram.totalGb.toFixed(0)} GB
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${ram.usedPercent}%`, backgroundColor: barColor }}
        />
      </div>
    </section>
  );
}

interface NetworkTileProps {
  lang: Language;
  network: TelemetrySnapshot["network"];
  dlHistory: number[];
  ulHistory: number[];
}

export function NetworkTile({ lang, network, dlHistory, ulHistory }: NetworkTileProps) {
  const t = getStrings(lang);
  return (
    <section className="widget-tile flex flex-col justify-between gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <Network className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.network}</span>
        </div>
        <span className="tabular-nums-mono text-[11px] text-muted-foreground">
          {network.localIp}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-1">
          <ArrowDown className="size-3.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="tabular-nums-mono text-sm font-semibold text-foreground">
            {formatNetworkSpeed(network.downloadKbPerSec)}
          </span>
        </div>
        <div className="flex items-center justify-end gap-1">
          <ArrowUp className="size-3.5 shrink-0 text-status-ok" />
          <span className="tabular-nums-mono text-sm font-semibold text-foreground">
            {formatNetworkSpeed(network.uploadKbPerSec)}
          </span>
        </div>
      </div>

      <Sparkline data={dlHistory} secondaryData={ulHistory} height={28} />
      <div className="truncate text-[11px] text-muted-foreground">{network.interfaceName}</div>
    </section>
  );
}