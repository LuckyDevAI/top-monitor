import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { Language, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { STATUS_SAMPLE_MS, diskStatus, ioStatus, tempStatus, type StatusLevel } from "@/lib/sensor-status";
import { ModuleCollapseButton } from "./ModuleControls";

const dot: Record<StatusLevel, string> = { ok: "var(--metric-ok)", warn: "var(--status-warn)", crit: "var(--status-crit)" };

export function SensorStatusTile({ lang, telemetry, onCollapse }: { lang: Language; telemetry: TelemetrySnapshot; onCollapse: () => void }) {
  const t = getStrings(lang);
  const latest = useRef(telemetry);
  latest.current = telemetry;
  const [sample, setSample] = useState(telemetry);
  useEffect(() => {
    const id = setInterval(() => setSample(latest.current), STATUS_SAMPLE_MS);
    return () => clearInterval(id);
  }, []);

  const io = sample.diskIo.totalReadMbPerSec + sample.diskIo.totalWriteMbPerSec;
  const temps = [sample.thermals.cpuTempC, sample.thermals.gpuTempC, ...sample.smart.map((s) => s.tempC)];
  const maxTemp = Math.max(-Infinity, ...temps.filter((v): v is number => v !== null));
  const maxDisk = Math.max(0, ...sample.disks.map((d) => d.usedPercent));
  const rows: Array<{ label: string; level: StatusLevel; detail: string }> = [
    { label: lang === "it" ? "DISCHI" : "DISKS", level: diskStatus(sample), detail: `${Math.round(maxDisk)}%` },
    { label: "I / O", level: ioStatus(io), detail: `${Math.round(io)} MB/s` },
    { label: lang === "it" ? "TEMPERATURA" : "TEMPERATURE", level: tempStatus(temps), detail: Number.isFinite(maxTemp) ? `${Math.round(maxTemp)}°C` : "—" },
  ];

  return (
    <section aria-label={t.modules.sensorStatus} className="widget-tile flex h-full min-h-0 min-w-0 flex-col gap-1 overflow-hidden p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
          <ShieldCheck className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="sensor-title whitespace-nowrap">{t.tileTitles.sensorStatus}</span>
        </div>
        <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.sensorStatus} onClick={onCollapse} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-evenly">
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1" title={`${r.label}: ${r.detail}`}>
            <span className="min-w-0 truncate text-[8px] font-semibold tracking-wide text-foreground">{r.label}</span>
            <span data-status={r.level} aria-label={`${r.label} ${r.level}`} className="size-3 shrink-0 rounded-full" style={{ background: dot[r.level], boxShadow: `0 0 6px ${dot[r.level]}` }} />
          </div>
        ))}
      </div>
    </section>
  );
}
