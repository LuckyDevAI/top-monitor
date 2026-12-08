import { SensorStatusTile } from "@/components/widget/SensorStatusTile";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Download, Layers, RefreshCw, LifeBuoy, Mail, MessageCircle, Minus, Monitor, MoreHorizontal, RotateCcw, Settings, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { SortableModule } from "@/components/widget/SortableModule";
import { LayoutControls } from "@/components/widget/LayoutControls";
import { FixedLayoutControls } from "@/components/widget/FixedLayoutControls";
import { moveModule, normalizeLayoutHistory, recordLayout, resetLayout } from "@/lib/module-layout";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type {
  CalendarAgendaDays,
  CalendarEventItem,
  FixedLayoutPreset,
  LayoutOrientation,
  ModuleId,
  StreamDeckButton,
  TelemetrySnapshot,
  WidgetSettings,
} from "@/lib/top-monitor-types";
import { createDefaultSettings, getXcBridge } from "@/lib/xc-bridge";
import { getStrings, MODULE_ORDER } from "@/lib/i18n";
import {
  applyWindowResize,
  clampWindowWidthToViewport,
  getHorizontalLayout,
  getHorizontalPresetWidth,
  getModuleColSpan,
  getTileSize,
  getVerticalColumns,
  getVerticalLayout,
  getWindowWidthForColumns,
  WIDGET_CHROME_WIDTH,
  WIDGET_DEFAULT_WIDTH,
  WIDGET_MAX_WIDTH,
  WIDGET_MIN_HEIGHT,
  WIDGET_MIN_WIDTH,
  type HorizontalRowCount,
  type ResizeEdge,
  type VerticalColumnCount,
  type WindowRect,
} from "@/lib/window-geometry";
import { parseIcsEvents } from "@/lib/formatters";
import { checkDesktopUpdate, WINDOWS_DOWNLOAD_URL } from "@/lib/desktop-release";
import { DESKTOP_APP_VERSION } from "@/lib/desktop-app-version";
import { ClockTile, WeatherTile } from "@/components/widget/ClockWeatherTiles";
import { VirtualDesktopsTile } from "@/components/widget/VirtualDesktopsTile";
import { AnalogClockTile } from "@/components/widget/AnalogClockTile";
import { CpuTile, GpuTile, RamTile } from "@/components/widget/ComputeTiles";
import { NetworkTile } from "@/components/widget/NetworkTile";
import {
  DiskIoTile,
  DisksTile,
  ThermalsTile,
} from "@/components/widget/StorageThermalTiles";
import { CalendarTile, StreamDeckTile } from "@/components/widget/CalendarDeckTiles";
import { CollapsedModulesDock } from "@/components/widget/ModuleControls";
import { SettingsModal } from "@/components/widget/SettingsModal";
import { FirstRunWizard } from "@/components/widget/FirstRunWizard";

const CALENDAR_CACHE_KEY = "top-monitor-calendar-cache-v1";
const WINDOW_RECT_KEY = "top-monitor-window-rect-v2";
const HISTORY_LIMIT = 24;

