import type { TimeZoneEntry } from "./top-monitor-types";

export const MAX_CLOCK_TIME_ZONES = 4;

export function selectClockCity(selected: TimeZoneEntry[], city: TimeZoneEntry): TimeZoneEntry[] {
  return selected.some((item) => item.id === city.id)
    ? selected
    : [...selected, city].slice(-MAX_CLOCK_TIME_ZONES);
}

export const PRESET_ZONES: TimeZoneEntry[] = [
  { id: "tz-utc", label: "UTC", timeZone: "UTC" },
  { id: "tz-lon", label: "London", timeZone: "Europe/London" },
  { id: "tz-ny", label: "New York", timeZone: "America/New_York" },
  { id: "tz-la", label: "Los Angeles", timeZone: "America/Los_Angeles" },
  { id: "tz-tok", label: "Tokyo", timeZone: "Asia/Tokyo" },
  { id: "tz-dub", label: "Dubai", timeZone: "Asia/Dubai" },
  { id: "tz-syd", label: "Sydney", timeZone: "Australia/Sydney" },
];

export function rememberCity(recent: TimeZoneEntry[], city: TimeZoneEntry): TimeZoneEntry[] {
  return [city, ...recent.filter((item) => item.id !== city.id)].slice(0, 8);
}

export async function searchTimeZoneCities(query: string, language: string, signal: AbortSignal): Promise<TimeZoneEntry[]> {
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=10&language=${language}&format=json`, { signal });
  if (!response.ok) throw new Error("City search unavailable");
  const data = await response.json() as { results?: Array<{ id: number; name: string; admin1?: string; country?: string; timezone?: string }> };
  return (data.results ?? []).flatMap((city) => {
    if (!city.timezone) return [];
    try { new Intl.DateTimeFormat("en", { timeZone: city.timezone }); } catch { return []; }
    return [{ id: `city-${city.id}`, label: [city.name, city.admin1, city.country].filter(Boolean).join(", "), timeZone: city.timezone }];
  });
}