// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearRepresentativesCache, districtFromCensus, myOfficials, parseHouse, parseSenate, HOUSE_XML, SENATE_XML } from "./representatives";

const house = `<MemberData><members>
<member><statedistrict>MD08</statedistrict><member-info><official-name>Jamie Raskin</official-name><party>D</party>
<state postal-code="MD"><state-fullname>Maryland</state-fullname></state><district>8th</district><phone>(202) 225-5341</phone></member-info></member>
<member><statedistrict>MD05</statedistrict><member-info><official-name>Steny H. Hoyer</official-name><party>D</party>
<state postal-code="MD"><state-fullname>Maryland</state-fullname></state><district>5th</district><phone>(202) 225-4131</phone></member-info></member>
<member><statedistrict>PR00</statedistrict><member-info><official-name>Pablo José Hernández</official-name><party>D</party>
<state postal-code="PR"><state-fullname>Puerto Rico</state-fullname></state><district>Resident Commissioner</district><phone>(202) 225-2615</phone></member-info></member>
<member><statedistrict>AQ00</statedistrict><member-info><official-name>Aumua Amata Coleman Radewagen</official-name><party>R</party>
<state postal-code="AS"><state-fullname>American Samoa</state-fullname></state><district>Delegate</district><phone>(202) 225-8577</phone></member-info></member>
<member><statedistrict>TX23</statedistrict><member-info><official-name/><party/></member-info></member>
</members></MemberData>`;
const senate = `<contact_information>
<member><first_name>Chris</first_name><last_name>Van Hollen</last_name><party>D</party><state>MD</state><phone>(202) 224-4654</phone><email>https://www.vanhollen.senate.gov/contact/email</email><website>https://www.vanhollen.senate.gov</website></member>
<member><first_name>Tim</first_name><last_name>Kaine</last_name><party>D</party><state>VA</state><phone>(202) 224-4024</phone><email>https://www.kaine.senate.gov/contact</email><website>https://www.kaine.senate.gov/</website></member>
</contact_information>`;

const census = (district: string) => ({ result: { geographies: { "120th Congressional Districts": [{ BASENAME: district }] } } });

function fakeFetch(routes: Record<string, unknown>) {
  return vi.fn(async (url: string) => {
    const key = Object.keys(routes).find(prefix => String(url).startsWith(prefix));
    if (!key) return new Response("not found", { status: 404 });
    const body = routes[key];
    return new Response(typeof body === "string" ? body : JSON.stringify(body));
  });
}

describe("official member lists", () => {
  beforeEach(() => clearRepresentativesCache());

  it("reads the Clerk's and the Senate's lists, skipping vacancies", () => {
    expect(parseHouse(house).map(m => m.stateDistrict)).toEqual(["MD08", "MD05", "PR00", "AQ00"]);
    expect(parseSenate(senate)[0]).toMatchObject({ name: "Chris Van Hollen", state: "MD", contactUrl: "https://www.vanhollen.senate.gov/contact/email" });
  });

  it("reads the congressional district whatever the Congress number", () => {
    expect(districtFromCensus(census("8"))).toBe("8");
    expect(districtFromCensus({ result: { geographies: {} } })).toBeNull();
  });

  it("gives Maryland readers their senators and the representative for their ZIP's district", async () => {
    const fetchMock = fakeFetch({
      [HOUSE_XML]: house, [SENATE_XML]: senate,
      "https://api.zippopotam.us/us/20910": { places: [{ latitude: "38.9982", longitude: "-77.0338" }] },
      "https://geocoding.geo.census.gov/geocoder/geographies/coordinates": census("8"),
    });
    const result = await myOfficials({ location: "Silver Spring, Maryland", zipCode: "20910" }, fetchMock as any);
    expect(result.basis).toBe("zip");
    expect(result.officials.map(o => o.name)).toEqual(["Chris Van Hollen", "Jamie Raskin"]);
    expect(result.officials[1].office).toBe("US Representative, 8th District");
  });

  it("gives territory readers their member of the House without a lookup", async () => {
    const fetchMock = fakeFetch({ [HOUSE_XML]: house, [SENATE_XML]: senate });
    const pr = await myOfficials({ location: "Boqueron, Puerto Rico" }, fetchMock as any);
    expect(pr.officials).toEqual([expect.objectContaining({ name: "Pablo José Hernández", office: "US House Resident Commissioner" })]);
    const as = await myOfficials({ location: "Pago Pago, American Samoa" }, fetchMock as any);
    expect(as.officials[0]).toMatchObject({ name: "Aumua Amata Coleman Radewagen", office: "US House Delegate" });
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("census"))).toBe(false);
  });

  it("still lists senators when the district can't be found", async () => {
    const fetchMock = fakeFetch({ [HOUSE_XML]: house, [SENATE_XML]: senate });
    const result = await myOfficials({ location: "Maryland" }, fetchMock as any);
    expect(result.basis).toBe("none");
    expect(result.officials.map(o => o.office)).toEqual(["US Senator"]);
  });
});
