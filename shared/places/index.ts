// One config file per place (see types.ts for what each holds). Adding a place means adding its file here
// and listing it below; places.test.ts fails if a file in this folder isn't listed.
import pr from "./pr";
import vi from "./vi";
import gu from "./gu";
import mp from "./mp";
import as from "./as";
import dc from "./dc";
import md from "./md";
import va from "./va";
import us from "./us";
import type { Lang, PlaceConfig } from "./types";

export type { CivicDate } from "./dates";
export type { Lang, LegislatureImporter, OfficialCalendar, PlaceConfig } from "./types";

export const PLACES = [pr, vi, gu, mp, as, dc, md, va, us] as const;
export type Jurisdiction = typeof PLACES[number]["code"];
export const PLACE_CODES = PLACES.map(place => place.code) as [Jurisdiction, ...Jurisdiction[]];

const all: readonly PlaceConfig<Jurisdiction>[] = PLACES;
export function placeByCode(code: string | null | undefined): PlaceConfig<Jurisdiction> | undefined {
  return all.find(place => place.code === code);
}
/** The place a Sources sheet jurisdiction ("Guam", "US Federal"…) belongs to. */
export function placeForSheetName(name: string | null | undefined): Jurisdiction | null {
  const wanted = name?.trim().toLowerCase();
  return wanted ? all.find(place => place.news.sheetNames.some(sheet => sheet.toLowerCase() === wanted))?.code ?? null : null;
}

/** The fields pages and settings need. */
export type PublicPlace = { code: Jurisdiction; slug: string; name: Record<Lang, string>; timeZone: string };
export const PUBLIC_PLACES: PublicPlace[] = all.map(({ code, slug, name, timeZone }) => ({ code, slug, name, timeZone }));

/** What push alerts can carry. Nothing is sent for a topic a reader didn't choose. */
export const PUSH_TOPICS = ["weather", "meetings", "deadlines", "comment-periods", "road-closures"] as const;
export type PushTopic = typeof PUSH_TOPICS[number];
