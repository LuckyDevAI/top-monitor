import { useEffect, useState } from "react";
import {
  Clock,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Globe,
  RefreshCw,
  Sun,
  WifiOff,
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
import { TimeZoneCityPicker } from "./TimeZoneCityPicker";
import { MAX_CLOCK_TIME_ZONES } from "@/lib/time-zone-cities";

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
  locale?: string;
  lang: Language;
  timeZones: TimeZoneEntry[];
  recentCities: TimeZoneEntry[];
  onSelectCity: (timeZones: TimeZoneEntry[], recentCities: TimeZoneEntry[]) => void;
  onUpdateTimeZones: (next: TimeZoneEntry[]) => void;
  onCollapse: () => void;
}

export function ClockTile({ lang, locale, timeZones, recentCities, onSelectCity, onUpdateTimeZones, onCollapse }: ClockTileProps) {
  const t = getStrings(lang);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timeStr = now ? formatTimeInZone(now, undefined, true) : "--:--:--";
  const clockLocale = locale ?? (lang === "it" ? "it-IT" : "en-US");
  const dayStr = now
    ? new Intl.DateTimeFormat(clockLocale, { weekday: "long" }).format(now)
    : "—";
  const dateStr = now
    ? new Intl.DateTimeFormat(clockLocale, {
        day: "2-digit",
        month: "short",
        year: "2-digit",
      }).format(now)
    : "—";

  return (
    <section className="widget-tile flex h-full min-h-0 min-w-0 flex-col overflow-hidden px-1">
      <div className="flex shrink-0 items-center justify-between gap-1">
        <div className="flex shrink-0 items-center gap-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
          <Clock className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="sensor-title whitespace-nowrap" title={t.modules.clock}>{t.tileTitles.clock}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <TimeZoneCityPicker lang={lang} timeZones={timeZones} recentCities={recentCities} onSelect={onSelectCity} />
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.clock}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="flex min-w-0 shrink-0 flex-col">
        <div className="w-full text-center text-[13px] font-semibold capitalize leading-[10px] text-clock-date">{dayStr}</div>
        <div className="w-full whitespace-nowrap text-center text-[20px] font-bold capitalize leading-[17px] tracking-[-0.06em] text-clock-day">{dateStr}</div>
        <div className="tabular-nums-mono text-[19px] font-bold leading-[18px] tracking-tight text-clock-date">
          {timeStr}
        </div>
      </div>

      {timeZones.length > 0 && (
        <div className="mt-auto grid shrink-0 grid-cols-2 content-start gap-x-0.5 border-t border-border/50">
          {timeZones.slice(0, MAX_CLOCK_TIME_ZONES).map((tz) => (
            <span
              key={tz.id}
              className="relative flex min-w-0 flex-col rounded bg-secondary/80 px-0.5 text-foreground"
            >
              <span className="flex min-w-0 items-center">
                <span className="min-w-0 flex-1 truncate pr-2.5 text-[6px] leading-[6px] tracking-tight text-muted-foreground" title={tz.label}>{tz.label}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  type="button"
                  onClick={() => onUpdateTimeZones(timeZones.filter((z) => z.id !== tz.id))}
                  className="absolute right-0 top-0 size-2 text-muted-foreground hover:text-foreground [&_svg]:size-1.5"
                  aria-label={`${lang === "it" ? "Rimuovi" : "Remove"} ${tz.label}`}
                >
                  <X className="size-2" />
                </Button>
              </span>
              <span className="tabular-nums-mono text-[8px] font-medium leading-[8px] text-clock-date">
                {now ? formatTimeInZone(now, tz.timeZone) : "--:--"}
              </span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function WeatherIcon({ code }: { code: number }) {
  // Arancio/ambra = attenzione: il sole resta neutro, il temporale è l'unico avviso meteo.
  if (code === 0 || code === 1) return <Sun className="size-6 shrink-0 text-foreground" />;
  if (code >= 95) return <CloudLightning className="size-6 shrink-0 text-status-warn" />;
  if (code >= 71 && code <= 77) return <CloudSnow className="size-6 shrink-0 text-primary" />;
  if (code >= 51) return <CloudRain className="size-6 shrink-0 text-primary" />;
  return <Cloud className="size-6 shrink-0 text-foreground/85" />;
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
    <section
      className="widget-tile flex h-full min-w-0 flex-col justify-between gap-1 p-1.5"
      title={weather ? `${weather.city} · ${weather.tempC}°C · Wind ${weather.windKmh} km/h · RH ${weather.humidity}%` : undefined}
    >
      <div className="flex items-center justify-between gap-0.5">
        <div className="flex shrink-0 items-center gap-0.5 text-[8px] font-medium uppercase tracking-wider text-muted-foreground">
          <span className="sensor-title whitespace-nowrap" title={t.modules.weather}>{t.tileTitles.weather}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0">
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
                className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                title={settings.weatherMode === "auto" ? t.autoGeoIp : t.manualCity}
                aria-label={settings.weatherMode === "auto" ? t.autoGeoIp : t.manualCity}
              >
                <Globe className="size-2.5" style={{ color: "var(--widget-accent)" }} />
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

      <div className="flex items-center justify-between gap-1">
        <div className="tabular-nums-mono text-2xl font-bold leading-none text-foreground">
          {weather ? `${weather.tempC}°` : "--°"}
        </div>
        <WeatherIcon code={weather?.weatherCode ?? 2} />
      </div>

      <div className="min-w-0 leading-tight">
        <div className="truncate text-[9px] font-medium text-foreground">
          {weather ? weatherCodeLabel(weather.weatherCode, settings.language) : "Open-Meteo"}
        </div>
        <div className="truncate text-[8px] text-muted-foreground">
          {weather?.city ?? settings.weatherCity}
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