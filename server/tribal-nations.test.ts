// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  TRIBAL_SOURCES, clearTribalDirectoryCache, directoryTribe, myTribalNations, tribalAreas, tribeForArea, type DirectoryTribe,
} from "./tribal-nations";

// Rows as the BIA Tribal Leaders Directory feature service returned them on Dec. 26, 2026 (fields trimmed).
const row = (tribefullname: string, tribeshortname: string, state: string, firstname: string, lastname: string, website: string, extra: Record<string, unknown> = {}) =>
  ({ attributes: { tribefullname, tribeshortname, state, firstname, lastname, suffix: null, jobtitle: "Chief", email: null, phone: null, website, ...extra } });
const directory = {
  features: [
    row("Chickahominy Indian Tribe", "Chickahominy", "Virginia", "Stephen", "Adkins", "https://www.chickahominytribe.org/",
      { email: "Stephen.Adkins@chickhominytribe.org; info@chickahominytribe.org", phone: "804-829-2027", middlename: "R," }),
    row("Chickahominy Indian Tribe—Eastern Division", "Chickahominy—Eastern Division", "Virginia", "Joanne", "Howard", "https://www.cied.org/"),
    row("Pamunkey Indian Tribe", "Pamunkey", "Virginia", "Kevin", "Brown", "https://www.pamunkey.org/"),
    row("Rappahannock Tribe, Inc.", "Rappahannock", "Virginia", "G.", "Richardson", "https://www.rappahannocktribe.org/"),
    row("Upper Mattaponi Tribe", "Upper Mattaponi", "Virginia", "W. Frank", "Adams", "https://umitribe.org/"),
    row("Navajo Nation, Arizona, New Mexico, & Utah", "Navajo Nation", "Arizona", "A", "B", "www.navajo-nsn.gov"),
  ],
};
const tribes = directory.features.map(f => directoryTribe(f.attributes)!) as DirectoryTribe[];

const census = (layers: Record<string, string>) =>
  ({ result: { geographies: Object.fromEntries(Object.entries(layers).map(([layer, NAME]) => [layer, [{ NAME }]])) } });

function fakeFetch(routes: Record<string, unknown>) {
  return vi.fn(async (input: string) => {
    const url = String(input);
    const key = Object.keys(routes).sort((a, b) => b.length - a.length).find(prefix => url.startsWith(prefix));
    if (!key) return new Response("not found", { status: 404 });
    return new Response(JSON.stringify(routes[key]));
  });
}
const geocoder = (lat: number, lon: number, admin1: string) => ({ results: [{ name: "x", latitude: lat, longitude: lon, admin1 }] });

beforeEach(() => clearTribalDirectoryCache());

describe("directory rows", () => {
  it("keeps the first valid email, skips partial middle names and makes websites links", () => {
    expect(tribes[0]).toEqual({
      name: "Chickahominy Indian Tribe", shortName: "Chickahominy", state: "Virginia", leader: "Stephen Adkins", title: "Chief",
      email: "Stephen.Adkins@chickhominytribe.org", phone: "804-829-2027", website: "https://www.chickahominytribe.org/",
    });
    expect(tribes[5].website).toBe("https://www.navajo-nsn.gov/");
  });
});

describe("matching Census areas to tribes", () => {
  it("picks the tribe whose distinguishing words all appear, preferring the most specific", () => {
    expect(tribeForArea("Chickahominy TDSA", tribes)?.name).toBe("Chickahominy Indian Tribe");
    expect(tribeForArea("Eastern Chickahominy TDSA", tribes)?.name).toBe("Chickahominy Indian Tribe—Eastern Division");
    expect(tribeForArea("Pamunkey (state) Reservation", tribes)?.name).toBe("Pamunkey Indian Tribe");
    expect(tribeForArea("Rappahannock Trust Land", tribes)?.name).toBe("Rappahannock Tribe, Inc.");
    expect(tribeForArea("Navajo Nation Reservation", tribes)?.name).toBe("Navajo Nation, Arizona, New Mexico, & Utah");
  });
  it("matches nothing rather than guessing", () => {
    // Mattaponi is recognized by Virginia only; Upper Mattaponi is a different tribe.
    expect(tribeForArea("Mattaponi (state) Reservation", tribes)).toBeNull();
    expect(tribeForArea("Sappony SDTSA", tribes)).toBeNull();
  });
  it("reads every tribal layer the Census Geocoder returns, and ignores the rest", () => {
    expect(tribalAreas(census({
      "State American Indian Reservations": "Pamunkey (state) Reservation",
      "Tribal Designated Statistical Areas": "Chickahominy TDSA",
      "Tribal Census Tracts": "Tribal Census Tract T001",
      "Counties": "King William County",
    }).result.geographies)).toEqual([
      { name: "Pamunkey (state) Reservation", kind: "State reservation" },
      { name: "Chickahominy TDSA", kind: "Tribal-designated statistical area" },
    ]);
  });
});

