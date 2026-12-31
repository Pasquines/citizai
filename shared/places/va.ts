import type { PlaceConfig } from "./types";
import { day, holiday, nthWeekday, shift, type CivicDate } from "./dates";

const VA_HOLIDAYS = "https://law.lis.virginia.gov/vacode/title2.2/chapter33/section2.2-3300/";

export default {
  code: "va",
  slug: "virginia",
  name: { en: "Virginia", es: "Virginia" },
  timeZone: "America/New_York",
  matches: /(?<!west )\bvirginia\b|(?:^|,\s*)va$/,
  languages: null,
  news: { sheetNames: ["Virginia"] },
  legislature: {
    name: "Virginia General Assembly",
    url: "https://lis.virginia.gov/",
    officialHosts: ["lis.virginia.gov", "legacylis.virginia.gov"],
    importer: "open-states",
    coverage: "Virginia General Assembly via Open States: the 100 most recently updated bills, each linked to its official Virginia LIS page.",
  },
  calendar: {
    slug: "virginia",
    name: "Virginia",
    dates(year: number): CivicDate[] {
      const events: CivicDate[] = [
        holiday("va", "Thanksgiving Day (Friday)", shift(nthWeekday(year, 11, 4, 4), 1), "Under Code of Virginia § 2.2-3300, Thanksgiving Day is \"the fourth Thursday in November and the Friday next following.\"", VA_HOLIDAYS),
        holiday("va", "Election Day (state holiday)", shift(nthWeekday(year, 11, 1, 1), 1), `Virginia legal holiday under Code of Virginia § 2.2-3300: the Tuesday following the first Monday in November.`, VA_HOLIDAYS),
      ];
      return events;
    },
    // Dates published by an official office for a specific year.
    published: [
      {
        title: "Virginia General Assembly: 2027 session convenes",
        description: "Day one of the 2027 regular session on the Division of Legislative Services calendar.",
        date: day(2027, 1, 13),
        type: "Government Meeting",
        url: "https://dls.virginia.gov/pubs/calendar/cal2027_1.pdf",
        jurisdiction: "va",
      },
      {
        title: "Virginia primary election (if held)",
        description: "Primary date on the Virginia Department of Elections five-year calendar. Primaries are held only where parties choose them.",
        date: day(2027, 6, 15),
        type: "Election",
        url: "https://www.elections.virginia.gov/media/boardpapers/calendar/Five_year_election_day_calendar_2026_2030.pdf",
        jurisdiction: "va",
      },
      {
        title: "Virginia general election",
        description: "All 40 Senate of Virginia seats and all 100 House of Delegates seats, plus local offices, per the Department of Elections calendar.",
        date: day(2027, 11, 2),
        time: "6:00 AM – 7:00 PM",
        type: "Election",
        url: "https://www.elections.virginia.gov/media/boardpapers/calendar/Five_year_election_day_calendar_2026_2030.pdf",
        jurisdiction: "va",
      },
    ],
    official: ["va-town-hall"],
  },
  courts: { courtListener: "vaed vawd ca4" },
  federalRegister: "Virginia",
  weather: { nwsArea: "VA", geocode: { country: "US", admin1: "Virginia", name: "Virginia" } },
} satisfies PlaceConfig<"va">;
