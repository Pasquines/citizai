import type { Express } from "express";
import { locationJurisdiction } from "@shared/legislation";
import { requireAuth } from "./middlewares/requireAuth";

// Current conditions for the reader's place: the NWS hourly forecast period that
// covers now (api.weather.gov). The place is found with Open-Meteo's geocoder
// (GeoNames data). No AI. American Samoa has no NWS gridded forecast, so it
// gets none here.

export type WeatherNow = {
  temperature: number;
  unit: string;
  shortForecast: string;
  isDaytime: boolean;
  precipitationChance: number | null;
  forecastUrl: string;
  startTime: string;
};

const USER_AGENT = "Citizai (https://citiz.ai, context@pasquines.us)";
const HOUR = 60 * 60 * 1000;
const cache = new Map<string, { at: number; ttl: number; value: unknown }>();

async function cached<T>(key: string, ttl: number, now: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && now - hit.at < hit.ttl) return hit.value as T;
  const value = await load();
  cache.set(key, { at: now, ttl, value });
  return value;
}

export function clearWeatherNowCache() {
  cache.clear();
}

// Country, and for states the admin area, to search within.
const PLACE: Record<string, { country: string; admin1?: string; name: string }> = {
  pr: { country: "PR", name: "Puerto Rico" },
  vi: { country: "VI", name: "US Virgin Islands" },
  gu: { country: "GU", name: "Guam" },
  mp: { country: "MP", name: "Northern Mariana Islands" },
  as: { country: "AS", name: "American Samoa" },
  dc: { country: "US", admin1: "District of Columbia", name: "District of Columbia" },
  md: { country: "US", admin1: "Maryland", name: "Maryland" },
  va: { country: "US", admin1: "Virginia", name: "Virginia" },
};

type Fetch = typeof fetch;
const strip = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export async function geocodePlace(location: string, fetchImpl: Fetch = fetch): Promise<{ lat: number; lon: number } | null> {
  const jurisdiction = locationJurisdiction(location);
  const place = jurisdiction ? PLACE[jurisdiction] : undefined;
  if (!place) return null;
  const city = location.split(",")[0].trim();
  // A location that is only the territory or state name has no town to find.
  if (!city || location.split(",").length < 2 || strip(city) === strip(place.name)) return null;
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&language=en&format=json&countryCode=${place.country}`;
  const response = await fetchImpl(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) return null;
  const results: Array<{ latitude: number; longitude: number; admin1?: string; name: string }> = (await response.json())?.results ?? [];
  const match = results.find(r => !place.admin1 || r.admin1 === place.admin1);
  return match ? { lat: Number(match.latitude.toFixed(4)), lon: Number(match.longitude.toFixed(4)) } : null;
}

export async function weatherNow(location: string, fetchImpl: Fetch = fetch, now = Date.now()): Promise<WeatherNow | null> {
  const point = await cached(`geo:${strip(location)}`, 24 * HOUR, now, () => geocodePlace(location, fetchImpl));
  if (!point) return null;
  const nws = { headers: { "User-Agent": USER_AGENT, Accept: "application/geo+json" } };
  const hourlyUrl = await cached(`points:${point.lat},${point.lon}`, 24 * HOUR, now, async () => {
    const response = await fetchImpl(`https://api.weather.gov/points/${point.lat},${point.lon}`, nws);
    if (!response.ok) return null;
    return ((await response.json())?.properties?.forecastHourly as string | undefined) ?? null;
  });
  if (!hourlyUrl) return null;
  const periods = await cached(`hourly:${hourlyUrl}`, 15 * 60 * 1000, now, async () => {
    const response = await fetchImpl(hourlyUrl, nws);
    if (!response.ok) throw new Error(`NWS hourly ${response.status}`);
    return ((await response.json())?.properties?.periods ?? []) as any[];
  });
  const current = periods.find(p => Date.parse(p.endTime) > now) ?? periods[0];
  if (!current || typeof current.temperature !== "number") return null;
  return {
    temperature: current.temperature,
    unit: current.temperatureUnit ?? "F",
    shortForecast: String(current.shortForecast ?? ""),
    isDaytime: !!current.isDaytime,
    precipitationChance: typeof current.probabilityOfPrecipitation?.value === "number" ? current.probabilityOfPrecipitation.value : null,
    forecastUrl: `https://forecast.weather.gov/MapClick.php?lat=${point.lat}&lon=${point.lon}`,
    startTime: String(current.startTime),
  };
}

export function registerWeatherNowRoute(app: Express) {
  // Reads the signed-in reader's saved location; nothing about the place goes in the URL.
  app.get("/api/weather/now", requireAuth, async (req, res) => {
    const location = req.dbUser?.location?.trim();
    if (!location) return res.json({ weather: null });
    try {
      res.set("Cache-Control", "private, max-age=600").json({ weather: await weatherNow(location) });
    } catch (error) {
      console.error("Weather now error:", error);
      res.json({ weather: null });
    }
  });
}
