# Citizai

[![License: MIT](https://img.shields.io/badge/license-MIT-0A3161.svg)](LICENSE)
[![Open source](https://img.shields.io/badge/open%20source-yes-0A3161.svg)](https://github.com/Pasquines/citizai)
[![Node 24](https://img.shields.io/badge/node-24-0A3161.svg)](https://nodejs.org/)
[![Made by Pasquines](https://img.shields.io/badge/made%20by-Pasquines-B31942.svg)](https://pasquines.us)
[![Legislative import](https://github.com/Pasquines/citizai/actions/workflows/legislative-import.yml/badge.svg)](https://github.com/Pasquines/citizai/actions/workflows/legislative-import.yml)

Citizai is a free, open-source civic information app made by
[Pasquines](https://pasquines.us), a nonprofit newsroom covering the US territories
since 2013, with Opsin. It starts with the US territories and Washington,
DC, and is built so other communities can adapt it.

<!-- Opsin URL pending: keep its name unlinked until the partner supplies a URL. -->

Citizai brings newsroom stories and public information into one place. It is not
a social network, a campaign platform, or a replacement for reporting. This is an
early-stage project: source coverage and individual tools have limits.

## What works today

- **News feeds:** RSS articles from newsrooms and organizations, Discover and
  location/interest-based feeds, source links, and saved articles.
- **AI assistance:** on-request article summaries and English/Spanish
  translations using Google Gemini. Shared, validated outputs are cached in
  PostgreSQL; failed requests are not stored as successful results.
- **English and Spanish:** interface language controls and bilingual public About
  and Partnerships pages. The public landing page still has English-only copy.
  Publisher text is not automatically translated.
- **Civic toolbox:** entry points for finding officials, checking voter status,
  drafting a position or issue report, searching bills, and civic chat. These are
  information and drafting tools, not automatic filings with government offices.
- **Civic calendar:** personal events and ICS export. Starter events can be loaded
  explicitly; check dates against official sources.
- **Legislative tracking:** Congress.gov and DC Council API imports, plus scheduled
  territorial imports with the coverage below. Bills have source links and
  retrieval dates; unknown status stays unknown.
- **Public information:** `/about` and `/partners`, with separate pages for
  newsrooms, governments, civic organizations, developers, and funders.

Sign-in uses Clerk. Available login methods depend on the operator's Clerk
configuration; this repository does not itself enable Apple or GitHub sign-in.

## Legislative sources and limits

| Jurisdiction | Current implementation | Important limit |
| --- | --- | --- |
| US Congress | Congress.gov API, imported on demand and read from PostgreSQL | Keyword search covers imported records, not all Congress.gov; delegate filters include DC and the territories. |
| Washington, DC | Council LIMS API, on demand with a developer key | Up to 100 records per query; unavailable without a configured key. |
| Puerto Rico | Official SUTRA listing importer in GitHub Actions | Partial Senate/House metadata. **Planned:** Open States API v3 as primary source, with SUTRA fallback. This upgrade is not in this checkout yet. |
| Guam | Official legislature bill-list importer in GitHub Actions | Linked current lists and documents, not a complete history or parsed PDF status archive. |
| Northern Mariana Islands | Official legislature importer in GitHub Actions | Up to 100 current bills per chamber, with available detail-page actions. |
| US Virgin Islands | Open States v3 importer in GitHub Actions | The 100 most recently updated bills from the official tracker (`https://billtracking.legvi.org/`), linked to the tracker. |
| American Samoa | Official-source availability probe only | No verified bill index/parser yet. |

The Puerto Rico Open States upgrade is separate pending work. 

Congress and DC API requests may import official data on demand; the app then
reads the stored records. HTML scraping and scheduled imports run **only in
GitHub Actions**, never as a timer or crawler inside the application.

Session indicators use dated official evidence, not a hardcoded recess calendar.
The four-times-daily job is not a live session monitor; evidence expires and
indicators often correctly show **unknown**. Puerto Rico sitting indicators
remain unknown.

See [the legislative source documentation](docs/legislative-sources.md) for source
URLs, bounds, robots.txt handling, timestamps, failures, and missing coverage.
Source failure keeps earlier records instead of replacing them with invented or
successful-empty results. AI must never invent bills, identifiers, sponsors,
actions, or session status; it may only summarize retrieved official text.

RSS availability and article completeness depend on publishers and the source
catalog. Links go back to publishers; source material retains its own rights.
AI output can be wrong and is not legal advice. Verify consequential information
against its original source.

## Planned

These are not promises of availability or delivery dates:

- Automated alerts for followed issues.
- A full PWA/offline experience; icons and a web app manifest already exist.
- **Planned — Bluesky and the Atmosphere (AT Protocol):** follow and share civic
  updates from these open networks.
- **Planned — Mastodon and the fediverse (ActivityPub):** follow and share civic
  updates from these open networks.
- Coverage for tribal nations and additional communities.
- More verified data sources, including the Puerto Rico Open States upgrade above.

## Run your own copy

### Requirements

- **Node.js 24** and npm (the scheduled workflow also uses Node 24).
- Your own PostgreSQL database. The current adapter is
  `@neondatabase/serverless`, which uses WebSockets: a Neon-hosted PostgreSQL
  database works with this adapter. A plain local PostgreSQL TCP server needs a
  compatible WebSocket proxy or a different adapter; neither is provided here.
- Your own Clerk application credentials and a Google Gemini API key.
- Optional Congress.gov and DC LIMS keys for those jurisdictions.

Use separate development data and credentials. Do not reuse the maintainers'
database, tenant, API keys, or real user records.
Hosting, database, authentication and AI providers may charge for their services.

### Install and configure

```sh
git clone https://github.com/Pasquines/citizai.git
cd citizai
npm ci
cp .env.example .env
```

Edit `.env` locally. Set `DATABASE_URL`, `GEMINI_API_KEY`, `CLERK_SECRET_KEY`,
`CLERK_PUBLISHABLE_KEY`, and `VITE_CLERK_PUBLISHABLE_KEY`. Both publishable-key
variables must identify the same Clerk application as the secret key. Configure
your own instance's allowed development origins and sign-in methods.

`.env.example` lists every project-specific setting and explains optional,
platform-provided, and future-importer variables. Only `VITE_` values belong in the
browser bundle. Never prefix a server secret with `VITE_`, commit `.env`, or paste
credentials into issues.

The server does **not** automatically load `.env`. These Node 24 commands load it
explicitly:

```sh
# Writes the schema: use only your own new/development database.
node --env-file=.env --run db:push

# Starts the web app and API together on port 5000 by default.
node --env-file=.env --run dev
```

Open `http://localhost:5000`. For an existing database, review and apply the
appropriate additive migrations rather than blindly running a schema push.

To build and run the production server yourself:

```sh
node --env-file=.env --run build
node --env-file=.env --run start
```

Configure HTTPS, your production Clerk application/domain, and your reverse
proxy before exposing a self-hosted instance. Changing a build-time `VITE_`
setting requires rebuilding. These commands do not publish the maintainers' app.

Optional national starter calendar events can be added to your own database:

```sh
node --env-file=.env --import tsx scripts/seed-civic-events.ts --confirm
```

Check the database target first. The command is explicit and idempotent; starter
dates are not a guarantee of current official deadlines.

### GitHub Actions importers

The workflow is
[Import official legislative records](.github/workflows/legislative-import.yml).
It runs every six hours or manually and applies only its additive legislative
schema before importing records.

| Where | Secret | Used for |
| --- | --- | --- |
| GitHub repository Actions secrets | `DATABASE_URL` | **Required now:** the database that the app should read. Use a separate test database until ready. |
| GitHub repository Actions secrets | `OPENSTATES_API_KEY` | US Virgin Islands, Maryland and Virginia bills from Open States (`scripts/legislation/openstates.ts`), imported every 6 hours. |
| App/server environment | `CONGRESS_API_KEY` | Optional federal imports on demand. |
| App/server environment | `DC_LIMS_API_KEY` | Optional DC imports on demand; register for a LIMS developer token. |

App and importer `DATABASE_URL` settings must target the same intended database.
Do not substitute an unrelated database just because another secret exists.
You do not need to put Gemini or Clerk keys in the legislative workflow.
GitHub's automatic workflow token is separate from an optional maintainer
`GITHUB_TOKEN` used for Git operations.

Unavailable sources can produce warnings while other jurisdictions finish.
Check stored import errors and coverage; a completed job does not mean every
jurisdiction is available.

## Architecture

| Area | Implementation |
| --- | --- |
| Browser | React, TypeScript, Vite, Wouter, TanStack Query |
| Interface | Tailwind CSS, Radix/Shadcn components, Roboto, shared reduced-motion-aware interactions |
| Server | Express on Node.js, same-origin API |
| Storage | PostgreSQL, Drizzle, Neon serverless adapter |
| Accounts | Clerk; application records belong to the verified Clerk user |
| AI | Google Gemini on the server; shared output cache and separate personal requests |
| Scheduled imports | Standalone scripts in GitHub Actions |

```text
client/                    Web application and public icons
attached_assets/           Only the original Citizai mark needed by the app
server/                    API, storage, RSS handling, AI and official API adapters
shared/                    Types, database schema and shared validation
migrations/                Additive SQL migrations
scripts/legislation/       Standalone source parsers and polite HTTP client
.github/workflows/         Scheduled importer
e2e/                       Development-only Clerk test harness
docs/                      Source coverage, testing and maintenance notes
```

## Contributing and checking changes

What changed and when is in [CHANGELOG.md](CHANGELOG.md).

See [CONTRIBUTING.md](CONTRIBUTING.md) and the
[Contributor Covenant](CODE_OF_CONDUCT.md). Bug reports, feature requests and
data-source suggestions have separate issue templates.

```sh
npm run check
npm test
npm run build
node --test scripts/security/repository-readiness.test.mjs
```

Keep tests isolated from real data and paid AI calls; use fixtures and mocks.
Signed-in browser tests use only a dedicated Clerk development user and refuse
production keys or published targets. See
[development test access](docs/development-test-access.md).
The historical full-sidebar browser suite includes a live chat request and can
incur AI charges; it is not part of the routine commands above. Review that guide
and obtain approval before running paid-provider checks.

Keep screenshots, reports, builds and credentials out of commits. Put new test
captures under `generated-artifacts/`, which is ignored. Retain application
assets needed by a fresh clone.

Report vulnerabilities **privately**, following [SECURITY.md](SECURITY.md), not in
public issues. The [history scan report](docs/security/secret-scan.md) records the
pre-announcement scan, reviewed example matches, and its limitations. No scan
proves a repository free of secrets.

## License

The code is licensed under the [MIT License](LICENSE). The existing copyright
line is unchanged. Publisher articles and other third-party source material are
not relicensed by this repository.

### Name and logo

The Citizai name and logo belong to Pasquines and Opsin and are not covered by
the MIT License. If you run or adapt Citizai's code, use your own name and logo
and say your project is "powered by Citizai," with a link to
[citiz.ai](https://citiz.ai).
