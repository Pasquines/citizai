import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { looksLikeJsonFeed, parseCivicFeed } from "./civic-feed";
import { parseCalendar } from "./calendar-import";

const example = readFileSync("docs/newsrooms/civic-feed.example.json", "utf8");
const now = new Date("2027-01-01T12:00:00Z");

describe("Citizai civic feed", () => {
  it("reads the documented example with no problems", () => {
    const result = parseCivicFeed(example, { now });
    expect(result.problems).toEqual([]);
    expect(result.title).toBe("Example Daily: civic calendar");
    expect(result.events.map(e => [e.title, e.date.toISOString().slice(0, 10), e.time, e.location])).toEqual([
      ["City Council budget hearing", "2027-01-12", "6:00 PM", "City Hall, Council Chamber, 100 Main St."],
      ["Due: Comments on the zoning rewrite", "2027-02-01", null, null],
    ]);
    // The newsroom's story is the link; the government's record is named in the description.
    expect(result.events[0].url).toBe("https://news.example.org/2027/01/council-budget-hearing");
    expect(result.events[0].description).toContain("Official record: https://council.example.gov/hearings/2027-01-12");
    expect(result.events[1].description).toContain("Agency: Planning Department.");
    expect(result.items[1]).toMatchObject({ kind: "comment_period", deadline: "2027-02-01", officialUrl: "https://planning.example.gov/zoning-rewrite" });
  });

  it("keeps the publisher's wall-clock time instead of converting it", () => {
    const feed = JSON.parse(example);
    feed.items[0]._citizai.starts_at = "2027-01-12T09:30:00+10:00"; // Guam time
    expect(parseCivicFeed(JSON.stringify(feed), { now }).events[0]).toMatchObject({ time: "9:30 AM" });
    expect(parseCivicFeed(JSON.stringify(feed), { now }).events[0].date.toISOString()).toBe("2027-01-12T00:00:00.000Z");
  });

  it("explains each problem in plain words and imports only complete, dated items", () => {
    const result = parseCivicFeed(JSON.stringify({
      version: "1",
      items: [
        { id: "a", title: "No extension" },
        { id: "b", title: "Bad kind", _citizai: { kind: "party", starts_at: "2027-01-05" } },
        { id: "c", title: "Bad date", _citizai: { kind: "meeting", starts_at: "Jan 5" } },
        { title: "No id", _citizai: { kind: "meeting", starts_at: "2027-01-05" } },
        { id: "e", title: "Undated notice", url: "not a link", _citizai: { kind: "notice" } },
        { id: "f", title: "Fine", _citizai: { kind: "closure", starts_at: "2027-01-06" } },
      ],
    }), { now });
    expect(result.problems).toEqual([
      'Set "version" to "https://jsonfeed.org/version/1.1".',
      'Add a "title" for the feed.',
      'Item 1: add a "_citizai" object; without it the item can\'t go on the calendar.',
      'Item 2: "_citizai.kind" must be one of meeting, hearing, comment_period, deadline, closure, election, notice.',
      'Item 3: "_citizai.starts_at" must be a date (2027-01-12) or a date and time with its offset (2027-01-12T18:00:00-04:00).',
      'Item 4: add an "id".',
      'Item 5: add "_citizai.starts_at" or "_citizai.deadline" to put it on the calendar.',
      'Item 5: "url" must be a full http or https link.',
    ]);
    expect(result.events.map(e => e.title)).toEqual(["Fine"]);
    expect(result.items).toHaveLength(6);
  });

  it("reports text that isn't a JSON object", () => {
    expect(parseCivicFeed("<html>").problems).toEqual(["This isn't valid JSON."]);
    expect(parseCivicFeed("[]").problems).toEqual(["The feed must be a JSON object."]);
  });

  it("is recognized by calendar import next to .ics and RSS", async () => {
    expect(looksLikeJsonFeed(example)).toBe(true);
    expect(looksLikeJsonFeed('{"items": []}')).toBe(false);
    const parsed = await parseCalendar(example, { now });
    expect(parsed.kind).toBe("json");
    expect(parsed.events).toHaveLength(2);
    expect(parsed).not.toHaveProperty("problems");
  });
});
