# For newsrooms

Citizai puts local reporting next to the official civic information residents need. It sends readers to your site and doesn't replace your reporting or editorial judgment.

## How Citizai reads your stories

- Citizai follows newsrooms through their **RSS or Atom feeds**. The list of sources is a public catalog maintained by Pasquines.
- Each refresh takes **at most five new stories per source**, with the headline, a short excerpt, the publication time and a link to your site.
- Readers who want the full story go to your site. Citizai doesn't republish full articles.
- Summaries and translations are made only when a reader asks for them, and each card links back to your story.

## Meetings and deadlines: the civic feed

Meetings, hearings, comment periods and deadlines can come to Citizai in a [civic feed](civic-feed.md): a JSON Feed with a few extra fields that readers add to their civic calendar. You can check yours before sharing it.

## How feeds are checked

Citizai fetches feeds politely: it identifies itself, waits up to 10 seconds per attempt, retries temporary errors at most three times with growing pauses, and respects `Retry-After`. A failing feed never removes stories already stored or stops other sources from updating. The [news source checks](../news-source-validation.md) page has the details and the latest results.

## Get your newsroom into Citizai

Email [context@pasquines.us](mailto:context@pasquines.us?subject=Citizai%20partnership%3A%20newsroom) with:

1. Your newsroom's name and website
2. Your RSS or Atom feed address
3. The language of your coverage
4. The places you cover

If you don't have a feed, tell us how you publish and we'll look for a reliable option together.

## Reusing Citizai

Citizai is open source. A newsroom can run its own copy for its community. See [Run Citizai yourself](../developers/index.md).
