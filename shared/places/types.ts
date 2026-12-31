import type { CivicDate } from "./dates";

export type Lang = "en" | "es";

/** How a place's bills are imported. Scheduled importers run in GitHub Actions (scripts/import-legislation.ts);
 *  "congress" and "dc-lims" are read by the app on request (server/legislation/). */
export type LegislatureImporter = "congress" | "dc-lims" | "open-states" | "puerto-rico" | "guam" | "cnmi" | "fono";
/** Official calendars the app reads in the background (server/official-events.ts). */
export type OfficialCalendar = "open-dc" | "va-town-hall";

/** Everything Citizai knows about one place, in one file. Adding a place means adding a file in this folder
 *  and listing it in index.ts (a test checks that every file is listed). */
export type PlaceConfig<Code extends string = string> = {
  code: Code;
  /** Its address on citiz.ai (citiz.ai/guam). */
  slug: string;
  name: Record<Lang, string>;
  timeZone: string;
  /** How a reader's typed location is recognized ("Dededo, Guam", "…, GU"). Null for the national level. */
  matches: RegExp | null;
  /** Official languages, as ISO 639 codes, with the law that sets them. Null where Citizai hasn't found such a law. */
  languages: { official: string[]; law: string; source: string } | null;
  /** Newsrooms: the values of the Sources sheet's jurisdiction column for this place. The feeds stay in the sheet. */
  news: { sheetNames: string[] };
  legislature: {
    name: string; url: string;
    /** Every bill Citizai stores must link to one of these hosts. */
    officialHosts: string[];
    importer: LegislatureImporter;
    /** What the import covers, shown in the app (scheduled importers). */
    coverage?: string;
  };
  calendar: {
    /** Its public calendar feeds: citiz.ai/feeds/calendar/<slug>.ics and .json. */
    slug: string; name: string;
    /** Legal holidays and legislative session dates set by law, computed per year; each cites its law. */
    dates?: (year: number) => CivicDate[];
    /** Dates published by an official office for a specific year. */
    published?: CivicDate[];
    official?: OfficialCalendar[];
  };
  /** Federal and territorial courts searched for this place (CourtListener court ids). */
  courts: { courtListener: string } | null;
  /** The place's name as the Federal Register uses it, for comment periods that name it. */
  federalRegister: string | null;
  /** National Weather Service alert area and where to look up towns for current weather. */
  weather: { nwsArea: string; geocode: { country: string; admin1?: string; name: string } } | null;
};
