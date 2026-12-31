# Run Citizai yourself

Citizai is open source under the MIT License, so any newsroom or civic group can run its own copy. Your copy needs its own name and logo, and should say it is "powered by Citizai": the Citizai name and logo belong to Pasquines and Opsin and aren't part of the MIT License. These steps take you from the code to Citizai running in your browser. The [README](https://github.com/Pasquines/citizai#readme) has the full reference.

## What you'll need

- **Node.js 24** and npm
- Your own **PostgreSQL** database. The current database adapter uses WebSockets, so a Neon-hosted database works as is; a plain local PostgreSQL server needs a compatible WebSocket proxy or a different adapter.
- Your own **Clerk** app (sign-in) and a **Google Gemini** API key (summaries and translation)
- Optional: a **Congress.gov** API key and a **DC Council LIMS** key, for federal and DC legislation

Use your own development data and keys. Hosting, database, sign-in and AI providers may charge for their services.

## 1. Get the code

```sh
git clone https://github.com/Pasquines/citizai.git
cd citizai
npm ci
cp .env.example .env
```

## 2. Add your settings

Fill in `.env` with your own values. `.env.example` explains every setting. Never commit `.env`.

| Variable | Used for |
|---|---|
| `DATABASE_URL` | Your PostgreSQL database |
| `GEMINI_API_KEY` | AI summaries, translation and civic tools |
| `GEMINI_DAILY_BUDGET_USD`, `GEMINI_DAILY_REQUEST_LIMIT` | Daily limits for Gemini, with a hard stop (optional; defaults $2 estimated and 2,000 requests a day, UTC). When one is reached, AI pauses until the next day and an issue labeled "alert" is opened |
| `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` | Sign-in (all three from the same Clerk app) |
| `CONGRESS_API_KEY` | Federal bills from Congress.gov (optional) |
| `DC_LIMS_API_KEY` | DC Council legislation (optional; without it DC shows as unavailable) |
| `GITHUB_ISSUES_TOKEN` | Opens a GitHub issue for each message from the feedback form, with emails, phone numbers and names removed (optional; a fine-grained token with Issues: read and write on the repository) |

## 3. Set up the database and start

The server doesn't load `.env` on its own, so these commands pass it in:

```sh
# Writes the schema: use only your own new or development database.
node --env-file=.env --run db:push

# Starts the web app and API on port 5000.
node --env-file=.env --run dev
```

Open `http://localhost:5000`. You should see the Citizai home page.

Optional: add the national starter calendar dates to your database.

```sh
node --env-file=.env --import tsx scripts/seed-civic-events.ts --confirm
```

## 4. Scheduled legislative imports (optional)

Territorial legislation is collected by a GitHub Actions workflow (`.github/workflows/legislative-import.yml`) that runs every six hours and can be started by hand from the Actions tab. It never runs inside the app.

In your copy's GitHub settings, add the repository Actions secret **`DATABASE_URL`**, pointing to the same database your app uses. Use a separate test database until you're ready.

## Checks before you send changes

```sh
npm test       # unit tests
npm run check  # TypeScript
npm run build  # production build
```

Next: [How it's built](architecture.md) · [Contributing](contributing.md)
