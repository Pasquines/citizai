import assert from "node:assert/strict";
import { test } from "node:test";
import type { CivicEvent } from "@shared/schema";
import { missingStarterEvents, starterEvents, visibleCivicEvents } from "./civic-starter-events";

test("starter events are stable for repeat runs and omit old dates", () => {
  const now = new Date("2026-09-23T12:00:00Z");
  const first = starterEvents(now);
  assert.deepEqual(first, starterEvents(now));
  assert.equal(new Set(first.map(event => event.id)).size, first.length);
  assert(first.every(event => event.date >= new Date(now.getTime() - 180 * 86400000)));
  assert(first.some(event => event.title === "Federal Election Day 2026"));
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

const dateOf = (year: number, title: string) => {
  const events = starterEvents(new Date(`${year}-01-01T00:00:00Z`));
  const event = events.find(item => item.title === title && item.date.getUTCFullYear() === year);
  assert(event, `Missing ${title} in ${year}`);
  return event.date.toISOString().slice(0, 10);
};

test("moving federal dates are calculated across years, including holiday shifts", () => {
  assert.equal(dateOf(2026, "Martin Luther King Jr. Day"), "2026-01-19");
  assert.equal(dateOf(2027, "Martin Luther King Jr. Day"), "2027-01-18");
  assert.equal(dateOf(2028, "Martin Luther King Jr. Day"), "2028-01-17");
  assert.equal(dateOf(2026, "Federal Election Day 2026"), "2026-11-03");
  assert.equal(dateOf(2028, "Federal Election Day 2028"), "2028-11-07");
  assert.equal(dateOf(2032, "Federal Election Day 2032"), "2032-11-02");
  assert.equal(dateOf(2026, "Federal Tax Filing Deadline (standard)"), "2026-04-15");
  assert.equal(dateOf(2027, "Federal Tax Filing Deadline (standard)"), "2027-04-15");
  assert.equal(dateOf(2028, "Federal Tax Filing Deadline (standard)"), "2028-04-18");
  assert.equal(dateOf(2033, "Federal Tax Filing Deadline (standard)"), "2033-04-18");
});

test("marketplace window crosses years and no universal priority or December final deadline is invented", () => {
  const events = starterEvents(new Date("2026-12-01T00:00:00Z"));
  const start = events.find(event => event.title === "HealthCare.gov Open Enrollment Begins" && event.date.getUTCFullYear() === 2026);
  const end = events.find(event => event.title === "HealthCare.gov Open Enrollment Ends" && event.date.getUTCFullYear() === 2027);
  assert.equal(start?.date.toISOString().slice(0, 10), "2026-11-01");
  assert.equal(end?.date.toISOString().slice(0, 10), "2027-01-15");
  assert(start?.description?.includes("State-run marketplaces"));
  assert(end?.description?.includes("State-run marketplace"));
  assert(!events.some(event => event.title.includes("FAFSA Priority") || event.date.toISOString().slice(0, 10) === "2026-12-15"));
});

test("organizer-announced dates are listed only for verified years", () => {
  assert.equal(dateOf(2026, "National Voter Registration Day"), "2026-09-15");
  assert.equal(dateOf(2027, "National Voter Registration Day"), "2027-09-14");
  assert.equal(dateOf(2026, "Open Government Week"), "2026-05-18");
  assert(!starterEvents(new Date("2028-01-01T00:00:00Z")).some(event =>
    event.title === "National Voter Registration Day" && event.date.getUTCFullYear() === 2028 ||
    event.title === "Open Government Week" && event.date.getUTCFullYear() === 2028
  ));
  assert.equal(dateOf(2030, "Census Day 2030"), "2030-04-01");
});

test("calendar replaces persisted obsolete starter dates without changing user events", () => {
  const now = new Date("2026-12-01T00:00:00Z");
  const legacy = [
    { id: "old-election", title: "General Election Day", date: new Date("2026-11-04T00:00:00Z"), createdBy: null },
    { id: "old-tax", title: "Tax Filing Deadline", date: new Date("2026-04-15T00:00:00Z"), createdBy: null },
    { id: "old-census", title: "Census Day (Decennial)", date: new Date("2030-04-01T00:00:00Z"), createdBy: null },
    { id: "old-uuid", title: "FAFSA Priority Deadline", date: new Date("2027-02-15T00:00:00Z"), createdBy: null },
    { id: "starter-2026-12-15-aca-open-enrollment-deadline", title: "ACA Open Enrollment Deadline", date: new Date("2026-12-15T00:00:00Z"), createdBy: null },
    { id: "old-mlk", title: "Martin Luther King Jr. Day", date: new Date("2027-01-20T00:00:00Z"), createdBy: null },
    { id: "user-event", title: "FAFSA Priority Deadline", date: new Date("2027-02-15T00:00:00Z"), createdBy: "user-1" },
    { id: "community-event", title: "Community Meetup", date: new Date("2027-02-15T00:00:00Z"), createdBy: null },
  ] as CivicEvent[];
  const visible = visibleCivicEvents(legacy, now);
  assert(!visible.some(event => ["old-uuid", "old-mlk", "old-election", "old-tax", "old-census", "starter-2026-12-15-aca-open-enrollment-deadline"].includes(event.id)));
  assert(visible.some(event => event.id === "user-event"));
  assert(visible.some(event => event.id === "community-event"));
  assert(visible.some(event => event.title === "Martin Luther King Jr. Day" && event.date.toISOString().slice(0, 10) === "2027-01-18"));
  assert.equal(new Set(visible.map(event => event.id)).size, visible.length);
  assert(visible.every((event, index) => index === 0 || visible[index - 1].date <= event.date));
});
test("Puerto Rico, Maryland and Virginia holidays come from their laws, on the right days", () => {
  const events = starterEvents(new Date("2027-01-01T00:00:00Z"));
  const find = (jurisdiction: string, title: string) => {
    const event = events.find(item => item.jurisdiction === jurisdiction && item.title === title && item.date.getUTCFullYear() === 2027);
    assert(event, `Missing ${jurisdiction} ${title} in 2027`);
    return event;
  };
  const dates: Array<[string, string, string]> = [
    ["pr", "Día de Reyes", "2027-01-06"],
    ["pr", "Viernes Santo", "2027-03-26"], // Easter 2027 is March 28.
    ["md", "Lincoln's Birthday", "2027-02-12"],
    ["md", "Maryland Day", "2027-03-25"],
    ["md", "Good Friday", "2027-03-26"],
    ["md", "Defenders' Day", "2027-09-12"],
    ["md", "American Indian Heritage Day", "2027-11-26"], // Thanksgiving 2027 is November 25.
    ["va", "Thanksgiving Day (Friday)", "2027-11-26"],
    ["va", "Election Day (state holiday)", "2027-11-02"], // First Monday is November 1.
  ];
  for (const [jurisdiction, title, date] of dates) {
    const event = find(jurisdiction, title);
    assert.equal(event.date.toISOString().slice(0, 10), date, `${jurisdiction} ${title}`);
    assert.equal(event.type, "Holiday");
    assert.match(event.url ?? "", /^https:\/\/(bvirtualogp\.pr\.gov|mgaleg\.maryland\.gov|law\.lis\.virginia\.gov)\//);
  }
  // Election Day in 2026: the first Monday is November 2, so the holiday is November 3.
  const in2026 = starterEvents(new Date("2026-01-01T00:00:00Z"))
    .find(item => item.jurisdiction === "va" && item.title === "Election Day (state holiday)" && item.date.getUTCFullYear() === 2026);
  assert.equal(in2026?.date.toISOString().slice(0, 10), "2026-11-03");
  // Days also on the federal list (New Year's Day, Christmas, Memorial Day...) are not repeated per place.
  assert(!events.some(item => ["pr", "md", "va"].includes(item.jurisdiction ?? "") && /New Year|Christmas|Memorial|Labor Day|Veterans/.test(item.title)));
});
