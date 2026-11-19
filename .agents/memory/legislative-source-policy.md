---
name: Official legislative sources
description: Legislative provenance, ingestion boundaries, and unavailable-data behavior
---
Use only retrieved official records for bill identities, numbers, sponsors, actions, statuses, and session indicators. AI may summarize official text but must never supply missing legislative facts. Show each record's official source link and retrieval/update time; missing data is "not available yet," and unconfirmed sitting status is "unknown."

**Why:** The user explicitly prohibited AI-invented legislative data and hardcoded session guesses.

The app serves legislative data from its database. The user explicitly permits on-demand official API imports into that database. Website scraping and all scheduled imports run outside Replit through GitHub Actions in Pasquines/citizai, not application timers or background jobs.

**Why:** The user specified this operational boundary and confirmed the official-API exception.

**How to apply:** Keep API importers separate from database read paths. Preserve prior successful records and their original timestamps on refresh failure. Scrapers identify themselves, honor robots.txt and crawl delays, and never treat a scheduled meeting as proof a chamber is sitting.
