import type { PlaceConfig } from "./types";
import { day, holiday, nthWeekday, type CivicDate } from "./dates";

const GU_HOLIDAYS = "https://law.justia.com/codes/guam/title-1/chapter-10/";

export default {
  code: "gu",
  slug: "guam",
  name: { en: "Guam", es: "Guam" },
  timeZone: "Pacific/Guam",
  matches: /\bguam\b|(?:^|,\s*)gu$/,
  languages: { official: ["en", "ch"], law: "1 GCA § 706", source: "https://law.justia.com/codes/guam/title-1/chapter-7/" },
  news: { sheetNames: ["Guam"] },
  legislature: {
    name: "Guam Legislature",
    url: "https://guamlegislature.gov/",
    officialHosts: ["guamlegislature.gov"],
    importer: "guam",
    coverage: "Official current Guam bill-list pages (up to six pages); titles, sponsors and introduction dates. Detailed status PDFs are linked, not interpreted.",
  },
  calendar: {
    slug: "guam",
    name: "Guam",
    dates(year: number): CivicDate[] {
      const events: CivicDate[] = [
        {
          // 2 GCA § 1118(a).
          title: "Guam Legislature: regular session convenes",
          description: `Convenes at 10 a.m. on the first Monday in January under 2 GCA § 1118. ${year % 2 === 1 ? "It is the first regular session of a new Legislature." : "It is the second regular session of the current Legislature."}`,
          date: nthWeekday(year, 1, 1, 1),
          time: "10:00 AM",
          type: "Government Meeting",
          url: "https://guamlegislature.gov/",
          jurisdiction: "gu",
        },
        holiday("gu", "Guam History and Chamorro Heritage Day", nthWeekday(year, 3, 1, 1), "First Monday in March under 1 GCA § 1000.", GU_HOLIDAYS),
        holiday("gu", "Liberation Day", day(year, 7, 21), "Marks the 1944 liberation of Guam. Legal holiday under 1 GCA § 1000.", GU_HOLIDAYS),
        holiday("gu", "All Souls' Day", day(year, 11, 2), "Legal holiday under 1 GCA § 1000.", GU_HOLIDAYS),
        holiday("gu", "Our Lady of Camarin Day", day(year, 12, 8), "Feast of Guam's patron saint. Legal holiday under 1 GCA § 1000.", GU_HOLIDAYS),
      ];
      return events;
    },
  },
  courts: { courtListener: "gud ca9" },
  federalRegister: "Guam",
  weather: { nwsArea: "GU", geocode: { country: "GU", name: "Guam" } },
} satisfies PlaceConfig<"gu">;
