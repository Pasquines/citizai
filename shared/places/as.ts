import type { PlaceConfig } from "./types";
import { day, easterSunday, holiday, nthWeekday, shift, type CivicDate } from "./dates";

const AS_HOLIDAYS = "https://paclii.org/as/legis/consol_act/glac225";

export default {
  code: "as",
  slug: "american-samoa",
  name: { en: "American Samoa", es: "Samoa Americana" },
  timeZone: "Pacific/Pago_Pago",
  matches: /\b(american samoa|samoa americana)\b|(?:^|,\s*)as$/,
  languages: { official: ["sm", "en"], law: "A.S.C.A. § 1.0110 (2022)", source: "https://webcf.waybackmachine.org/web/20230708133329/https://www.americansamoa.gov/_files/ugd/4bfff9_1bc0f93146194d0aa25282b765ae100a.pdf" },
  news: { sheetNames: ["American Samoa"] },
  legislature: {
    name: "American Samoa Fono",
    url: "https://www.asfono.gov/",
    officialHosts: ["asfono.gov"],
    importer: "fono",
  },
  calendar: {
    slug: "american-samoa",
    name: "American Samoa",
    dates(year: number): CivicDate[] {
      const easter = easterSunday(year);
      const events: CivicDate[] = [
        {
          // Revised Constitution of American Samoa, Art. II, § 8.
          title: "American Samoa Fono: first regular session opens",
          description: "The Revised Constitution sets two 45-day regular sessions a year, the first beginning the second Monday in January.",
          date: nthWeekday(year, 1, 1, 2),
          type: "Government Meeting",
          url: "https://www.americansamoa.gov/",
          jurisdiction: "as",
        },
        {
          title: "American Samoa Fono: second regular session opens",
          description: "The second 45-day regular session begins the second Monday in July under the Revised Constitution, Art. II, § 8.",
          date: nthWeekday(year, 7, 1, 2),
          type: "Government Meeting",
          url: "https://www.americansamoa.gov/",
          jurisdiction: "as",
        },
        holiday("as", "Good Friday", shift(easter, -2), "Public holiday under A.S.C.A. § 1.0501.", AS_HOLIDAYS),
        holiday("as", "American Samoa Flag Day", day(year, 4, 17), "Marks the first raising of the U.S. flag in Tutuila in 1900. Public holiday under A.S.C.A. § 1.0501.", AS_HOLIDAYS),
        holiday("as", "Manu'a Islands Cession Day", day(year, 7, 16), "Marks the 1904 cession of the Manu'a Islands. Public holiday under A.S.C.A. § 1.0501.", AS_HOLIDAYS),
      ];
      return events;
    },
  },
  courts: null,
  federalRegister: "American Samoa",
  weather: { nwsArea: "AS", geocode: { country: "AS", name: "American Samoa" } },
} satisfies PlaceConfig<"as">;
