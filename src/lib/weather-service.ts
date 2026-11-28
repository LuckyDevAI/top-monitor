import type { WeatherData } from "./top-monitor-types";

const WEATHER_CACHE_KEY = "top-monitor-weather-cache-v1";

function readCachedWeather(): WeatherData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WeatherData;
  } catch {
    return null;
  }
}

function writeCachedWeather(data: WeatherData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

async function resolveCoords(
  mode: "auto" | "city",
  city: string,
): Promise<{ lat: number; lon: number; label: string }> {
  if (mode === "city" && city.trim().length > 0) {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=1&language=it&format=json`,
    );
    if (!res.ok) throw new Error("Geocoding unavailable");
    const json = (await res.json()) as {
      results?: Array<{ latitude: number; longitude: number; name: string; country_code?: string }>;
    };
    const first = json.results?.[0];
    if (!first) throw new Error("City not found");
    return {
      lat: first.latitude,
      lon: first.longitude,
      label: first.country_code ? `${first.name}, ${first.country_code}` : first.name,
    };
  }

  try {
    const geoRes = await fetch("https://ipwho.is/");
    if (geoRes.ok) {
      const geo = (await geoRes.json()) as {
        success?: boolean;
        latitude?: number;
        longitude?: number;
        city?: string;
        country_code?: string;
      };
      if (geo.success && typeof geo.latitude === "number" && typeof geo.longitude === "number") {
        const label = geo.city
          ? geo.country_code
            ? `${geo.city}, ${geo.country_code}`
            : geo.city
          : "Auto";
        return { lat: geo.latitude, lon: geo.longitude, label };
      }
    }
  } catch {
    // fallback to Milan coordinates
  }
  return { lat: 45.4642, lon: 9.19, label: "Milano, IT" };
}

export async function fetchOpenMeteoWeather(
  mode: "auto" | "city",
  city: string,
): Promise<WeatherData> {
  try {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      throw new Error("Offline");
    }
    const { lat, lon, label } = await resolveCoords(mode, city);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Weather API error");
    const json = (await res.json()) as {
      current?: {
        temperature_2m: number;
        apparent_temperature: number;
        relative_humidity_2m: number;
        weather_code: number;
        wind_speed_10m: number;
      };
    };
    if (!json.current) throw new Error("Missing current weather");
    const data: WeatherData = {
      city: label,
      tempC: Math.round(json.current.temperature_2m),
      feelsLikeC: Math.round(json.current.apparent_temperature),
      humidity: Math.round(json.current.relative_humidity_2m),
      windKmh: Math.round(json.current.wind_speed_10m),
      weatherCode: json.current.weather_code,
      updatedAt: Date.now(),
      offline: false,
    };
    writeCachedWeather(data);
    return data;
  } catch {
    const cached = readCachedWeather();
    if (cached) {
      return { ...cached, offline: true };
    }
    return {
      city: mode === "city" && city.trim() ? city.trim() : "Milano, IT",
      tempC: 16,
      feelsLikeC: 15,
      humidity: 58,
      windKmh: 11,
      weatherCode: 2,
      updatedAt: Date.now(),
      offline: true,
    };
  }
}