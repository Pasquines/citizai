---
name: Official legislative sources
description: Legislative provenance, ingestion boundaries, and unavailable-data behavior
---
Use only retrieved official records for bill identities, numbers, sponsors, actions, statuses, and session indicators, except for the explicitly authorized Puerto Rico metadata provider below. AI may summarize official text but must never supply missing legislative facts. Show each record's source links and retrieval/update time; missing data is "not available yet," and unconfirmed sitting status is "unknown."

**Why:** The user explicitly prohibited AI-invented legislative data and hardcoded session guesses.

The app serves legislative data from its database. The user explicitly permits on-demand official API imports into that database. Website scraping and all scheduled imports run outside Replit through GitHub Actions in Pasquines/citizai, not application timers or background jobs.

**Why:** The user specified this operational boundary and confirmed the official-API exception.

**How to apply:** Keep API importers separate from database read paths. Preserve prior successful records and their original timestamps on refresh failure. Scrapers identify themselves, honor robots.txt and crawl delays, and never treat a scheduled meeting as proof a chamber is sitting.

The user explicitly authorizes Open States (Plural) API v3 as Puerto Rico's primary metadata provider, with SUTRA listing scraping only as a failure fallback. This is a narrow exception to direct official-source ingestion, not permission to substitute arbitrary aggregators. Preserve SUTRA links where provided and the Open States record link, visibly credit Open States, and identify fallback-sourced records.

**Why:** The user stated “yes use open states” and specified provider attribution and fallback behavior.

**How to apply:** Run this provider only through scheduled GitHub Actions; keep document/version links without downloading SUTRA documents. Neither Puerto Rico source supplies votes. The user also identified the official USVI bill tracker at https://billtracking.legvi.org/; prefer that tracker over the general legislature homepage and link, rather than download, its PDFs.
