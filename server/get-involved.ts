import type { Express } from "express";

// Public Trello board "Citizai: Get involved". Cards in its "Help wanted" list
// are shown on /get-involved. The board must be public for Trello to share it.
export const HELP_BOARD_URL = "https://trello.com/b/GI4THHvW/citizai-get-involved";
const BOARD_JSON = "https://trello.com/b/GI4THHvW.json";
const HELP_LIST = "help wanted";
const CACHE_MS = 10 * 60 * 1000;

export type HelpTask = { id: string; title: string; skills: string; summary: string; url: string };
type TrelloBoard = {
  lists?: Array<{ id: string; name: string; closed?: boolean }>;
  cards?: Array<{ id: string; name: string; desc?: string; idList: string; closed?: boolean; shortUrl?: string; pos?: number }>;
};

/** Reads "Help wanted" cards. A first description line "Skills: …" becomes the skills tag. */
export function helpTasksFromBoard(board: TrelloBoard): HelpTask[] {
  const list = board.lists?.find(item => !item.closed && item.name.trim().toLowerCase() === HELP_LIST);
  if (!list) return [];
  return (board.cards ?? [])
    .filter(card => !card.closed && card.idList === list.id && card.name.trim())
    .sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0))
    .map(card => {
      const lines = (card.desc ?? "").split("\n").map(line => line.trim()).filter(Boolean);
      const skillsLine = lines[0]?.match(/^skills?:\s*(.+)$/i);
      const summary = (skillsLine ? lines.slice(1) : lines).join(" ").slice(0, 400);
      return {
        id: card.id, title: card.name.trim(), skills: skillsLine?.[1] ?? "", summary,
        url: card.shortUrl?.startsWith("https://trello.com/") ? card.shortUrl : HELP_BOARD_URL,
      };
    });
}

let cache: { at: number; tasks: HelpTask[] } | null = null;

export function registerGetInvolvedRoutes(app: Express, fetchImpl: typeof fetch = fetch) {
  app.get("/api/get-involved", async (_req, res) => {
    if (cache && Date.now() - cache.at < CACHE_MS) return res.json({ available: true, tasks: cache.tasks, boardUrl: HELP_BOARD_URL });
    try {
      const response = await fetchImpl(BOARD_JSON, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error(`Trello returned HTTP ${response.status}`);
      const tasks = helpTasksFromBoard(await response.json() as TrelloBoard);
      cache = { at: Date.now(), tasks };
      return res.json({ available: true, tasks, boardUrl: HELP_BOARD_URL });
    } catch {
      // Keep showing the last good list if Trello is briefly unreachable.
      if (cache) return res.json({ available: true, tasks: cache.tasks, boardUrl: HELP_BOARD_URL });
      return res.json({ available: false, tasks: [], boardUrl: HELP_BOARD_URL });
    }
  });
}
