import type { PlaceConfig } from "./types";

export default {
  code: "us",
  slug: "united-states",
  name: { en: "United States (federal)", es: "Estados Unidos (federal)" },
  timeZone: "America/New_York",
  matches: null,
  languages: null,
  news: { sheetNames: ["US Federal"] },
  legislature: {
    name: "U.S. Congress",
    url: "https://www.congress.gov/",
    officialHosts: ["congress.gov", "house.gov", "senate.gov"],
    importer: "congress",
  },
  calendar: {
    slug: "national",
    name: "United States (national dates only)",
  },
  courts: { courtListener: "scotus" },
  federalRegister: null,
  weather: null,
} satisfies PlaceConfig<"us">;
