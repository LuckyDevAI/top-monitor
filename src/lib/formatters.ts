import type { CalendarEventItem, DiskInfo, Language, SmartDriveTemp } from "./top-monitor-types";

export type DiskSeverity = "normal" | "warning" | "critical";

export function getDiskUsageSeverity(usedPercent: number): DiskSeverity {
  if (usedPercent >= 95) return "critical";
  if (usedPercent >= 85) return "warning";
  return "normal";
}

export function getTempSeverity(
  tempC: number | null,
  kind: "cpu" | "gpu" | "disk",
): DiskSeverity {
  if (tempC === null) return "normal";
  const warnAt = kind === "disk" ? 50 : 75;
  const critAt = kind === "disk" ? 60 : 85;
  if (tempC >= critAt) return "critical";
  if (tempC >= warnAt) return "warning";
  return "normal";
}

export interface DiskWithSmart {
  disk: DiskInfo;
  smart: SmartDriveTemp | null;
}

export function pairDisksWithSmart(
  disks: DiskInfo[],
  smartDrives: SmartDriveTemp[],
): DiskWithSmart[] {
  let fixedIdx = 0;
  return disks.map((disk) => {
    if (disk.removable) return { disk, smart: null };
    const key = disk.smartDriveId?.trim().toLowerCase();
    const byId = key
      ? smartDrives.find(
          (s) => s.id.toLowerCase() === key || s.name.toLowerCase().includes(key),
        ) ?? null
      : null;
    const matched = byId ?? smartDrives[fixedIdx] ?? null;
    fixedIdx += 1;
    return { disk, smart: matched };
  });
}

export function formatStorageSize(gb: number): string {
  const safe = Number.isFinite(gb) && gb > 0 ? gb : 0;
  if (safe >= 1024) return `${(safe / 1024).toFixed(2)}T`;
  return `${Math.round(safe)}G`;
}

export function formatStorageMax(gb: number): string {
  const safe = Number.isFinite(gb) && gb > 0 ? gb : 0;
  const binaryTb = safe / 1024;
  const decimalTb = (safe * 1.073741824) / 1000;
  if (decimalTb >= 0.95) {
    const roundedDec = Math.round(decimalTb);
    const roundedBin = Math.round(binaryTb);
    if (roundedBin >= 1 && Math.abs(binaryTb - roundedBin) <= 0.05) return `${roundedBin} TB`;
    if (roundedDec >= 1 && Math.abs(decimalTb - roundedDec) <= 0.1) return `${roundedDec} TB`;
    return `${decimalTb.toFixed(1)} TB`;
  }
  if (safe >= 455 && safe <= 475) return "500 GB";
  if (safe >= 230 && safe <= 245) return "256 GB";
  return `${Math.round(safe)} GB`;
}

export function formatNetworkSpeed(kbPerSec: number): string {
  const safe = Number.isFinite(kbPerSec) && kbPerSec > 0 ? kbPerSec : 0;
  if (safe >= 1024) {
    return `${(safe / 1024).toFixed(2)} MB/s`;
  }
  return `${safe.toFixed(0)} KB/s`;
}

export function formatMbPerSec(mbPerSec: number): string {
  const safe = Number.isFinite(mbPerSec) && mbPerSec > 0 ? mbPerSec : 0;
  if (safe >= 100) return `${safe.toFixed(0)} MB/s`;
  if (safe >= 10) return `${safe.toFixed(1)} MB/s`;
  return `${safe.toFixed(2)} MB/s`;
}

export function weatherCodeLabel(code: number, lang: Language): string {
  const itMap: Record<number, string> = {
    0: "Sereno",
    1: "Prevalentemente sereno",
    2: "Parzialmente nuvoloso",
    3: "Coperto",
    45: "Nebbia",
    48: "Nebbia con brina",
    51: "Pioviggine leggera",
    53: "Pioviggine",
    55: "Pioviggine intensa",
    61: "Pioggia debole",
    63: "Pioggia moderata",
    65: "Pioggia forte",
    71: "Neve debole",
    73: "Neve moderata",
    75: "Neve forte",
    80: "Rovesci leggeri",
    81: "Rovesci moderati",
    82: "Rovesci intensi",
    95: "Temporale",
  };
  const enMap: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Rime fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Dense drizzle",
    61: "Light rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Light snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Light showers",
    81: "Moderate showers",
    82: "Heavy showers",
    95: "Thunderstorm",
  };
  const table = lang === "it" ? itMap : enMap;
  return table[code] ?? (lang === "it" ? "Variabile" : "Variable");
}

