import type { CivicEvent, InsertCivicEvent } from "@shared/schema";

type StarterEvent = InsertCivicEvent & { id: string; date: Date };
type DatedEvent = Omit<StarterEvent, "id">;

const day = (year: number, month: number, date: number) => new Date(Date.UTC(year, month - 1, date));

function nthWeekday(year: number, month: number, weekday: number, n: number): Date {
  const first = day(year, month, 1).getUTCDay();
  return day(year, month, 1 + (weekday - first + 7) % 7 + 7 * (n - 1));
}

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
      title: "Independence Day",
      description: "Federal holiday celebrating the Declaration of Independence adopted on July 4, 1776. The observed day off may differ.",
      date: day(year, 7, 4),
      type: "National Holiday",
      url: "https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/",
      isNational: true,
    },
    {
      title: "Veterans Day",
      description: "Federal holiday honoring military veterans. The observed day off may differ.",
      date: day(year, 11, 11),
      type: "National Holiday",
      url: "https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/",
      isNational: true,
    },
    {
      title: "Martin Luther King Jr. Day",
      description: "Federal holiday honoring Dr. King, observed on the third Monday in January.",
      date: nthWeekday(year, 1, 1, 3),
      type: "National Holiday",
      url: "https://www.nps.gov/subjects/npscelebrates/mlk-day.htm",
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

// Session dates set by law, computed per year. Each cites the provision it follows.
function legislativeEvents(year: number): DatedEvent[] {
  const events: DatedEvent[] = [
    {
      // Ley Núm. 9 de 9 de abril de 1954, sección 1.
      title: "Puerto Rico Legislative Assembly: first ordinary session opens",
      description: `Runs through June 30, ${year}. Set by Act No. 9 of 1954; a joint resolution can change a session's limits.`,
      date: nthWeekday(year, 1, 1, 2),
      type: "Government Meeting",
      url: "https://www.oslpr.org/",
      jurisdiction: "pr",
    },
    {
      title: "Puerto Rico Legislative Assembly: first ordinary session ends",
      description: "Last day of the January–June ordinary session under Act No. 9 of 1954, unless extended.",
      date: day(year, 6, 30),
      type: "Government Meeting",
      url: "https://www.oslpr.org/",
      jurisdiction: "pr",
    },
    {
      // 48 U.S.C. § 1573(a).
      title: "Legislature of the Virgin Islands: regular session opens",
      description: "The Revised Organic Act sets the second Monday in January unless the Legislature fixes a different date by law. In odd-numbered years, newly elected senators take office the same day.",
      date: nthWeekday(year, 1, 1, 2),
      type: "Government Meeting",
      url: "https://legvi.org/",
      jurisdiction: "vi",
    },
    {
      // 2 GCA § 1118(a).
      title: "Guam Legislature: regular session convenes",
      description: `Convenes at 10 a.m. on the first Monday in January under 2 GCA § 1118. ${year % 2 === 1 ? "It is the first regular session of a new Legislature." : "It is the second regular session of the current Legislature."}`,
      date: nthWeekday(year, 1, 1, 1),
      time: "10:00 AM",
      type: "Government Meeting",
      url: "https://guamlegislature.gov/",
      jurisdiction: "gu",
    },
    {
      // Revised Constitution of American Samoa, Art. II, § 8.
      title: "American Samoa Fono: first regular session opens",
      description: "The Revised Constitution sets two 45-day regular sessions a year, the first beginning the second Monday in January.",
      date: nthWeekday(year, 1, 1, 2),
      type: "Government Meeting",
      url: "https://www.americansamoa.gov/",
      jurisdiction: "as",
    },
    {
      title: "American Samoa Fono: second regular session opens",
      description: "The second 45-day regular session begins the second Monday in July under the Revised Constitution, Art. II, § 8.",
      date: nthWeekday(year, 7, 1, 2),
      type: "Government Meeting",
      url: "https://www.americansamoa.gov/",
      jurisdiction: "as",
    },
  ];
  // Puerto Rico holds no second ordinary session in general-election years (every fourth year: 2028, 2032…).
  if (year % 4 !== 0) {
    const thirdThursdayNov = nthWeekday(year, 11, 4, 3);
    events.push(
      {
        title: "Puerto Rico Legislative Assembly: second ordinary session opens",
        description: "Opens the third Monday in August under Act No. 9 of 1954 and runs to the Tuesday before the third Thursday in November.",
        date: nthWeekday(year, 8, 1, 3),
        type: "Government Meeting",
        url: "https://www.oslpr.org/",
        jurisdiction: "pr",
      },
      {
        title: "Puerto Rico Legislative Assembly: second ordinary session ends",
        description: "Last day of the August–November ordinary session under Act No. 9 of 1954, unless extended.",
        date: day(year, 11, thirdThursdayNov.getUTCDate() - 2),
        type: "Government Meeting",
        url: "https://www.oslpr.org/",
        jurisdiction: "pr",
      },
    );
  }
  // The CNMI Legislature organizes after each general election (even years), on the second Monday of January.
  if (year % 2 === 1) {
    events.push({
      title: "CNMI Commonwealth Legislature: organizational meeting",
      description: "The newly elected Legislature meets to organize on the second Monday of January under the CNMI Constitution, Art. II, § 13.",
      date: nthWeekday(year, 1, 1, 2),
      type: "Government Meeting",
      url: "https://cnmileg.net/",
      jurisdiction: "mp",
    });
  }
  return events;
}

// Dates published by state offices for a specific year.
const publishedStateEvents: DatedEvent[] = [
  {
    title: "Maryland General Assembly: 2027 session opens",
    description: "The 451st General Assembly convenes in Annapolis for its 90-day session, January 13 to April 12, 2027.",
    date: day(2027, 1, 13),
    type: "Government Meeting",
    url: "https://msa.maryland.gov/msa/mdmanual/07leg/html/sessions/2027.html",
    jurisdiction: "md",
  },
  {
    title: "Maryland General Assembly: 2027 session ends",
    description: "Last day of the 2027 regular session (January 13 – April 12, 2027), per the Maryland Manual.",
    date: day(2027, 4, 12),
    type: "Government Meeting",
    url: "https://msa.maryland.gov/msa/mdmanual/07leg/html/sessions/2027.html",
    jurisdiction: "md",
  },
  {
    title: "Virginia General Assembly: 2027 session convenes",
    description: "Day one of the 2027 regular session on the Division of Legislative Services calendar.",
    date: day(2027, 1, 13),
    type: "Government Meeting",
    url: "https://dls.virginia.gov/pubs/calendar/cal2027_1.pdf",
    jurisdiction: "va",
  },
  {
    title: "Virginia primary election (if held)",
    description: "Primary date on the Virginia Department of Elections five-year calendar. Primaries are held only where parties choose them.",
    date: day(2027, 6, 15),
    type: "Election",
    url: "https://www.elections.virginia.gov/media/boardpapers/calendar/Five_year_election_day_calendar_2026_2030.pdf",
    jurisdiction: "va",
  },
  {
    title: "Virginia general election",
    description: "All 40 Senate of Virginia seats and all 100 House of Delegates seats, plus local offices, per the Department of Elections calendar.",
    date: day(2027, 11, 2),
    time: "6:00 AM – 7:00 PM",
    type: "Election",
    url: "https://www.elections.virginia.gov/media/boardpapers/calendar/Five_year_election_day_calendar_2026_2030.pdf",
    jurisdiction: "va",
  },
];

// Organizer-announced dates only. NVRD does not consistently follow a weekday
// formula; Open Gov Week's dates are set by its organizer each year.
const announcedEvents: DatedEvent[] = [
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
      ...legislativeEvents(y),
    ]),
    ...announcedEvents.map(event => ({ ...event, jurisdiction: "us" })),
    ...publishedStateEvents,
  ]
    .filter(event => event.date >= sixMonthsAgo)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(event => ({
      ...event,
      // Stable IDs make repeated (and simultaneous) invocations safe.
      id: `starter-${event.date.toISOString().slice(0, 10)}-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "")}`,
    }));
}

export function visibleCivicEvents(saved: CivicEvent[], now = new Date()): CivicEvent[] {
  const userAndOtherEvents = saved.filter(event =>
    event.createdBy != null ||
    (!event.id.startsWith("starter-") && !legacyStarterTitles.has(event.title))
  );
  const currentStarters: CivicEvent[] = starterEvents(now).map(event => ({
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