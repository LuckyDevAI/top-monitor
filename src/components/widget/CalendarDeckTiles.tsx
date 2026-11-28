import { useState } from "react";
import {
  Calendar as CalendarIcon,
  ExternalLink,
  Pause,
  Play,
  Plus,
  Repeat,
  Settings2,
  SkipBack,
  SkipForward,
  Terminal,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
} from "lucide-react";
import type {
  CalendarEventItem,
  Language,
  StreamDeckButton,
  TelemetrySnapshot,
  WidgetSettings,
} from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ModuleCollapseButton } from "./ModuleControls";

interface CalendarTileProps {
  settings: WidgetSettings;
  events: CalendarEventItem[];
  offline: boolean;
  onOpenCalendarWizard: () => void;
  onCollapse: () => void;
}

export function CalendarTile({
  settings,
  events,
  offline,
  onOpenCalendarWizard,
  onCollapse,
}: CalendarTileProps) {
  const t = getStrings(settings.language);
  const locale = settings.language === "it" ? "it-IT" : "en-US";

  const formatEventDate = (iso: string, allDay?: boolean) => {
    const d = new Date(iso);
    const dayPart = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short" }).format(d);
    if (allDay) return dayPart;
    const timePart = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
    return `${dayPart} · ${timePart}`;
  };

  return (
    <section className="widget-tile col-span-full flex flex-col gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <CalendarIcon className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.calendar}</span>
          {offline && (
            <span className="inline-flex items-center gap-1 rounded bg-status-warn/15 px-1.5 py-0.5 text-[10px] normal-case text-status-warn">
              <WifiOff className="size-2.5" /> {t.offline}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenCalendarWizard}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Settings2 className="size-3" />
            {t.configure}
          </button>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.calendar}
            onClick={onCollapse}
          />
        </div>
      </div>

      {settings.calendarMode === "none" ? (
        <div className="flex items-center justify-between gap-2 rounded bg-secondary/40 px-2.5 py-2 text-xs text-muted-foreground">
          <span>{t.calendarDisabled}</span>
          <Button size="sm" variant="secondary" className="h-6 text-[11px]" onClick={onOpenCalendarWizard}>
            {t.configureCalendar}
          </Button>
        </div>
      ) : events.length === 0 ? (
        <div className="py-1.5 text-xs text-muted-foreground">{t.noEvents}</div>
      ) : (
        <div className="space-y-1">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex items-center justify-between gap-2 rounded bg-secondary/40 px-2.5 py-1.5 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-medium text-foreground">
                  <span className="truncate">{ev.title}</span>
                  {ev.recurring && <Repeat className="size-3 shrink-0 text-muted-foreground" />}
                </div>
                {ev.location && (
                  <div className="truncate text-[10px] text-muted-foreground">{ev.location}</div>
                )}
              </div>
              <span className="tabular-nums-mono shrink-0 text-[11px] text-muted-foreground">
                {formatEventDate(ev.start, ev.allDay)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

interface StreamDeckTileProps {
  lang: Language;
  audio: TelemetrySnapshot["audio"];
  buttons: StreamDeckButton[];
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onMediaControl: (action: "prev" | "playPause" | "next") => void;
  onLaunch: (btn: StreamDeckButton) => void;
  onUpdateButtons: (buttons: StreamDeckButton[]) => void;
  onCollapse: () => void;
}

export function StreamDeckTile({
  lang,
  audio,
  buttons,
  onVolumeChange,
  onToggleMute,
  onMediaControl,
  onLaunch,
  onUpdateButtons,
  onCollapse,
}: StreamDeckTileProps) {
  const t = getStrings(lang);
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [target, setTarget] = useState("");
  const [kind, setKind] = useState<"app" | "url">("app");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !target.trim()) return;
    const next: StreamDeckButton = {
      id: `sd-${Date.now()}`,
      label: label.trim(),
      kind,
      target: target.trim(),
    };
    onUpdateButtons([...buttons, next]);
    setLabel("");
    setTarget("");
    setOpen(false);
  };

  return (
    <section className="widget-tile col-span-full flex flex-col gap-2.5 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <Volume2 className="size-3.5" style={{ color: "var(--widget-accent)" }} />
          <span>{t.modules.streamDeck}</span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[11px] text-muted-foreground">{audio.trackLabel}</span>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.streamDeck}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMediaControl("prev")}
            className="flex size-8 items-center justify-center rounded-md bg-secondary text-foreground transition-colors hover:bg-accent"
            aria-label="Previous track"
          >
            <SkipBack className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMediaControl("playPause")}
            className="flex size-8 items-center justify-center rounded-md text-primary-foreground transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--widget-accent)" }}
            aria-label="Play or Pause"
          >
            {audio.playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onMediaControl("next")}
            className="flex size-8 items-center justify-center rounded-md bg-secondary text-foreground transition-colors hover:bg-accent"
            aria-label="Next track"
          >
            <SkipForward className="size-3.5" />
          </button>
        </div>

        <div className="flex min-w-[160px] flex-1 items-center gap-2 rounded-md bg-secondary/50 px-2.5 py-1.5">
          <button
            type="button"
            onClick={onToggleMute}
            className="text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Mute"
          >
            {audio.muted || audio.volume === 0 ? (
              <VolumeX className="size-4 text-status-crit" />
            ) : (
              <Volume2 className="size-4" style={{ color: "var(--widget-accent)" }} />
            )}
          </button>
          <Slider
            value={[audio.muted ? 0 : audio.volume]}
            max={100}
            step={1}
            onValueChange={(vals) => {
              const v = vals[0];
              if (typeof v === "number") onVolumeChange(v);
            }}
            aria-label={t.volumeMaster}
            className="flex-1"
          />
          <span className="tabular-nums-mono w-9 text-right text-xs font-medium text-foreground">
            {audio.muted ? "MUTE" : `${audio.volume}%`}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {buttons.map((btn) => (
          <div key={btn.id} className="group relative">
            <button
              type="button"
              onClick={() => onLaunch(btn)}
              className="flex w-full items-center gap-1.5 rounded-md border border-border/70 bg-secondary/60 px-2.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-secondary"
            >
              {btn.kind === "url" ? (
                <ExternalLink className="size-3.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
              ) : (
                <Terminal className="size-3.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
              )}
              <span className="truncate">{btn.label}</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateButtons(buttons.filter((b) => b.id !== btn.id))}
              className="absolute right-1 top-1 hidden rounded bg-background/90 p-0.5 text-muted-foreground hover:text-destructive group-hover:block"
              aria-label={`Delete ${btn.label}`}
            >
              <Trash2 className="size-2.5" />
            </button>
          </div>
        ))}

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex items-center justify-center gap-1 rounded-md border border-dashed border-border px-2.5 py-2 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
            >
              <Plus className="size-3.5" />
              <span>{t.addShortcut}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64 space-y-2 p-3" align="end">
            <form onSubmit={handleAdd} className="space-y-2">
              <div className="grid grid-cols-2 gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant={kind === "app" ? "default" : "secondary"}
                  className="h-7 text-xs"
                  onClick={() => setKind("app")}
                >
                  {t.shortcutKindApp}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={kind === "url" ? "default" : "secondary"}
                  className="h-7 text-xs"
                  onClick={() => setKind("url")}
                >
                  {t.shortcutKindUrl}
                </Button>
              </div>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={t.shortcutLabel}
                className="h-8 text-xs"
              />
              <Input
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder={kind === "url" ? "https://..." : "C:\\Windows\\notepad.exe"}
                className="h-8 text-xs"
              />
              <Button type="submit" size="sm" className="h-7 w-full text-xs">
                {t.add}
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      </div>
    </section>
  );
}