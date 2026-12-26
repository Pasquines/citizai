# Civic feed format

A civic feed lets a newsroom or public office share meetings, hearings, comment periods, deadlines, closures and other civic dates in a form Citizai can put on residents' calendars. It's a [JSON Feed 1.1](https://jsonfeed.org/version/1.1) with one extra object per item, `_citizai`. Any app that reads JSON Feed can still read it.

## How Citizai uses it

- Readers add the feed's link in the civic calendar (**Import**, then **Link**), as they would an `.ics` or RSS link. Linked calendars refresh every six hours, and imported events are visible only to the reader who added them.
- Items with a kind and a date go on the calendar. The item's `url` (your story) is the link; the government's record and the agency are named in the description.
- Citizai stores only what the feed says. Nothing is rewritten by AI.

## Check your feed

Paste the feed's link into the checker on [citiz.ai/partners/newsrooms](https://citiz.ai/partners/newsrooms). It lists how many items would go on the calendar and explains any problem. It saves nothing.

Developers can call the same check: `POST https://citiz.ai/api/civic-feed/check` with `{"url": "https://…"}`. The answer has `title`, `calendarEvents`, `items` and `problems`.

## Citizai's own civic calendars

Citizai publishes its civic calendar for each place in this format and as iCalendar: holidays, legislative sessions, elections and deadlines, each with its official source. They're listed at [citiz.ai/feeds](https://citiz.ai/feeds), for example `https://citiz.ai/feeds/calendar/puerto-rico.json` and `https://citiz.ai/feeds/calendar/puerto-rico.ics`. Newsrooms can subscribe, embed them or republish the dates, linking to each source.

## Fields

Feed: the usual JSON Feed fields. `version` must be `https://jsonfeed.org/version/1.1`, and `title` is required.

Each item:

| Field | Required | What it is |
|---|---|---|
| `id` | Yes | A stable, unique ID. Keep it the same when you update the item. |
| `title` | Yes | What residents will see on the calendar. |
| `url` | No | Your story about it. |
| `content_text` or `summary` | No | A short explanation in plain words. |
| `_citizai.kind` | Yes | One of `meeting`, `hearing`, `comment_period`, `deadline`, `closure`, `election`, `notice`. |
| `_citizai.starts_at` | One of these two | When it starts: a date (`2027-01-12`) or a date and time with its offset (`2027-01-12T18:00:00-04:00`). |
| `_citizai.deadline` | One of these two | When something is due, same formats. Shown as "Due: …" when there's no start. |
| `_citizai.ends_at` | No | When it ends. |
| `_citizai.location` | No | `{ "name": "…", "address": "…" }` |
| `_citizai.agency` | No | The office responsible. |
| `_citizai.official_url` | No | The government's own page or record. |

Times keep the clock time you write: `18:00-04:00` shows as 6:00 PM, whatever time zone the reader is in.

## Example

[Download this example](civic-feed.example.json).

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Example Daily: civic calendar",
  "home_page_url": "https://news.example.org/",
  "feed_url": "https://news.example.org/civic.json",
  "items": [
    {
      "id": "https://news.example.org/civic/2027-01-12-council",
      "title": "City Council budget hearing",
      "url": "https://news.example.org/2027/01/council-budget-hearing",
      "content_text": "The council takes public testimony on next year's budget. Sign up to speak by noon the day before.",
      "_citizai": {
        "kind": "hearing",
        "starts_at": "2027-01-12T18:00:00-04:00",
        "ends_at": "2027-01-12T21:00:00-04:00",
        "location": { "name": "City Hall, Council Chamber", "address": "100 Main St." },
        "agency": "City Council",
        "official_url": "https://council.example.gov/hearings/2027-01-12"
      }
    },
    {
      "id": "https://news.example.org/civic/2027-02-01-zoning-comments",
      "title": "Comments on the zoning rewrite",
      "url": "https://news.example.org/2027/01/zoning-rewrite-explained",
      "_citizai": {
        "kind": "comment_period",
        "deadline": "2027-02-01",
        "agency": "Planning Department",
        "official_url": "https://planning.example.gov/zoning-rewrite"
      }
    }
  ]
}
```
