# Citizai MVP - Civic Information Platform

## Project Overview
Citizai is a "Google Maps for civic life" - a personalized civic information platform that provides users with customized feeds of local government news, policy updates, and community information based on their interests and location.

## Current Status
MVP Feature-Complete - All core features functional with real data
- Authentication via Clerk (Google, GitHub, Apple where enabled)
- Personalized news feeds from RSS sources
- AI-powered summarization and translation (Google Gemini)
- Civic toolbox with real government resources
- Notification system with triggers
- Dynamic civic calendar with user events
- Full responsive design with dark/light mode
- Open source ready (MIT License)

## Tech Stack
- **Frontend:** React + TypeScript + Vite
- **Styling:** Tailwind CSS + Shadcn/UI components
- **Routing:** Wouter
- **State Management:** TanStack Query
- **Authentication:** Clerk (Replit-managed; local user rows retained for app data)
- **Database:** PostgreSQL (Neon)
- **ORM:** Drizzle ORM
- **AI Integration:** Google Gemini API

## Architecture
- **Data Model:** Users, Articles, Notifications, CivicEvents
- **API Routes:** 
  - `/api/sources` - Dynamic source loading from Google Sheets
  - `/api/feed/personalized` - Keyword-matched articles
  - `/api/feed/discover` - All recent articles
  - `/api/summarize` - AI-powered summaries
  - `/api/translate` - AI-powered translation
  - `/api/user/preferences` - User settings management
  - `/api/civic-events` - CRUD for civic calendar events
  - `/api/user/:userId/notifications` - User notifications
  - `/api/civic/officials` - Live officeholder data from Wikidata (24h cache)
  - `/api/civic/position-suggestions` - AI civic action suggestions
  - `/api/civic/report-guidance` - AI issue reporting guidance
  - `/api/civic-help` - AI civic assistant

## Database Tables
- `users` - User profiles, preferences, followed issues
- `articles` - RSS feed articles with matched interests
- `notifications` - User notifications (welcome, new content)
- `civic_events` - Calendar events (national + user-created)
- `sessions` - Legacy session records retained in the schema

## User Preferences
- **Design:** Modern, government-appropriate interface with red/blue patriotic color scheme
- **Fonts:** Roboto for professional, readable appearance
- **Colors:** Red #B31942, Blue #0A3161

## Recent Changes
- 2026-04-23: Issue reports saved to DB — issueReports table added (issueType, description, location, status), POST/GET /api/user/:userId/reports routes, ReportIssueModal now has "Save report" button that persists to DB after guidance shown, My Actions page now displays saved reports with issue type, status badge, location, and date
- 2026-04-23: Added all 5 US territories to /api/civic/officials — Guam (Q16635), USVI (Q11703), American Samoa (Q16641), CNMI (Q16644) return Governor + Non-voting Delegate to Congress; normalizeState() covers GU/VI/AS/MP abbreviations
- 2026-04-23: Live officials from Wikidata (GET /api/civic/officials, 24h cache), fixed PR voter links to CEE (consulta.ceepur.org), location-aware elections list, normalizeState() utility (PR→Puerto Rico etc.), smooth header scroll shadow, removed redundant StickyActionCenter bottom toolbar
- 2026-04-23: Built civic positions feature end-to-end: civicPositions DB table, CRUD API routes (POST/GET/DELETE /api/user/:userId/positions), updated TakePositionModal to save to DB with toast, My Actions page now displays saved positions with stance/priority badges and delete buttons
- 2026-04-22: Fixed Spanish text overflow in CivicToolbox buttons and Header; wired source selection to actually filter the For You personalized feed
- 2026-03-16: Added README.md for GitHub publication, Citizai icon in header/landing, name text changed to black, all headings converted to sentence case
- 2026-02-24: Added notification system with triggers (welcome, new articles)
- 2026-02-24: Made Civic Calendar dynamic with database-backed events and user event creation
- 2026-02-24: Created open source files (LICENSE, CONTRIBUTING.md, .env.example)
- 2026-02-24: Code cleanup - removed dead imports and TODO comments
- 2026-01-23: Added functional navigation pages: Saved Articles, My Actions, Civic Calendar, Help Center, Civic Resources
- 2026-01-23: Updated Find Officials modal with real government lookup tools
- 2026-01-23: Fixed null handling for user.name in Dashboard
- 2025-12-23: Added sticky minimized civic action center
- 2025-12-23: Enhanced mobile menu with drawer
