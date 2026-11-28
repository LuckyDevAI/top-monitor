import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Minus, Monitor, Settings, X } from "lucide-react";
import { toast } from "sonner";
import type {
  CalendarEventItem,
  ModuleId,
  StreamDeckButton,
  TelemetrySnapshot,
  WidgetSettings,
} from "@/lib/top-monitor-types";
import { createDefaultSettings, getXcBridge } from "@/lib/xc-bridge";
import { getStrings, MODULE_ORDER } from "@/lib/i18n";
import { parseIcsEvents } from "@/lib/formatters";
import { ClockTile, WeatherTile } from "@/components/widget/ClockWeatherTiles";
import { CpuTile, GpuTile, NetworkTile, RamTile } from "@/components/widget/ComputeTiles";
import {
  DiskIoTile,
  DisksTile,
  SmartTile,
  ThermalsTile,
} from "@/components/widget/StorageThermalTiles";
import { CalendarTile, StreamDeckTile } from "@/components/widget/CalendarDeckTiles";
import { CollapsedModulesDock } from "@/components/widget/ModuleControls";
import { SettingsModal } from "@/components/widget/SettingsModal";
import { FirstRunWizard } from "@/components/widget/FirstRunWizard";

const CALENDAR_CACHE_KEY = "top-monitor-calendar-cache-v1";
const HISTORY_LIMIT = 24;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TOP MONITOR — Mega-Widget Windows 10/11" },
      {
        name: "description",
        content:
          "Mega-Widget desktop compatto per Windows 10 e 11: monitoraggio live CPU, GPU, RAM, rete, temperature, SMART, I/O dischi, meteo, calendario e Stream Deck.",
      },
      { property: "og:title", content: "TOP MONITOR — Mega-Widget Windows 10/11" },
      {
        property: "og:description",
        content:
          "Monitoraggio hardware Windows 10/11 in tempo reale con moduli personalizzabili, sidecar .NET 8 e integrazione Electron.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TopMonitorPage,
});

