import type { CivicEvent, InsertCivicEvent } from "@shared/schema";
import { officialEvents } from "./official-events";
import { PLACES } from "@shared/places";
import { day, lastWeekday, nthWeekday } from "@shared/places/dates";

type StarterEvent = InsertCivicEvent & { id: string; date: Date };
type DatedEvent = Omit<StarterEvent, "id">;


function federalElectionDay(year: number): Date {
  // Tuesday after the first Monday, not always the first Tuesday.
  const firstMonday = nthWeekday(year, 11, 1, 1);
  return day(year, 11, firstMonday.getUTCDate() + 1);
}

function federalTaxDueDate(year: number): Date {
  // IRS: April 15 moves past weekends and D.C. legal holidays.
  // D.C. observes Emancipation Day (April 16) on Friday if Saturday,
  // or Monday if Sunday. Other local holidays/disaster extensions may apply.
  const emancipation = day(year, 4, 16);
  const observed = emancipation.getUTCDay() === 6
    ? day(year, 4, 15)
    : emancipation.getUTCDay() === 0 ? day(year, 4, 17) : emancipation;
  const due = day(year, 4, 15);
  while (due.getUTCDay() === 0 || due.getUTCDay() === 6 || due.getTime() === observed.getTime()) {
    due.setUTCDate(due.getUTCDate() + 1);
  }
  return due;
}

function nationalEvents(year: number): DatedEvent[] {
  return [
    {
      title: "Federal Tax Filing Deadline (standard)",
      description: "Typical federal due date for calendar-year individual returns. Local holidays and disaster extensions can change your deadline; confirm with the IRS before filing.",
      date: federalTaxDueDate(year),
      type: "Deadline",
      url: "https://www.irs.gov/filing/individuals/when-to-file",
      isNational: true,
    },
    {
      title: "HealthCare.gov Open Enrollment Begins",
      description: "Open enrollment for next year's coverage begins on the federal Marketplace. State-run marketplaces may use different dates; check your marketplace.",
      date: day(year, 11, 1),
      time: "All Day",
      type: "Deadline",
      url: "https://www.healthcare.gov/quick-guide/dates-and-deadlines/",
      isNational: true,
    },
    {
      title: "HealthCare.gov Open Enrollment Ends",
      description: "Last day for most people to enroll through the federal Marketplace for this year's coverage. State-run marketplace dates may differ; confirm before relying on this date.",
      date: day(year, 1, 15),
      type: "Deadline",
      url: "https://www.healthcare.gov/quick-guide/dates-and-deadlines/",
      isNational: true,
    },
    {
      title: "Constitution Day",
      description: "Commemorates the signing of the U.S. Constitution on September 17, 1787.",
      date: day(year, 9, 17),
      type: "Civic Awareness",
      url: "https://www.archives.gov/news/topics/constitution-day",
      isNational: true,
    },
    {
      title: "Earth Day",
      description: "Annual event supporting environmental protection. Many local cleanups and civic events.",
      date: day(year, 4, 22),
      type: "Civic Awareness",
      url: "https://www.earthday.org/",
      isNational: true,
    },
    ...(year % 2 === 0 ? [{
      title: `Federal Election Day ${year}`,
      description: "General election for Congress and, every four years, President. Check local voting hours, registration deadlines, and your ballot.",
      date: federalElectionDay(year),
      time: "Varies by state",
      type: "Election",
      url: "https://vote.gov/",
      isNational: true,
    }] : []),
  ];
}



const OPM_HOLIDAYS = "https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/";

/** Federal legal holidays. Each place's own holidays are in its config (shared/places/). Observed days off can shift when a date falls on a weekend. */
function holidayEvents(year: number): DatedEvent[] {
  const federal = (title: string, date: Date, description: string): DatedEvent => ({
    title, description: `${description} Federal holiday under 5 U.S.C. 6103; when it falls on a weekend, the observed day off may differ.`,
    date, type: "National Holiday", url: OPM_HOLIDAYS, isNational: true, jurisdiction: "us",
  });
  const events: DatedEvent[] = [
    federal("New Year's Day", day(year, 1, 1), "Start of the calendar year."),
    federal("Martin Luther King Jr. Day", nthWeekday(year, 1, 1, 3), "Honors Dr. King on the third Monday in January; also a national day of service."),
    federal("Washington's Birthday (Presidents Day)", nthWeekday(year, 2, 1, 3), "Third Monday in February."),
    federal("Memorial Day", lastWeekday(year, 5, 1), "Honors military personnel who died in service; last Monday in May."),
    federal("Juneteenth National Independence Day", day(year, 6, 19), "Commemorates the end of slavery in the United States."),
    federal("Independence Day", day(year, 7, 4), "Celebrates the Declaration of Independence adopted on July 4, 1776."),
    federal("Labor Day", nthWeekday(year, 9, 1, 1), "Honors workers; first Monday in September."),
    federal("Columbus Day", nthWeekday(year, 10, 1, 2), "Second Monday in October. Several places observe it under other names, such as Indigenous Peoples' Day."),
    federal("Veterans Day", day(year, 11, 11), "Honors military veterans."),
    federal("Thanksgiving Day", nthWeekday(year, 11, 4, 4), "Fourth Thursday in November."),
    federal("Christmas Day", day(year, 12, 25), "December 25."),
  ];
  return events;
}

