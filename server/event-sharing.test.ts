// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { CivicEvent } from "@shared/schema";
import { eventsForViewer, hideSharers } from "./event-sharing";

const event = (id: string, createdBy: string | null, shared = false, sourceId: string | null = null): CivicEvent => ({
  id, title: id, description: null, date: new Date("2027-01-01"), time: null, location: null, type: "Town Hall",
  url: null, isNational: false, jurisdiction: "pr", sourceId, createdBy, shared, createdAt: null,
});

describe("event sharing", () => {
  const events = [event("official", null), event("mine", "me"), event("theirs-private", "them"), event("theirs-shared", "them", true), event("theirs-imported", "them", true, "src1")];

  it("keeps added events private unless shared, and shows shared ones to signed-in readers only", () => {
    expect(eventsForViewer(events, "me").map(e => e.id)).toEqual(["official", "mine", "theirs-shared"]);
    expect(eventsForViewer(events, null).map(e => e.id)).toEqual(["official"]);
  });

  it("never says who shared an event", () => {
    const shown = hideSharers(eventsForViewer(events, "me"), "me");
    expect(shown.find(e => e.id === "theirs-shared")).toMatchObject({ createdBy: null, fromReader: true });
    expect(shown.find(e => e.id === "mine")).toMatchObject({ createdBy: "me" });
    expect(shown.find(e => e.id === "official")?.fromReader).toBeUndefined();
  });
});
