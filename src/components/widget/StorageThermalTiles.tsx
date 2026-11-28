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
  formatStorageSize,
  getDiskUsageSeverity,
  getTempSeverity,
  pairDisksWithSmart,
} from "@/lib/formatters";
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

  const cpuSev = getTempSeverity(thermals.cpuTempC, "cpu");
  const gpuSev = getTempSeverity(thermals.gpuTempC, "gpu");
  const tempTextClass = (sev: ReturnType<typeof getTempSeverity>, hasValue: boolean) =>
    !hasValue
      ? "text-muted-foreground"
      : sev === "critical"
        ? "text-status-crit"
        : sev === "warning"
          ? "text-status-warn"
          : "text-metric-ok";

  return (
    <section className="widget-tile flex h-full min-w-0 flex-col justify-start gap-1.5 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Thermometer className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.thermals}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className={`size-1.5 rounded-full ${dotColor}`} />
          {sensorStatus !== "elevated" && (
            <button
              type="button"
              onClick={onRequestElevation}
              className="inline-flex items-center gap-0.5 rounded bg-secondary px-1 py-0 text-[9px] font-medium text-foreground hover:bg-accent"
            >
              <ShieldAlert className="size-2.5 text-status-warn" />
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

      <div className="grid grid-cols-2 gap-1">
        <div className="rounded bg-secondary/50 px-1.5 py-0.5">
          <div className="text-[9px] uppercase text-muted-foreground">CPU</div>
          <div
            className={`tabular-nums-mono text-sm font-semibold leading-tight ${tempTextClass(cpuSev, thermals.cpuTempC !== null)}`}
          >
            {thermals.cpuTempC !== null ? `${thermals.cpuTempC}°C` : "—"}
          </div>
        </div>
        <div className="rounded bg-secondary/50 px-1.5 py-0.5">
          <div className="text-[9px] uppercase text-muted-foreground">GPU</div>
          <div
            className={`tabular-nums-mono text-sm font-semibold leading-tight ${tempTextClass(gpuSev, thermals.gpuTempC !== null)}`}
          >
            {thermals.gpuTempC !== null ? `${thermals.gpuTempC}°C` : "—"}
          </div>
        </div>
      </div>

      {thermals.fans.length > 0 ? (
        <div className="flex flex-wrap gap-x-2 gap-y-0.5 border-t border-border/50 pt-1">
          {thermals.fans.map((fan) => (
            <div key={fan.label} className="flex items-center gap-0.5 text-[9px]">
              <Fan className="size-2.5 text-muted-foreground" />
              <span className="text-muted-foreground">{fan.label.replace(" Fan", "")}</span>
              <span className="tabular-nums-mono font-medium text-foreground">{fan.rpm}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="truncate text-[9px] text-muted-foreground">
          {sensorStatus === "offline" ? t.sensorOffline : t.sensorBasic}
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
    <section className="widget-tile flex h-full min-w-0 flex-col justify-start gap-1.5 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <HardDrive className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.disks}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <label className="flex cursor-pointer items-center gap-0.5 text-[9px] text-muted-foreground" title={t.includeRemovable}>
            <Usb className="size-2.5" />
            <Switch
              checked={includeRemovable}
              onCheckedChange={onToggleRemovable}
              aria-label={t.includeRemovable}
              className="scale-[0.65]"
            />
          </label>
          <label className="flex cursor-pointer items-center gap-0.5 text-[9px] text-muted-foreground" title={t.smartEnabled}>
            <Thermometer className="size-2.5" />
            <Switch
              checked={smartEnabled}
              onCheckedChange={onToggleSmart}
              aria-label={t.smartEnabled}
              className="scale-[0.65]"
            />
          </label>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title={t.refresh}
            aria-label={t.refresh}
          >
            <RefreshCw className="size-2.5" />
          </button>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.disks}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-1">
        {pairedDisks.map(({ disk, smart }) => {
          const severity = getDiskUsageSeverity(disk.usedPercent);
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
          const shortModel = smart ? smart.name.replace(/\s+\d+(?:TB|GB)$/i, "") : "";

          return (
            <button
              key={disk.letter}
              type="button"
              onClick={() => onOpenDrive(disk.letter)}
              className="group block w-full rounded bg-secondary/40 px-1.5 py-1 text-left transition-colors hover:bg-secondary/80"
            >
              <div className="flex items-center justify-between gap-1.5 text-[10px]">
                <div className="flex min-w-0 items-center gap-1">
                  <span className="tabular-nums-mono font-semibold text-foreground">
                    {disk.letter}
                  </span>
                  <span className="truncate text-muted-foreground">{disk.label}</span>
                  {disk.removable && (
                    <span className="rounded bg-secondary px-0.5 text-[8px] text-muted-foreground">
                      USB
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {smart && (
                    <span
                      className="inline-flex items-center gap-1 rounded bg-background/60 px-1 py-0 text-[9px]"
                      title={
                        smart.tempC !== null
                          ? `${smart.bus} · ${smart.name} · ${smart.tempC}°C`
                          : `${smart.bus} · ${smart.name}`
                      }
                    >
                      {smart.tempC !== null && (
                        <Thermometer className="size-2.5 shrink-0 text-muted-foreground" />
                      )}
                      <span className="text-muted-foreground">{smart.bus}</span>
                      <span className="hidden max-w-[105px] truncate text-foreground/90 sm:inline">
                        {shortModel}
                      </span>
                      {smart.tempC !== null && (
                        <span className={`tabular-nums-mono font-semibold ${tempColor}`}>
                          {smart.tempC}°C
                        </span>
                      )}
                    </span>
                  )}
                  <span
                    className={`tabular-nums-mono min-w-[32px] text-right text-[9px] font-medium ${
                      severity === "normal" ? "text-metric-ok" : "text-muted-foreground"
                    }`}
                  >
                    {formatStorageSize(disk.freeGb)}
                  </span>
                  <FolderOpen className="size-2.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-background/70">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${disk.usedPercent}%`, backgroundColor: barColor }}
                  />
                </div>
                <span
                  className="tabular-nums-mono w-6 text-right text-[9px] font-medium"
                  style={{ color: barColor }}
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
    <section className="widget-tile flex h-full min-w-0 flex-col justify-start gap-1.5 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Activity className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.diskIo}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Switch
            checked={enabled}
            onCheckedChange={onToggle}
            aria-label={t.diskIoEnabled}
            className="scale-[0.65]"
          />
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.diskIo}
            onClick={onCollapse}
          />
        </div>
      </div>

      {!enabled ? (
        <div className="py-1 text-[10px] text-muted-foreground">{t.diskIoOff}</div>
      ) : (
        <div className="space-y-1">
          <div className="grid grid-cols-2 gap-1">
            <div className="rounded bg-secondary/50 px-1 py-0.5">
              <div className="text-[8px] uppercase text-muted-foreground">{t.read}</div>
              <div className="tabular-nums-mono truncate text-[10px] font-semibold text-foreground">
                {formatMbPerSec(diskIo.totalReadMbPerSec)}
              </div>
            </div>
            <div className="rounded bg-secondary/50 px-1 py-0.5">
              <div className="text-[8px] uppercase text-muted-foreground">{t.write}</div>
              <div className="tabular-nums-mono truncate text-[10px] font-semibold text-foreground">
                {formatMbPerSec(diskIo.totalWriteMbPerSec)}
              </div>
            </div>
          </div>
          <div className="space-y-0.5">
            {diskIo.drives.map((drv) => (
              <div
                key={drv.device}
                className="flex items-center justify-between gap-1 text-[9px] text-muted-foreground"
              >
                <span className="truncate text-foreground">{drv.device}</span>
                <span className="tabular-nums-mono shrink-0">
                  {drv.readMbPerSec.toFixed(0)}/{drv.writeMbPerSec.toFixed(0)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}