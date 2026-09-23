import { missingStarterEvents, starterEvents } from "../server/civic-starter-events";

async function main() {
  if (process.argv.slice(2).join(" ") !== "--confirm") {
    throw new Error("Usage: npm run calendar:seed -- --confirm (writes to the configured DATABASE_URL)");
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to load starter civic events");
  }

  const [{ civicEvents }, { db }] = await Promise.all([
    import("../shared/schema"),
    import("../server/db"),
  ]);
  const existing = await db.select().from(civicEvents);
  const starters = starterEvents();
  const candidates = missingStarterEvents(starters, existing);
  let created = 0;
  for (const event of candidates) {
    // A stable primary key also protects against overlapping runs of this script.
    const inserted = await db.insert(civicEvents).values(event).onConflictDoNothing().returning({ id: civicEvents.id });
    created += inserted.length;
  }
  console.log(`Loaded ${created} starter civic events; ${starters.length - created} already present.`);
}

main().catch(error => {
  console.error("Could not load starter civic events:", error);
  process.exitCode = 1;
});