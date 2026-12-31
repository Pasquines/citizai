import type { PlaceConfig } from "./types";
import { day, easterSunday, holiday, nthWeekday, shift, type CivicDate } from "./dates";

const PR_HOLIDAYS = "https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/88-1969.pdf";
const PR_POLITICAL_CODE = "https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/0-1902.pdf";
const PR_THREE_KINGS = "https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/3-1931.pdf";

export default {
  code: "pr",
  slug: "puerto-rico",
  name: { en: "Puerto Rico", es: "Puerto Rico" },
  timeZone: "America/Puerto_Rico",
  matches: /\b(puerto rico)\b|(?:^|,\s*)pr$/,
  languages: { official: ["es", "en"], law: "Act No. 1 of January 28, 1993", source: "https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/2-ingles/1-1993.pdf" },
  news: { sheetNames: ["Puerto Rico"] },
  legislature: {
    name: "Puerto Rico Legislative Assembly",
    url: "https://www.oslpr.org/",
    officialHosts: ["oslpr.org", "senado.pr.gov", "camara.pr.gov"],
    importer: "puerto-rico",
  },
  calendar: {
    slug: "puerto-rico",
    name: "Puerto Rico",
    dates(year: number): CivicDate[] {
      const easter = easterSunday(year);
      const events: CivicDate[] = [
        {
          // Ley Núm. 9 de 9 de abril de 1954, sección 1.
          title: "Puerto Rico Legislative Assembly: first ordinary session opens",
          description: `Runs through June 30, ${year}. Set by Act No. 9 of 1954; a joint resolution can change a session's limits.`,
          date: nthWeekday(year, 1, 1, 2),
          type: "Government Meeting",
          url: "https://www.oslpr.org/",
          jurisdiction: "pr",
        },
        {
          title: "Puerto Rico Legislative Assembly: first ordinary session ends",
          description: "Last day of the January–June ordinary session under Act No. 9 of 1954, unless extended.",
          date: day(year, 6, 30),
          type: "Government Meeting",
          url: "https://www.oslpr.org/",
          jurisdiction: "pr",
        },
        holiday("pr", "Día de las Mujeres y Hombres Próceres de Puerto Rico", nthWeekday(year, 2, 1, 3), "Honors Puerto Rico's notable figures, observed with Presidents Day under Act No. 88 of 1969.", PR_HOLIDAYS),
        holiday("pr", "Día de la Abolición de la Esclavitud", day(year, 3, 22), "Marks the 1873 abolition of slavery in Puerto Rico. Legal holiday under Act No. 88 of 1969.", PR_HOLIDAYS),
        holiday("pr", "Día de la Constitución del Estado Libre Asociado", day(year, 7, 25), "Marks the 1952 Constitution of Puerto Rico. Legal holiday under Act No. 88 of 1969.", PR_HOLIDAYS),
        holiday("pr", "Día de Reyes", day(year, 1, 6), "Three Kings Day. Legal holiday under Act No. 3 of March 27, 1931 (1 L.P.R.A. § 74).", PR_THREE_KINGS),
        holiday("pr", "Viernes Santo", shift(easter, -2), "Good Friday. Legal holiday under Article 387 of the Political Code of 1902 (1 L.P.R.A. § 71).", PR_POLITICAL_CODE),
        holiday("pr", "Día de la Puertorriqueñidad", day(year, 11, 19), "Legal holiday under Act No. 88 of 1969. The governor can move holidays by proclamation issued by January 15.", PR_HOLIDAYS),
      ];
      // Puerto Rico holds no second ordinary session in general-election years (every fourth year: 2028, 2032…).
      if (year % 4 !== 0) {
        const thirdThursdayNov = nthWeekday(year, 11, 4, 3);
        events.push(
          {
            title: "Puerto Rico Legislative Assembly: second ordinary session opens",
            description: "Opens the third Monday in August under Act No. 9 of 1954 and runs to the Tuesday before the third Thursday in November.",
            date: nthWeekday(year, 8, 1, 3),
            type: "Government Meeting",
            url: "https://www.oslpr.org/",
            jurisdiction: "pr",
          },
          {
            title: "Puerto Rico Legislative Assembly: second ordinary session ends",
            description: "Last day of the August–November ordinary session under Act No. 9 of 1954, unless extended.",
            date: day(year, 11, thirdThursdayNov.getUTCDate() - 2),
            type: "Government Meeting",
            url: "https://www.oslpr.org/",
            jurisdiction: "pr",
          },
        );
      }
      return events;
    },
  },
  courts: { courtListener: "prd ca1" },
  federalRegister: "Puerto Rico",
  weather: { nwsArea: "PR", geocode: { country: "PR", name: "Puerto Rico" } },
} satisfies PlaceConfig<"pr">;
