import type { Express } from "express";
import { locationJurisdiction, type Jurisdiction } from "@shared/legislation";
import { starterEvents } from "./civic-starter-events";
import { dcMeetingEvents } from "./dc-public-meetings";

/**
 * Date lookups (elections, meetings, community days) come from the sourced civic
 * calendar, not from AI: every date here traces to a law or an official calendar.
 */

const placeNames: Record<Jurisdiction, string> = {
  us: "United States", dc: "Washington, DC", md: "Maryland", va: "Virginia", pr: "Puerto Rico",
  vi: "US Virgin Islands", gu: "Guam", mp: "Northern Mariana Islands", as: "American Samoa",
};

function formatDate(date: Date, language: string) {
  return date.toLocaleDateString(language === "es" ? "es-US" : "en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** Upcoming sourced events for the reader's place plus federal ones. */
export function upcomingFor(location: unknown, types: string[], now = new Date()) {
  const place = locationJurisdiction(location);
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return {
    place,
    events: [...starterEvents(now), ...dcMeetingEvents(now)].sort((a, b) => a.date.getTime() - b.date.getTime()).filter(event =>
      types.includes(event.type) && event.date >= today &&
      (event.jurisdiction === "us" || event.jurisdiction == null || event.jurisdiction === place)),
  };
}

const electionType = (title: string) => /primary/i.test(title) ? "primary" : /runoff/i.test(title) ? "runoff" : /special/i.test(title) ? "special" : "general";

export function registerCivicDateRoutes(app: Express) {
  app.post("/api/civic/elections", (req, res) => {
    const { location, language = "en" } = req.body ?? {};
    const { place, events } = upcomingFor(location, ["Election"]);
    res.json({
      source: "calendar",
      elections: events.map(event => ({
        name: event.title,
        type: electionType(event.title),
        date: formatDate(event.date, language),
        registrationDeadline: "",
        offices: [],
        location: placeNames[(event.jurisdiction as Jurisdiction) ?? "us"] ?? (place ? placeNames[place] : ""),
        infoUrl: event.url ?? undefined,
      })),
    });
  });

  app.post("/api/civic/local-elections", (req, res) => {
    const { location, language = "en" } = req.body ?? {};
    const { place, events } = upcomingFor(location, ["Election"]);
    res.json({
      source: "calendar",
      elections: events.filter(event => event.jurisdiction === place).map(event => ({
        name: event.title,
        date: formatDate(event.date, language),
        type: electionType(event.title),
        offices: [],
        registrationDeadline: "",
        pollsOpen: "",
        pollsClose: "",
        electionBoardUrl: event.url ?? undefined,
      })),
    });
  });

  app.post("/api/civic/public-meetings", (req, res) => {
    const { location, language = "en" } = req.body ?? {};
    const { events } = upcomingFor(location, ["Government Meeting"]);
    res.json({
      source: "calendar",
      meetings: events.slice(0, 8).map(event => ({
        title: event.title,
        body: event.description ?? "",
        date: formatDate(event.date, language),
        time: event.time ?? "",
        location: event.location || (placeNames[(event.jurisdiction as Jurisdiction) ?? "us"] ?? ""),
        virtual: false,
        agendaUrl: event.url ?? undefined,
        type: "committee",
      })),
    });
  });

  app.post("/api/civic/community-events", (req, res) => {
    const { location, language = "en" } = req.body ?? {};
    const { events } = upcomingFor(location, ["Community Event", "Civic Awareness", "Holiday"]);
    res.json({
      source: "calendar",
      events: events.slice(0, 10).map(event => ({
        name: event.title,
        type: event.type === "Holiday" ? "cultural" : "civic-meeting",
        date: formatDate(event.date, language),
        time: event.time ?? undefined,
        location: placeNames[(event.jurisdiction as Jurisdiction) ?? "us"] ?? "",
        description: event.description ?? "",
        cost: "",
        organizer: "",
        url: event.url ?? undefined,
      })),
    });
  });
}
