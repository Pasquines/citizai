import type { CivicEvent } from "@shared/schema";

export type ViewerEvent = CivicEvent & { fromReader?: boolean };

/**
 * Which events a viewer sees: Citizai's own dates, the viewer's own events, and
 * events other readers chose to share (signed-in viewers only). Imported
 * calendars are never shared.
 */
export function eventsForViewer(events: CivicEvent[], viewerId: string | null): CivicEvent[] {
  return events.filter(event =>
    event.createdBy == null ||
    event.createdBy === viewerId ||
    (viewerId != null && event.shared && event.sourceId == null),
  );
}

/** Others' shared events never say who added them. */
export function hideSharers(events: CivicEvent[], viewerId: string | null): ViewerEvent[] {
  return events.map(event =>
    event.createdBy != null && event.createdBy !== viewerId
      ? { ...event, createdBy: null, fromReader: true }
      : event,
  );
}
