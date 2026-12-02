import type { NextFunction, Request, Response } from "express";

// Citizai doesn't let AI produce facts. These /api/civic routes stay on because
// they read official sources or only reword what the reader wrote.
export const KEPT_CIVIC_ROUTES = new Set([
  // Sourced dates and records (server/civic-dates.ts, server/legislation)
  "/api/civic/elections",
  "/api/civic/local-elections",
  "/api/civic/public-meetings",
  "/api/civic/community-events",
  "/api/civic/legislative-updates",
  // Wikidata
  "/api/civic/officials",
  // Drafting from the reader's own words (WRITER_FACTS_ONLY)
  "/api/civic/enhance-message",
  "/api/civic/generate-letter",
  "/api/civic/generate-petition",
  "/api/civic/writing-help",
]);

// Open-ended AI answers outside /api/civic.
const RETIRED_ROUTES = new Set(["/api/civic-help", "/api/civic-chat", "/api/elections/upcoming"]);

export function isRetiredAiRoute(path: string): boolean {
  if (RETIRED_ROUTES.has(path)) return true;
  return path.startsWith("/api/civic/") && !KEPT_CIVIC_ROUTES.has(path);
}

/** Only for tests that still cover the old handlers. */
const legacyEnabled = () => process.env.CITIZAI_LEGACY_AI_TOOLS === "on";

export function retiredAiRoutes(req: Request, res: Response, next: NextFunction) {
  if (legacyEnabled() || !isRetiredAiRoute(req.path)) return next();
  res.status(410).json({
    code: "RETIRED",
    error: "This tool is switched off. Citizai doesn't use AI to produce facts.",
  });
}

// Appended to every drafting prompt.
export const WRITER_FACTS_ONLY = `
Use only facts the writer gave. Do not add statistics, dates, names, laws, bill numbers, quotes, deadlines or other facts. Where a detail is needed, leave a placeholder in [brackets] for the writer to fill in.`;
