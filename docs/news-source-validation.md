# News source validation

Checked October 5, 2026 against the read-only published Google Sheets catalog.
No catalog changes were made.

| Source | Configured feed result | Resolution |
| --- | --- | --- |
| Pasquines | HTTP 200, RSS, 10 items | Keep configured URL |
| Google News - U.S. Civic Info | HTTP 200, Atom, 20 items | Keep configured URL |
| Diálogo UPR | HTTP 200, RSS, 10 items | Keep configured URL |
| Las Noticias TeleOnce | HTTP 200, RSS, 10 items | Keep configured URL |
| Sin Comillas | HTTP 200, RSS, 3 items | Keep configured URL |
| Noticentro WAPA | Intermittent HTTP 429; also HTTP 200 with valid RSS | Keep official URL; retry transient failures |
| Centro de Periodismo Investigativo | HTTP 200, RSS, 8 items | Keep configured URL |
| Municipio de San Juan | Redirects from `/noticias/feed/` to `/noticias/feed`, HTTP 404 | Exact local adapter to the official public news endpoint |

## San Juan

The official `https://sanjuan.pr/noticias` page is now a JavaScript portal rather
than WordPress. Its news component requests `https://sanjuan.pr/noticias/data`;
that endpoint returned HTTP 200 with a paginated JSON `data` array. Its entries
provide Spanish titles, summaries, publication timestamps, and IDs used by the
official detail links. A returned detail link was verified as HTTP 200.

No usable replacement RSS was found: `/feed/` returned 404, `/?feed=rss2` and
`/noticias?format=feed&type=rss` returned HTML, and the former
`sanjuanciudadpatria.com/feed/` returned 404.

The adapter only applies to source ID `san_juan` with the exact obsolete feed
URL (with or without trailing slash). Future catalog replacements take priority.
It validates the JSON response and fails explicitly if the contract changes.
Puerto Rico timestamps are interpreted as UTC-04:00.

## Rate limits and preservation

Feeds follow redirects, use an identifying User-Agent, and have a 10-second
timeout per attempt. HTTP 408/429/500/502/503/504 and network failures get at most
three attempts with exponential backoff. Retry-After supports seconds and HTTP
dates. Total backoff is capped at 10 seconds; a longer publisher-specified delay
stops retries rather than retrying before permission. Permanent errors and
malformed feeds do not retry.

Source failures do not remove stored articles or prevent processing other
sources. New article IDs hash the whole identifier rather than truncating its
base64 encoding. Exact legacy rows are recognized and retained, including
references from saved articles. Each source still contributes at most five
articles per refresh.

## Verification

- `npm run check`: passed.
- `npm test`: passed; focused feed tests also cover response-body timeouts.
- Development `/api/sources`: all eight original source IDs, names and URLs
  retained, with the language column shared with ingestion.
- Development `POST /api/fetch-articles`: HTTP 200, eight sources processed,
  28 articles created, no errors. Both San Juan and WAPA articles were
  confirmed through `/api/feed/discover`.
- All 158 previously returned articles remained in the subsequent feed response.
- An immediate second refresh returned the existing cached/cooldown response.
- Automated tests cover repeat-ingestion deduplication, legacy ID collisions,
  partial source failures, storage errors, bounded retries, Retry-After,
  malformed responses, and catalog override precedence.
- Development app restarted and the public landing page rendered normally.

No frontend changes, added widgets, added notification behavior, or publication
were performed. Existing notification behavior remains unchanged.
