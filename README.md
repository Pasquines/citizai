# Citizai

> Your guide to civic life

![Status: Early Development](https://img.shields.io/badge/status-early%20development-orange)

Citizai is a personalized civic information platform that provides users with customized feeds of local government news, policy updates, and community information based on their interests and location. Think of it as a starting point for staying informed about the civic issues that matter to you.

## What it does today

- **Personalized news feeds** from RSS sources, matched to your selected interests (education, healthcare, environment, transportation, and more)
- **AI-powered summaries and translation** using Google Gemini for plain-English article breakdowns and English/Spanish translation
- **Civic toolbox** with links to real government resources: find your elected officials, check voter registration, and get AI-guided help on taking a position or reporting a community issue
- **Civic calendar** with national events and the ability to add your own
- **Notifications** for new content that matches your interests
- **Curated civic resource links** to trusted government and civic engagement organizations
- **Dark/light mode** with a responsive mobile-friendly design
- **Authentication** via Google, GitHub, or Apple accounts

## Planned features

- Push notifications and email alerts for followed issues
- Social features: comment on and discuss articles with other users
- Direct representative contact tools (pre-filled emails, call scripts)
- Expanded language support beyond English and Spanish
- Public-facing content for visitors who haven't signed in
- Community event submissions and moderation
- Integration with additional news and data sources
- Mobile app (React Native)

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS, Shadcn/UI |
| Routing | Wouter |
| State | TanStack Query |
| Backend | Express (Node.js) |
| Database | PostgreSQL |
| ORM | Drizzle |
| AI | Google Gemini API |
| Auth | Clerk |

## Getting started

### Prerequisites

- Node.js 18+
- PostgreSQL database
- Google Gemini API key

### Setup

1. Clone the repository:

```bash
git clone https://github.com/Pasquines/citizai.git
cd citizai
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file based on the example:

```bash
cp .env.example .env
```

4. Fill in your environment variables (see `.env.example` for the full list):

```
DATABASE_URL=your_postgres_connection_string
GEMINI_API_KEY=your_gemini_api_key
CLERK_SECRET_KEY=your_clerk_secret_key
CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
```

5. Push the database schema:

```bash
npm run db:push
```

6. Start the development server:

```bash
npm run dev
```

The app will be available at `http://localhost:5000`.

### Load starter calendar events

After setting up the database, a maintainer can explicitly load the national starter events:

```bash
npm run calendar:seed -- --confirm
```

This command writes to the database selected by `DATABASE_URL`; check the target environment before running it. It is not available through the website or an HTTP endpoint. You can run it again to fill missing starter events without duplicating existing ones (including events from the former seed route). Dates in the starter list are examples; verify deadlines with the linked official source before relying on them.

## Project structure

```
client/src/          Frontend React application
  pages/             Page components (Dashboard, Calendar, etc.)
  components/        Reusable UI components
  lib/               Utilities and query client
server/              Express backend
  routes.ts          API route handlers
  storage.ts         Database access layer
  cache.ts           Server-side caching
shared/              Shared types and schemas
  schema.ts          Drizzle ORM models
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on how to contribute.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