function parseIcsDate(raw: string): { date: Date; allDay: boolean } | null {
  const clean = raw.trim();
  const allDayMatch = /^(\d{4})(\d{2})(\d{2})$/.exec(clean);
  if (allDayMatch) {
    const y = Number(allDayMatch[1]);
    const m = Number(allDayMatch[2]) - 1;
    const d = Number(allDayMatch[3]);
    return { date: new Date(y, m, d, 0, 0, 0), allDay: true };
  }
  const dtMatch = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(clean);
  if (!dtMatch) return null;
  const y = Number(dtMatch[1]);
  const m = Number(dtMatch[2]) - 1;
  const d = Number(dtMatch[3]);
  const hh = Number(dtMatch[4]);
  const mm = Number(dtMatch[5]);
  const ss = Number(dtMatch[6]);
  const isUtc = dtMatch[7] === "Z";
  const date = isUtc ? new Date(Date.UTC(y, m, d, hh, mm, ss)) : new Date(y, m, d, hh, mm, ss);
  return { date, allDay: false };
}

function unfoldIcsLines(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rawLines = normalized.split("\n");
  const lines: string[] = [];
  for (const line of rawLines) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && lines.length > 0) {
      lines[lines.length - 1] = `${lines[lines.length - 1]}${line.slice(1)}`;
    } else {
      lines.push(line);
    }
  }
  return lines;
}

function unescapeIcsText(val: string): string {
  return val.replace(/\\n/gi, " ").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
}

function expandRrule(
  start: Date,
  rrule: string,
  windowStart: Date,
  windowEnd: Date,
): Date[] {
  const parts = Object.fromEntries(
    rrule
      .split(";")
      .map((p) => p.split("="))
      .filter((pair): pair is [string, string] => pair.length === 2),
  );
  const freq = parts["FREQ"];
  if (!freq) return [start];
  const interval = Math.max(1, Number(parts["INTERVAL"] ?? "1") || 1);
  const count = parts["COUNT"] ? Math.max(1, Number(parts["COUNT"]) || 1) : 60;
  const untilParsed = parts["UNTIL"] ? parseIcsDate(parts["UNTIL"]) : null;
  const limitDate = untilParsed && untilParsed.date < windowEnd ? untilParsed.date : windowEnd;

  const occurrences: Date[] = [];
  let cursor = new Date(start.getTime());
  let generated = 0;
  const maxIterations = 250;

  while (generated < count && generated < maxIterations && cursor <= limitDate) {
    if (cursor >= windowStart) {
      occurrences.push(new Date(cursor.getTime()));
    }
    generated += 1;
    const next = new Date(cursor.getTime());
    if (freq === "DAILY") next.setDate(next.getDate() + interval);
    else if (freq === "WEEKLY") next.setDate(next.getDate() + 7 * interval);
    else if (freq === "MONTHLY") next.setMonth(next.getMonth() + interval);
    else if (freq === "YEARLY") next.setFullYear(next.getFullYear() + interval);
    else break;
    cursor = next;
  }
  return occurrences;
}

export function parseIcsEvents(
  icsText: string,
  now: Date = new Date(),
  limit: number = 6,
): CalendarEventItem[] {
  const lines = unfoldIcsLines(icsText);
  const windowStart = new Date(now.getTime() - 60 * 60 * 1000);
  const windowEnd = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const results: CalendarEventItem[] = [];

  let inEvent = false;
  let uid = "";
  let summary = "";
  let location = "";
  let dtStartRaw = "";
  let dtEndRaw = "";
  let rrule = "";

  const flush = () => {
    if (!dtStartRaw || !summary) return;
    const parsedStart = parseIcsDate(dtStartRaw);
    if (!parsedStart) return;
    const parsedEnd = dtEndRaw ? parseIcsDate(dtEndRaw) : null;
    const durationMs =
      parsedEnd && parsedEnd.date > parsedStart.date
        ? parsedEnd.date.getTime() - parsedStart.date.getTime()
        : 0;

    const dates = rrule
      ? expandRrule(parsedStart.date, rrule, windowStart, windowEnd)
      : parsedStart.date >= windowStart
        ? [parsedStart.date]
        : [];

    dates.forEach((d, idx) => {
      const item: CalendarEventItem = {
        id: `${uid || summary}-${d.getTime()}-${idx}`,
        title: unescapeIcsText(summary),
        start: d.toISOString(),
        allDay: parsedStart.allDay,
        recurring: Boolean(rrule),
      };
      if (durationMs > 0) item.end = new Date(d.getTime() + durationMs).toISOString();
      if (location) item.location = unescapeIcsText(location);
      results.push(item);
    });
  };

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      inEvent = true;
      uid = "";
      summary = "";
      location = "";
      dtStartRaw = "";
      dtEndRaw = "";
      rrule = "";
      continue;
    }
    if (line === "END:VEVENT") {
      if (inEvent) flush();
      inEvent = false;
      continue;
    }
    if (!inEvent) continue;
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const keyPart = line.slice(0, colonIdx).split(";")[0]?.toUpperCase() ?? "";
    const value = line.slice(colonIdx + 1);
    if (keyPart === "UID") uid = value;
    else if (keyPart === "SUMMARY") summary = value;
    else if (keyPart === "LOCATION") location = value;
    else if (keyPart === "DTSTART") dtStartRaw = value;
    else if (keyPart === "DTEND") dtEndRaw = value;
    else if (keyPart === "RRULE") rrule = value;
  }

  return results
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
    .slice(0, limit);
}