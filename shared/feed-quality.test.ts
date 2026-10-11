import { describe, expect, it } from "vitest";
import { articleSnippet, cleanArticleText, inferArticleTopics, sortNewestFirst } from "./feed-quality";

describe("RSS text quality", () => {
  it("removes markup, full HTML entities, and WordPress syndication boilerplate", () => {
    expect(cleanArticleText("<p>News &amp; updates &#8212; from San&nbsp;Juan.</p><p>The post <a>Title</a> appeared first on <a>Site</a>.</p>"))
      .toBe("News & updates — from San Juan.");
    expect(cleanArticleText("&#x1F30E; &eacute; &amp;amp;")).toBe("🌎 é &");
    expect(cleanArticleText("<script>bad()</script><style>hidden</style>Real news")).toBe("Real news");
  });

  it("handles the Spanish WordPress footer without exposing boilerplate", () => {
    expect(articleSnippet("Noticias de hoy. La entrada Noticias apareció primero en Sitio.")).toBe("Noticias de hoy.");
  });

  it("truncates at a complete word and uses one ellipsis", () => {
    expect(articleSnippet("One two extraordinary final words", 18)).toBe("One two…");
    expect(articleSnippet("One two three four", 14)).toBe("One two three…");
    expect(articleSnippet("Brief summary", 260)).toBe("Brief summary");
    expect(articleSnippet("LongUnbrokenWord", 5)).toBe("…");
  });
});

describe("conservative article topic evidence", () => {
  it("labels baseball as sports, never technology based on old tags or stems", () => {
    expect(inferArticleTopics("World Baseball Classic returns", "A new season begins."))
      .toEqual(["Sports & Recreation"]);
    expect(inferArticleTopics("Clásico Mundial de Béisbol", "Un gran partido."))
      .toEqual(["Sports & Recreation"]);
  });

  it("does not classify from generic substring collisions or a single incidental summary mention", () => {
    expect(inferArticleTopics("A spectacular update", "The team used software to publish their results.")).toEqual([]);
    expect(inferArticleTopics("A metropolitan celebration", "Parents enjoyed the event.")).toEqual([]);
  });

  it("requires clear headline evidence or multiple distinct supporting summary signals", () => {
    expect(inferArticleTopics("Artificial intelligence policy", "A new law")).toContain("Technology");
    expect(inferArticleTopics("An important update", "Schools prepare for new students.")).toContain("Education");
    expect(inferArticleTopics("Latest story", "The post Technology appeared first on Software News.")).toEqual([]);
  });
});

describe("feed recency", () => {
  it("sorts dates descending and leaves the input unchanged, with invalid dates last", () => {
    const stories = [
      { id: "old", publishedAt: "2026-03-01" },
      { id: "invalid", publishedAt: "bad date" },
      { id: "new", publishedAt: "2026-10-10" },
    ];
    expect(sortNewestFirst(stories).map(story => story.id)).toEqual(["new", "old", "invalid"]);
    expect(stories[0].id).toBe("old");
  });
});
