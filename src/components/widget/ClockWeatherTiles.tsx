import { useEffect, useState } from "react";
import {
  Clock,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Globe,
  MapPin,
  Plus,
  RefreshCw,
  Sun,
  WifiOff,
  Wind,
  X,
} from "lucide-react";
import type { Language, TimeZoneEntry, WeatherData, WidgetSettings } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { weatherCodeLabel } from "@/lib/formatters";
import { fetchOpenMeteoWeather } from "@/lib/weather-service";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ModuleCollapseButton } from "./ModuleControls";

const PRESET_ZONES: TimeZoneEntry[] = [
  { id: "tz-utc", label: "UTC", timeZone: "UTC" },
  { id: "tz-lon", label: "London", timeZone: "Europe/London" },
  { id: "tz-ny", label: "New York", timeZone: "America/New_York" },
  { id: "tz-la", label: "Los Angeles", timeZone: "America/Los_Angeles" },
  { id: "tz-tok", label: "Tokyo", timeZone: "Asia/Tokyo" },
  { id: "tz-dub", label: "Dubai", timeZone: "Asia/Dubai" },
  { id: "tz-syd", label: "Sydney", timeZone: "Australia/Sydney" },
];

function formatTimeInZone(date: Date, timeZone?: string, withSeconds = false): string {
  try {
    return new Intl.DateTimeFormat("it-IT", {
      hour: "2-digit",
      minute: "2-digit",
      ...(withSeconds ? { second: "2-digit" } : {}),
      hour12: false,
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return "--:--";
  }
}

interface ClockTileProps {
  lang: Language;
  timeZones: TimeZoneEntry[];
  onUpdateTimeZones: (next: TimeZoneEntry[]) => void;
  onCollapse: () => void;
}

export function ClockTile({ lang, timeZones, onUpdateTimeZones, onCollapse }: ClockTileProps) {
  const t = getStrings(lang);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timeStr = now ? formatTimeInZone(now, undefined, true) : "--:--:--";
  const dateStr = now
    ? new Intl.DateTimeFormat(lang === "it" ? "it-IT" : "en-US", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(now)
    : "—";

  const availablePresets = PRESET_ZONES.filter(
    (preset) => !timeZones.some((z) => z.timeZone === preset.timeZone),
  );

  return (
    <section className="widget-tile flex h-full min-w-0 flex-col justify-between gap-1 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Clock className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{t.modules.clock}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                title={t.addTimezone}
                aria-label={t.addTimezone}
              >
                <Globe className="size-3" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-52 p-2" align="end">
              <p className="mb-1.5 text-xs font-medium text-foreground">{t.addTimezone}</p>
              <div className="flex flex-col gap-1">
                {availablePresets.length === 0 ? (
                  <span className="text-[11px] text-muted-foreground">—</span>
                ) : (
                  availablePresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateTimeZones([...timeZones, preset])}
                      className="flex items-center justify-between rounded px-2 py-1 text-left text-xs hover:bg-secondary"
                    >
                      <span>{preset.label}</span>
                      <Plus className="size-3 text-muted-foreground" />
                    </button>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.clock}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="tabular-nums-mono text-base font-semibold leading-tight tracking-tight text-foreground">
          {timeStr}
        </div>
        <div className="text-[10px] capitalize leading-tight text-muted-foreground">{dateStr}</div>
      </div>

      {timeZones.length > 0 && (
        <div className="grid grid-cols-2 gap-1 border-t border-border/50 pt-1">
          {timeZones.map((tz) => (
            <span
              key={tz.id}
              className="flex min-w-0 flex-wrap items-center gap-x-0.5 rounded bg-secondary/80 px-1 py-0 text-[9px] leading-4 text-foreground"
            >
              <span className="min-w-0 max-w-full truncate text-muted-foreground">{tz.label}</span>
              <span className="tabular-nums-mono shrink-0 font-medium">
                {now ? formatTimeInZone(now, tz.timeZone) : "--:--"}
              </span>
              <Button
                variant="ghost"
                size="icon"
                type="button"
                onClick={() => onUpdateTimeZones(timeZones.filter((z) => z.id !== tz.id))}
                className="size-3 shrink-0 text-muted-foreground hover:text-foreground [&_svg]:size-2"
                aria-label={`${lang === "it" ? "Rimuovi" : "Remove"} ${tz.label}`}
              >
                <X className="size-2" />
              </Button>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function WeatherIcon({ code }: { code: number }) {
  if (code === 0 || code === 1) return <Sun className="size-4 shrink-0 text-status-warn" />;
  if (code >= 95) return <CloudLightning className="size-4 shrink-0 text-status-warn" />;
  if (code >= 71 && code <= 77) return <CloudSnow className="size-4 shrink-0 text-primary" />;
  if (code >= 51) return <CloudRain className="size-4 shrink-0 text-primary" />;
  return <Cloud className="size-4 shrink-0 text-muted-foreground" />;
}

interface WeatherTileProps {
  settings: WidgetSettings;
  onUpdateWeather: (patch: Pick<WidgetSettings, "weatherMode" | "weatherCity">) => void;
  onCollapse: () => void;
}

export function WeatherTile({ settings, onUpdateWeather, onCollapse }: WeatherTileProps) {
  const t = getStrings(settings.language);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [retryIn, setRetryIn] = useState<number | null>(null);
  const [cityInput, setCityInput] = useState(settings.weatherCity);
  const [open, setOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    const data = await fetchOpenMeteoWeather(settings.weatherMode, settings.weatherCity);
    setWeather(data);
    setLoading(false);
    setRetryIn(data.offline ? 30 : null);
  };

  useEffect(() => {
    void load();
    const refreshId = setInterval(() => void load(), 10 * 60 * 1000);
    return () => clearInterval(refreshId);
  }, [settings.weatherMode, settings.weatherCity]);

  useEffect(() => {
    if (retryIn === null) return;
    if (retryIn <= 0) {
      void load();
      return;
    }
    const id = setTimeout(() => setRetryIn((s) => (s !== null ? s - 1 : null)), 1000);
    return () => clearTimeout(id);
  }, [retryIn]);

  return (
    <section className="widget-tile flex h-full min-w-0 flex-col justify-start gap-1.5 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <MapPin className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="truncate">{weather?.city ?? t.modules.weather}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => void load()}
            className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title={t.refresh}
            aria-label={t.refresh}
          >
            <RefreshCw className={`size-2.5 ${loading ? "animate-spin" : ""}`} />
          </button>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="rounded px-1 py-0 text-[9px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                {settings.weatherMode === "auto" ? "Geo-IP" : t.manualCity}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-60 space-y-2 p-3" align="end">
              <div className="grid grid-cols-2 gap-1">
                <Button
                  size="sm"
                  variant={settings.weatherMode === "auto" ? "default" : "secondary"}
                  className="h-7 text-xs"
                  onClick={() => {
                    onUpdateWeather({ weatherMode: "auto", weatherCity: settings.weatherCity });
                    setOpen(false);
                  }}
                >
                  {t.autoGeoIp}
                </Button>
                <Button
                  size="sm"
                  variant={settings.weatherMode === "city" ? "default" : "secondary"}
                  className="h-7 text-xs"
                  onClick={() => onUpdateWeather({ weatherMode: "city", weatherCity: cityInput })}
                >
                  {t.manualCity}
                </Button>
              </div>
              <form
                className="flex gap-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!cityInput.trim()) return;
                  onUpdateWeather({ weatherMode: "city", weatherCity: cityInput.trim() });
                  setOpen(false);
                }}
              >
                <Input
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder={t.cityPlaceholder}
                  className="h-7 text-xs"
                />
                <Button type="submit" size="sm" className="h-7 px-2.5 text-xs">
                  {t.save}
                </Button>
              </form>
            </PopoverContent>
          </Popover>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.weather}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <WeatherIcon code={weather?.weatherCode ?? 2} />
          <div className="min-w-0">
            <div className="tabular-nums-mono text-base font-semibold leading-none text-foreground">
              {weather ? `${weather.tempC}°C` : "--°C"}
            </div>
            <div className="mt-0.5 truncate text-[10px] text-muted-foreground">
              {weather ? weatherCodeLabel(weather.weatherCode, settings.language) : "Open-Meteo"}
            </div>
          </div>
        </div>
        <div className="tabular-nums-mono flex shrink-0 flex-col items-end gap-0 text-[9px] leading-tight text-muted-foreground">
          <span className="flex items-center gap-0.5">
            <Wind className="size-2.5" /> {weather?.windKmh ?? "--"}
          </span>
          <span>RH {weather?.humidity ?? "--"}%</span>
        </div>
      </div>

      {weather?.offline && (
        <div className="flex items-center justify-between gap-1 rounded bg-status-warn/15 px-1.5 py-0.5 text-[9px] text-status-warn">
          <span className="flex items-center gap-1 truncate">
            <WifiOff className="size-2.5 shrink-0" />
            {t.offline} {retryIn !== null ? `· ${retryIn}s` : ""}
          </span>
          <button type="button" onClick={() => void load()} className="underline">
            {t.retry}
          </button>
        </div>
      )}
    </section>
  );
}