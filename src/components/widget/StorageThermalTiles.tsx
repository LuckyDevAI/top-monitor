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
import { formatMbPerSec, getDiskUsageSeverity } from "@/lib/formatters";
import { Switch } from "@/components/ui/switch";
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

  return (
    <section className="widget-tile flex flex-col justify-between gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <Thermometer className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.thermals}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`size-2 rounded-full ${dotColor}`} />
          {sensorStatus !== "elevated" && (
            <button
              type="button"
              onClick={onRequestElevation}
              className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-foreground hover:bg-accent"
            >
              <ShieldAlert className="size-3 text-status-warn" />
              {t.elevateNow}
            </button>
          )}
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.thermals}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded bg-secondary/50 px-2 py-1.5">
          <div className="text-[10px] uppercase text-muted-foreground">CPU</div>
          <div className="tabular-nums-mono text-lg font-semibold text-foreground">
            {thermals.cpuTempC !== null ? `${thermals.cpuTempC}°C` : "—"}
          </div>
        </div>
        <div className="rounded bg-secondary/50 px-2 py-1.5">
          <div className="text-[10px] uppercase text-muted-foreground">GPU</div>
          <div className="tabular-nums-mono text-lg font-semibold text-foreground">
            {thermals.gpuTempC !== null ? `${thermals.gpuTempC}°C` : "—"}
          </div>
        </div>
      </div>

      {thermals.fans.length > 0 ? (
        <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-border/60 pt-1.5">
          {thermals.fans.map((fan) => (
            <div key={fan.label} className="flex items-center gap-1 text-[11px]">
              <Fan className="size-3 text-muted-foreground" />
              <span className="text-muted-foreground">{fan.label}</span>
              <span className="tabular-nums-mono font-medium text-foreground">{fan.rpm} RPM</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-[11px] text-muted-foreground">
          {sensorStatus === "offline" ? t.sensorOffline : t.sensorBasic}
        </div>
      )}
    </section>
  );
}

interface DisksTileProps {
  lang: Language;
  disks: TelemetrySnapshot["disks"];
  includeRemovable: boolean;
  onToggleRemovable: (val: boolean) => void;
  onRefresh: () => void;
  onOpenDrive: (letter: string) => void;
  onCollapse: () => void;
}

export function DisksTile({
  lang,
  disks,
  includeRemovable,
  onToggleRemovable,
  onRefresh,
  onOpenDrive,
  onCollapse,
}: DisksTileProps) {
  const t = getStrings(lang);
  return (
    <section className="widget-tile col-span-full flex flex-col gap-2 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <HardDrive className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.disks}</span>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
            <Usb className="size-3" />
            <span>{t.usbSd}</span>
            <Switch
              checked={includeRemovable}
              onCheckedChange={onToggleRemovable}
              aria-label={t.includeRemovable}
              className="scale-75"
            />
          </label>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title={t.refresh}
            aria-label={t.refresh}
          >
            <RefreshCw className="size-3.5" />
          </button>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.disks}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        {disks.map((disk) => {
          const severity = getDiskUsageSeverity(disk.usedPercent);
          const barColor =
            severity === "critical"
              ? "var(--status-crit)"
              : severity === "warning"
                ? "var(--status-warn)"
                : "var(--widget-accent)";

          return (
            <button
              key={disk.letter}
              type="button"
              onClick={() => onOpenDrive(disk.letter)}
              className="group block w-full rounded-md bg-secondary/40 px-2.5 py-1.5 text-left transition-colors hover:bg-secondary/80"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="tabular-nums-mono font-semibold text-foreground">
                    {disk.letter}
                  </span>
                  <span className="truncate text-muted-foreground">{disk.label}</span>
                  {disk.removable && (
                    <span className="rounded bg-secondary px-1 text-[10px] text-muted-foreground">
                      USB
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums-mono text-[11px] text-muted-foreground">
                    {disk.usedGb}/{disk.totalGb} GB · {disk.freeGb} GB {t.freeSpace}
                  </span>
                  <FolderOpen className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-background/70">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${disk.usedPercent}%`, backgroundColor: barColor }}
                  />
                </div>
                <span
                  className="tabular-nums-mono w-8 text-right text-[11px] font-medium"
                  style={{ color: severity === "normal" ? undefined : barColor }}
                >
                  {disk.usedPercent}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface SmartTileProps {
  lang: Language;
  enabled: boolean;
  drives: TelemetrySnapshot["smart"];
  onToggle: (val: boolean) => void;
  onCollapse: () => void;
}

export function SmartTile({ lang, enabled, drives, onToggle, onCollapse }: SmartTileProps) {
  const t = getStrings(lang);
  return (
    <section className="widget-tile flex flex-col justify-between gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <Thermometer className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.smart}</span>
        </div>
        <div className="flex items-center gap-1">
          <Switch
            checked={enabled}
            onCheckedChange={onToggle}
            aria-label={t.smartEnabled}
            className="scale-75"
          />
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.smart}
            onClick={onCollapse}
          />
        </div>
      </div>

      {!enabled ? (
        <div className="py-2 text-xs text-muted-foreground">{t.smartOff}</div>
      ) : (
        <div className="space-y-1.5">
          {drives.map((d) => {
            const tempColor =
              d.tempC >= 60
                ? "text-status-crit"
                : d.tempC >= 50
                  ? "text-status-warn"
                  : "text-foreground";
            return (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 rounded bg-secondary/40 px-2 py-1 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-foreground">{d.name}</div>
                  <div className="text-[10px] text-muted-foreground">{d.bus} · 5s SMART</div>
                </div>
                <span className={`tabular-nums-mono shrink-0 font-semibold ${tempColor}`}>
                  {d.tempC}°C
                </span>
              </div>
            );
          })}
        </div>
      )}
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
  return (
    <section className="widget-tile col-span-full flex flex-col justify-between gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <Activity className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.diskIo}</span>
        </div>
        <div className="flex items-center gap-1">
          <Switch
            checked={enabled}
            onCheckedChange={onToggle}
            aria-label={t.diskIoEnabled}
            className="scale-75"
          />
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.diskIo}
            onClick={onCollapse}
          />
        </div>
      </div>

      {!enabled ? (
        <div className="py-2 text-xs text-muted-foreground">{t.diskIoOff}</div>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded bg-secondary/50 px-2 py-1">
              <div className="text-[10px] uppercase text-muted-foreground">{t.read}</div>
              <div className="tabular-nums-mono text-sm font-semibold text-foreground">
                {formatMbPerSec(diskIo.totalReadMbPerSec)}
              </div>
            </div>
            <div className="rounded bg-secondary/50 px-2 py-1">
              <div className="text-[10px] uppercase text-muted-foreground">{t.write}</div>
              <div className="tabular-nums-mono text-sm font-semibold text-foreground">
                {formatMbPerSec(diskIo.totalWriteMbPerSec)}
              </div>
            </div>
          </div>
          <div className="space-y-1">
            {diskIo.drives.map((drv) => (
              <div
                key={drv.device}
                className="flex items-center justify-between text-[11px] text-muted-foreground"
              >
                <span className="truncate text-foreground">{drv.device}</span>
                <span className="tabular-nums-mono">
                  R {drv.readMbPerSec.toFixed(1)} · W {drv.writeMbPerSec.toFixed(1)} MB/s
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}