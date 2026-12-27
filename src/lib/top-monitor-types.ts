export type ModuleId =
  | "clock"
  | "analogClock"
  | "weather"
  | "cpu"
  | "gpu"
  | "ram"
  | "network"
  | "thermals"
  | "disks"
  | "diskIo"
  | "monthCalendar"
  | "calendar"
  | "streamDeck"
  | "virtualDesktops"
  | "sensorStatus"
  | "privacy";

export type Language = "it" | "en";
export type SensorStatus = "elevated" | "basic" | "offline";
export type CalendarMode = "none" | "file" | "url";
export type CalendarAgendaDays = 1 | 3 | 7;
export type LayoutOrientation = "vertical" | "horizontal";
export type FixedLayoutPreset =
  | "vertical-1"
  | "vertical-2"
  | "vertical-3"
  | "horizontal-1"
  | "horizontal-2"
  | "horizontal-3";

export interface TimeZoneEntry {
  id: string;
  label: string;
  timeZone: string;
}

export interface StreamDeckButton {
  id: string;
  label: string;
  kind: "url" | "app";
  target: string;
  color?: string;
}

export interface SimulatedHardwareProfile {
  cpuName: string;
  cpuCores: number;
  cpuThreads: number;
  gpuName: string;
  gpuVramTotalGb: number;
  ramTotalGb: number;
  networkInterfaceName: string;
}

export interface WidgetSettings {
  omniLocale?: import("./omni-header").Lang;
  omniTheme?: import("./omni-header").OmniTheme;
  expandedModules?: ModuleId[];
  layoutHistory?: import("./module-layout").ModuleLayoutHistory;
  layoutOrientation?: LayoutOrientation;
  /** Fixed vertical layout: one, two or three columns (two by default). */
  verticalColumns?: 1 | 2 | 3;
  /** Fixed horizontal layout: one, two or three rows (two by default). */
  horizontalRows?: 1 | 2 | 3;
  simulatedHardware?: SimulatedHardwareProfile;
  hardwareAutoDetected?: boolean;
  runShortcutMigrated?: boolean;
  language: Language;
  accentColor: string;
  enabledModules: Record<ModuleId, boolean>;
  advancedSensors: boolean;
  sensorsWithoutUac: boolean;
  smartEnabled: boolean;
  includeRemovableDisks: boolean;
  diskIoEnabled: boolean;
  autoStartWindows: boolean;
  minimizeToTray: boolean;
  weatherMode: "auto" | "city";
  weatherCity: string;
  timeZones: TimeZoneEntry[];
  recentTimeZoneCities?: TimeZoneEntry[];
  calendarMode: CalendarMode;
  calendarUrl: string;
  calendarFileName: string;
  calendarIcsContent: string;
  calendarLinkUrl: string;
  calendarAgendaDays: CalendarAgendaDays;
  showOnAllDesktops: boolean;
  streamDeckButtons: StreamDeckButton[];
  wizardCompleted: boolean;
}

export interface DiskInfo {
  letter: string;
  label: string;
  usedGb: number;
  totalGb: number;
  freeGb: number;
  usedPercent: number;
  removable: boolean;
  smartDriveId?: string;
}

export interface SmartDriveTemp {
  id: string;
  name: string;
  bus: "NVMe" | "SATA" | "SSD" | "HDD";
  tempC: number | null;
  health: "OK" | "WARN";
}

export interface DiskIoEntry {
  device: string;
  readMbPerSec: number;
  writeMbPerSec: number;
}

export interface TelemetrySnapshot {
  timestamp: number;
  sensorStatus: SensorStatus;
  cpu: {
    name: string;
    loadPercent: number;
    clockGhz: number | null;
    cores: number;
    threads: number;
  };
  gpu: {
    name: string;
    loadPercent: number;
    clockGhz?: number | null;
    vramUsedGb: number;
    vramTotalGb: number;
    tempC: number | null;
  };
  ram: {
    usedGb: number;
    totalGb: number;
    usedPercent: number;
  };
  network: {
    interfaceName: string;
    localIp: string;
    downloadKbPerSec: number;
    uploadKbPerSec: number;
  };
  thermals: {
    cpuTempC: number | null;
    gpuTempC: number | null;
    fans: Array<{ label: string; rpm: number }>;
  };
  disks: DiskInfo[];
  smart: SmartDriveTemp[];
  diskIo: {
    active: boolean;
    totalReadMbPerSec: number;
    totalWriteMbPerSec: number;
    drives: DiskIoEntry[];
  };
  audio: {
    volume: number;
    muted: boolean;
    playing: boolean;
    trackLabel: string;
  };
}

export interface WeatherData {
  city: string;
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  weatherCode: number;
  updatedAt: number;
  offline: boolean;
}

export interface CalendarEventItem {
  id: string;
  title: string;
  start: string;
  end?: string;
  location?: string;
  allDay?: boolean;
  recurring?: boolean;
}

export interface XcApi {
  isElectron: boolean;
  scanHardwarePrivacy?: () => Promise<import("./hardware-privacy").PrivacyReport>;
  getSettings: () => Promise<WidgetSettings>;
  saveSettings: (patch: Partial<WidgetSettings>) => Promise<WidgetSettings>;
  getTelemetry: () => Promise<TelemetrySnapshot>;
  onTelemetry: (cb: (snap: TelemetrySnapshot) => void) => () => void;
  refreshDisks: () => Promise<DiskInfo[]>;
  openDrive: (letter: string) => Promise<{ ok: boolean; message?: string }>;
  setVolume: (volume: number) => Promise<{ volume: number; muted: boolean }>;
  toggleMute: () => Promise<{ volume: number; muted: boolean }>;
  mediaControl: (action: "prev" | "playPause" | "next") => Promise<{ playing: boolean }>;
  launchTarget: (kind: "url" | "app", target: string) => Promise<{ ok: boolean; message?: string }>;
  openExternal: (url: string) => Promise<void>;
  minimizeWindow: () => Promise<void>;
  toggleMaximize?: () => Promise<boolean>;
  platform?: string;
  closeToTray: () => Promise<void>;
  setAllDesktops?: (enabled: boolean) => Promise<{ ok: boolean; native: boolean }>;
  resizeHeight: (height: number) => Promise<void>;
  resizeWidth?: (width: number, temporary?: boolean) => Promise<void>;
  requestSensorElevation: () => Promise<{ ok: boolean; status: SensorStatus }>;
  setTaskScheduler: (enabled: boolean) => Promise<{ ok: boolean }>;
  fetchCalendarUrl: (url: string) => Promise<{ ok: boolean; ics?: string; error?: string }>;
}

declare global {
  interface Window {
    xc?: XcApi;
  }
}