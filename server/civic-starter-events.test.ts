import assert from "node:assert/strict";
import { test } from "node:test";
import { missingStarterEvents, starterEvents } from "./civic-starter-events";

test("starter events are stable for repeat runs and omit old dates", () => {
  const now = new Date("2026-09-23T12:00:00Z");
  const first = starterEvents(now);
  assert.deepEqual(first, starterEvents(now));
  assert.equal(new Set(first.map(event => event.id)).size, first.length);
  assert(first.every(event => event.date >= new Date(now.getTime() - 180 * 86400000)));
  assert(first.some(event => event.title === "Midterm Election Day 2026"));
});

test("reruns skip new seeds, old-route seeds, and can fill partial calendars", () => {
  const events = starterEvents(new Date("2026-09-23T12:00:00Z"));
  const saved = [
    { id: events[0].id, title: events[0].title, date: events[0].date, createdBy: null },
    { id: "legacy-uuid", title: events[1].title, date: events[1].date, createdBy: null },
  ];
  const missing = missingStarterEvents(events, saved);
  assert.equal(missing.length, events.length - 2);
  assert.deepEqual(
    missingStarterEvents(events, [
      ...saved,
      ...missing.map(event => ({ id: event.id, title: event.title, date: event.date, createdBy: null })),
    ]),
    [],
  );
  assert.equal(missingStarterEvents(events, [{ ...saved[1], createdBy: "user-1" }]).length, events.length);
});