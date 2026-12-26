// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DC_SOURCES, dcMayor } from "./dc-officials";

describe("DC mayor", () => {
  it("shows the mayor and the mayor-elect until noon on Jan. 2, 2027", () => {
    expect(dcMayor(Date.parse("2026-12-26T12:00:00Z")).map(o => [o.name, o.title])).toEqual([
      ["Muriel Bowser", "Mayor of the District of Columbia"],
      ["Janeese Lewis George", "Mayor-elect, takes office Jan. 2, 2027"],
    ]);
    expect(dcMayor(Date.parse("2027-01-02T16:59:00Z"))).toHaveLength(2);
  });
  it("then only the new mayor, sourced to the certified results", () => {
    expect(dcMayor(Date.parse("2027-01-02T17:00:00Z"))).toEqual([
      { name: "Janeese Lewis George", title: "Mayor of the District of Columbia", website: DC_SOURCES.mayor, source: DC_SOURCES.results2026 },
    ]);
  });
});
