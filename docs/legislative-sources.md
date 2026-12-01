# Official legislative data

The UI reads validated legislative database records, never AI bill suggestions.
Official API requests may import records on demand; HTML scraping and all
scheduled imports belong exclusively in GitHub Actions. No Replit timer or
application startup crawler runs these scripts.

## Federal imports

Congress.gov API v3 supplies identifiers, official titles, sponsors, latest
actions and official summaries. `CONGRESS_API_KEY` is a Replit Secret. Results
are persisted before reading them back. List imports are reused for six hours.
Failed requests do not advance a successful-import timestamp.

The documented API has bill list and exact-number endpoints, not unrestricted
keyword search. Keyword search therefore covers the imported database (initially
250 recently updated current-Congress records); it must not be described as a
complete search of Congress.gov. Exact bill-number requests retrieve the official
record from the current Congress. Delegate filters retrieve the current official
member and sponsored-legislation list for DC, PR, GU, VI, MP and AS. These are
federal bills, not the local legislature's bills. Sponsored imports currently
cover up to 250 records and exclude cosponsored-only bills.
Congress.gov may include amendments in a sponsored-legislation response; these
are excluded rather than assigned a made-up bill type or bill number.
Search responses show up to six matching records. Official detail/summary
requests are hydrated for those requested results and reused when still fresh;
they do not run as a background precomputation.

Sources: https://api.congress.gov/ and the Library of Congress API documentation.
No Gemini calls are made for these features. Official summaries may be absent.

## DC Council

LIMS v2 documentation: https://lims.dccouncil.gov/api/APIDocument
and https://lims.dccouncil.gov/api/help/index.html .

The API requires a developer bearer token obtained through LIMS registration.
Use the Replit Secret `DC_LIMS_API_KEY` for on-demand imports. Never embed the key
in a URL or repository. This is not needed in GitHub because DC imports run only
on demand in the app.

`SearchLegislation` uses the documented `keyword`, `rowLimit`, `offSet` request
fields. Blank-query local browsing uses `LatestLaws/100`. Search titles, status,
introducers and introduction dates come from the API; absent descriptions,
source-modification dates and actions stay absent. Provenance links use the
official legislation number, not a guessed numeric ID. Each query imports at
most 100 matches and the UI explicitly identifies this partial coverage.

Live validation retrieved housing legislation, official status and introducers
with the configured development token. Without `DC_LIMS_API_KEY`, DC legislation
is explicitly unavailable, even if earlier imported records exist. During an
upstream outage with a configured key, previous records keep their original
retrieval dates and the UI discloses the failed refresh.

## Scheduled territorial imports and sessions

`.github/workflows/legislative-import.yml` runs four times daily (at minute 23
every six hours, UTC), or manually from GitHub Actions. It executes the additive
legislative migration and `scripts/import-legislation.ts`. It does not publish
the app or run inside the app process. Partial-source failures preserve earlier
records, log explicit warnings, and retain an error in `legislative_imports`;
they do not become successful empty imports.

The workflow uses Node 24 and checkout/setup-node v7. Before installation, its
disposable checkout converts Replit-internal package-cache tarball URLs to the
public npm registry, preserving the existing locked versions and integrity
hashes. The committed lockfile now uses public npm URLs for portability; the
checkout normalizer remains as a safeguard against future Replit-local cache
URLs. No locked dependency versions or integrity hashes were changed. A full locked install
is retained because the importers also load the app's shared schema/database
dependencies; development dependencies are explicitly included for `tsx`.

Installation fails on a nonzero npm exit, npm error/crash output even with a
zero exit, a missing local `tsx`, or a failed import smoke check of the real
TypeScript dependency tree. Later steps call the verified local executable
directly, not `npx` and its possible implicit download. These preflight checks
do not scrape sources or modify the database.

Add **one GitHub repository Actions secret, `DATABASE_URL`**, containing the
PostgreSQL connection string for the **same intended database used by the app**.
Do not substitute a different database merely because another Neon secret
exists. Use the database selected for preview testing until ready to ingest into
the published app's database. The workflow creates only its three additive
legislative tables; it does not run a broad schema push or alter user records.
Congress and DC keys remain in Replit because their imports are on demand.

The standalone client identifies `CitizaiLegislativeBot`, checks robots.txt,
honors disallows and crawl delays (Guam currently specifies 20 seconds), waits at
least 1.5 seconds between same-host requests, bounds request sizes/counts, and
only follows validated official-domain redirects. An unavailable robots policy
stops that source; a 404 robots file means no published exclusions.

| Jurisdiction | Official source | Implemented coverage / limitations |
| --- | --- | --- |
| Puerto Rico | https://sutra.oslpr.org/medidas | Current: first/last listing pages for PC and PS. Titles, authors, introduction dates and source links. Excludes nominations. Progress labels are not treated as enacted/current statuses. Document paths excluded by robots.txt are never fetched. No votes or verified live chamber feed: both header indicators stay unknown. Planned: Open States v3 primary import with official SUTRA links and listing fallback; not implemented in this checkout. |
| Guam | https://guamlegislature.gov/bills/ | Current linked bill-list pages, titles, sponsors, introduced dates and original bill documents. PDF status histories remain links; image filenames do not establish status. |
| CNMI | https://cnmileg.net/house.asp and https://cnmileg.net/senate.asp | Discovers current legislature and bill-type filters from official forms. Imports up to 100 bills per chamber and reads detail-page action/location and update dates verbatim. Not a full historical archive. |
| USVI | https://billtracking.legvi.org/ (via Open States v3) | Imports the 100 most recently updated bills of the current Legislature from Open States, which scrapes the official tracker. Titles, sponsors, introduction and latest-action dates. Each record links to the official tracker; Open States does not provide per-bill official pages. Needs the `OPENSTATES_API_KEY` repository secret. |
| American Samoa | https://www.asfono.gov/ | Source probe only. House site is explicitly under construction. No verified bill index/parser yet; Senate document discovery would require further work. |

The House importer reads the current Eastern-date Clerk floor XML. It uses
actual action timestamps, **not** HTTP retrieval or XML build timestamps.
The Senate importer only accepts dated explicit adjournment evidence from the
official floor proceedings page; a scheduled convening or webcast link does not
confirm a sitting. Evidence expires after 30 minutes, so a four-times-daily job
will often correctly display **unknown** between verified observations. This is
not a continuous/live session monitor. PR session indicators remain unknown
until an authoritative current sitting source is implemented.

Stored bill records always contain a retrieval time and official source URL.
Source modification times are shown only when provided by that source. Unknown
statuses and absent summaries are intentional, not AI-filled fields.
