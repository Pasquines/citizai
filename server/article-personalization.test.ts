import { describe, expect, it, vi } from "vitest";
import type { Article } from "@shared/schema";
import { matchArticleInterests, rankPersonalizedArticles } from "./article-personalization";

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

  it("boosts local news and sorts equal matches by recency without mutating input", () => {
    const input = [
      story("old"),
      story("new", { publishedAt: new Date("2026-09-02") }),
      story("local", { title: "Testville update" }),
    ];
    expect(rankPersonalizedArticles(input, { interests: [], location: "Testville" })
      .map(article => article.id)).toEqual(["local", "new", "old"]);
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
});