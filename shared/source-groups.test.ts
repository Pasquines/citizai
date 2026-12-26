import { describe, expect, it } from "vitest";
import { groupSourcesForPlace } from "./source-groups";

const sources = [
  { id: "pasquines", name: "Pasquines", jurisdiction: "US Territories" },
  { id: "google_news_civic", name: "Google News - U.S. Civic Info", jurisdiction: "US Federal" },
  { id: "noticel", name: "NotiCel", jurisdiction: "Puerto Rico" },
  { id: "guam_daily_post", name: "The Guam Daily Post", jurisdiction: "Guam" },
  { id: "wamu", name: "WAMU", jurisdiction: "District of Columbia" },
  { id: "claridad", name: "Claridad", jurisdiction: "Puerto Rico" },
  { id: "pacific_daily_news", name: "Pacific Daily News", jurisdiction: "Guam" },
];

describe("groupSourcesForPlace", () => {
  it("keeps Pasquines first, then the reader's place, national, and everywhere else by place", () => {
    const groups = groupSourcesForPlace(sources, "Hagåtña, Guam");
    expect(groups.pinned.map(s => s.id)).toEqual(["pasquines"]);
    expect(groups.place).toBe("Guam");
    expect(groups.local.map(s => s.id)).toEqual(["guam_daily_post", "pacific_daily_news"]);
    expect(groups.national.map(s => s.id)).toEqual(["google_news_civic"]);
    expect(groups.elsewhere).toEqual([
      { place: "Puerto Rico", sources: [sources[2], sources[5]] },
      { place: "District of Columbia", sources: [sources[4]] },
    ]);
  });

  it("puts every place under elsewhere when the reader's place has no newsrooms yet", () => {
    const groups = groupSourcesForPlace(sources, "Austin, Texas");
    expect(groups.place).toBeNull();
    expect(groups.local).toEqual([]);
    expect(groups.elsewhere.map(g => g.place)).toEqual(["Puerto Rico", "Guam", "District of Columbia"]);
  });

  it("reads Spanish place names", () => {
    expect(groupSourcesForPlace(sources, "Cabo Rojo, Puerto Rico").local.map(s => s.id)).toEqual(["noticel", "claridad"]);
  });
});
