import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import type { Language } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { ModuleCollapseButton } from "./ModuleControls";

export interface AnalogClockAngles {
  hourDeg: number;
  minuteDeg: number;
  secondDeg: number;
}

export function getAnalogClockAngles(date: Date): AnalogClockAngles {
  const seconds = date.getSeconds();
  const minutes = date.getMinutes();
  const hours = date.getHours() % 12;
  return {
    secondDeg: seconds * 6,
    minuteDeg: minutes * 6 + seconds * 0.1,
    hourDeg: hours * 30 + minutes * 0.5,
  };
}

interface AnalogClockTileProps {
  lang: Language;
  onCollapse: () => void;
}

const TICKS = Array.from({ length: 12 }, (_, i) => i);

export function AnalogClockTile({ lang, onCollapse }: AnalogClockTileProps) {
  const t = getStrings(lang);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const angles = now ? getAnalogClockAngles(now) : { hourDeg: 0, minuteDeg: 0, secondDeg: 0 };

  return (
    <section className="widget-tile flex h-full min-w-0 flex-col justify-between gap-1 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Clock3 className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.analogClock}</span>
        </div>
        <ModuleCollapseButton
          label={t.collapseModule}
          moduleName={t.modules.analogClock}
          onClick={onCollapse}
        />
      </div>

      <div className="flex flex-1 items-center justify-center py-0.5">
        <svg
          viewBox="0 0 100 100"
          className="size-[92px] max-h-full max-w-full text-foreground"
          role="img"
          aria-label={t.modules.analogClock}
        >
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="var(--secondary)"
            fillOpacity="0.45"
            stroke="var(--border)"
            strokeWidth="2"
          />
          <circle
            cx="50"
            cy="50"
            r="43"
            fill="none"
            stroke="var(--widget-accent)"
            strokeOpacity="0.28"
            strokeWidth="0.8"
          />

          {TICKS.map((idx) => {
            const major = idx % 3 === 0;
            return (
              <line
                key={idx}
                x1="50"
                y1={major ? "9" : "10.5"}
                x2="50"
                y2={major ? "15.5" : "14"}
                stroke={major ? "currentColor" : "var(--muted-foreground)"}
                strokeWidth={major ? "2" : "1.1"}
                strokeLinecap="round"
                transform={`rotate(${idx * 30} 50 50)`}
              />
            );
          })}

          <text x="50" y="24" textAnchor="middle" fontSize="8" fontWeight="600" fill="var(--muted-foreground)">
            12
          </text>
          <text x="79" y="52.8" textAnchor="middle" fontSize="8" fontWeight="600" fill="var(--muted-foreground)">
            3
          </text>
          <text x="50" y="82" textAnchor="middle" fontSize="8" fontWeight="600" fill="var(--muted-foreground)">
            6
          </text>
          <text x="21" y="52.8" textAnchor="middle" fontSize="8" fontWeight="600" fill="var(--muted-foreground)">
            9
          </text>

          <line
            x1="50"
            y1="50"
            x2="50"
            y2="27"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            transform={`rotate(${angles.hourDeg} 50 50)`}
          />
          <line
            x1="50"
            y1="50"
            x2="50"
            y2="18"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            transform={`rotate(${angles.minuteDeg} 50 50)`}
          />
          <line
            x1="50"
            y1="58"
            x2="50"
            y2="14"
            stroke="var(--widget-accent)"
            strokeWidth="1.2"
            strokeLinecap="round"
            transform={`rotate(${angles.secondDeg} 50 50)`}
          />
          <circle cx="50" cy="50" r="3" fill="var(--widget-accent)" />
          <circle cx="50" cy="50" r="1.2" fill="var(--background)" />
        </svg>
      </div>
    </section>
  );
}