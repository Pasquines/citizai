import { dcMeetingEvents, scheduleDcMeetingRefresh } from "./dc-public-meetings";
import { scheduleVaForumRefresh, vaForumEvents } from "./va-comment-forums";

// Dates read from official calendars (not computed), kept in memory and refreshed in the background:
// DC public body meetings (open-dc.gov) and Virginia's open public comment forums (Regulatory Town Hall).
// See docs/civic-calendar-dates.md, "Read from official calendars".

export function officialEvents(now = new Date()) {
  return [...dcMeetingEvents(now), ...vaForumEvents(now)];
}

export function scheduleOfficialEventRefresh() {
  scheduleDcMeetingRefresh();
  scheduleVaForumRefresh();
}
