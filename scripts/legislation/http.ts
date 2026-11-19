import robotsParser from "robots-parser";
import { officialUrl } from "../../shared/legislation";

const AGENT = "CitizaiLegislativeBot";
const UA = `${AGENT}/1.0 (+https://github.com/Pasquines/citizai)`;
const policies = new Map<string, Promise<ReturnType<typeof robotsParser>>>();
const lastFetch = new Map<string, number>();
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
async function raw(url: string) {
  lastFetch.set(new URL(url).origin, Date.now());
  const response = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,application/xml,text/xml,*/*;q=0.5" },
    signal: AbortSignal.timeout(20000), redirect: "manual" });
  // Every redirect target is validated and robots-checked separately.
  return response;
}
async function policy(origin: string) {
  if (!policies.has(origin)) policies.set(origin, (async () => {
    const response = await raw(`${origin}/robots.txt`);
    if (response.status === 404) return robotsParser(`${origin}/robots.txt`, "");
    if (!response.ok) throw new Error("Robots policy unavailable; scraper did not proceed.");
    return robotsParser(`${origin}/robots.txt`, await response.text());
  })());
  return policies.get(origin)!;
}
export async function politeFetch(url: string, redirects = 0): Promise<string> {
  if (!officialUrl(url) || redirects > 3) throw new Error("Non-official URL or excessive redirects");
  const origin = new URL(url).origin;
  const rules = await policy(origin);
  if (rules.isAllowed(url, AGENT) === false) throw new Error("URL disallowed by robots.txt");
  const delay = Math.max(1500, (rules.getCrawlDelay(AGENT) ?? 0) * 1000);
  await pause(Math.max(0, (lastFetch.get(origin) ?? 0) + delay - Date.now()));
  lastFetch.set(origin, Date.now());
  const response = await raw(url);
  if ([301, 302, 303, 307, 308].includes(response.status)) {
    const location = response.headers.get("location");
    if (!location) throw new Error("Official source returned an invalid redirect");
    return politeFetch(new URL(location, url).href, redirects + 1);
  }
  if (!response.ok) throw new Error(`Official source returned HTTP ${response.status}`);
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > 8 * 1024 * 1024) throw new Error("Source response exceeds import limit");
  const body = await response.text();
  if (Buffer.byteLength(body) > 8 * 1024 * 1024) throw new Error("Source response exceeds import limit");
  if (/Error establishing a database connection/i.test(body)) throw new Error("Official website reports a database outage");
  return body;
}
