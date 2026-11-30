# For governments and legislatures

Residents miss meetings and deadlines when notices are hard to find. Citizai can carry official information to them, always linking back to your office as the source.

## What helps the most

Publish information in formats that machines can read reliably, in addition to your web pages and PDFs:

| Information | Helpful formats |
|---|---|
| News releases and notices | An RSS or Atom feed |
| Meetings and hearings | A calendar feed (.ics) with date, time, place and agenda link |
| Legislation | A public list or API with bill number, title, sponsors, status, dates and a permanent link to each bill |
| Public comment periods | Start and end dates, how to comment, and a permanent link |

Stable, permanent links matter: Citizai links every item to its official page.

## How Citizai collects public information

- Scheduled collection runs on GitHub Actions, not inside the app.
- Collectors identify themselves as `CitizaiLegislativeBot`, follow `robots.txt` and crawl delays, wait between requests, and only follow links on official domains.
- Citizai doesn't fill gaps with guesses. Missing fields stay empty, and unknown statuses are shown as unknown.

See [Legislative data sources](../legislative-sources.md) for what is collected from each legislature today.

## Work with us

If your office publishes data we should use, or wants Citizai to read it differently, email [context@pasquines.us](mailto:context@pasquines.us?subject=Citizai%20partnership%3A%20government).
