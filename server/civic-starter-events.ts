import type { CivicEvent, InsertCivicEvent } from "@shared/schema";
import { dcMeetingEvents } from "./dc-public-meetings";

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

function lastWeekday(year: number, month: number, weekday: number): Date {
  const last = day(year, month + 1, 0);
  return day(year, month, last.getUTCDate() - (last.getUTCDay() - weekday + 7) % 7);
}

/** Gregorian Easter Sunday (anonymous Gregorian algorithm). */
function easterSunday(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), date = ((h + l - 7 * m + 114) % 31) + 1;
  return day(year, month, date);
}
const shift = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);

const OPM_HOLIDAYS = "https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/";
const PR_HOLIDAYS = "https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/88-1969.pdf";
const VI_HOLIDAYS = "https://law.justia.com/codes/virgin-islands/2019/title-1/chapter-11/171";
const GU_HOLIDAYS = "https://law.justia.com/codes/guam/title-1/chapter-10/";
const MP_HOLIDAYS = "https://cnmilaw.gov/docs/cmc_section/T1/311.pdf";
const AS_HOLIDAYS = "https://paclii.org/as/legis/consol_act/glac225";
const DC_HOLIDAYS = "https://code.dccouncil.gov/us/dc/council/code/sections/1-612.02";
const PR_POLITICAL_CODE = "https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/0-1902.pdf";
const PR_THREE_KINGS = "https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/3-1931.pdf";
const MD_HOLIDAYS = "https://mgaleg.maryland.gov/2026RS/Statute_Web/ggp/1-111.pdf";
const VA_HOLIDAYS = "https://law.lis.virginia.gov/vacode/title2.2/chapter33/section2.2-3300/";

