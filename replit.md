# Citizai MVP - Civic Information Platform

## Project Overview
Citizai is a "Google Maps for civic life" - a personalized civic information platform that provides users with customized feeds of local government news, policy updates, and community information based on their interests and location.

## Current Status
✅ **Design Phase Complete** - Functional prototype with Material Design-inspired interface
- Font: Roboto family
- Color scheme: Red (#B31942) and Blue (#0A3161) 
- Full responsive design with dark/light mode support
- WCAG 2.1 AA accessibility compliance

## Tech Stack
- **Frontend:** React + TypeScript + Vite
- **Styling:** Tailwind CSS + Shadcn/UI components
- **Routing:** Wouter
- **State Management:** TanStack Query
- **Authentication:** Supabase Auth (planned)
- **Database:** PostgreSQL via Supabase
- **AI Integration:** Google Gemini API for article summarization

## Architecture
- **Data Model:** User preferences (location, interests, sources)
- **API Routes:** 
  - `/api/sources` - Dynamic source loading from Google Sheets
  - `/api/feed/personalized` - Keyword-matched articles
  - `/api/feed/discover` - All recent articles
  - `/api/summarize` - AI-powered summaries
  - `/api/user/preferences` - User settings management

## Future Authentication Plans
**Current:** Email/password + Google OAuth (via Supabase)

**Planned Additional Options:**
- **Apple Sign-In** - Available via Replit Auth integration
- **AtProto/Bluesky** - Custom OAuth implementation needed
- **Mastodon** - Custom OAuth implementation needed

## User Preferences
- **Design:** Modern, government-appropriate interface with red/blue patriotic color scheme
- **Fonts:** Roboto for professional, readable appearance
- **Authentication:** Multiple federated login options for user convenience

## Recent Changes
- 2026-01-23: Added functional navigation pages: Saved Articles, My Actions, Civic Calendar, Help Center, Civic Resources
- 2026-01-23: Updated Find Officials modal with real government lookup tools (USA.gov, Vote Smart, Congress.gov)
- 2026-01-23: Updated Voter Status modal with state-specific voter registration and lookup links
- 2026-01-23: Fixed null handling for user.name in Dashboard to prevent runtime errors
- 2026-01-23: Improved auth storage to handle email conflicts during testing
- 2025-12-23: Added sticky minimized civic action center with quick access to find officials, voter status, take position, and report issue
- 2025-12-23: Enhanced mobile menu - prominent hamburger button with primary color, polished drawer with user avatar, legislative status, settings, and sign-out
- 2025-09-24: Updated color scheme to red #B31942 and blue #0A3161
- 2025-09-24: Changed fonts from Noto Sans to Roboto family
- 2025-09-24: Completed initial design prototype with full component library