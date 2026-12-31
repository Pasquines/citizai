import type { PlaceConfig } from "./types";
import { day, easterSunday, holiday, nthWeekday, shift, type CivicDate } from "./dates";

const VI_HOLIDAYS = "https://law.justia.com/codes/virgin-islands/2019/title-1/chapter-11/171";

export default {
  code: "vi",
  slug: "us-virgin-islands",
  name: { en: "US Virgin Islands", es: "Islas Vírgenes de EE. UU." },
  timeZone: "America/St_Thomas",
  matches: /\b(virgin islands|islas virgenes)\b|(?:^|,\s*)vi$/,
  languages: null,
  news: { sheetNames: ["US Virgin Islands"] },
  legislature: {
    name: "Legislature of the Virgin Islands",
    url: "https://legvi.org/",
    officialHosts: ["legvi.org"],
    importer: "open-states",
    coverage: "Legislature of the Virgin Islands via Open States: the 100 most recently updated bills from the official bill tracker; each links to billtracking.legvi.org.",
  },
  calendar: {
    slug: "us-virgin-islands",
    name: "US Virgin Islands",
    dates(year: number): CivicDate[] {
      const easter = easterSunday(year);
      const events: CivicDate[] = [
        {
          // 48 U.S.C. § 1573(a).
          title: "Legislature of the Virgin Islands: regular session opens",
          description: "The Revised Organic Act sets the second Monday in January unless the Legislature fixes a different date by law. In odd-numbered years, newly elected senators take office the same day.",
          date: nthWeekday(year, 1, 1, 2),
          type: "Government Meeting",
          url: "https://legvi.org/",
          jurisdiction: "vi",
        },
        holiday("vi", "Three Kings Day", day(year, 1, 6), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
        holiday("vi", "Transfer Day", day(year, 3, 31), "Marks the 1917 transfer of the Danish West Indies to the United States. Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
        holiday("vi", "Holy Thursday", shift(easter, -3), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
        holiday("vi", "Good Friday", shift(easter, -2), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
        holiday("vi", "Easter Monday", shift(easter, 1), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
        holiday("vi", "V.I. Emancipation Day", day(year, 7, 3), "Marks the 1848 emancipation of enslaved people in the Danish West Indies. Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
        holiday("vi", "Virgin Islands–Puerto Rico Friendship Day", nthWeekday(year, 10, 1, 2), "Observed with Columbus Day under 1 V.I.C. § 171.", VI_HOLIDAYS),
        holiday("vi", "D. Hamilton Jackson Day (Liberty Day)", day(year, 11, 1), "Honors labor leader and press freedom advocate David Hamilton Jackson. Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
        holiday("vi", "Christmas Second Day", day(year, 12, 26), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
      ];
      return events;
    },
  },
  courts: { courtListener: "vid ca3" },
  federalRegister: "Virgin Islands",
  weather: { nwsArea: "VI", geocode: { country: "VI", name: "US Virgin Islands" } },
} satisfies PlaceConfig<"vi">;
