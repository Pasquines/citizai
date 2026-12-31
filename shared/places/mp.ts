import type { PlaceConfig } from "./types";
import { day, easterSunday, holiday, nthWeekday, shift, type CivicDate } from "./dates";

const MP_HOLIDAYS = "https://cnmilaw.gov/docs/cmc_section/T1/311.pdf";

export default {
  code: "mp",
  slug: "northern-mariana-islands",
  name: { en: "Northern Mariana Islands", es: "Islas Marianas del Norte" },
  timeZone: "Pacific/Saipan",
  matches: /\b(cnmi|northern mariana|marianas del norte)\b|(?:^|,\s*)mp$/,
  languages: { official: ["ch", "cal", "en"], law: "CNMI Constitution, Art. XXII, § 3", source: "https://cnmilaw.org/pdf/supreme/2003-MP-15.pdf" },
  news: { sheetNames: ["Northern Mariana Islands"] },
  legislature: {
    name: "CNMI Commonwealth Legislature",
    url: "https://cnmileg.net/",
    officialHosts: ["cnmileg.net", "cnmileg.gov.mp"],
    importer: "cnmi",
    coverage: "Up to 100 current House and 100 current Senate bills with official detail-page actions and update dates.",
  },
  calendar: {
    slug: "northern-mariana-islands",
    name: "Northern Mariana Islands",
    dates(year: number): CivicDate[] {
      const easter = easterSunday(year);
      const events: CivicDate[] = [
        holiday("mp", "Commonwealth Covenant Day", day(year, 3, 24), "Marks the Covenant establishing the CNMI's political union with the United States. Legal holiday under 1 CMC § 311.", MP_HOLIDAYS),
        holiday("mp", "Good Friday", shift(easter, -2), "Legal holiday under 1 CMC § 311, as designated in the annual calendar.", MP_HOLIDAYS),
        holiday("mp", "Commonwealth Cultural Day", nthWeekday(year, 10, 1, 2), "Second Monday in October under 1 CMC § 311.", MP_HOLIDAYS),
        holiday("mp", "Citizenship Day", day(year, 11, 4), "Legal holiday under 1 CMC § 311.", MP_HOLIDAYS),
        holiday("mp", "Constitution Day", day(year, 12, 8), "Marks the CNMI Constitution. Legal holiday under 1 CMC § 311.", MP_HOLIDAYS),
      ];
      // The CNMI Legislature organizes after each general election (even years), on the second Monday of January.
      if (year % 2 === 1) {
        events.push({
          title: "CNMI Commonwealth Legislature: organizational meeting",
          description: "The newly elected Legislature meets to organize on the second Monday of January under the CNMI Constitution, Art. II, § 13.",
          date: nthWeekday(year, 1, 1, 2),
          type: "Government Meeting",
          url: "https://cnmileg.net/",
          jurisdiction: "mp",
        });
      }
      return events;
    },
  },
  courts: { courtListener: "nmid ca9" },
  federalRegister: "Northern Mariana Islands",
  weather: { nwsArea: "MP", geocode: { country: "MP", name: "Northern Mariana Islands" } },
} satisfies PlaceConfig<"mp">;
