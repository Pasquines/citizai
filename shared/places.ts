import type { Jurisdiction } from "./legislation";

// The places Citizai covers, with their names in English and Spanish and their time zones.
// Used by the public place pages, push alerts and the settings that choose places.

export type Lang = "en" | "es";
export type PublicPlace = { code: Jurisdiction; slug: string; name: Record<Lang, string>; timeZone: string };

export const PUBLIC_PLACES: PublicPlace[] = [
  { code: "pr", slug: "puerto-rico", name: { en: "Puerto Rico", es: "Puerto Rico" }, timeZone: "America/Puerto_Rico" },
  { code: "vi", slug: "us-virgin-islands", name: { en: "US Virgin Islands", es: "Islas Vírgenes de EE. UU." }, timeZone: "America/St_Thomas" },
  { code: "gu", slug: "guam", name: { en: "Guam", es: "Guam" }, timeZone: "Pacific/Guam" },
  { code: "mp", slug: "northern-mariana-islands", name: { en: "Northern Mariana Islands", es: "Islas Marianas del Norte" }, timeZone: "Pacific/Saipan" },
  { code: "as", slug: "american-samoa", name: { en: "American Samoa", es: "Samoa Americana" }, timeZone: "Pacific/Pago_Pago" },
  { code: "dc", slug: "dc", name: { en: "Washington, DC", es: "Washington, DC" }, timeZone: "America/New_York" },
  { code: "md", slug: "maryland", name: { en: "Maryland", es: "Maryland" }, timeZone: "America/New_York" },
  { code: "va", slug: "virginia", name: { en: "Virginia", es: "Virginia" }, timeZone: "America/New_York" },
  { code: "us", slug: "united-states", name: { en: "United States (federal)", es: "Estados Unidos (federal)" }, timeZone: "America/New_York" },
];

/** What push alerts can carry. Nothing is sent for a topic a reader didn't choose. */
export const PUSH_TOPICS = ["weather", "meetings", "deadlines", "comment-periods", "road-closures"] as const;
export type PushTopic = typeof PUSH_TOPICS[number];
