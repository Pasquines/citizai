import { describe, expect, it, vi } from "vitest";
import type { Article } from "@shared/schema";
import { matchArticleInterests, noteKeywords, rankPersonalizedArticles } from "./article-personalization";

vi.mock("./db", () => ({ db: undefined }));
import { MemStorage } from "./storage";

const story = (id: string, overrides: Partial<Article> = {}): Article => ({
  id, title: "Latest update", summary: "News from the region", source: "Daily News",
  url: `https://example.com/${id}`, publishedAt: new Date("2026-09-01"),
  language: "en", isEvent: false, matchedInterests: [],
  ...overrides,
});

describe("personalized RSS ranking", () => {
  it("does not empty the feed when interests and preferred newsrooms don't intersect", () => {
    const housing = story("housing", { title: "Affordable housing opens", source: "Other News" });
    const preferred = story("preferred", { source: "Selected Newsroom" });
    const ranked = rankPersonalizedArticles([preferred, housing], {
      interests: ["Housing"], location: "Testville",
    }, ["Selected Newsroom"]);
    expect(ranked.map(article => article.id)).toEqual(["housing", "preferred"]);
  });

  it("recognizes content even if stored tags are missing, and normalizes interests", () => {
    const school = story("school", { title: "New school opens", matchedInterests: null });
    expect(rankPersonalizedArticles([story("other"), school], {
      interests: [" education "], location: null,
    })[0].id).toBe("school");
    expect(matchArticleInterests("Hospital opens", "Medical services")).toContain("Healthcare");
  });

  it("puts recency before local relevance without mutating input", () => {
    const input = [
      story("old"),
      story("new", { publishedAt: new Date("2026-09-02") }),
      story("local", { title: "Testville update" }),
    ];
    expect(rankPersonalizedArticles(input, { interests: [], location: "Testville" })
      .map(article => article.id)).toEqual(["new", "local", "old"]);
    expect(input.map(article => article.id)).toEqual(["old", "new", "local"]);
  });

  it("returns recent stories rather than claiming onboarding is incomplete when nothing matches", () => {
    expect(rankPersonalizedArticles([story("recent")], {
      interests: ["Housing"], location: "Testville",
    }, ["Unavailable newsroom"])).toHaveLength(1);
  });

  it("still respects explicit feed-type filters in storage", async () => {
    const storage = new MemStorage();
    const user = await storage.createUser({ email: "feed-test@example.com", interests: ["Housing"] });
    await storage.createArticle(story("housing", { title: "Housing prices change" }));
    await storage.createArticle(story("environment", { title: "Climate policy approved" }));
    const feed = await storage.getPersonalizedArticles(user.id, 20, ["Unavailable newsroom"], ["environmental"]);
    expect(feed.map(article => article.id)).toEqual(["environment"]);
  });

  it("never promotes a highly relevant 24-day or months-old story above fresh news", () => {
    const newest = story("newest", { publishedAt: new Date("2026-10-10") });
    const recent = story("recent", { publishedAt: new Date("2026-10-09") });
    const old = ["2026-09-17", "2026-04-10", "2026-03-10"].map((date, index) =>
      story(`old-${index}`, { title: "Testville housing policy", source: "Preferred",
        publishedAt: new Date(date), matchedInterests: ["Housing"] }));
    const result = rankPersonalizedArticles([...old, recent, newest], {
      interests: ["Housing"], location: "Testville",
    }, ["Preferred"]);
    expect(result.map(article => article.id)).toEqual(["newest", "recent", "old-0", "old-1", "old-2"]);
  });

  it("keeps Discover newest first regardless of insertion order", async () => {
    const storage = new MemStorage();
    await storage.createArticle(story("old"));
    await storage.createArticle(story("new", { publishedAt: new Date("2026-10-10") }));
    expect((await storage.getArticles()).map(article => article.id)).toEqual(["new", "old"]);
  });
});
describe("For You by where the reader lives", () => {
  const homes = new Map([
    ["guam daily post", "Guam"],
    ["wamu", "District of Columbia"],
    ["federal wire", "US Federal"],
    ["pasquines", "US Territories"],
    ["el nuevo día", "Puerto Rico"],
  ]);
  const at = (hour: number) => new Date(Date.UTC(2026, 11, 1, hour));

  it("keeps other places' newsrooms out of a Maryland reader's feed", () => {
    const feed = rankPersonalizedArticles([
      story("guam", { source: "Guam Daily Post", publishedAt: at(12) }),
      story("dc", { source: "WAMU", publishedAt: at(10) }),
      story("federal", { source: "Federal Wire", publishedAt: at(11) }),
      story("pasquines", { source: "Pasquines", publishedAt: at(9) }),
    ], { interests: [], location: "Hyattsville, Maryland" }, [], homes);
    expect(feed.map(a => a.id)).toEqual(["federal", "dc"]);
  });

  it("shows territory newsrooms to territory readers, local ones first within half a day", () => {
    const feed = rankPersonalizedArticles([
      story("federal", { source: "Federal Wire", publishedAt: at(12) }),
      story("pr", { source: "El Nuevo Día", publishedAt: at(4) }),
      story("pasquines", { source: "Pasquines", publishedAt: at(11) }),
      story("guam", { source: "Guam Daily Post", publishedAt: at(13) }),
    ], { interests: [], location: "San Juan, Puerto Rico" }, [], homes);
    expect(feed.map(a => a.id)).toEqual(["pr", "federal", "pasquines"]);
  });

  it("keeps a newsroom the reader chose, and stories that name their town", () => {
    const feed = rankPersonalizedArticles([
      story("chosen", { source: "Guam Daily Post", publishedAt: at(12) }),
      story("named", { source: "El Nuevo Día", title: "Hyattsville family returns to Ponce", publishedAt: at(11) }),
    ], { interests: [], location: "Hyattsville, Maryland" }, ["Guam Daily Post"], homes);
    expect(feed.map(a => a.id)).toEqual(["chosen", "named"]);
  });

  it("falls back to everything rather than an empty feed", () => {
    const feed = rankPersonalizedArticles([story("guam", { source: "Guam Daily Post" })],
      { interests: [], location: "Hyattsville, Maryland" }, [], homes);
    expect(feed).toHaveLength(1);
  });
});

