// DC's mayor, from official sources only. No AI, no Wikidata (which lists no DC mayor for this lookup).
// - Current mayor: the Executive Office of the Mayor (mayor.dc.gov).
// - Mayor-elect: the DC Board of Elections' certified results for the Nov. 3, 2026 general election.
// - Turnover: the Mayor's term begins at noon on January 2 after the election (D.C. Code § 1-204.21).
// Checked Dec. 26, 2026. DC's delegate to the House comes from the House Clerk's list (representatives.ts).

export const DC_SOURCES = {
  mayor: "https://mayor.dc.gov/",
  results2026: "https://electionresults.dcboe.org/election_results/2026-General-Election",
  code: "https://code.dccouncil.gov/us/dc/council/code/sections/1-204.21",
} as const;

/** Noon Eastern on Jan. 2, 2027. */
export const DC_MAYOR_TAKES_OFFICE = Date.parse("2027-01-02T17:00:00Z");

export type DcOfficial = { name: string; title: string; website: string | null; source: string };

export function dcMayor(now = Date.now()): DcOfficial[] {
  const outgoing: DcOfficial = { name: "Muriel Bowser", title: "Mayor of the District of Columbia", website: DC_SOURCES.mayor, source: DC_SOURCES.mayor };
  const elected: DcOfficial = { name: "Janeese Lewis George", title: "Mayor of the District of Columbia", website: DC_SOURCES.mayor, source: DC_SOURCES.results2026 };
  if (now >= DC_MAYOR_TAKES_OFFICE) return [elected];
  return [outgoing, { ...elected, title: "Mayor-elect, takes office Jan. 2, 2027", website: null }];
}
