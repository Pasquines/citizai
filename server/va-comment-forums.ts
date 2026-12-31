import { createHash } from "node:crypto";

// Virginia's open public comment forums, from the Virginia Regulatory Town Hall (townhall.virginia.gov),
// run by the Department of Planning and Budget. Each open forum on a regulation, petition for rulemaking,
// periodic review or general notice becomes a date on Virginia readers' civic calendar: the day the forum
// closes, linked to the forum's page, where anyone can read and post comments. Board, regulation, action,
// stage and subject are kept as the Town Hall lists them.
//
// The Town Hall's robots.txt asks for a 5-second crawl delay and doesn't exclude /L/Forums.cfm. All open
// forums are on that one page, so it is read once on start and every six hours.

export const TOWN_HALL = "https://townhall.virginia.gov";
export const TOWN_HALL_FORUMS = `${TOWN_HALL}/L/Forums.cfm`;
const USER_AGENT = "Citizai/1.0 (+https://citiz.ai; civic calendar)";
const REFRESH_MS = 6 * 60 * 60 * 1000;
const ZONE = "America/New_York";

const KINDS = {
  stageid: "Regulatory action",
  periodicreviewid: "Periodic review",
  petitionid: "Petition for rulemaking",
  generalnoticeid: "General notice",
} as const;

export type VaForum = {
  id: string;
  kind: (typeof KINDS)[keyof typeof KINDS];
  board: string | null;
  chapter: string | null;
  chapterTitle: string | null;
  subject: string | null;
  stage: string | null;
  closes: string;
  url: string;
};

type Fetch = typeof fetch;

const NAMED: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘" };
const decode = (value: string) => value
  .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
  .replace(/&([a-z]+);/gi, (whole, name: string) => NAMED[name] ?? whole);
const text = (html: string | undefined) => html == null ? "" : decode(html.replace(/<[^>]+>/g, " ")).replace(/\u2011/g, "-").replace(/\s+/g, " ").trim();

const TOKENS = /<td colspan=3 style="background-color: #DAEDED; font-weight:bold;">([\s\S]*?)<\/td>|<td style="width: 80px; text-align: center">/gi;

/** The open forums on the Town Hall's "Public comment forums" page, each under the board it belongs to. */
export function parseTownHallForums(html: string): VaForum[] {
  const tokens = [...html.matchAll(TOKENS)];
  const forums: VaForum[] = [];
  let board: string | null = null;
  tokens.forEach((token, i) => {
    if (token[1] != null) { board = text(token[1]) || null; return; }
    const row = html.slice(token.index!, tokens[i + 1]?.index ?? token.index! + 6000);
    const link = row.match(/<A href="(comments\.cfm\?(stageid|periodicreviewid|petitionid|generalnoticeid)=(\d+))">/i);
    const closes = row.match(/Closes:\s*(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/);
    if (!link || !closes) return;
    const [month, day] = [Number(closes[1]), Number(closes[2])];
    const year = closes[3].length === 2 ? 2000 + Number(closes[3]) : Number(closes[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return;
    const left = row.match(/<td style="width: 260px;">([\s\S]*?)<\/td>/i)?.[1] ?? "";
    const chapter = text(left.match(/class="link2">\[([\s\S]*?)\]<\/a>/i)?.[1]) || null;
    const chapterTitle = text(left.replace(/<div style="margin-bottom: 8px;">[\s\S]*?<\/div>/i, "")) || null;
    const labeled = (label: string) => text(row.match(new RegExp(`class="linkgreen">${label}:</A></td>\\s*<td[^>]*>([\\s\\S]*?)</td>`, "i"))?.[1]) || null;
    const subject = labeled("Action") ?? (text(row.match(/<div style="float: left; width: \d+px; margin-left: 6px;">([\s\S]*?)<\/div>/i)?.[1]) || null);
    const key = link[2].toLowerCase() as keyof typeof KINDS;
    forums.push({
      id: `${key}-${link[3]}`,
      kind: KINDS[key],
      board,
      chapter,
      chapterTitle: chapter ? chapterTitle : null,
      subject: subject ?? (chapter ? null : chapterTitle),
      stage: labeled("Stage"),
      closes: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      url: `${TOWN_HALL}/L/${decode(link[1])}`,
    });
  });
  return forums;
}

export async function loadVaForums(fetchImpl: Fetch = fetch): Promise<VaForum[]> {
  const response = await fetchImpl(TOWN_HALL_FORUMS, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${TOWN_HALL_FORUMS} returned ${response.status}`);
  const forums = parseTownHallForums(await response.text());
  if (!forums.length) throw new Error(`${TOWN_HALL_FORUMS} listed no forums Citizai could read`);
  return forums;
}

let snapshot: VaForum[] | null = null;
let refreshing: Promise<void> | null = null;

/** Replaces the stored forums with a fresh read. A failed read keeps the last good one. */
export function refreshVaForums(fetchImpl: Fetch = fetch): Promise<void> {
  refreshing ??= loadVaForums(fetchImpl)
    .then(forums => { snapshot = forums; })
    .catch(error => { console.warn(`Virginia comment forums: ${error instanceof Error ? error.message : error}`); })
    .finally(() => { refreshing = null; });
  return refreshing;
}

/** Reads on server start and every six hours after. Off in tests. */
export function scheduleVaForumRefresh() {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) return;
  void refreshVaForums();
  setInterval(() => { void refreshVaForums(); }, REFRESH_MS).unref();
}

export function setVaForumsForTest(forums: VaForum[] | null) { snapshot = forums; }

const todayInVirginia = (now: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export type ForumEvent = {
  id: string; title: string; description: string; date: Date; time: null; location: null;
  type: "Deadline"; url: string; jurisdiction: "va"; isNational: false;
  /** The forum as the Town Hall lists it, for the public comment period pages. */
  forum: VaForum;
};

/** Forums still open, as the day each one closes on Virginia readers' calendar. */
export function vaForumEvents(now = new Date()): ForumEvent[] {
  if (!snapshot) return [];
  const today = todayInVirginia(now);
  return snapshot.filter(forum => forum.closes >= today).map(forum => {
    const [year, month, day] = forum.closes.split("-").map(Number);
    const what = forum.subject ?? forum.chapterTitle ?? forum.kind;
    const details = [
      forum.board ? `Board: ${forum.board}.` : null,
      `${forum.kind}${forum.stage ? `, ${forum.stage} stage` : ""}.`,
      forum.chapter ? `Regulation: ${forum.chapter}${forum.chapterTitle ? ` ${forum.chapterTitle}` : ""}.` : null,
      "Comments are posted on the forum's page on the Virginia Regulatory Town Hall.",
    ].filter(Boolean).join(" ");
    return {
      id: `vatownhall-${createHash("sha1").update(forum.id).digest("hex").slice(0, 16)}`,
      title: `Public comment closes: ${what}`,
      description: details,
      date: new Date(Date.UTC(year, month - 1, day)),
      time: null,
      location: null,
      type: "Deadline" as const,
      url: forum.url,
      jurisdiction: "va" as const,
      isNational: false as const,
      forum,
    };
  });
}
