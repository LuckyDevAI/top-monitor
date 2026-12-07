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
  CalendarAgendaDays,
  CalendarEventItem,
  Language,
  StreamDeckButton,
  TelemetrySnapshot,
  WidgetSettings,
} from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { getAgendaEvents } from "@/lib/calendar-agenda";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ModuleCollapseButton } from "./ModuleControls";

function getCalendarLinkLabel(url: string, fallback: string): string {
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return fallback;
  if (trimmed.includes("calendar.google.com")) return "Google Calendar";
  if (trimmed.includes("outlook.")) return "Outlook Calendar";
  if (trimmed.includes("icloud.com")) return "iCloud Calendar";
  if (trimmed.startsWith("outlookcal:")) return "Windows Calendar";
  return fallback;
}

interface CalendarTileProps {
  settings: WidgetSettings;
  events: CalendarEventItem[];
  offline: boolean;
  onOpenCalendarLink: (url: string) => void;
  onOpenCalendarWizard: () => void;
  onAgendaDaysChange: (days: CalendarAgendaDays) => void;
  onCollapse: () => void;
}

export function CalendarTile({
  settings,
  events,
  offline,
  onOpenCalendarLink,
  onOpenCalendarWizard,
  onAgendaDaysChange,
  onCollapse,
}: CalendarTileProps) {
  const t = getStrings(settings.language);
  const locale = settings.language === "it" ? "it-IT" : "en-US";
  const linkUrl = settings.calendarLinkUrl.trim() || "https://calendar.google.com";
  const linkLabel = getCalendarLinkLabel(linkUrl, t.openCalendarLink);
  const today = new Date();
  const dayNum = today.getDate();
  const weekdayShort = new Intl.DateTimeFormat(locale, { weekday: "short" }).format(today);
  const agendaDays = settings.calendarAgendaDays ?? 1;
  const agendaEvents = getAgendaEvents(events, agendaDays, today);
  const hasCalendar =
    (settings.calendarMode === "file" && Boolean(settings.calendarIcsContent.trim())) ||
    (settings.calendarMode === "url" && Boolean(settings.calendarUrl.trim()));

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
    <section className="widget-tile flex h-full min-w-0 flex-col gap-1 p-1.5">
      <div className="flex items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
          <CalendarIcon className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="whitespace-nowrap" title={t.modules.calendar}>{t.tileTitles.calendar}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {offline && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-status-warn/15 px-1 py-0 text-[9px] normal-case text-status-warn">
              <WifiOff className="size-2" />
            </span>
          )}
          <button
            type="button"
            onClick={() => onOpenCalendarLink(linkUrl)}
            className="inline-flex items-center gap-0.5 rounded px-1 py-0 text-[9px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title={`${t.openCalendarLink} (${linkLabel})`}
            aria-label={t.openCalendarLink}
          >
            <ExternalLink className="size-2.5" style={{ color: "var(--widget-accent)" }} />
          </button>
          <button
            type="button"
            onClick={onOpenCalendarWizard}
            className="inline-flex items-center gap-0.5 rounded px-1 py-0 text-[9px] text-muted-foreground hover:bg-secondary hover:text-foreground"
            title={t.configure}
            aria-label={t.configure}
          >
            <Settings2 className="size-2.5" />
          </button>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.calendar}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5 px-1">
        <button
          type="button"
          onClick={() => onOpenCalendarLink(linkUrl)}
          className="flex shrink-0 items-baseline gap-1 rounded text-left transition-colors hover:text-primary"
          title={`${t.openCalendarLink} (${linkLabel})`}
        >
          <span className="tabular-nums-mono text-2xl font-bold leading-none text-foreground">{dayNum}</span>
          <span className="text-[9px] font-medium capitalize text-muted-foreground">{weekdayShort}</span>
        </button>
        <span className="min-w-0 flex-1 break-words text-right text-[6.5px] leading-tight text-muted-foreground">{linkLabel}</span>
      </div>

      <div className="grid shrink-0 grid-cols-3 gap-0.5" role="group" aria-label={t.calendarAgenda}>
        {([1, 3, 7] as const).map((days) => {
          const label = days === 1 ? t.calendarOneDay : `${days} ${t.calendarDays}`;
          return (
            <button
              key={days}
              type="button"
              aria-label={label}
              aria-pressed={agendaDays === days}
              title={label}
              onClick={() => onAgendaDaysChange(days)}
              className={`h-4 rounded text-[8px] font-semibold transition-colors ${
                agendaDays === days
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {days}{settings.language === "it" ? "g" : "d"}
            </button>
          );
        })}
      </div>

      {!hasCalendar ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border/80 bg-secondary/20 px-1.5 py-1 text-center">
          <span className="text-[9px] font-semibold leading-tight text-foreground">{t.calendarNotConnected}</span>
          <p className="text-[8px] leading-tight text-muted-foreground">{t.calendarConnectHint}</p>
          <button
            type="button"
            onClick={onOpenCalendarWizard}
            className="mt-0.5 inline-flex h-5 items-center justify-center gap-0.5 rounded bg-primary px-1.5 text-[8px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="size-2.5 shrink-0" />
            <span>{t.addCalendar}</span>
          </button>
        </div>
      ) : agendaEvents.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-center justify-center px-1 text-center text-[9px] leading-tight text-muted-foreground">
          {t.noEvents}
        </div>
      ) : (
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-0.5" aria-label={t.calendarAgenda}>
          {agendaEvents.map((ev) => (
            <div key={ev.id} className="rounded bg-secondary/40 px-1.5 py-1 text-[9px]">
              <div className="flex min-w-0 items-center gap-1 font-medium leading-tight text-foreground">
                <span className="truncate" title={ev.title}>{ev.title}</span>
                {ev.recurring && <Repeat className="size-2.5 shrink-0 text-muted-foreground" />}
              </div>
              <div className="tabular-nums-mono mt-0.5 text-[8px] leading-tight text-muted-foreground">
                {formatEventDate(ev.start, ev.allDay)}
              </div>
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
    <section className="widget-tile flex h-full min-h-0 min-w-0 flex-col justify-between gap-1 overflow-hidden p-1.5">
      <div className="flex shrink-0 items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <Volume2 className="size-3 shrink-0" style={{ color: "var(--widget-accent)" }} />
          <span className="whitespace-nowrap" title={t.modules.streamDeck}>{t.tileTitles.streamDeck}</span>
        </div>
        <div className="flex min-w-0 shrink-0 items-center gap-1">
          <span className="max-w-[70px] truncate text-[9px] text-muted-foreground">{audio.trackLabel}</span>
          <ModuleCollapseButton
            label={t.collapseModule}
            moduleName={t.modules.streamDeck}
            onClick={onCollapse}
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onMediaControl("prev")}
            className="flex size-5 items-center justify-center rounded bg-secondary text-foreground transition-colors hover:bg-accent"
            aria-label="Previous track"
          >
            <SkipBack className="size-2.5" />
          </button>
          <button
            type="button"
            onClick={() => onMediaControl("playPause")}
            className="flex size-5 items-center justify-center rounded text-primary-foreground transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--widget-accent)" }}
            aria-label="Play or Pause"
          >
            {audio.playing ? <Pause className="size-2.5" /> : <Play className="size-2.5" />}
          </button>
          <button
            type="button"
            onClick={() => onMediaControl("next")}
            className="flex size-5 items-center justify-center rounded bg-secondary text-foreground transition-colors hover:bg-accent"
            aria-label="Next track"
          >
            <SkipForward className="size-2.5" />
          </button>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-1 rounded bg-secondary/50 px-1.5 py-0.5">
          <button
            type="button"
            onClick={onToggleMute}
            className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Mute"
          >
            {audio.muted || audio.volume === 0 ? (
              <VolumeX className="size-3 text-status-crit" />
            ) : (
              <Volume2 className="size-3" style={{ color: "var(--widget-accent)" }} />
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
          <span className="tabular-nums-mono w-7 shrink-0 text-right text-[9px] font-medium text-foreground">
            {audio.muted ? "OFF" : `${audio.volume}%`}
          </span>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-3 content-start gap-1 overflow-y-auto overflow-x-hidden pr-0.5 overscroll-contain">
        {buttons.map((btn) => (
          <div key={btn.id} className="group relative min-w-0">
            <button
              type="button"
              onClick={() => onLaunch(btn)}
              className="flex h-full w-full items-center gap-1 rounded border border-border/70 bg-secondary/60 px-1 py-0.5 text-left text-[8px] font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-secondary"
            >
              {btn.kind === "url" ? (
                <ExternalLink className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
              ) : (
                <Terminal className="size-2.5 shrink-0" style={{ color: "var(--widget-accent)" }} />
              )}
              <span className="min-w-0 break-words leading-[1.05]" title={btn.label}>{btn.label}</span>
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
              className="flex items-center justify-center gap-0.5 rounded border border-dashed border-border px-1 py-0.5 text-[8px] text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
              title={t.addShortcut}
            >
              <Plus className="size-2.5 shrink-0" />
              <span className="whitespace-nowrap">{t.add}</span>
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