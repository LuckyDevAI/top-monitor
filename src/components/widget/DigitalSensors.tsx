import { useId } from "react";

export type SensorTone = "ok" | "warn" | "crit" | "accent";

export function sensorToneColor(tone: SensorTone): string {
  if (tone === "crit") return "var(--status-crit)";
  if (tone === "warn") return "var(--status-warn)";
  if (tone === "accent") return "var(--widget-accent)";
  return "var(--metric-ok)";
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function polarPoint(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarPoint(cx, cy, r, startDeg);
  const end = polarPoint(cx, cy, r, endDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const ARC_START = -120;
const ARC_SWEEP = 240;
const ARC_TICKS = Array.from({ length: 11 }, (_, i) => ARC_START + (ARC_SWEEP * i) / 10);

export function ArcGauge({
  percent,
  tone = "ok",
  valueLabel,
  maxLabel,
  ariaLabel,
}: {
  percent: number;
  tone?: SensorTone;
  valueLabel: string;
  maxLabel: string;
  ariaLabel: string;
}) {
  const pct = clampPct(percent);
  const endDeg = ARC_START + (ARC_SWEEP * pct) / 100;
  const needleTip = polarPoint(50, 44, 24, endDeg);
  const color = sensorToneColor(tone);

  return (
    <svg viewBox="0 0 100 84" className="h-full w-full" role="img" aria-label={ariaLabel}>
      <path
        d={describeArc(50, 44, 34, ARC_START, ARC_START + ARC_SWEEP)}
        fill="none"
        stroke="var(--secondary)"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      {ARC_TICKS.map((deg) => {
        const pt = polarPoint(50, 44, 26.5, deg);
        return <circle key={deg} cx={pt.x} cy={pt.y} r="1.2" fill="var(--muted-foreground)" fillOpacity="0.65" />;
      })}
      {pct > 0.5 && (
        <path
          d={describeArc(50, 44, 34, ARC_START, endDeg)}
          fill="none"
          stroke={color}
          strokeWidth="6.5"
          strokeLinecap="round"
          className={tone === "ok" ? "sensor-glow-ok" : undefined}
        />
      )}
      <line
        x1="50"
        y1="44"
        x2={needleTip.x}
        y2={needleTip.y}
        stroke="var(--foreground)"
        strokeOpacity="0.88"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="50" cy="44" r="3.1" fill="var(--muted-foreground)" />
      <text
        x="50"
        y="69"
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="var(--foreground)"
        className="tabular-nums-mono"
      >
        {valueLabel}
      </text>
      <text
        x="50"
        y="80"
        textAnchor="middle"
        fontSize="7.8"
        fontWeight="500"
        fill="var(--muted-foreground)"
        className="tabular-nums-mono"
      >
        {maxLabel}
      </text>
    </svg>
  );
}

export function HistoryGrid({ stroke = "var(--network-grid)" }: { stroke?: string }) {
  return <path data-history-grid="true" d={Array.from({ length: 9 }, (_, i) => {
    const position = (i + 1) * 10;
    return `M0 ${position}H100 M${position} 0V100`;
  }).join(" ")} fill="none" stroke={stroke} strokeOpacity="0.72" strokeWidth="0.55" />;
}

export function historyLineTone(percent: number, warningPercent: number): "ok" | "warn" | "crit" {
  const pct = clampPct(percent);
  return pct >= 90 ? "crit" : pct >= warningPercent ? "warn" : "ok";
}

export function HistoryLineTrace({ samples, warningPercent, direction }: { samples: number[]; warningPercent: number; direction?: "download" | "upload" }) {
  const recent = samples.slice(-24);
  const step = 100 / 24;
  const segments = recent.map((value, index) => {
    const pct = clampPct(value);
    const tone = historyLineTone(value, warningPercent);
    const x = 100 - (recent.length - 1 - index) * step;
    const xPrev = x - step;
    const previous = index > 0 ? clampPct(recent[index - 1] ?? 0) : pct;
    return { index, tone, xPrev, x, yPrev: 100 - previous, y: 100 - pct };
  });
  return <g data-history-trace={direction ?? "compute"}>
    {direction !== "upload" && segments.map(({ index, tone, xPrev, x, yPrev, y }) => (
      <path key={`fill-${index}`} data-history-fill={tone}
        d={`M ${xPrev} ${yPrev} L ${x} ${y} L ${x} 100 L ${xPrev} 100 Z`}
        fill={`var(--compute-bar-${tone})`} fillOpacity="0.22" stroke="none" />
    ))}
    {segments.map(({ index, tone, xPrev, x, yPrev, y }) => (
      <path key={index} data-history-line={tone} data-network-direction={direction} data-network-tone={direction ? tone : undefined}
        d={`M ${xPrev} ${yPrev} L ${x} ${y}`}
        fill="none" stroke={`var(--compute-bar-${tone})`} strokeWidth={direction === "upload" ? "1.3" : "2"}
        strokeDasharray={direction === "upload" ? "3 2" : undefined} strokeLinejoin="round" strokeLinecap="round" />
    ))}
  </g>;
}

export function HistoryLineBackdrop({ history, percent, warningPercent }: { history: number[]; percent: number; warningPercent: number }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
      <HistoryGrid />
      <HistoryLineTrace samples={history.length ? history : [percent]} warningPercent={warningPercent} />
    </svg>
  );
}

export function WaveFillBackdrop({ percent, tone = "ok" }: { percent: number; tone?: SensorTone }) {
  const gradId = useId();
  const pct = clampPct(percent);
  const color = sensorToneColor(tone);
  // Keep wave visually readable inside 100x100 tiles (between y=82 at 0% and y=18 at 100%)
  const y = 84 - (pct / 100) * 66;

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.72" />
          <stop offset="100%" stopColor={color} stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <path
        d={`M 0 ${y} Q 25 ${y + 8} 50 ${y} T 100 ${y - 3} L 100 100 L 0 100 Z`}
        fill={`url(#${gradId})`}
      />
      <path
        d={`M 0 ${y} Q 25 ${y + 8} 50 ${y} T 100 ${y - 3}`}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeOpacity="0.9"
      />
    </svg>
  );
}

export function PieStorageChart({
  percent,
  tone = "ok",
  size = 24,
}: {
  percent: number;
  tone?: SensorTone;
  size?: number;
}) {
  const pct = clampPct(percent);
  const color = sensorToneColor(tone);
  const angle = Math.max(8, Math.min(355, (pct / 100) * 360));
  const end = polarPoint(18, 18, 13, angle);
  const largeArc = angle > 180 ? 1 : 0;
  const slicePath = `M 18 18 L 18 5 A 13 13 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      <circle cx="18" cy="18" r="13" fill="var(--secondary)" stroke="var(--border)" strokeWidth="1" />
      <path d={slicePath} fill={color} fillOpacity="0.92" />
      <circle cx="18" cy="18" r="4.5" fill="var(--card)" />
    </svg>
  );
}

export function BatteryCapsuleGauge({
  percent,
  tone = "ok",
  ariaLabel,
}: {
  percent: number;
  tone?: SensorTone;
  ariaLabel: string;
}) {
  const pct = clampPct(percent);
  const color = sensorToneColor(tone);

  return (
    <div className="flex w-full items-center gap-0.5" role="meter" aria-label={ariaLabel} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-3.5 flex-1 overflow-hidden rounded-[5px] border border-border/80 bg-secondary/90 p-[1.5px]">
        <div
          className="h-full rounded-[3px] transition-all duration-300"
          style={{ width: `${Math.max(pct, 4)}%`, backgroundColor: color }}
        />
      </div>
      <span className="h-1.5 w-0.5 shrink-0 rounded-r-sm bg-muted-foreground/70" />
    </div>
  );
}

export function RingSensorGauge({
  percent,
  tone = "ok",
  centerText,
  ariaLabel,
}: {
  percent: number;
  tone?: SensorTone;
  centerText: string;
  ariaLabel: string;
}) {
  const pct = clampPct(percent);
  const color = sensorToneColor(tone);
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  return (
    <svg viewBox="0 0 42 42" className="size-9 shrink-0" role="img" aria-label={ariaLabel}>
      <circle cx="21" cy="21" r={radius} fill="none" stroke="var(--secondary)" strokeWidth="3.8" />
      <circle
        cx="21"
        cy="21"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 21 21)"
      />
      <text
        x="21"
        y="24"
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fill="var(--foreground)"
        className="tabular-nums-mono"
      >
        {centerText}
      </text>
    </svg>
  );
}