/** Recurring community and civic-participation days, with the organizer's rule. */
function communityEvents(year: number): DatedEvent[] {
  return [
    {
      title: "National Night Out",
      description: "Neighbors, police and local groups meet outdoors to build community and safety, on the first Tuesday in August. Some communities hold it on other dates; check your local police or city.",
      date: nthWeekday(year, 8, 2, 1),
      time: "Evening",
      type: "Community Event",
      url: "https://www.arlingtonva.us/Government/Departments/Police-Department/Community-Engagement/National-Night-Out",
      isNational: true,
      jurisdiction: "us",
    },
    {
      title: "National Public Lands Day",
      description: "The largest single-day volunteer event for public lands, held the fourth Saturday in September. Many parks waive entrance fees.",
      date: nthWeekday(year, 9, 6, 4),
      type: "Community Event",
      url: "https://www.neefusa.org/npld",
      isNational: true,
      jurisdiction: "us",
    },
    {
      title: "Patriot Day",
      description: "September 11 is Patriot Day under 36 U.S.C. § 144, remembering those lost in the 2001 attacks. Many communities hold service projects.",
      date: day(year, 9, 11),
      type: "Civic Awareness",
      url: "https://www.law.cornell.edu/uscode/text/36/144",
      isNational: true,
      jurisdiction: "us",
    },
  ];
}

// Organizer-announced dates only. NVRD does not consistently follow a weekday
// formula; Open Gov Week's dates are set by its organizer each year.
const announcedEvents: DatedEvent[] = [
  {
    title: "Sunshine Week",
    description: "A national week on open government and access to public information, March 14–20, 2027.",
    date: day(2027, 3, 14),
    time: "All Week",
    type: "Civic Awareness",
    url: "https://sunshineweek.org/sun/",
    isNational: true,
  },
  {
    title: "National Voter Registration Day",
    description: "Organizer-announced day to register to vote or check your registration. This is not a registration deadline; check your state's rules.",
    date: day(2026, 9, 15),
    time: "All Day",
    type: "Civic Awareness",
    url: "https://nationalvoterregistrationday.org/",
    isNational: true,
  },
  {
    title: "National Voter Registration Day",
    description: "Organizer-announced day to register to vote or check your registration. This is not a registration deadline; check your state's rules.",
    date: day(2027, 9, 14),
    time: "All Day",
    type: "Civic Awareness",
    url: "https://nationalvoterregistrationday.org/",
    isNational: true,
  },
  {
    title: "Open Government Week",
    description: "Organizer-announced week of events supporting transparency and participation in government, May 18–22, 2026.",
    date: day(2026, 5, 18),
    time: "All Week",
    type: "Civic Awareness",
    url: "https://www.opengovweek.org/",
    isNational: true,
  },
  {
    title: "Census Day 2030",
    description: "Reference date for the 2030 U.S. Census. Check Census Bureau instructions for how and when to respond.",
    date: day(2030, 4, 1),
    time: "All Day",
    type: "Civic Awareness",
    url: "https://www.census.gov/programs-surveys/decennial-census/decade/2030/2030-census-main.html",
    isNational: true,
  },
];

// Titles from the former seed endpoint, including dates that are no longer safe
// to show. Only system-created rows are replaced; user-created events stay intact.
const legacyStarterTitles = new Set([
  "Tax Filing Deadline",
  "Federal Tax Filing Deadline",
  "FAFSA Priority Deadline",
  "ACA Open Enrollment Begins",
  "ACA Open Enrollment Deadline",
  "National Voter Registration Day",
  "Constitution Day",
  "Independence Day",
  "Midterm Election Day 2026",
  "Presidential Election Day 2028",
  "General Election Day",
  "Veterans Day",
  "Martin Luther King Jr. Day",
  "Earth Day",
  "Open Government Week",
  "Census Day 2030",
  "Census Day (Decennial)",
]);

export function starterEvents(now = new Date()): StarterEvent[] {
  const year = now.getUTCFullYear();
  const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
  return [
    ...[year - 1, year, year + 1].flatMap(y => [
      ...nationalEvents(y).map(event => ({ ...event, jurisdiction: "us" })),
      // Each place's legal holidays and session dates, from its config (shared/places/).
      ...PLACES.flatMap(place => "dates" in place.calendar ? place.calendar.dates(y) : []),
      ...holidayEvents(y),
      ...communityEvents(y),
    ]),
    ...announcedEvents.map(event => ({ ...event, jurisdiction: "us" })),
    ...PLACES.flatMap(place => "published" in place.calendar ? place.calendar.published : []),
  ]
    .filter(event => event.date >= sixMonthsAgo)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(event => ({
      ...event,
      // Stable IDs make repeated (and simultaneous) invocations safe.
      id: `starter-${event.date.toISOString().slice(0, 10)}-${event.jurisdiction && event.jurisdiction !== "us" ? `${event.jurisdiction}-` : ""}${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "")}`,
    }));
}

export function visibleCivicEvents(saved: CivicEvent[], now = new Date()): CivicEvent[] {
  const userAndOtherEvents = saved.filter(event =>
    event.createdBy != null ||
    (!event.id.startsWith("starter-") && !legacyStarterTitles.has(event.title))
  );
  const currentStarters: CivicEvent[] = [...starterEvents(now), ...officialEvents(now)].map(event => ({
    id: event.id,
    title: event.title,
    description: event.description ?? null,
    date: event.date,
    time: event.time ?? null,
    location: event.location ?? null,
    type: event.type,
    url: event.url ?? null,
    isNational: event.isNational ?? false,
    jurisdiction: event.jurisdiction ?? null,
    sourceId: null,
    createdBy: null,
    shared: false,
    createdAt: null,
  }));
  return [...userAndOtherEvents, ...currentStarters]
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function missingStarterEvents(
  events: StarterEvent[],
  existing: Pick<CivicEvent, "id" | "createdBy" | "title" | "date">[],
): StarterEvent[] {
  return events.filter(event => !existing.some(saved =>
    saved.id === event.id ||
    (saved.createdBy == null && saved.title === event.title &&
      saved.date.toISOString().slice(0, 10) === event.date.toISOString().slice(0, 10))
  ));
}