function TopMonitorPage() {
  const [settings, setSettings] = useState<WidgetSettings>(() => createDefaultSettings());
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot | null>(null);
  const [isElectron, setIsElectron] = useState(false);
  const [cpuHist, setCpuHist] = useState<number[]>([]);
  const [dlHist, setDlHist] = useState<number[]>([]);
  const [ulHist, setUlHist] = useState<number[]>([]);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [calOffline, setCalOffline] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [collapsed, setCollapsed] = useState(false);
  const [inTray, setInTray] = useState(false);
  const [windowPos, setWindowPos] = useState({ x: 0, y: 0 });
  const [windowWidth, setWindowWidth] = useState(640);

  const widgetRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );
  const resizeState = useRef<{ startX: number; origW: number } | null>(null);

  useEffect(() => {
    const xc = getXcBridge();
    setIsElectron(xc.isElectron);
    let unsub: (() => void) | undefined;
    void xc.getSettings().then((loaded) => {
      setSettings(loaded);
      if (!loaded.wizardCompleted) setWizardOpen(true);
    });
    unsub = xc.onTelemetry((snap) => {
      setTelemetry(snap);
      setCpuHist((prev) => [...prev.slice(-(HISTORY_LIMIT - 1)), snap.cpu.loadPercent]);
      setDlHist((prev) => [...prev.slice(-(HISTORY_LIMIT - 1)), snap.network.downloadKbPerSec]);
      setUlHist((prev) => [...prev.slice(-(HISTORY_LIMIT - 1)), snap.network.uploadKbPerSec]);
    });
    return () => unsub?.();
  }, []);

  useEffect(() => {
    const el = widgetRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.height > 40) {
        void getXcBridge().resizeHeight(Math.ceil(rect.height) + 4);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [inTray]);

  useEffect(() => {
    let cancelled = false;
    const loadCalendar = async () => {
      if (settings.calendarMode === "none") {
        setEvents([]);
        setCalOffline(false);
        return;
      }
      if (settings.calendarMode === "file") {
        setEvents(settings.calendarIcsContent ? parseIcsEvents(settings.calendarIcsContent) : []);
        setCalOffline(false);
        return;
      }
      if (settings.calendarMode === "url" && settings.calendarUrl) {
        const res = await getXcBridge().fetchCalendarUrl(settings.calendarUrl);
        if (cancelled) return;
        if (res.ok && res.ics) {
          const parsed = parseIcsEvents(res.ics);
          setEvents(parsed);
          setCalOffline(false);
          try {
            window.localStorage.setItem(CALENDAR_CACHE_KEY, JSON.stringify(parsed));
          } catch {
            // ignore
          }
        } else {
          setCalOffline(true);
          try {
            const cached = window.localStorage.getItem(CALENDAR_CACHE_KEY);
            if (cached) setEvents(JSON.parse(cached) as CalendarEventItem[]);
          } catch {
            setEvents([]);
          }
        }
      }
    };
    void loadCalendar();
    return () => {
      cancelled = true;
    };
  }, [settings.calendarMode, settings.calendarUrl, settings.calendarIcsContent]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragState.current) {
        setWindowPos({
          x: dragState.current.origX + (e.clientX - dragState.current.startX),
          y: dragState.current.origY + (e.clientY - dragState.current.startY),
        });
      } else if (resizeState.current) {
        const nextW = Math.max(360, Math.min(920, resizeState.current.origW + (e.clientX - resizeState.current.startX)));
        setWindowWidth(nextW);
      }
    };
    const onUp = () => {
      dragState.current = null;
      resizeState.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const t = getStrings(settings.language);
  const activeModules = MODULE_ORDER.filter((id) => settings.enabledModules[id]);
  const closedModules = MODULE_ORDER.filter((id) => !settings.enabledModules[id]);

  const updateSettings = async (patch: Partial<WidgetSettings>) => {
    const updated = await getXcBridge().saveSettings(patch);
    setSettings(updated);
  };

  const toggleModule = (id: ModuleId, enabled: boolean) => {
    void updateSettings({
      enabledModules: { ...settings.enabledModules, [id]: enabled },
    });
  };

  const sensorStatus = telemetry?.sensorStatus ?? "offline";
  const sensorDotClass =
    sensorStatus === "elevated"
      ? "bg-status-ok"
      : sensorStatus === "basic"
        ? "bg-status-warn"
        : "bg-status-off";
  const sensorTooltip =
    sensorStatus === "elevated"
      ? t.sensorElevated
      : sensorStatus === "basic"
        ? t.sensorBasic
        : t.sensorOffline;

  const handleMinimize = () => {
    if (isElectron) {
      void getXcBridge().minimizeWindow();
    } else {
      setCollapsed((c) => !c);
    }
  };

  const handleCloseToTray = () => {
    if (isElectron) {
      void getXcBridge().closeToTray();
    } else {
      setInTray(true);
      toast(t.trayNotice);
    }
  };

  const handleOpenDrive = async (letter: string) => {
    const res = await getXcBridge().openDrive(letter);
    if (res.message) toast(res.message);
  };

  const handleLaunch = async (btn: StreamDeckButton) => {
    const res = await getXcBridge().launchTarget(btn.kind, btn.target);
    if (!isElectron && btn.kind === "app" && res.message) {
      toast(res.message);
    }
  };

  const accentStyle = {
    "--widget-accent": settings.accentColor,
    "--primary": settings.accentColor,
  } as React.CSSProperties;

  if (inTray && !isElectron) {
    return (
      <main
        className="flex min-h-screen items-end justify-end bg-background p-4"
        style={accentStyle}
      >
        <button
          type="button"
          onClick={() => setInTray(false)}
          className="flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-xs font-medium text-foreground shadow-lg transition-transform hover:scale-105"
          style={{ borderColor: settings.accentColor }}
        >
          <span className={`size-2 rounded-full ${sensorDotClass}`} />
          <Monitor className="size-3.5" style={{ color: settings.accentColor }} />
          <span>{t.restoreFromTray}</span>
        </button>
      </main>
    );
  }

  return (
    <main
      className={
        isElectron
          ? "min-h-screen w-full bg-transparent"
          : "flex min-h-screen w-full items-start justify-center overflow-x-hidden bg-background p-2 sm:p-6"
      }
      style={accentStyle}
    >
      <div
        ref={widgetRef}
        className="relative flex w-full flex-col overflow-hidden rounded-xl bg-background/95 shadow-2xl transition-[height]"
        style={{
          maxWidth: isElectron ? "100%" : `${windowWidth}px`,
          border: `1.5px solid ${settings.accentColor}`,
          boxShadow: `0 0 0 1px color-mix(in oklab, ${settings.accentColor} 20%, transparent), 0 18px 48px -12px rgba(0, 0, 0, 0.7)`,
          transform: isElectron ? undefined : `translate3d(${windowPos.x}px, ${windowPos.y}px, 0)`,
        }}
      >
        <header
          className="app-drag flex select-none items-center justify-between gap-2 border-b border-border/80 bg-card/90 px-3 py-2"
          onPointerDown={(e) => {
            if (isElectron || (e.target as HTMLElement).closest("button")) return;
            dragState.current = {
              startX: e.clientX,
              startY: e.clientY,
              origX: windowPos.x,
              origY: windowPos.y,
            };
          }}
        >
          <div className="flex items-center gap-2">
            <span
              className={`size-2.5 shrink-0 rounded-full ${sensorDotClass}`}
              title={sensorTooltip}
              aria-label={sensorTooltip}
            />
            <h1 className="font-display text-xs font-bold tracking-[0.14em] text-foreground">
              {t.appTitle}
            </h1>
            {!isElectron && (
              <span className="hidden rounded bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
                SIM
              </span>
            )}
          </div>

          <div className="app-no-drag flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              title={t.settings}
              aria-label={t.settings}
            >
              <Settings className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={handleMinimize}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              title={t.minimize}
              aria-label={t.minimize}
            >
              <Minus className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCloseToTray}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/20 hover:text-destructive"
              title={t.closeToTray}
              aria-label={t.closeToTray}
            >
              <X className="size-3.5" />
            </button>
          </div>
        </header>

        {!collapsed && (
          <>
            {activeModules.length > 0 && (
              <div className="grid grid-cols-1 gap-2 p-2.5 sm:grid-cols-2">
                {settings.enabledModules.clock && (
                  <ClockTile
                    lang={settings.language}
                    timeZones={settings.timeZones}
                    onUpdateTimeZones={(timeZones) => void updateSettings({ timeZones })}
                    onCollapse={() => toggleModule("clock", false)}
                  />
                )}

                {settings.enabledModules.weather && (
                  <WeatherTile
                    settings={settings}
                    onUpdateWeather={(patch) => void updateSettings(patch)}
                    onCollapse={() => toggleModule("weather", false)}
                  />
                )}

                {settings.enabledModules.cpu && telemetry && (
                  <CpuTile
                    lang={settings.language}
                    cpu={telemetry.cpu}
                    history={cpuHist}
                    onCollapse={() => toggleModule("cpu", false)}
                  />
                )}

                {settings.enabledModules.gpu && telemetry && (
                  <GpuTile
                    lang={settings.language}
                    gpu={telemetry.gpu}
                    onCollapse={() => toggleModule("gpu", false)}
                  />
                )}

                {settings.enabledModules.ram && telemetry && (
                  <RamTile
                    lang={settings.language}
                    ram={telemetry.ram}
                    onCollapse={() => toggleModule("ram", false)}
                  />
                )}

                {settings.enabledModules.network && telemetry && (
                  <NetworkTile
                    lang={settings.language}
                    network={telemetry.network}
                    dlHistory={dlHist}
                    ulHistory={ulHist}
                    onCollapse={() => toggleModule("network", false)}
                  />
                )}

                {settings.enabledModules.thermals && telemetry && (
                  <ThermalsTile
                    lang={settings.language}
                    sensorStatus={telemetry.sensorStatus}
                    thermals={telemetry.thermals}
                    onRequestElevation={async () => {
                      const res = await getXcBridge().requestSensorElevation();
                      if (res.ok) toast(t.sensorElevated);
                    }}
                    onCollapse={() => toggleModule("thermals", false)}
                  />
                )}

                {settings.enabledModules.smart && telemetry && (
                  <SmartTile
                    lang={settings.language}
                    enabled={settings.smartEnabled}
                    drives={telemetry.smart}
                    onToggle={(smartEnabled) => void updateSettings({ smartEnabled })}
                    onCollapse={() => toggleModule("smart", false)}
                  />
                )}

                {settings.enabledModules.diskIo && telemetry && (
                  <DiskIoTile
                    lang={settings.language}
                    enabled={settings.diskIoEnabled}
                    diskIo={telemetry.diskIo}
                    onToggle={(diskIoEnabled) => void updateSettings({ diskIoEnabled })}
                    onCollapse={() => toggleModule("diskIo", false)}
                  />
                )}

                {settings.enabledModules.disks && telemetry && (
                  <DisksTile
                    lang={settings.language}
                    disks={telemetry.disks}
                    includeRemovable={settings.includeRemovableDisks}
                    onToggleRemovable={(includeRemovableDisks) =>
                      void updateSettings({ includeRemovableDisks })
                    }
                    onRefresh={() => void getXcBridge().refreshDisks()}
                    onOpenDrive={(letter) => void handleOpenDrive(letter)}
                    onCollapse={() => toggleModule("disks", false)}
                  />
                )}

                {settings.enabledModules.calendar && (
                  <CalendarTile
                    settings={settings}
                    events={events}
                    offline={calOffline}
                    onOpenCalendarWizard={() => {
                      setWizardStep(2);
                      setWizardOpen(true);
                    }}
                    onCollapse={() => toggleModule("calendar", false)}
                  />
                )}

                {settings.enabledModules.streamDeck && telemetry && (
                  <StreamDeckTile
                    lang={settings.language}
                    audio={telemetry.audio}
                    buttons={settings.streamDeckButtons}
                    onVolumeChange={(v) => void getXcBridge().setVolume(v)}
                    onToggleMute={() => void getXcBridge().toggleMute()}
                    onMediaControl={(act) => void getXcBridge().mediaControl(act)}
                    onLaunch={(btn) => void handleLaunch(btn)}
                    onUpdateButtons={(streamDeckButtons) =>
                      void updateSettings({ streamDeckButtons })
                    }
                    onCollapse={() => toggleModule("streamDeck", false)}
                  />
                )}
              </div>
            )}
            <CollapsedModulesDock
              lang={settings.language}
              closedIds={closedModules}
              onExpand={(id) => toggleModule(id, true)}
            />
          </>
        )}

        <footer className="flex items-center justify-center border-t border-border/70 bg-card/80 px-3 py-1.5">
          <button
            type="button"
            onClick={() => void getXcBridge().openExternal("https://apprentice.technology")}
            className="font-mono text-[10px] font-medium tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
          >
            {t.footerText}
          </button>
        </footer>

        {!isElectron && (
          <div
            role="separator"
            aria-label="Resize widget width"
            onPointerDown={(e) => {
              resizeState.current = { startX: e.clientX, origW: windowWidth };
            }}
            className="hidden cursor-ew-resize sm:block sm:absolute sm:bottom-0 sm:right-0 sm:top-9 sm:w-1.5"
          />
        )}
      </div>

      <SettingsModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        isElectron={isElectron}
        onUpdate={(patch) => void updateSettings(patch)}
        onToggleModule={toggleModule}
        onToggleTaskScheduler={async (enabled) => {
          await getXcBridge().setTaskScheduler(enabled);
          await updateSettings({ sensorsWithoutUac: enabled });
        }}
        onReopenWizard={() => {
          setWizardStep(1);
          setWizardOpen(true);
        }}
      />

      <FirstRunWizard
        open={wizardOpen}
        initialStep={wizardStep}
        settings={settings}
        onFinish={(patch) => {
          void updateSettings(patch);
          setWizardOpen(false);
        }}
        onDismiss={() => {
          void updateSettings({ wizardCompleted: true });
          setWizardOpen(false);
        }}
      />
    </main>
  );
}
