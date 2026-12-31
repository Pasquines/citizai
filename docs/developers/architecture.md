# How it's built

## Overview

```mermaid
flowchart TB
  subgraph Sources
    F[Newsroom RSS and Atom feeds]
    L[Official legislative sources]
    G[Gemini API]
  end
  subgraph GitHub Actions
    J[Scheduled legislative import<br>every 6 hours]
    N[News refresh<br>every 20 minutes]
  end
  subgraph App
    S[Express server<br>server/]
    C[React client<br>client/]
  end
  DB[(PostgreSQL)]
  F --> S
  F --> N --> DB
  L --> J --> DB
  S <--> DB
  S <--> G
  C <--> S
```

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Wouter, TanStack Query |
| Backend | Express on Node.js |
| Database | PostgreSQL with Drizzle ORM |
| Sign-in | Clerk |
| AI | Google Gemini |
| Scheduled jobs | GitHub Actions |

## Where things live

| Path | What's there |
|---|---|
| `client/src/pages/` | Pages (dashboard, calendar, saved stories, help, resources) |
| `client/src/components/` | Reusable components and civic toolbox tools |
| `server/routes.ts` | Most API endpoints |
| `server/legislation/` | Bill search, Congress.gov and DC Council imports, session status |
| `server/news-feeds.ts` | Reading and storing newsroom feeds |
| `server/public-pages.ts` | Public pages for each place (`/guam`, `/guam/meetings`, `/es/guam`…), rendered on the server for search engines and link previews, and the sitemap |
| `server/storage.ts` | Database access |
| `shared/schema.ts` | Database tables and shared types |
| `shared/places/` | One config file per place: names, time zone, official languages, how locations are recognized, newsroom names in the Sources sheet, the legislature and its importer, civic dates set by law, official calendars, courts and weather areas |
| `scripts/legislation/` | Territorial importers run by GitHub Actions |
| `.github/workflows/` | Scheduled jobs |

## Adding a place

Each place Citizai covers has one file in `shared/places/`, named by its code (Guam is `gu.ts`). To add a place:

1. Copy a similar place's file and fill in its name, address on citiz.ai, time zone, the pattern that recognizes a reader's location, and the place's name in the Sources sheet's jurisdiction column.
2. Set its legislature: the official hosts every bill must link to and the importer (`open-states` works for any legislature Open States covers).
3. Add its civic dates set by law in `calendar.dates`, each citing its law, and any official calendars, courts (CourtListener ids) and weather area.
4. List the file in `shared/places/index.ts`. A test fails if a file isn't listed.

The public pages, calendar feeds, push alerts, location matching, court search and the scheduled bill import all read from these files. Newsroom feeds stay in the Sources sheet.

## Main data tables

`users`, `articles`, `saved_article_tags`, `notifications`, `civic_events`, `issue_reports`, `civic_positions`, `shared_ai_outputs`, and the legislative tables `legislative_records`, `legislative_sessions` and `legislative_imports`.

## Design rules that matter

- **Sources first.** Legislative records always keep an official source link and the time they were retrieved. Unknown values stay unknown; nothing is filled in by AI. See [Legislative data sources](../legislative-sources.md).
- **AI only when asked.** Reading feeds and loading the home screen don't call Gemini. Shared AI results are cached in the database so the same request isn't paid for twice. See [AI caching and costs](../shared-ai-caching.md).
- **Polite collection.** Feeds and legislative sources are fetched with an identifying user agent, bounded retries and respect for `robots.txt`. See [News source checks](../news-source-validation.md).
