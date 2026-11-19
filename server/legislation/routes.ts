import type { Express } from "express";
import { z } from "zod";
import { jurisdictions, locationJurisdiction, publicSession, chamberSources, type Jurisdiction, type ChamberId } from "../../shared/legislation";
import { importState, readBills, readSessions } from "./repository";
import { parseCitation, refreshFederal } from "./congress";

const searchSchema = z.object({
  query: z.string().trim().min(1).max(200),
  jurisdiction: z.enum(jurisdictions).default("us"),
  sponsorRegion: z.enum(["", "DC", "PR", "GU", "VI", "MP", "AS"]).default(""),
});
export async function legislativeSearch(jurisdiction: Jurisdiction, query = "", sponsorRegion = "") {
  // A missing integration credential is not a source outage: until configured,
  // DC must remain unavailable even if older imported records exist.
  if (jurisdiction === "dc" && !process.env.DC_LIMS_API_KEY?.trim()) {
    return { bills: [], availability: "unavailable", message: "DC legislation is not available yet.", coverage: "" };
  }
  if (jurisdiction !== "us") sponsorRegion = "";
  let warning: string | undefined;
  try {
    if (jurisdiction === "us") await refreshFederal(query, sponsorRegion);
    if (jurisdiction === "dc") {
      const { refreshDC } = await import("./dc");
      await refreshDC(query);
    }
  } catch { warning = "Official source could not be refreshed. Previously retrieved records, if any, are shown with their original retrieval times."; }
  const citation = jurisdiction === "us" ? parseCitation(query) : null;
  const bills = await readBills(jurisdiction, citation ? `${citation.type.toUpperCase()} ${citation.number}` : query, sponsorRegion);
  const state = await importState(jurisdiction === "us" ? `congress:${sponsorRegion || "recent"}` : jurisdiction);
  return {
    bills, availability: bills.length || state?.last_success_at ? "available" : "unavailable",
    message: warning || (!bills.length ? "Not available yet: no verified matching records are available in the imported data." : undefined),
    coverage: state?.coverage || "Only verified records stored in the database are searched; absence is not proof no legislation exists.",
  };
}
export function registerLegislationRoutes(app: Express) {
  // Mounted before legacy AI/cache middleware: no generated or formerly cached
  // legislative payload can enter these responses. Bill search keeps requireAuth.
  app.post("/api/bills/search", async (req, res) => {
    const input = searchSchema.safeParse(req.body);
    if (!input.success) return res.status(400).json({ error: "A query and valid jurisdiction are required." });
    try {
      const result = await legislativeSearch(input.data.jurisdiction, input.data.query, input.data.sponsorRegion);
      return res.json({ ...result, bills: result.bills.slice(0, 6) });
    } catch {
      return res.status(503).json({ error: "Official legislative data is not available yet.", bills: [], availability: "unavailable" });
    }
  });
  app.get("/api/legislative-status", async (_req, res) => {
    let records: Awaited<ReturnType<typeof readSessions>> = [];
    try { records = await readSessions(); } catch { /* Unknown, not a guessed calendar. */ }
    return res.json((Object.keys(chamberSources) as ChamberId[]).map(id => publicSession(id, records.find(r => r.id === id))));
  });
  app.post("/api/civic/legislative-updates", async (req, res) => {
    try {
      const federal = await legislativeSearch("us");
      const region = locationJurisdiction(req.body.location);
      const local = region ? await legislativeSearch(region) : { bills: [] };
      const bills = [...local.bills, ...federal.bills].slice(0, 8);
      return res.json({
        updates: bills.map(bill => ({
          chamber: bill.jurisdiction === "us" ? "U.S. Congress" : bill.jurisdiction.toUpperCase(),
          topic: `${bill.billNumber}: ${bill.title}`, status: bill.status, impact: bill.summary,
          urgency: "low", sourceUrl: bill.sourceUrl, fetchedAt: bill.fetchedAt, sourceUpdatedAt: bill.sourceUpdatedAt,
        })),
        availability: bills.length ? "available" : "unavailable", message: federal.message, coverage: federal.coverage,
      });
    } catch {
      return res.status(503).json({ updates: [], availability: "unavailable", error: "Official legislative updates are not available yet." });
    }
  });
  app.post("/api/civic/local-legislation", async (req, res) => {
    const region = locationJurisdiction(req.body.location);
    if (!region) return res.json({ bills: [], availability: "unavailable", message: "Not available yet for this jurisdiction. No local bills have been invented." });
    try {
      const result = await legislativeSearch(region);
      return res.json({ ...result, bills: result.bills.map(b => ({ ...b, introducedDate: b.introduced, nextAction: b.lastAction, impact: "", topic: "other" })) });
    } catch {
      return res.status(503).json({ bills: [], availability: "unavailable", error: "Official local legislation is not available yet." });
    }
  });
}