describe("the reader's own note", () => {
  it("pulls plain keywords without filler words", () => {
    expect(noteKeywords("I rent, take the bus to DC, and follow school board meetings.")).toEqual(
      expect.arrayContaining(["rent", "take", "follow", "school", "board", "meetings"]))
    expect(noteKeywords("I rent, and the bus")).not.toContain("and")
    expect(noteKeywords(null)).toEqual([])
  })

  it("gives matching stories a head start of hours, not days", () => {
    const at = (hour: number) => new Date(Date.UTC(2026, 11, 1, hour))
    const feed = rankPersonalizedArticles([
      story("fresh", { publishedAt: at(12) }),
      story("bus", { title: "Bus routes change in January", publishedAt: at(8) }),
      story("old-bus", { title: "Bus fares", publishedAt: new Date(Date.UTC(2026, 10, 20)) }),
    ], { interests: [], location: null, aboutMe: "I ride the bus every day" })
    expect(feed.map(a => a.id)).toEqual(["bus", "fresh", "old-bus"])
  })
})

describe("feed order choice", () => {
  it("'Just the latest' shows every newsroom, newest first", async () => {
    const storage = new MemStorage();
    const user = await storage.createUser({ email: "latest@example.com", location: "Hyattsville, Maryland" });
    await storage.updateUserPreferences(user.id, { feedOrder: "latest", location: "Hyattsville, Maryland" });
    await storage.createArticle(story("guam", { source: "Guam Daily Post", publishedAt: new Date("2026-12-01T12:00Z") }));
    await storage.createArticle(story("dc", { source: "WAMU", publishedAt: new Date("2026-12-01T10:00Z") }));
    const homes = new Map([["guam daily post", "Guam"], ["wamu", "District of Columbia"]]);
    expect((await storage.getPersonalizedArticles(user.id, 20, [], undefined, homes)).map(a => a.id)).toEqual(["guam", "dc"]);
    await storage.updateUserPreferences(user.id, { feedOrder: "tailored" });
    expect((await storage.getPersonalizedArticles(user.id, 20, [], undefined, homes)).map(a => a.id)).toEqual(["dc"]);
  });
});
