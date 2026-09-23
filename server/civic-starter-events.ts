import type { CivicEvent, InsertCivicEvent } from "@shared/schema";

type StarterEvent = InsertCivicEvent & { id: string; date: Date };

export function starterEvents(now = new Date()): StarterEvent[] {
  const yr = now.getUTCFullYear();
  const events: Array<Omit<StarterEvent, "id">> = [
    {
      title: "Federal Tax Filing Deadline",
      description: "Federal income tax returns due for the previous tax year. File or request an extension by midnight.",
      date: new Date(Date.UTC(yr, 3, 15)),
      time: "11:59 PM",
      type: "Deadline",
      url: "https://www.irs.gov",
      isNational: true,
    },
    {
      title: "FAFSA Priority Deadline",
      description: "Many states and colleges use FAFSA data for financial aid. Check your state's priority deadline.",
      date: new Date(Date.UTC(yr, 1, 15)),
      time: "11:59 PM",
      type: "Deadline",
      url: "https://studentaid.gov",
      isNational: true,
    },
    {
      title: "ACA Open Enrollment Begins",
      description: "Annual window to enroll in or change health insurance coverage through the marketplace.",
      date: new Date(Date.UTC(yr, 10, 1)),
      time: "All Day",
      type: "Deadline",
      url: "https://www.healthcare.gov",
      isNational: true,
    },
    {
      title: "ACA Open Enrollment Deadline",
      description: "Last day to enroll in a health insurance plan through the ACA marketplace for the upcoming year.",
      date: new Date(Date.UTC(yr, 11, 15)),
      time: "11:59 PM",
      type: "Deadline",
      url: "https://www.healthcare.gov",
      isNational: true,
    },
    {
      title: "National Voter Registration Day",
      description: "Nationwide effort to register eligible voters. Check and confirm your registration status.",
      date: new Date(Date.UTC(yr, 8, 15)),
      time: "All Day",
      type: "Civic Awareness",
      url: "https://nationalvoterregistrationday.org",
      isNational: true,
    },
    {
      title: "Constitution Day",
      description: "Commemorates the signing of the U.S. Constitution on September 17, 1787.",
      date: new Date(Date.UTC(yr, 8, 17)),
      type: "Civic Awareness",
      url: "https://www.archives.gov/founding-docs/constitution",
      isNational: true,
    },
    {
      title: "Independence Day",
      description: "Federal holiday celebrating the Declaration of Independence adopted on July 4, 1776.",
      date: new Date(Date.UTC(yr, 6, 4)),
      type: "National Holiday",
      isNational: true,
    },
    {
      title: "Midterm Election Day 2026",
      description: "All 435 House seats and 34 Senate seats are up for election. Check your polling location.",
      date: new Date(Date.UTC(2026, 10, 3)),
      time: "Varies by state",
      type: "Election",
      url: "https://www.vote.gov",
      isNational: true,
    },
    {
      title: "Presidential Election Day 2028",
      description: "US Presidential election. Register early and confirm your polling location.",
      date: new Date(Date.UTC(2028, 10, 7)),
      time: "Varies by state",
      type: "Election",
      url: "https://www.vote.gov",
      isNational: true,
    },
    {
      title: "Veterans Day",
      description: "Federal holiday honoring all military veterans. Many government offices and banks closed.",
      date: new Date(Date.UTC(yr, 10, 11)),
      type: "National Holiday",
      isNational: true,
    },
    {
      title: "Martin Luther King Jr. Day",
      description: "Federal holiday honoring Dr. King. Many localities hold civic events and volunteer drives.",
      date: new Date(Date.UTC(yr, 0, 20)),
      type: "National Holiday",
      isNational: true,
    },
    {
      title: "Earth Day",
      description: "Annual event supporting environmental protection. Many local cleanups and civic events.",
      date: new Date(Date.UTC(yr, 3, 22)),
      type: "Civic Awareness",
      url: "https://www.earthday.org",
      isNational: true,
    },
    {
      title: "Open Government Week",
      description: "Week of events supporting transparency, participation, and collaboration in government.",
      date: new Date(Date.UTC(yr, 2, 17)),
      time: "All Week",
      type: "Civic Awareness",
      url: "https://www.whitehouse.gov",
      isNational: true,
    },
    {
      title: "Census Day 2030",
      description: "The decennial U.S. Census counts every person living in the U.S. Participation is required by law.",
      date: new Date(Date.UTC(2030, 3, 1)),
      time: "All Day",
      type: "Civic Awareness",
      url: "https://www.census.gov",
      isNational: true,
    },
  ];

  const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
  return events
    .filter(event => event.date >= sixMonthsAgo)
    .map(event => ({
      ...event,
      // Stable IDs make repeated (and simultaneous) invocations safe.
      id: `starter-${event.date.toISOString().slice(0, 10)}-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "")}`,
    }));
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