describe("myTribalNations", () => {
  it("covers DC, Maryland and Virginia readers only", async () => {
    expect(await myTribalNations({ location: "Ponce, PR" }, fakeFetch({}) as any)).toEqual({ status: "not-covered" });
    expect(await myTribalNations({ location: null }, fakeFetch({}) as any)).toEqual({ status: "not-covered" });
  });

  it("Virginia: the tribal area at the town's center, the state's tribes, and state-only tribes", async () => {
    const fetchImpl = fakeFetch({
      "https://geocoding-api.open-meteo.com": geocoder(37.5722, -77.0047, "Virginia"),
      "https://geocoding.geo.census.gov": census({ "State American Indian Reservations": "Pamunkey (state) Reservation" }),
      [TRIBAL_SOURCES.directoryData]: directory,
    });
    const result = await myTribalNations({ location: "King William, VA" }, fetchImpl as any);
    if (result.status !== "found") throw new Error("expected found");
    expect(result).toMatchObject({ place: "va", state: "Virginia", located: true, basis: "town" });
    expect(result.areas).toEqual([{ name: "Pamunkey (state) Reservation", kind: "State reservation", tribe: "Pamunkey Indian Tribe" }]);
    expect(result.tribes?.map(t => t.name)).toEqual([
      "Chickahominy Indian Tribe", "Chickahominy Indian Tribe—Eastern Division", "Pamunkey Indian Tribe", "Rappahannock Tribe, Inc.", "Upper Mattaponi Tribe",
    ]);
    expect(result.stateOnly?.names).toEqual(["Mattaponi", "Cheroenhaka (Nottoway)", "Nottoway of Virginia", "Patawomeck"]);
    // Nothing about the reader goes to BIA: the directory request is the same for everyone.
    const biaCall = fetchImpl.mock.calls.map(([url]) => String(url)).find(url => url.startsWith(TRIBAL_SOURCES.directoryData));
    expect(biaCall).not.toMatch(/King|William|37\.|77\./);
  });

  it("Maryland: no tribe has an office there; the state-recognized tribes are listed", async () => {
    const result = await myTribalNations({ location: "Annapolis, MD" }, fakeFetch({
      "https://geocoding-api.open-meteo.com": geocoder(38.9784, -76.4922, "Maryland"),
      "https://geocoding.geo.census.gov": census({ "Counties": "Anne Arundel County" }),
      [TRIBAL_SOURCES.directoryData]: directory,
    }) as any);
    if (result.status !== "found") throw new Error("expected found");
    expect(result.areas).toEqual([]);
    expect(result.tribes).toEqual([]);
    expect(result.stateOnly?.names).toEqual(["Piscataway Indian Nation", "Piscataway Conoy Tribe", "Accohannock Tribe"]);
  });

  it("Spanish: kinds of area and source names follow the reader's language", async () => {
    const result = await myTribalNations({ location: "King William, VA", language: "es" }, fakeFetch({
      "https://geocoding-api.open-meteo.com": geocoder(37.5722, -77.0047, "Virginia"),
      "https://geocoding.geo.census.gov": census({ "State American Indian Reservations": "Pamunkey (state) Reservation" }),
      [TRIBAL_SOURCES.directoryData]: directory,
    }) as any);
    if (result.status !== "found") throw new Error("expected found");
    expect(result.areas[0]).toEqual({ name: "Pamunkey (state) Reservation", kind: "Reserva estatal", tribe: "Pamunkey Indian Tribe" });
    expect(result.stateOnly?.source.label).toBe("Secretaría del Commonwealth de Virginia");
  });

  it("DC: no state list; a directory that can't be reached shows as unavailable, not empty", async () => {
    const result = await myTribalNations({ location: "Washington, DC" }, fakeFetch({
      "https://geocoding-api.open-meteo.com": geocoder(38.9, -77.03, "District of Columbia"),
      "https://geocoding.geo.census.gov": census({}),
    }) as any);
    if (result.status !== "found") throw new Error("expected found");
    expect(result).toMatchObject({ place: "dc", located: true, tribes: null, stateOnly: null, areas: [] });
  });

  it("a state name alone still lists the state's tribes, without an area", async () => {
    const result = await myTribalNations({ location: "Virginia" }, fakeFetch({ [TRIBAL_SOURCES.directoryData]: directory }) as any);
    if (result.status !== "found") throw new Error("expected found");
    expect(result).toMatchObject({ located: false, basis: null, areas: [] });
    expect(result.tribes).toHaveLength(5);
  });
});
