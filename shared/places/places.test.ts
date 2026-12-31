import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { PLACES, PUBLIC_PLACES, placeByCode, placeForSheetName } from "./index";
import { jurisdictions, locationJurisdiction, officialHosts } from "../legislation";

const folder = dirname(fileURLToPath(import.meta.url));

describe("place configs", () => {
  it("lists every place file in index.ts", () => {
    const files = readdirSync(folder).filter(f => f.endsWith(".ts") && !f.endsWith(".test.ts") && !["index.ts", "types.ts", "dates.ts"].includes(f));
    expect(files.map(f => f.replace(/\.ts$/, "")).sort()).toEqual(PLACES.map(p => p.code).sort());
  });

  it("gives each place a unique code, address and calendar feed, and a real time zone", () => {
    for (const key of ["code", "slug"] as const) expect(new Set(PLACES.map(p => p[key])).size).toBe(PLACES.length);
    expect(new Set(PLACES.map(p => p.calendar.slug)).size).toBe(PLACES.length);
    for (const place of PLACES) expect(() => new Intl.DateTimeFormat("en-US", { timeZone: place.timeZone })).not.toThrow();
    for (const place of PLACES) for (const date of "dates" in place.calendar ? place.calendar.dates(2027) : []) expect(date.jurisdiction).toBe(place.code);
  });

  it("drives the place list, legislature hosts and location matching", () => {
    expect([...jurisdictions].sort()).toEqual(["as", "dc", "gu", "md", "mp", "pr", "us", "va", "vi"]);
    expect(officialHosts).toEqual(expect.arrayContaining(["congress.gov", "dccouncil.gov", "oslpr.org", "legvi.org", "guamlegislature.gov", "cnmileg.net", "asfono.gov", "mgaleg.maryland.gov", "lis.virginia.gov"]));
    expect(locationJurisdiction("Washington, DC")).toBe("dc");
    expect(locationJurisdiction("Hagåtña, Guam")).toBe("gu");
    expect(locationJurisdiction("Mayagüez, PR")).toBe("pr");
    expect(locationJurisdiction("Charleston, West Virginia")).toBeNull();
    expect(locationJurisdiction("Arlington, VA")).toBe("va");
    expect(placeForSheetName("US Federal")).toBe("us");
    expect(placeForSheetName("district of columbia")).toBe("dc");
    expect(placeForSheetName("US Territories")).toBeNull();
    expect(placeByCode("mp")?.languages?.official).toEqual(["ch", "cal", "en"]);
    expect(PUBLIC_PLACES.find(p => p.code === "vi")?.name.es).toBe("Islas Vírgenes de EE. UU.");
  });
});
