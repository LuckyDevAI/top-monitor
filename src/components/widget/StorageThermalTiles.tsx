import {
  Activity,
  Fan,
  FolderOpen,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  Thermometer,
  Usb,
} from "lucide-react";
import type { Language, SensorStatus, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import {
  formatMbPerSec,
  formatStorageMax,
  formatStorageSize,
  getDiskUsageSeverity,
  getTempSeverity,
  pairDisksWithSmart,
} from "@/lib/formatters";
import { Switch } from "@/components/ui/switch";
import { ArcGauge, PieStorageChart, RingSensorGauge, type SensorTone } from "./DigitalSensors";
import { ModuleCollapseButton } from "./ModuleControls";

interface ThermalsTileProps {
  lang: Language;
  sensorStatus: SensorStatus;
  thermals: TelemetrySnapshot["thermals"];
  onRequestElevation: () => void;
  onCollapse: () => void;
}

export function ThermalsTile({
  lang,
  sensorStatus,
  thermals,
  onRequestElevation,
  onCollapse,
}: ThermalsTileProps) {
  const t = getStrings(lang);
  const dotColor =
    sensorStatus === "elevated"
      ? "bg-status-ok"
      : sensorStatus === "basic"
        ? "bg-status-warn"
        : "bg-status-off";

  const cpuSev = getTempSeverity(thermals.cpuTempC, "cpu");
  const gpuSev = getTempSeverity(thermals.gpuTempC, "gpu");
  const sevToTone = (sev: ReturnType<typeof getTempSeverity>): SensorTone =>
    sev === "critical" ? "crit" : sev === "warning" ? "warn" : "ok";

  return (
    <section className="widget-tile flex h-full min-w-0 flex-col justify-between gap-1 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex shrink-0 items-center gap-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
          <Thermometer className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="sensor-title whitespace-nowrap" title={t.modules.thermals}>{t.tileTitles.thermals}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <span className={`size-1.5 rounded-full ${dotColor}`} />
          {sensorStatus !== "elevated" && (
            <button
              type="button"
              onClick={onRequestElevation}
              title={t.elevateNow}
              aria-label={t.elevateNow}
              className="inline-flex size-4 shrink-0 items-center justify-center rounded bg-secondary text-foreground hover:bg-accent"
            >
              <ShieldAlert className="size-2.5 text-status-warn" />
            </button>
          )}
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.thermals}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 place-items-center gap-1">
        <div className="flex flex-col items-center">
          <RingSensorGauge
            percent={thermals.cpuTempC ?? 0}
            tone={sevToTone(cpuSev)}
            centerText={thermals.cpuTempC !== null ? `${thermals.cpuTempC}°` : "—"}
            ariaLabel={`CPU ${thermals.cpuTempC ?? 0}°C / 100°C`}
          />
          <span className="text-[8px] uppercase text-muted-foreground">CPU /100°</span>
        </div>
        <div className="flex flex-col items-center">
          <RingSensorGauge
            percent={thermals.gpuTempC ?? 0}
            tone={sevToTone(gpuSev)}
            centerText={thermals.gpuTempC !== null ? `${thermals.gpuTempC}°` : "—"}
            ariaLabel={`GPU ${thermals.gpuTempC ?? 0}°C / 100°C`}
          />
          <span className="text-[8px] uppercase text-muted-foreground">GPU /100°</span>
        </div>
      </div>

      {thermals.fans.length > 0 ? (
        <div className="flex flex-wrap justify-between gap-x-1 gap-y-0.5 border-t border-border/50 pt-0.5">
          {thermals.fans.slice(0, 2).map((fan) => (
            <div key={fan.label} className="flex items-center gap-0.5 text-[8px]">
              <Fan className="size-2.5 text-muted-foreground" />
              <span className="tabular-nums-mono font-medium text-foreground">{fan.rpm}</span>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="truncate text-[8px] text-muted-foreground"
          title={sensorStatus === "offline" ? t.sensorOffline : thermals.cpuTempC === null && thermals.gpuTempC === null ? t.sensorNeedsMonitor : t.sensorBasic}
        >
          {sensorStatus === "offline" ? t.sensorOffline : thermals.cpuTempC === null && thermals.gpuTempC === null ? t.sensorNeedsMonitor : t.sensorBasic}
        </div>
      )}
    </section>
  );
}

interface DisksTileProps {
  lang: Language;
  disks: TelemetrySnapshot["disks"];
  smartDrives: TelemetrySnapshot["smart"];
  smartEnabled: boolean;
  includeRemovable: boolean;
  onToggleRemovable: (val: boolean) => void;
  onToggleSmart: (val: boolean) => void;
  onRefresh: () => void;
  onOpenDrive: (letter: string) => void;
  onCollapse: () => void;
}

export function DisksTile({
  lang,
  disks,
  smartDrives,
  smartEnabled,
  includeRemovable,
  onToggleRemovable,
  onToggleSmart,
  onRefresh,
  onOpenDrive,
  onCollapse,
}: DisksTileProps) {
  const t = getStrings(lang);
  const pairedDisks = pairDisksWithSmart(disks, smartEnabled ? smartDrives : []);

  return (
    <section className="widget-tile flex h-full min-h-0 min-w-0 flex-col justify-start gap-1.5 overflow-hidden p-1.5">
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1 gap-y-0.5">
        <div className="flex min-w-0 items-center gap-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
          <HardDrive className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="sensor-title truncate" title={t.modules.disks}>{t.tileTitles.disks}</span>
        </div>
        <ModuleCollapseButton
          label={t.collapseModule}
          moduleName={t.modules.disks}
          onClick={onCollapse}
        />
        <div className="col-span-2 flex min-w-0 items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onToggleRemovable(!includeRemovable)}
            aria-pressed={includeRemovable}
            aria-label={t.includeRemovable}
            title={t.includeRemovable}
            className="flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-secondary aria-pressed:bg-secondary aria-pressed:text-[var(--widget-accent)]"
          >
            <Usb className="size-2.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleSmart(!smartEnabled)}
            aria-pressed={smartEnabled}
            aria-label={t.smartEnabled}
            title={t.smartEnabled}
            className="flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-secondary aria-pressed:bg-secondary aria-pressed:text-[var(--widget-accent)]"
          >
            <Thermometer className="size-2.5" />
          </button>
          <button
            type="button"
            onClick={onRefresh}
            className="flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title={t.refresh}
            aria-label={t.refresh}
          >
            <RefreshCw className="size-2.5" />
          </button>
        </div>
      </div>

      <div
        data-disk-list="true"
        className="flex min-h-0 flex-1 flex-col justify-start gap-[3px] overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar"
      >
        {pairedDisks.map(({ disk, smart }) => {
          const severity = getDiskUsageSeverity(disk.usedPercent);
          const diskTone: SensorTone =
            severity === "critical" ? "crit" : severity === "warning" ? "warn" : "ok";
          const barColor =
            severity === "critical"
              ? "var(--status-crit)"
              : severity === "warning"
                ? "var(--status-warn)"
                : "var(--metric-ok)";
          const smartSev = smart ? getTempSeverity(smart.tempC, "disk") : "normal";
          const tempColor =
            !smart || smart.tempC === null
              ? "text-muted-foreground"
              : smartSev === "critical"
              ? "text-status-crit"
              : smartSev === "warning"
                ? "text-status-warn"
                : "text-metric-ok";
          const maxCapacity = formatStorageMax(disk.totalGb);

          return (
            <button
              key={disk.letter}
              type="button"
              onClick={() => onOpenDrive(disk.letter)}
              className="group flex w-full shrink-0 items-center gap-1 rounded-md bg-secondary/40 px-1 py-0.5 text-left transition-colors hover:bg-secondary/80"
            >
              <PieStorageChart percent={disk.usedPercent} tone={diskTone} size={16} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 text-[9px] leading-[11px]">
                  <span className="tabular-nums-mono shrink-0 font-semibold text-foreground">
                    {disk.letter}
                  </span>
                  <span
                    className="min-w-0 flex-1 truncate text-[8px] text-muted-foreground"
                    title={disk.label}
                  >
                    {disk.label}
                  </span>
                  {disk.removable && (
                    <span className="shrink-0 rounded bg-secondary px-0.5 text-[7px] text-muted-foreground">
                      USB
                    </span>
                  )}
                  <span
                    className="tabular-nums-mono shrink-0 font-semibold"
                    style={{ color: barColor }}
                  >
                    {disk.usedPercent}%
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[7px] leading-[9px]">
                  <span
                    className={`tabular-nums-mono shrink-0 font-semibold ${
                      severity === "normal" ? "text-metric-ok" : "text-muted-foreground"
                    }`}
                  >
                    {formatStorageSize(disk.freeGb)} {t.freeSpace}
                  </span>
                  {smart && (
                    <span
                      className="inline-flex shrink-0 items-center gap-0.5 rounded bg-background/60 px-0.5 text-[7px]"
                      title={
                        smart.tempC !== null
                          ? `${smart.bus} · ${smart.name} · ${smart.tempC}°C`
                          : `${smart.bus} · ${smart.name}`
                      }
                    >
                      <span className="text-muted-foreground">{smart.bus}</span>
                      {smart.tempC !== null && (
                        <span className={`tabular-nums-mono font-semibold ${tempColor}`}>
                          {smart.tempC}°C
                        </span>
                      )}
                    </span>
                  )}
                  <span className="tabular-nums-mono shrink-0 font-semibold text-foreground/85">
                    {maxCapacity}
                  </span>
                  <FolderOpen className="size-2 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface DiskIoTileProps {
  lang: Language;
  enabled: boolean;
  diskIo: TelemetrySnapshot["diskIo"];
  onToggle: (val: boolean) => void;
  onCollapse: () => void;
}

export function DiskIoTile({ lang, enabled, diskIo, onToggle, onCollapse }: DiskIoTileProps) {
  const t = getStrings(lang);
  const totalMb = diskIo.totalReadMbPerSec + diskIo.totalWriteMbPerSec;
  const maxScaleMb = totalMb > 2000 ? 5000 : totalMb > 500 ? 2000 : 500;
  const maxScaleLabel = maxScaleMb >= 1000 ? `${maxScaleMb / 1000} GB/s` : `${maxScaleMb} MB/s`;
  const gaugePct = Math.min(100, (totalMb / maxScaleMb) * 100);

  return (
    <section className="widget-tile flex h-full min-w-0 flex-col justify-between gap-0.5 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex shrink-0 items-center gap-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
          <Activity className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="sensor-title whitespace-nowrap" title={t.modules.diskIo}>{t.tileTitles.diskIo}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <span className="flex h-3.5 w-6 shrink-0 items-center overflow-hidden">
            <Switch
              checked={enabled}
              onCheckedChange={onToggle}
              aria-label={t.diskIoEnabled}
              className="h-5 w-9 origin-left scale-[0.65]"
            />
          </span>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.diskIo}
            onClick={onCollapse}
          />
        </div>
      </div>

      {!enabled ? (
        <div className="py-1 text-[9px] text-muted-foreground">{t.diskIoOff}</div>
      ) : (
        <>
          <div className="mx-auto flex min-h-0 w-full max-w-[100px] flex-1 items-center justify-center">
            <ArcGauge
              percent={gaugePct}
              tone={gaugePct >= 85 ? "warn" : "ok"}
              valueLabel={formatMbPerSec(totalMb)}
              maxLabel={`max ${maxScaleLabel}`}
              ariaLabel={`${t.modules.diskIo}: ${formatMbPerSec(totalMb)}, max ${maxScaleLabel}`}
            />
          </div>
          <div className="flex items-center justify-between gap-1 text-[8px] text-muted-foreground">
            <span className="tabular-nums-mono truncate">R {formatMbPerSec(diskIo.totalReadMbPerSec)}</span>
            <span className="tabular-nums-mono truncate">W {formatMbPerSec(diskIo.totalWriteMbPerSec)}</span>
          </div>
        </>
      )}
    </section>
  );
}