const RESIZE_HANDLES: Array<{ edge: ResizeEdge; className: string; label: string }> = [
  { edge: "n", className: "left-2.5 right-2.5 top-0 h-1.5 cursor-ns-resize", label: "Ridimensiona bordo superiore" },
  { edge: "s", className: "bottom-0 left-2.5 right-2.5 h-1.5 cursor-ns-resize", label: "Ridimensiona bordo inferiore" },
  { edge: "w", className: "bottom-2.5 left-0 top-2.5 w-1.5 cursor-ew-resize", label: "Ridimensiona bordo sinistro" },
  { edge: "e", className: "bottom-2.5 right-0 top-2.5 w-1.5 cursor-ew-resize", label: "Ridimensiona bordo destro" },
  { edge: "nw", className: "left-0 top-0 size-2.5 cursor-nwse-resize", label: "Ridimensiona angolo in alto a sinistra" },
  { edge: "ne", className: "right-0 top-0 size-2.5 cursor-nesw-resize", label: "Ridimensiona angolo in alto a destra" },
  { edge: "sw", className: "bottom-0 left-0 size-2.5 cursor-nesw-resize", label: "Ridimensiona angolo in basso a sinistra" },
  { edge: "se", className: "bottom-0 right-0 size-3 cursor-nwse-resize", label: "Ridimensiona angolo in basso a destra" },
];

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
  const navigate = useNavigate();
  const [settings, setSettings] = useState<WidgetSettings>(() => createDefaultSettings());
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot | null>(null);
  const [isElectron, setIsElectron] = useState(false);
  const [dlHist, setDlHist] = useState<number[]>([]);
  const [ulHist, setUlHist] = useState<number[]>([]);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [calOffline, setCalOffline] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [collapsed, setCollapsed] = useState(false);
  const [inTray, setInTray] = useState(false);
  const [windowPos, setWindowPos] = useState<{ x: number; y: number } | null>(null);
  const [windowWidth, setWindowWidth] = useState(WIDGET_DEFAULT_WIDTH);
  const [windowHeight, setWindowHeight] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState(WIDGET_DEFAULT_WIDTH - WIDGET_CHROME_WIDTH);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const widgetRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );
  const resizeState = useRef<{ edge: ResizeEdge; startX: number; startY: number; orig: WindowRect } | null>(
    null,
  );

  useEffect(() => {
    const xc = getXcBridge();
    setIsElectron(xc.isElectron);
    let unsub: (() => void) | undefined;
    void xc.getSettings().then((loaded) => {
      setSettings({ ...loaded, enabledModules: { ...createDefaultSettings().enabledModules, ...loaded.enabledModules } });
      if (!loaded.wizardCompleted) setWizardOpen(true);
    });
    unsub = xc.onTelemetry((snap) => {
      setTelemetry(snap);
      setDlHist((prev) => [...prev.slice(-(HISTORY_LIMIT - 1)), snap.network.downloadKbPerSec]);
      setUlHist((prev) => [...prev.slice(-(HISTORY_LIMIT - 1)), snap.network.uploadKbPerSec]);
    });
    return () => unsub?.();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const intended = window.sessionStorage.getItem("top-monitor-post-auth");
    if (!intended || !intended.startsWith("/support")) return;
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        window.sessionStorage.removeItem("top-monitor-post-auth");
        void navigate({ to: "/support" });
      }
    });
  }, [navigate]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateViewport = () => {
      setWindowPos((prev) => {
        if (prev) {
          return {
            x: Math.max(8, Math.min(prev.x, Math.max(8, window.innerWidth - 160))),
            y: Math.max(8, Math.min(prev.y, Math.max(8, window.innerHeight - 100))),
          };
        }
        let savedW = WIDGET_DEFAULT_WIDTH;
        let savedH: number | null = null;
        try {
          const raw = window.localStorage.getItem(WINDOW_RECT_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as { width?: number; height?: number | null };
            if (typeof parsed.width === "number" && parsed.width >= WIDGET_MIN_WIDTH) {
              savedW = Math.min(parsed.width, window.innerWidth - 24);
            }
            if (typeof parsed.height === "number" && parsed.height >= WIDGET_MIN_HEIGHT) {
              savedH = Math.min(parsed.height, window.innerHeight - 24);
            }
          }
        } catch {
          // ignore
        }
        const width = clampWindowWidthToViewport(savedW, window.innerWidth);
        setWindowWidth(width);
        if (savedH !== null) setWindowHeight(savedH);
        return {
          x: Math.max(12, Math.round((window.innerWidth - width) / 2)),
          y: 20,
        };
      });
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 0) setContainerWidth(width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [inTray, collapsed]);

  useEffect(() => {
    let cancelled = false;
    const loadCalendar = async () => {
      if (settings.calendarMode === "none") {
        setEvents([]);
        setCalOffline(false);
        return;
      }
      if (settings.calendarMode === "file") {
        setEvents(settings.calendarIcsContent ? parseIcsEvents(settings.calendarIcsContent, new Date(), 100) : []);
        setCalOffline(false);
        return;
      }
      if (settings.calendarMode === "url" && settings.calendarUrl) {
        const res = await getXcBridge().fetchCalendarUrl(settings.calendarUrl);
        if (cancelled) return;
        if (res.ok && res.ics) {
          const parsed = parseIcsEvents(res.ics, new Date(), 100);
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
        const maxX = Math.max(8, window.innerWidth - 120);
        const maxY = Math.max(8, window.innerHeight - 60);
        setWindowPos({
          x: Math.max(4, Math.min(maxX, dragState.current.origX + (e.clientX - dragState.current.startX))),
          y: Math.max(4, Math.min(maxY, dragState.current.origY + (e.clientY - dragState.current.startY))),
        });
      } else if (resizeState.current) {
        const { edge, startX, startY, orig } = resizeState.current;
        const next = applyWindowResize(orig, edge, e.clientX - startX, e.clientY - startY, {
          minWidth: WIDGET_MIN_WIDTH,
          maxWidth: Math.min(WIDGET_MAX_WIDTH, window.innerWidth - 16),
          minHeight: WIDGET_MIN_HEIGHT,
          maxHeight: Math.max(WIDGET_MIN_HEIGHT, window.innerHeight - 16),
          minX: 8,
          minY: 8,
        });
        setWindowPos({ x: next.x, y: next.y });
        setWindowWidth(next.width);
        // Only the top/bottom edges pin an explicit height: corner and side drags
        // leave the window height to the modules so nothing gets clipped.
        if (edge === "n" || edge === "s") {
          setWindowHeight(next.height);
        }
      }
    };
    const onUp = () => {
      if (resizeState.current) {
        const el = widgetRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          try {
            window.localStorage.setItem(
              WINDOW_RECT_KEY,
              JSON.stringify({ width: Math.round(rect.width), height: windowHeight }),
            );
          } catch {
            // ignore
          }
        }
      }
      dragState.current = null;
      resizeState.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [windowHeight]);

  const t = getStrings(settings.language);
  const layoutOrientation: LayoutOrientation = settings.layoutOrientation ?? "vertical";
  const isHorizontal = layoutOrientation === "horizontal";
  const layoutHistory = normalizeLayoutHistory(settings.layoutHistory);
  const moduleOrder = layoutHistory.entries[layoutHistory.index]?.order ?? MODULE_ORDER;
  const activeModules = moduleOrder.filter((id) => settings.enabledModules[id]);
  const closedModules = moduleOrder.filter((id) => !settings.enabledModules[id]);
  const verticalColumnLimit: VerticalColumnCount = settings.verticalColumns === 2 ? 2 : 3;
  const horizontalRowLimit: HorizontalRowCount = settings.horizontalRows === 3 ? 3 : 2;
  const verticalColumns = getVerticalColumns(containerWidth, verticalColumnLimit);
  const verticalTileSize = getTileSize(containerWidth, verticalColumns);
  const verticalLayout = getVerticalLayout(activeModules, verticalColumns);
  const horizontalLayout = getHorizontalLayout(activeModules, horizontalRowLimit);
  const horizontalTileSize = getTileSize(containerWidth, horizontalLayout.columns);

  const updateSettings = async (patch: Partial<WidgetSettings>) => {
    const updated = await getXcBridge().saveSettings(patch);
    setSettings(updated);
  };

  const toggleModule = (id: ModuleId, enabled: boolean) => {
    void updateSettings({
      enabledModules: { ...settings.enabledModules, [id]: enabled },
    });
  };

  const handleModuleMove = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = moduleOrder.find((id) => id === active.id);
    const to = moduleOrder.find((id) => id === over.id);
    if (!from || !to) return;
    void updateSettings({ layoutHistory: recordLayout(layoutHistory, moveModule(moduleOrder, from, to)) });
  };

  const selectLayout = (index: number) => {
    if (!layoutHistory.entries[index]) return;
    void updateSettings({ layoutHistory: { ...layoutHistory, index } });
  };

  const applyWindowSize = (targetWidth: number) => {
    if (isElectron || typeof window === "undefined") return;
    setWindowWidth(clampWindowWidthToViewport(targetWidth, window.innerWidth));
    setWindowHeight(null);
    setWindowPos((prev) => ({
      x: Math.max(12, Math.min(prev?.x ?? 12, Math.max(12, Math.round((window.innerWidth - targetWidth) / 2)))),
      y: prev?.y ?? 20,
    }));
    try {
      window.localStorage.setItem(WINDOW_RECT_KEY, JSON.stringify({ width: targetWidth, height: null }));
    } catch {
      // ignore
    }
  };

  const selectOrientation = (next: LayoutOrientation) => {
    void updateSettings({ layoutOrientation: next });
    applyWindowSize(
      next === "horizontal"
        ? Math.min(WIDGET_MAX_WIDTH, Math.max(windowWidth, Math.min(1100, window.innerWidth - 32)))
        : WIDGET_DEFAULT_WIDTH,
    );
  };

  /** The four fixed layouts: orientation plus two or three columns / rows. */
  const applyFixedLayout = (preset: FixedLayoutPreset) => {
    setMenuOpen(false);
    if (preset === "vertical-2" || preset === "vertical-3") {
      const columns: VerticalColumnCount = preset === "vertical-2" ? 2 : 3;
      void updateSettings({ layoutOrientation: "vertical", verticalColumns: columns });
      applyWindowSize(getWindowWidthForColumns(columns));
      return;
    }
    const rows: HorizontalRowCount = preset === "horizontal-2" ? 2 : 3;
    void updateSettings({ layoutOrientation: "horizontal", horizontalRows: rows });
    applyWindowSize(getHorizontalPresetWidth(activeModules, rows));
  };

  const resetToDefault = () => {
    void updateSettings({
      layoutOrientation: "vertical",
      verticalColumns: 3,
      horizontalRows: 2,
      enabledModules: { ...createDefaultSettings().enabledModules },
      layoutHistory: resetLayout(layoutHistory),
    });
    applyWindowSize(WIDGET_DEFAULT_WIDTH);
    toast(t.layoutDefaultDone);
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

  const startResize = (edge: ResizeEdge, e: React.PointerEvent) => {
    if (isElectron) return;
    e.preventDefault();
    e.stopPropagation();
    const el = widgetRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const orig: WindowRect = {
      x: windowPos?.x ?? Math.round(r.left),
      y: windowPos?.y ?? Math.round(r.top),
      width: Math.round(r.width),
      height: Math.round(r.height),
    };
    resizeState.current = { edge, startX: e.clientX, startY: e.clientY, orig };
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

  const isFloatingDesktop = !isElectron && windowPos !== null;

  return (
    <main
      className={
        isElectron
          ? "h-screen w-screen overflow-hidden bg-transparent"
          : "relative min-h-screen w-full overflow-x-hidden bg-background"
      }
      style={accentStyle}
    >
      <div
        ref={widgetRef}
        data-widget-root="true"
        className={`flex flex-col overflow-hidden rounded-xl bg-background/95 shadow-2xl ${
          isElectron ? "h-full w-full" : isFloatingDesktop ? "absolute" : "relative w-full"
        }`}
        style={{
          width: isElectron ? "100%" : isFloatingDesktop ? `${windowWidth}px` : "100%",
          height: isElectron
            ? "100%"
            : !collapsed && windowHeight !== null
              ? `${windowHeight}px`
              : undefined,
          left: isFloatingDesktop ? `${windowPos.x}px` : undefined,
          top: isFloatingDesktop ? `${windowPos.y}px` : undefined,
          border: `1.5px solid ${settings.accentColor}`,
          boxShadow: `0 0 0 1px color-mix(in oklab, ${settings.accentColor} 20%, transparent), 0 18px 48px -12px rgba(0, 0, 0, 0.7)`,
        }}
      >
        {isElectron && <div className="app-no-drag h-1 w-full shrink-0" />}

        <header
          className="app-drag grid shrink-0 select-none grid-cols-[1fr_auto_1fr] items-center gap-1 border-b border-border/80 bg-card/90 px-2.5 py-1.5"
          onPointerDown={(e) => {
            if (isElectron || (e.target as HTMLElement).closest("button")) return;
            const r = widgetRef.current?.getBoundingClientRect();
            dragState.current = {
              startX: e.clientX,
              startY: e.clientY,
              origX: windowPos?.x ?? Math.round(r?.left ?? 12),
              origY: windowPos?.y ?? Math.round(r?.top ?? 20),
            };
          }}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={`size-2 shrink-0 rounded-full ${sensorDotClass}`}
              title={sensorTooltip}
              aria-label={sensorTooltip}
            />
            <h1 className="font-display truncate text-[11px] font-bold tracking-[0.14em] text-foreground">
              {t.appTitle}
            </h1>
            {!isElectron && (
              <span className="hidden rounded bg-secondary px-1 py-0 text-[9px] text-muted-foreground sm:inline">
                SIM
              </span>
            )}
          </div>

          <div className="app-no-drag flex justify-center">
            <Popover open={menuOpen} onOpenChange={setMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex h-7 items-center justify-center rounded-md px-3 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  title={t.quickMenu}
                  aria-label={t.quickMenu}
                >
                  <MoreHorizontal className="size-7" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="center" className="w-64 space-y-3 p-3">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setSettingsOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-md border border-border/70 bg-secondary/50 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <Settings className="size-3.5 shrink-0" />
                  <span>{t.settings}</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    setMenuOpen(false);
                    const id = toast.loading(t.updateChecking);
                    try {
                      const { latest, available } = await checkDesktopUpdate(DESKTOP_APP_VERSION);
                      if (available) {
                        toast.success(`${t.updateAvailable} ${latest}`, {
                          id,
                          action: { label: t.updateDownload, onClick: () => void getXcBridge().openExternal(WINDOWS_DOWNLOAD_URL) },
                        });
                      } else {
                        toast.success(`${t.updateLatest} (${DESKTOP_APP_VERSION})`, { id });
                      }
                    } catch {
                      toast.error(t.updateFailed, { id });
                    }
                  }}
                  className="flex w-full items-center gap-2 rounded-md border border-border/70 bg-secondary/50 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <RefreshCw className="size-3.5 shrink-0" />
                  <span>
                    {t.updateCheck}{" "}
                    <span className="font-normal text-muted-foreground">
                      ({DESKTOP_APP_VERSION})
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showOnAllDesktops === true}
                  onClick={() => {
                    const next = settings.showOnAllDesktops !== true;
                    void updateSettings({ showOnAllDesktops: next });
                    const bridge = getXcBridge();
                    if (isElectron && bridge.setAllDesktops) void bridge.setAllDesktops(next);
                  }}
                  className={`flex w-full items-start gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-secondary ${settings.showOnAllDesktops === true ? "border-primary/80 bg-primary/15" : "border-border/70 bg-secondary/50"}`}
                >
                  <Layers className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <span className="min-w-0 space-y-0.5">
                    <span className="block text-[11px] leading-snug">{t.allDesktopsLine1}</span>
                    <span className="block text-[11px] leading-snug">{t.allDesktopsLine2}{settings.showOnAllDesktops === true ? " ✓" : ""}</span>
                    <span className="block text-[10px] font-normal leading-snug text-muted-foreground">{t.allDesktopsShortcut}</span>
                  </span>
                </button>

                <Link
                  to="/support"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-md border border-border/70 bg-secondary/50 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <BookOpen className="size-3.5 shrink-0 text-primary" />
                  <span>{settings.language === "it" ? "Guida iniziale" : "Initial guide"}</span>
                </Link>

                <Link
                  to="/support"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-md border border-border/70 bg-secondary/50 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <MessageCircle className="size-3.5 shrink-0 text-primary" />
                  <span>{t.helpChat}</span>
                </Link>

                <Link
                  to="/support"
                  hash="contact"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-md border border-border/70 bg-secondary/50 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <Mail className="size-3.5 shrink-0 text-primary" />
                  <span>{t.contactForm}</span>
                </Link>

                <Link
                  to="/download"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-md border border-border/70 bg-secondary/50 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <Download className="size-3.5 shrink-0 text-primary" />
                  <span>{settings.language === "it" ? "Scarica desktop" : "Download desktop"}</span>
                </Link>

                <div className="space-y-1.5 border-t border-border/70 pt-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t.layoutOrientationTitle}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      aria-pressed={layoutOrientation === "vertical"}
                      onClick={() => selectOrientation("vertical")}
                      className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-md border px-1 py-2 text-[10px] font-medium transition-colors ${
                        layoutOrientation === "vertical"
                          ? "border-primary/80 bg-primary/15 text-foreground"
                          : "border-border/70 bg-secondary/40 text-muted-foreground hover:bg-secondary hover:text-foreground"
                      }`}
                    >
                      <span aria-hidden="true" className="inline-block h-5 w-3 shrink-0 rounded-[2px] border-[1.5px] border-current" />
                      <span className="w-full truncate text-center">{t.layoutVertical}</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetToDefault}
                      title={t.layoutDefaultHint}
                      aria-label={t.layoutDefaultHint}
                      className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-md border border-border/70 bg-secondary/40 px-1 py-2 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    >
                      <RotateCcw aria-hidden="true" className="size-3.5 shrink-0" />
                      <span className="w-full truncate text-center">{t.layoutDefault}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={layoutOrientation === "horizontal"}
                      onClick={() => selectOrientation("horizontal")}
                      className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-md border px-1 py-2 text-[10px] font-medium transition-colors ${
                        layoutOrientation === "horizontal"
                          ? "border-primary/80 bg-primary/15 text-foreground"
                          : "border-border/70 bg-secondary/40 text-muted-foreground hover:bg-secondary hover:text-foreground"
                      }`}
                    >
                      <span aria-hidden="true" className="inline-block h-3 w-5 shrink-0 rounded-[2px] border-[1.5px] border-current" />
                      <span className="w-full truncate text-center">{t.layoutHorizontal}</span>
                    </button>
                  </div>
                </div>

                <div className="border-t border-border/70 pt-2.5">
                  <FixedLayoutControls
                    lang={settings.language}
                    orientation={layoutOrientation}
                    verticalColumns={verticalColumnLimit}
                    horizontalRows={horizontalRowLimit}
                    onSelect={applyFixedLayout}
                  />
                </div>

                <div className="border-t border-border/70 pt-2.5">
                  <LayoutControls history={layoutHistory} lang={settings.language} onSelect={selectLayout} />
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <div className="app-no-drag flex shrink-0 items-center justify-end gap-0.5">
            <button
              type="button"
              onClick={handleMinimize}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              title={t.minimize}
              aria-label={t.minimize}
            >
              <Minus className="size-3" />
            </button>
            <button
              type="button"
              onClick={handleCloseToTray}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/20 hover:text-destructive"
              title={t.closeToTray}
              aria-label={t.closeToTray}
            >
              <X className="size-3" />
            </button>
          </div>
        </header>

        {!collapsed && (
          <>
            {activeModules.length > 0 && (
              <div
                ref={bodyRef}
                data-layout-orientation={layoutOrientation}
                className={`min-h-0 flex-1 p-1.5 ${
                  isHorizontal ? "overflow-auto" : "overflow-y-auto"
                }`}
              >
                <DndContext id="top-monitor-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleModuleMove}>
                <SortableContext
                  items={activeModules}
                  strategy={rectSortingStrategy}
                >
                <div
                  className={
                    isHorizontal
                      ? "grid"
                      : "grid gap-1.5"
                  }
                  style={
                    isHorizontal
                      ? {
                          gridTemplateRows: `repeat(${horizontalLayout.rows}, ${horizontalTileSize}px)`,
                          gridTemplateColumns: `repeat(${horizontalLayout.columns}, ${horizontalTileSize}px)`,
                          gap: "6px",
                          alignContent: "start",
                        }
                      : {
                          gridTemplateColumns: `repeat(${verticalColumns}, ${verticalTileSize}px)`,
                          gridAutoRows: `${verticalTileSize}px`,
                          alignContent: "start",
                        }
                  }
                >
                  {activeModules.map((id) => {
                    const span = isHorizontal ? getModuleColSpan(id, 4) : getModuleColSpan(id, verticalColumns);
                    const placement = isHorizontal
                      ? horizontalLayout.placements.get(id)
                      : verticalLayout.placements.get(id);
                    let content: React.ReactNode = null;
                    if (id === "clock") {
                      content = (
                        <ClockTile
                          lang={settings.language}
                          timeZones={settings.timeZones}
                          recentCities={settings.recentTimeZoneCities ?? []}
                          onSelectCity={(timeZones, recentTimeZoneCities) => void updateSettings({ timeZones, recentTimeZoneCities })}
                          onUpdateTimeZones={(timeZones) => void updateSettings({ timeZones })}
                          onCollapse={() => toggleModule("clock", false)}
                        />
                      );
                    } else if (id === "analogClock") {
                      content = (
                        <AnalogClockTile
                          lang={settings.language}
                          onCollapse={() => toggleModule("analogClock", false)}
                        />
                      );
                    } else if (id === "weather") {
                      content = (
                        <WeatherTile
                          settings={settings}
                          onUpdateWeather={(patch) => void updateSettings(patch)}
                          onCollapse={() => toggleModule("weather", false)}
                        />
                      );
                    } else if (id === "cpu" && telemetry) {
                      content = (
                        <CpuTile lang={settings.language} cpu={telemetry.cpu} isElectron={isElectron} onCollapse={() => toggleModule("cpu", false)} />
                      );
                    } else if (id === "gpu" && telemetry) {
                      content = (
                        <GpuTile lang={settings.language} gpu={telemetry.gpu} isElectron={isElectron} onCollapse={() => toggleModule("gpu", false)} />
                      );
                    } else if (id === "ram" && telemetry) {
                      content = (
                        <RamTile lang={settings.language} ram={telemetry.ram} isElectron={isElectron} onCollapse={() => toggleModule("ram", false)} />
                      );
                    } else if (id === "network" && telemetry) {
                      content = (
                        <NetworkTile
                          lang={settings.language}
                          network={telemetry.network}
                          isElectron={isElectron}
                          dlHistory={dlHist}
                          ulHistory={ulHist}
                          onCollapse={() => toggleModule("network", false)}
                        />
                      );
                    } else if (id === "thermals" && telemetry) {
                      content = (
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
                      );
                    } else if (id === "diskIo" && telemetry) {
                      content = (
                        <DiskIoTile
                          lang={settings.language}
                          enabled={settings.diskIoEnabled}
                          diskIo={telemetry.diskIo}
                          onToggle={(diskIoEnabled) => void updateSettings({ diskIoEnabled })}
                          onCollapse={() => toggleModule("diskIo", false)}
                        />
                      );
                    } else if (id === "calendar") {
                      content = (
                        <CalendarTile
                          settings={settings}
                          events={events}
                          offline={calOffline}
                          onOpenCalendarLink={(url) => void getXcBridge().openExternal(url)}
                          onOpenCalendarWizard={() => {
                            setWizardStep(2);
                            setWizardOpen(true);
                          }}
                          onAgendaDaysChange={(calendarAgendaDays: CalendarAgendaDays) =>
                            void updateSettings({ calendarAgendaDays })
                          }
                          onCollapse={() => toggleModule("calendar", false)}
                        />
                      );
                    } else if (id === "disks" && telemetry) {
                      content = (
                        <DisksTile
                          lang={settings.language}
                          disks={telemetry.disks}
                          smartDrives={telemetry.smart}
                          smartEnabled={settings.smartEnabled}
                          includeRemovable={settings.includeRemovableDisks}
                          onToggleRemovable={(includeRemovableDisks) =>
                            void updateSettings({ includeRemovableDisks })
                          }
                          onToggleSmart={(smartEnabled) => void updateSettings({ smartEnabled })}
                          onRefresh={() => void getXcBridge().refreshDisks()}
                          onOpenDrive={(letter) => void handleOpenDrive(letter)}
                          onCollapse={() => toggleModule("disks", false)}
                        />
                      );
                    } else if (id === "sensorStatus" && telemetry) {
                      content = <SensorStatusTile lang={settings.language} telemetry={telemetry} onCollapse={() => toggleModule("sensorStatus", false)} />;
                    } else if (id === "virtualDesktops") {
                      content = <VirtualDesktopsTile lang={settings.language} isElectron={isElectron} onCollapse={() => toggleModule("virtualDesktops", false)} />;
                    } else if (id === "streamDeck" && telemetry) {
                      content = (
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
                      );
                    }
                    if (!content) return null;
                    return (
                      <SortableModule
                        key={id}
                        id={id}
                        span={span}
                        orientation={layoutOrientation}
                        tileSize={isHorizontal ? horizontalTileSize : verticalTileSize}
                        gridRow={placement?.row}
                        gridCol={placement?.col}
                        label={`${settings.language === "it" ? "Sposta" : "Move"} ${t.modules[id]}`}
                      >
                        {content}
                      </SortableModule>
                    );
                  })}
                </div>
                </SortableContext>
                </DndContext>
              </div>
            )}
            <CollapsedModulesDock
              lang={settings.language}
              closedIds={closedModules}
              onExpand={(id) => toggleModule(id, true)}
            />
          </>
        )}

        <footer className="apprentice-footer flex shrink-0 items-center gap-2 border-t border-border/70 bg-card/80 px-2 py-1">
          <span aria-hidden="true" className="apprentice-footer-rule" />
          <Button
            variant="ghost"
            type="button"
            onClick={() => void getXcBridge().openExternal("https://apprentice.technology")}
            className="h-auto min-w-0 max-w-full whitespace-normal px-0 py-0.5 font-mono text-[9px] font-medium apprentice-footer-link transition-colors"
          >
            <span className="flex flex-wrap items-center justify-center gap-x-1.5">
              <span>{t.footerLeft}</span>
              <span aria-hidden="true" className="apprentice-footer-dot">
                •
              </span>
              <span>{t.footerRight}</span>
            </span>
          </Button>
          <span aria-hidden="true" className="apprentice-footer-rule" />
        </footer>

        {isFloatingDesktop &&
          RESIZE_HANDLES.map((h) => (
            <div
              key={h.edge}
              role="separator"
              aria-label={h.label}
              data-resize-edge={h.edge}
              onPointerDown={(e) => startResize(h.edge, e)}
              onDoubleClick={
                h.edge === "s" || h.edge === "n" ? () => setWindowHeight(null) : undefined
              }
              className={`absolute z-20 touch-none transition-colors hover:bg-[var(--widget-accent)]/35 ${h.className}`}
            >
              {h.edge === "se" && (
                <span className="pointer-events-none absolute bottom-0.5 right-0.5 block size-1.5 rounded-br-sm border-b border-r border-muted-foreground/70" />
              )}
            </div>
          ))}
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

      {!isElectron && (
        <Link
          to="/support"
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-border bg-card/95 px-3.5 py-2 text-xs font-medium text-foreground shadow-lg transition-colors hover:border-primary/70 hover:bg-secondary"
          aria-label={t.supportMenuLabel}
        >
          <LifeBuoy className="size-4 text-primary" />
          <span>{t.helpButton}</span>
        </Link>
      )}
    </main>
  );
}
