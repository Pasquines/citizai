import type { PlaceConfig } from "./types";
import { day, holiday, type CivicDate } from "./dates";

const DC_HOLIDAYS = "https://code.dccouncil.gov/us/dc/council/code/sections/1-612.02";

export default {
  code: "dc",
  slug: "dc",
  name: { en: "Washington, DC", es: "Washington, DC" },
  timeZone: "America/New_York",
  matches: /\b(washington[,]? d\.?c\.?|district of columbia)\b/,
  languages: null,
  news: { sheetNames: ["District of Columbia"] },
  legislature: {
    name: "Council of the District of Columbia",
    url: "https://dccouncil.gov/",
    officialHosts: ["dccouncil.gov"],
    importer: "dc-lims",
  },
  calendar: {
    slug: "dc",
    name: "Washington, DC",
    dates(year: number): CivicDate[] {
      const events: CivicDate[] = [
        holiday("dc", "DC Emancipation Day", day(year, 4, 16), "Marks the 1862 Compensated Emancipation Act that freed enslaved people in the District. A DC legal holiday under D.C. Code § 1-612.02.", DC_HOLIDAYS),
      ];
      // D.C. Code § 1-612.02: January 20 of every fourth year starting in 1981 (next day if it falls on a Sunday).
      if ((year - 1981) % 4 === 0) {
        const jan20 = day(year, 1, 20);
        events.push(holiday("dc", "Inauguration Day", jan20.getUTCDay() === 0 ? day(year, 1, 21) : jan20, "Presidential inauguration. A legal holiday for DC government under D.C. Code § 1-612.02.", DC_HOLIDAYS));
      }
      return events;
    },
    official: ["open-dc"],
  },
  courts: { courtListener: "dcd cadc" },
  federalRegister: "District of Columbia",
  weather: { nwsArea: "DC", geocode: { country: "US", admin1: "District of Columbia", name: "District of Columbia" } },
} satisfies PlaceConfig<"dc">;
