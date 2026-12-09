import type { Express } from "express";
import { jurisdictions, type Jurisdiction } from "@shared/legislation";

// Active watches, warnings and advisories from the National Weather Service
// (api.weather.gov), passed through as NWS wrote them. No AI.

export type WeatherAlert = {
  id: string;
  event: string;
  headline: string;
  severity: string;
  urgency: string;
  areaDesc: string;
  effective: string | null;
  expires: string | null;
  instruction: string | null;
  sender: string;
};

// NWS asks API clients to identify themselves.
const USER_AGENT = "Citizai (https://citiz.ai, context@pasquines.us)";
const TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; alerts: WeatherAlert[] }>();

const areaFor = (jurisdiction: Jurisdiction) => jurisdiction.toUpperCase();

export function isAlertArea(value: string): value is Exclude<Jurisdiction, "us"> {
  return value !== "us" && (jurisdictions as readonly string[]).includes(value);
}

export function toWeatherAlert(feature: any): WeatherAlert | null {
  const p = feature?.properties;
  if (!p?.event || !p?.id) return null;
  // NWS also sends tests, exercises and system messages ("Test Message"); only real alerts show.
  if (p.status != null && p.status !== "Actual") return null;
  return {
    id: String(p.id),
    event: String(p.event),
    headline: String(p.headline ?? p.event),
    severity: String(p.severity ?? "Unknown"),
    urgency: String(p.urgency ?? "Unknown"),
    areaDesc: String(p.areaDesc ?? ""),
    effective: p.effective ?? p.onset ?? null,
    expires: p.ends ?? p.expires ?? null,
    instruction: p.instruction ? String(p.instruction).replace(/\s*\n\s*/g, " ").trim() : null,
    sender: String(p.senderName ?? "National Weather Service"),
  };
}

const SEVERITY_ORDER = ["Extreme", "Severe", "Moderate", "Minor", "Unknown"];

export async function activeAlerts(jurisdiction: Jurisdiction, fetchImpl: typeof fetch = fetch, now = Date.now()): Promise<WeatherAlert[]> {
  const hit = cache.get(jurisdiction);
  if (hit && now - hit.at < TTL_MS) return hit.alerts;
  const response = await fetchImpl(`https://api.weather.gov/alerts/active?area=${areaFor(jurisdiction)}&status=actual`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/geo+json" },
  });
  if (!response.ok) throw new Error(`NWS alerts ${response.status}`);
  const body = await response.json();
  const alerts = (Array.isArray(body?.features) ? body.features : [])
    .map(toWeatherAlert)
    .filter((alert: WeatherAlert | null): alert is WeatherAlert => alert !== null)
    .sort((a: WeatherAlert, b: WeatherAlert) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
  cache.set(jurisdiction, { at: now, alerts });
  return alerts;
}

export function clearWeatherCache() {
  cache.clear();
}

export function registerWeatherRoutes(app: Express) {
  app.get("/api/weather/alerts/:area", async (req, res) => {
    const area = String(req.params.area).toLowerCase();
    if (!isAlertArea(area)) return res.status(400).json({ error: "Unknown area" });
    try {
      const alerts = await activeAlerts(area);
      res.set("Cache-Control", "public, max-age=300").json({ area, alerts, source: "https://www.weather.gov/alerts" });
    } catch (error) {
      console.error("Weather alerts error:", error);
      res.status(503).json({ error: "Weather alerts are unavailable right now." });
    }
  });
}
