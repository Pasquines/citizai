import { describe, expect, it, vi } from "vitest";
vi.mock("./db", () => ({ db: undefined }));
import { socialFeedUrl, titleFromText } from "./social-feeds";
import { discoverFeed } from "./custom-sources";

const publicDns = async () => ["93.184.216.34"];
// Bluesky's profile RSS as served on Dec. 26, 2026: items have a link, description, date and guid, but no title.
const bskyRss = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>@citiz.ai - Citizai</title><link>https://bsky.app/profile/citiz.ai</link>
<item><link>https://bsky.app/profile/citiz.ai/post/3n5h27bquk52k</link><description>Public comment closes Friday.</description><pubDate>24 Dec 2026 21:39 +0000</pubDate><guid isPermaLink="false">at://did:plc:x/app.bsky.feed.post/3n5h27bquk52k</guid></item></channel></rss>`;

describe("Bluesky and Mastodon profiles as sources", () => {
  it("turns profile addresses and handles into their RSS feeds", () => {
    expect(socialFeedUrl("https://bsky.app/profile/citiz.ai")).toBe("https://bsky.app/profile/citiz.ai/rss");
    expect(socialFeedUrl("bsky.app/profile/NoticiasPR.bsky.social/post/abc")).toBe("https://bsky.app/profile/noticiaspr.bsky.social/rss");
    expect(socialFeedUrl("@citiz.ai")).toBe("https://bsky.app/profile/citiz.ai/rss");
    expect(socialFeedUrl("noticiaspr.bsky.social")).toBe("https://bsky.app/profile/noticiaspr.bsky.social/rss");
    expect(socialFeedUrl("@Citizai@mastodon.social")).toBe("https://mastodon.social/@Citizai.rss");
    expect(socialFeedUrl("https://mastodon.social/@Citizai")).toBe("https://mastodon.social/@Citizai.rss");
  });
  it("leaves other addresses to normal feed discovery", () => {
    expect(socialFeedUrl("https://www.youtube.com/@citizai")).toBeNull();
    expect(socialFeedUrl("https://www.threads.com/@citizai")).toBeNull();
    expect(socialFeedUrl("https://pasquines.us/feed/")).toBeNull();
    expect(socialFeedUrl("citiz.ai")).toBeNull();
    expect(socialFeedUrl("someone@example.org/path")).toBeNull();
  });
  it("adds a Bluesky profile by its handle, named as Bluesky names the feed", async () => {
    const fetcher = async (url: string) => {
      if (url === "https://bsky.app/profile/citiz.ai/rss") return { text: bskyRss, contentType: "application/rss+xml", finalUrl: url };
      throw new Error("404");
    };
    expect(await discoverFeed("@citiz.ai", fetcher, publicDns)).toEqual({ url: "https://bsky.app/profile/citiz.ai/rss", name: "@citiz.ai - Citizai" });
    // A handle that has no feed isn't treated as a website address.
    expect(await discoverFeed("@nobody.example", async () => { throw new Error("404"); }, publicDns)).toBeNull();
  });
});

describe("headlines for posts without one", () => {
  it("uses the post's text: short posts whole, long ones to the first sentence or a word break", () => {
    expect(titleFromText("<p>Public comment closes Friday.</p>")).toBe("Public comment closes Friday.");
    expect(titleFromText("The Legislature meets Monday at 10 a.m. to vote on the budget. Watch live on the Legislature's channel, or read the bill text and the committee report before then."))
      .toBe("The Legislature meets Monday at 10 a.m. to vote on the budget.");
    const long = titleFromText("word ".repeat(60));
    expect(long?.endsWith("…")).toBe(true);
    expect(long!.length).toBeLessThanOrEqual(121);
    expect(titleFromText("   ")).toBeNull();
  });
});
