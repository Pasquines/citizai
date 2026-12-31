import { dcMeetingEvents, scheduleDcMeetingRefresh, type MeetingEvent } from "./dc-public-meetings";
import { scheduleVaForumRefresh, vaForumEvents, type ForumEvent } from "./va-comment-forums";
import { PLACES, type OfficialCalendar } from "@shared/places";

// Dates read from official calendars (not computed), kept in memory and refreshed in the background:
// DC public body meetings (open-dc.gov) and Virginia's open public comment forums (Regulatory Town Hall).
// Each place's config (shared/places/) lists the official calendars it uses.
// See docs/civic-calendar-dates.md, "Read from official calendars".

type OfficialEvent = MeetingEvent | ForumEvent;
const READERS: Record<OfficialCalendar, { events: (now: Date) => OfficialEvent[]; schedule: () => void }> = {
  "open-dc": { events: dcMeetingEvents, schedule: scheduleDcMeetingRefresh },
  "va-town-hall": { events: vaForumEvents, schedule: scheduleVaForumRefresh },
};
const used = (): OfficialCalendar[] => [...new Set(PLACES.flatMap(place => "official" in place.calendar ? [...place.calendar.official] : []))] as OfficialCalendar[];

export function officialEvents(now = new Date()): OfficialEvent[] {
  return used().flatMap(id => READERS[id].events(now));
}

export function scheduleOfficialEventRefresh() {
  for (const id of used()) READERS[id].schedule();
}