/** Legal holidays from federal, DC and territorial law. Observed days off can shift when a date falls on a weekend. */
function holidayEvents(year: number): DatedEvent[] {
  const federal = (title: string, date: Date, description: string): DatedEvent => ({
    title, description: `${description} Federal holiday under 5 U.S.C. 6103; when it falls on a weekend, the observed day off may differ.`,
    date, type: "National Holiday", url: OPM_HOLIDAYS, isNational: true, jurisdiction: "us",
  });
  const local = (jurisdiction: string, title: string, date: Date, description: string, url: string): DatedEvent => ({
    title, description, date, type: "Holiday", url, jurisdiction,
  });
  const easter = easterSunday(year);
  const MD_SUNDAY = " If it falls on a Sunday, it's observed the next Monday.";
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

    local("dc", "DC Emancipation Day", day(year, 4, 16), "Marks the 1862 Compensated Emancipation Act that freed enslaved people in the District. A DC legal holiday under D.C. Code § 1-612.02.", DC_HOLIDAYS),

    local("pr", "Día de las Mujeres y Hombres Próceres de Puerto Rico", nthWeekday(year, 2, 1, 3), "Honors Puerto Rico's notable figures, observed with Presidents Day under Act No. 88 of 1969.", PR_HOLIDAYS),
    local("pr", "Día de la Abolición de la Esclavitud", day(year, 3, 22), "Marks the 1873 abolition of slavery in Puerto Rico. Legal holiday under Act No. 88 of 1969.", PR_HOLIDAYS),
    local("pr", "Día de la Constitución del Estado Libre Asociado", day(year, 7, 25), "Marks the 1952 Constitution of Puerto Rico. Legal holiday under Act No. 88 of 1969.", PR_HOLIDAYS),
    local("pr", "Día de Reyes", day(year, 1, 6), "Three Kings Day. Legal holiday under Act No. 3 of March 27, 1931 (1 L.P.R.A. § 74).", PR_THREE_KINGS),
    local("pr", "Viernes Santo", shift(easter, -2), "Good Friday. Legal holiday under Article 387 of the Political Code of 1902 (1 L.P.R.A. § 71).", PR_POLITICAL_CODE),
    local("pr", "Día de la Puertorriqueñidad", day(year, 11, 19), "Legal holiday under Act No. 88 of 1969. The governor can move holidays by proclamation issued by January 15.", PR_HOLIDAYS),

    local("vi", "Three Kings Day", day(year, 1, 6), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
    local("vi", "Transfer Day", day(year, 3, 31), "Marks the 1917 transfer of the Danish West Indies to the United States. Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
    local("vi", "Holy Thursday", shift(easter, -3), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
    local("vi", "Good Friday", shift(easter, -2), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
    local("vi", "Easter Monday", shift(easter, 1), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
    local("vi", "V.I. Emancipation Day", day(year, 7, 3), "Marks the 1848 emancipation of enslaved people in the Danish West Indies. Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
    local("vi", "Virgin Islands–Puerto Rico Friendship Day", nthWeekday(year, 10, 1, 2), "Observed with Columbus Day under 1 V.I.C. § 171.", VI_HOLIDAYS),
    local("vi", "D. Hamilton Jackson Day (Liberty Day)", day(year, 11, 1), "Honors labor leader and press freedom advocate David Hamilton Jackson. Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),
    local("vi", "Christmas Second Day", day(year, 12, 26), "Legal holiday under 1 V.I.C. § 171.", VI_HOLIDAYS),

    local("gu", "Guam History and Chamorro Heritage Day", nthWeekday(year, 3, 1, 1), "First Monday in March under 1 GCA § 1000.", GU_HOLIDAYS),
    local("gu", "Liberation Day", day(year, 7, 21), "Marks the 1944 liberation of Guam. Legal holiday under 1 GCA § 1000.", GU_HOLIDAYS),
    local("gu", "All Souls' Day", day(year, 11, 2), "Legal holiday under 1 GCA § 1000.", GU_HOLIDAYS),
    local("gu", "Our Lady of Camarin Day", day(year, 12, 8), "Feast of Guam's patron saint. Legal holiday under 1 GCA § 1000.", GU_HOLIDAYS),

    local("mp", "Commonwealth Covenant Day", day(year, 3, 24), "Marks the Covenant establishing the CNMI's political union with the United States. Legal holiday under 1 CMC § 311.", MP_HOLIDAYS),
    local("mp", "Good Friday", shift(easter, -2), "Legal holiday under 1 CMC § 311, as designated in the annual calendar.", MP_HOLIDAYS),
    local("mp", "Commonwealth Cultural Day", nthWeekday(year, 10, 1, 2), "Second Monday in October under 1 CMC § 311.", MP_HOLIDAYS),
    local("mp", "Citizenship Day", day(year, 11, 4), "Legal holiday under 1 CMC § 311.", MP_HOLIDAYS),
    local("mp", "Constitution Day", day(year, 12, 8), "Marks the CNMI Constitution. Legal holiday under 1 CMC § 311.", MP_HOLIDAYS),

    // Maryland: General Provisions Article § 1-111. Days shared with the federal list are left to the federal entries.
    local("md", "Lincoln's Birthday", day(year, 2, 12), `Maryland legal holiday under General Provisions § 1-111.${MD_SUNDAY}`, MD_HOLIDAYS),
    local("md", "Maryland Day", day(year, 3, 25), `Maryland legal holiday under General Provisions § 1-111.${MD_SUNDAY}`, MD_HOLIDAYS),
    local("md", "Good Friday", shift(easter, -2), "Maryland legal holiday under General Provisions § 1-111.", MD_HOLIDAYS),
    local("md", "Defenders' Day", day(year, 9, 12), `Maryland legal holiday under General Provisions § 1-111.${MD_SUNDAY}`, MD_HOLIDAYS),
    local("md", "American Indian Heritage Day", shift(nthWeekday(year, 11, 4, 4), 1), "The Friday after Thanksgiving. Maryland legal holiday under General Provisions § 1-111.", MD_HOLIDAYS),

    // Virginia: Code of Virginia § 2.2-3300. Days shared with the federal list are left to the federal entries.
    local("va", "Thanksgiving Day (Friday)", shift(nthWeekday(year, 11, 4, 4), 1), "Under Code of Virginia § 2.2-3300, Thanksgiving Day is \"the fourth Thursday in November and the Friday next following.\"", VA_HOLIDAYS),
    local("va", "Election Day (state holiday)", shift(nthWeekday(year, 11, 1, 1), 1), `Virginia legal holiday under Code of Virginia § 2.2-3300: the Tuesday following the first Monday in November.`, VA_HOLIDAYS),

    local("as", "Good Friday", shift(easter, -2), "Public holiday under A.S.C.A. § 1.0501.", AS_HOLIDAYS),
    local("as", "American Samoa Flag Day", day(year, 4, 17), "Marks the first raising of the U.S. flag in Tutuila in 1900. Public holiday under A.S.C.A. § 1.0501.", AS_HOLIDAYS),
    local("as", "Manu'a Islands Cession Day", day(year, 7, 16), "Marks the 1904 cession of the Manu'a Islands. Public holiday under A.S.C.A. § 1.0501.", AS_HOLIDAYS),
  ];
  // D.C. Code § 1-612.02: January 20 of every fourth year starting in 1981 (next day if it falls on a Sunday).
  if ((year - 1981) % 4 === 0) {
    const jan20 = day(year, 1, 20);
    events.push(local("dc", "Inauguration Day", jan20.getUTCDay() === 0 ? day(year, 1, 21) : jan20, "Presidential inauguration. A legal holiday for DC government under D.C. Code § 1-612.02.", DC_HOLIDAYS));
  }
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
      ...legislativeEvents(y),
      ...holidayEvents(y),
      ...communityEvents(y),
    ]),
    ...announcedEvents.map(event => ({ ...event, jurisdiction: "us" })),
    ...publishedStateEvents,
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
  const currentStarters: CivicEvent[] = [...starterEvents(now), ...dcMeetingEvents(now)].map(event => ({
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