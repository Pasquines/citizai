import type { PlaceConfig } from "./types";
import { day, easterSunday, holiday, nthWeekday, shift, type CivicDate } from "./dates";

const MD_HOLIDAYS = "https://mgaleg.maryland.gov/2026RS/Statute_Web/ggp/1-111.pdf";
const MD_SUNDAY = " If it falls on a Sunday, it's observed the next Monday.";

export default {
  code: "md",
  slug: "maryland",
  name: { en: "Maryland", es: "Maryland" },
  timeZone: "America/New_York",
  matches: /\bmaryland\b|(?:^|,\s*)md$/,
  languages: null,
  news: { sheetNames: ["Maryland"] },
  legislature: {
    name: "Maryland General Assembly",
    url: "https://mgaleg.maryland.gov/",
    officialHosts: ["mgaleg.maryland.gov"],
    importer: "open-states",
    coverage: "Maryland General Assembly via Open States: the 100 most recently updated bills, each linked to its official mgaleg.maryland.gov page.",
  },
  calendar: {
    slug: "maryland",
    name: "Maryland",
    dates(year: number): CivicDate[] {
      const easter = easterSunday(year);
      const events: CivicDate[] = [
        holiday("md", "Lincoln's Birthday", day(year, 2, 12), `Maryland legal holiday under General Provisions § 1-111.${MD_SUNDAY}`, MD_HOLIDAYS),
        holiday("md", "Maryland Day", day(year, 3, 25), `Maryland legal holiday under General Provisions § 1-111.${MD_SUNDAY}`, MD_HOLIDAYS),
        holiday("md", "Good Friday", shift(easter, -2), "Maryland legal holiday under General Provisions § 1-111.", MD_HOLIDAYS),
        holiday("md", "Defenders' Day", day(year, 9, 12), `Maryland legal holiday under General Provisions § 1-111.${MD_SUNDAY}`, MD_HOLIDAYS),
        holiday("md", "American Indian Heritage Day", shift(nthWeekday(year, 11, 4, 4), 1), "The Friday after Thanksgiving. Maryland legal holiday under General Provisions § 1-111.", MD_HOLIDAYS),
      ];
      return events;
    },
    // Dates published by an official office for a specific year.
    published: [
      {
        title: "Maryland General Assembly: 2027 session opens",
        description: "The 451st General Assembly convenes in Annapolis for its 90-day session, January 13 to April 12, 2027.",
        date: day(2027, 1, 13),
        type: "Government Meeting",
        url: "https://msa.maryland.gov/msa/mdmanual/07leg/html/sessions/2027.html",
        jurisdiction: "md",
      },
      {
        title: "Maryland General Assembly: 2027 session ends",
        description: "Last day of the 2027 regular session (January 13 – April 12, 2027), per the Maryland Manual.",
        date: day(2027, 4, 12),
        type: "Government Meeting",
        url: "https://msa.maryland.gov/msa/mdmanual/07leg/html/sessions/2027.html",
        jurisdiction: "md",
      },
    ],
  },
  courts: { courtListener: "mdd ca4" },
  federalRegister: "Maryland",
  weather: { nwsArea: "MD", geocode: { country: "US", admin1: "Maryland", name: "Maryland" } },
} satisfies PlaceConfig<"md">;
