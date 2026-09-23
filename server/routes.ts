import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, registerAuthRoutes } from "./replit_integrations/auth";
import { updateUserPreferencesSchema } from "@shared/schema";
import { z } from "zod";
import { parse } from "csv-parse/sync";
import Parser from "rss-parser";
import { GoogleGenAI } from "@google/genai";
import { cache } from "./cache";

const rssParser = new Parser();
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const AI_EMPTY_RESPONSE = "AI_EMPTY_RESPONSE";
const AI_INVALID_RESPONSE = "AI_INVALID_RESPONSE";

function aiFailure(res: any, code: string, message: string) {
  return res.status(502).json({ code, error: message });
}

function requireAiText(text: string | undefined, res: any): string | undefined {
  const value = text?.trim();
  if (!value) {
    aiFailure(res, AI_EMPTY_RESPONSE, "The AI service returned no usable content.");
    return undefined;
  }
  return value;
}

function parseAiJson(text: string | undefined, res: any, pattern: RegExp): any | undefined {
  const value = requireAiText(text, res);
  if (!value) return undefined;
  const match = value.match(pattern);
  if (!match) {
    aiFailure(res, AI_INVALID_RESPONSE, "The AI service returned an invalid response.");
    return undefined;
  }
  try {
    return JSON.parse(match[0]);
  } catch {
    aiFailure(res, AI_INVALID_RESPONSE, "The AI service returned malformed JSON.");
    return undefined;
  }
}

function validateAiPayload(payload: unknown): { valid: boolean; code: string; message: string } {
  if (payload == null || payload === "") {
    return { valid: false, code: AI_EMPTY_RESPONSE, message: "The AI service returned no usable content." };
  }
  if (Array.isArray(payload)) {
    return payload.length > 0
      ? { valid: true, code: "", message: "" }
      : { valid: false, code: AI_EMPTY_RESPONSE, message: "The AI service returned an empty result." };
  }
  if (typeof payload === "object") {
    const values = Object.values(payload as Record<string, unknown>);
    if (values.length === 0) {
      return { valid: false, code: AI_EMPTY_RESPONSE, message: "The AI service returned an empty object." };
    }
    const arrays = values.filter(Array.isArray);
    if (arrays.length > 0 && arrays.every((value) => (value as unknown[]).length === 0)) {
      return { valid: false, code: AI_EMPTY_RESPONSE, message: "The AI service returned no results." };
    }
    const strings = values.filter((value): value is string => typeof value === "string");
    if (strings.some((value) => /could not retrieve|could not evaluate|check your state|stay civically engaged|sign and share this petition|unknown|not available/i.test(value))) {
      return { valid: false, code: AI_INVALID_RESPONSE, message: "The AI service returned a generic placeholder instead of civic information." };
    }
  }
  return { valid: true, code: "", message: "" };
}

function sendValidatedAiPayload(res: any, payload: unknown): boolean {
  const validation = validateAiPayload(payload);
  if (!validation.valid) {
    aiFailure(res, validation.code, validation.message);
    return false;
  }
  return true;
}

// Location-dependent AI prompts must never receive a generic place name. Prefer
// the authenticated profile, then preserve an endpoint's existing caller field.
const PLACEHOLDER_LOCATIONS = /^(?:not specified|their community|the united states|your city|your town|your community|a local community|my city|my town)$/i;

function usableLocation(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const location = value.trim();
  return location && !PLACEHOLDER_LOCATIONS.test(location) ? location : undefined;
}

async function resolveAiLocation(req: any, callerLocation?: unknown, profileUserId?: string): Promise<string | undefined> {
  const sessionUserId = req.user?.claims?.sub;
  if (typeof sessionUserId === "string") {
    const user = await storage.getUser(sessionUserId);
    return usableLocation(user?.location);
  }
  if (typeof profileUserId === "string") {
    const user = await storage.getUser(profileUserId);
    return usableLocation(user?.location);
  }
  return usableLocation(callerLocation);
}

function locationRequired(res: any): void {
  res.status(400).json({
    code: "LOCATION_REQUIRED",
    error: "A specific location is required for this local answer.",
  });
}

const GUARDED_AI_ROUTES = new Set([
  "/api/civic-help",
  "/api/translate",
  "/api/bills/search",
  "/api/civic-chat",
  "/api/digest",
  "/api/elections/upcoming",
]);

function isGuardedAiRequest(req: any): boolean {
  if (req.method !== "POST") return false;
  if (req.path.startsWith("/api/civic/")) return true;
  if (GUARDED_AI_ROUTES.has(req.path)) return true;
  return /^\/api\/articles\/[^/]+\/analyze-impact$/.test(req.path);
}

const CACHE_TTL = {
  SOURCES: 10 * 60 * 1000,
  LEGISLATIVE: 15 * 60 * 1000,
  SUMMARIZE: 30 * 60 * 1000,
  TRANSLATE: 60 * 60 * 1000,
  RSS_FETCH: 5 * 60 * 1000,
  OFFICIALS: 24 * 60 * 60 * 1000,
};

// Wikidata QIDs for all 50 US states, DC, Puerto Rico, and the 4 other US territories
const STATE_QIDS: Record<string, string> = {
  "Alabama": "Q173",
  "Alaska": "Q797",
  "Arizona": "Q816",
  "Arkansas": "Q1612",
  "California": "Q99",
  "Colorado": "Q1261",
  "Connecticut": "Q779",
  "Delaware": "Q1393",
  "Florida": "Q812",
  "Georgia": "Q1428",
  "Hawaii": "Q782",
  "Idaho": "Q1221",
  "Illinois": "Q1204",
  "Indiana": "Q1415",
  "Iowa": "Q1546",
  "Kansas": "Q1558",
  "Kentucky": "Q1603",
  "Louisiana": "Q1588",
  "Maine": "Q724",
  "Maryland": "Q1391",
  "Massachusetts": "Q771",
  "Michigan": "Q1166",
  "Minnesota": "Q1527",
  "Mississippi": "Q1494",
  "Missouri": "Q1581",
  "Montana": "Q1212",
  "Nebraska": "Q1553",
  "Nevada": "Q1227",
  "New Hampshire": "Q759",
  "New Jersey": "Q1408",
  "New Mexico": "Q1522",
  "New York": "Q1384",
  "North Carolina": "Q1396",
  "North Dakota": "Q1207",
  "Ohio": "Q1397",
  "Oklahoma": "Q1649",
  "Oregon": "Q1466",
  "Pennsylvania": "Q1400",
  "Rhode Island": "Q1387",
  "South Carolina": "Q1456",
  "South Dakota": "Q1211",
  "Tennessee": "Q1509",
  "Texas": "Q1439",
  "Utah": "Q829",
  "Vermont": "Q16551",
  "Virginia": "Q1370",
  "Washington": "Q1223",
  "West Virginia": "Q1371",
  "Wisconsin": "Q1537",
  "Wyoming": "Q1214",
  "District of Columbia": "Q61",
  "Puerto Rico": "Q13197",
  "Guam": "Q16635",
  "United States Virgin Islands": "Q11703",
  "American Samoa": "Q16641",
  "Northern Mariana Islands": "Q16644",
};

// Typed SPARQL response shape
interface SparqlLiteral {
  value: string;
  type: string;
  "xml:lang"?: string;
}

interface SparqlBinding {
  officeholderLabel?: SparqlLiteral;
  positionLabel?: SparqlLiteral;
}

interface SparqlResponse {
  results: { bindings: SparqlBinding[] };
}

// Wikidata position QIDs for Puerto Rico's two roles (Governor + Resident Commissioner)
const PR_POSITION_QIDS = "wd:Q456951 wd:Q1294433";

// QIDs for the 4 non-PR territories + DC — these have a non-voting delegate to Congress
// instead of senators, and their chief executive is a Governor (or Mayor for DC).
const TERRITORY_QIDS = new Set(["Q16635", "Q11703", "Q16641", "Q16644", "Q61"]);

function buildSparqlQuery(state: string, qid: string): string {
  if (state === "Puerto Rico") {
    // Use explicit PR position QIDs; pick the most recent holder per position
    // using a subquery that finds the MAX start date with no end date.
    return `
SELECT DISTINCT ?officeholderLabel ?positionLabel WHERE {
  VALUES ?position { ${PR_POSITION_QIDS} }
  ?officeholder p:P39 ?stmt.
  ?stmt ps:P39 ?position; pq:P580 ?start.
  FILTER NOT EXISTS { ?stmt pq:P582 ?end. }
  {
    SELECT ?position (MAX(?s) AS ?maxStart) WHERE {
      VALUES ?position { ${PR_POSITION_QIDS} }
      ?h p:P39 ?st. ?st ps:P39 ?position; pq:P580 ?s.
      FILTER NOT EXISTS { ?st pq:P582 ?e. }
    } GROUP BY ?position
  }
  FILTER(?start = ?maxStart)
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY ?positionLabel
LIMIT 10`.trim();
  }
  // Non-PR US territories (Guam, USVI, American Samoa, CNMI) and DC:
  // Return the Governor/Mayor (via P1001 jurisdiction + label) and the
  // non-voting delegate to Congress (Q5253588 + P768 district → P131 territory).
  if (TERRITORY_QIDS.has(qid)) {
    return `
SELECT DISTINCT ?officeholderLabel ?positionLabel WHERE {
  {
    ?position wdt:P1001 wd:${qid}.
    ?position rdfs:label ?positionLabel.
    FILTER(LANG(?positionLabel) = "en").
    FILTER(CONTAINS(LCASE(?positionLabel), "governor") || CONTAINS(LCASE(?positionLabel), "mayor")).
    ?officeholder p:P39 ?stmt.
    ?stmt ps:P39 ?position; pq:P580 ?start.
    FILTER NOT EXISTS { ?stmt pq:P582 ?end. }
    {
      SELECT ?position (MAX(?s) AS ?maxStart) WHERE {
        ?position wdt:P1001 wd:${qid}.
        ?position rdfs:label ?l. FILTER(LANG(?l) = "en").
        FILTER(CONTAINS(LCASE(?l), "governor") || CONTAINS(LCASE(?l), "mayor")).
        ?h p:P39 ?st. ?st ps:P39 ?position; pq:P580 ?s.
        FILTER NOT EXISTS { ?st pq:P582 ?e. }
      } GROUP BY ?position
    }
    FILTER(?start = ?maxStart)
  }
  UNION
  {
    ?officeholder p:P39 ?stmt.
    ?stmt ps:P39 wd:Q5253588; pq:P580 ?start.
    FILTER NOT EXISTS { ?stmt pq:P582 ?end. }
    ?stmt pq:P768 ?district.
    ?district wdt:P131 wd:${qid}.
    {
      SELECT (MAX(?s) AS ?maxDelStart) WHERE {
        ?h p:P39 ?st. ?st ps:P39 wd:Q5253588; pq:P580 ?s.
        FILTER NOT EXISTS { ?st pq:P582 ?e. }
        ?st pq:P768 ?d. ?d wdt:P131 wd:${qid}.
      }
    }
    FILTER(?start = ?maxDelStart)
    BIND("Non-voting Delegate to Congress" AS ?positionLabel)
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY ?positionLabel
LIMIT 5`.trim();
  }
  // US states: return Governor, both US Senators, and best-effort US House members.
  // Senators and House members use P768 (electoral district) → P131 (located in state).
  // Governor uses most-recent-holder subquery (no end date + max start date).
  // House is best-effort: many states have multiple districts; we return up to 3
  // most-recently-sworn members (at-large states return 1, larger states return a sample).
  return `
SELECT DISTINCT ?officeholderLabel ?positionLabel ?start WHERE {
  {
    ?officeholder p:P39 ?stmt.
    ?stmt ps:P39 wd:Q4416090; pq:P580 ?start.
    FILTER NOT EXISTS { ?stmt pq:P582 ?end. }
    ?stmt pq:P768 ?district.
    ?district wdt:P131 wd:${qid}.
    BIND("United States Senator" AS ?positionLabel)
  }
  UNION
  {
    ?position wdt:P1001 wd:${qid}.
    ?position rdfs:label ?positionLabel.
    FILTER(LANG(?positionLabel) = "en").
    FILTER(CONTAINS(LCASE(?positionLabel), "governor")).
    ?officeholder p:P39 ?stmt.
    ?stmt ps:P39 ?position; pq:P580 ?start.
    FILTER NOT EXISTS { ?stmt pq:P582 ?end. }
    {
      SELECT ?position (MAX(?s) AS ?maxStart) WHERE {
        ?position wdt:P1001 wd:${qid}.
        ?position rdfs:label ?l. FILTER(LANG(?l) = "en").
        FILTER(CONTAINS(LCASE(?l), "governor")).
        ?h p:P39 ?st. ?st ps:P39 ?position; pq:P580 ?s.
        FILTER NOT EXISTS { ?st pq:P582 ?e. }
      } GROUP BY ?position
    }
    FILTER(?start = ?maxStart)
  }
  UNION
  {
    ?officeholder p:P39 ?stmt.
    ?stmt ps:P39 wd:Q13218630; pq:P580 ?start.
    FILTER NOT EXISTS { ?stmt pq:P582 ?end. }
    ?stmt pq:P768 ?district.
    ?district wdt:P131 wd:${qid}.
    BIND("United States Representative" AS ?positionLabel)
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY ?positionLabel DESC(?start)
LIMIT 15`.trim();
}

async function fetchWikidataOfficials(state: string): Promise<Array<{ name: string; title: string }>> {
  const qid = STATE_QIDS[state];
  if (!qid) return [];

  const query = buildSparqlQuery(state, qid);
  const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}&format=json`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": "Citizai/1.0 (civic information platform; https://citizai.replit.app)",
      "Accept": "application/sparql-results+json",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) return [];

  const data = await response.json() as SparqlResponse;
  return data.results.bindings
    .map((b) => ({
      name: b.officeholderLabel?.value ?? "",
      title: b.positionLabel?.value ?? "",
    }))
    .filter((o) => o.name.length > 0 && !o.name.startsWith("Q") && o.title.length > 0);
}

const GOOGLE_SHEETS_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSYK6LLFrOdJlcpHW3nvFc7tVGgVxcDIcEUqderQj8abiyCBUWsvczlHA7ilhCyc_W8wJDNxjhUMxrH/pub?gid=0&single=true&output=csv";

async function resolveSourceNames(userSources?: string[] | null): Promise<string[] | undefined> {
  if (!userSources || userSources.length === 0) return undefined;
  try {
    const allSources = await fetchSourcesList();
    return userSources.map(entry => {
      const byId = allSources.find(s => s.id === entry);
      if (byId) return byId.name;
      // Treat the entry itself as a name if no ID match (legacy data)
      return entry;
    });
  } catch {
    return undefined;
  }
}

async function fetchSourcesList(): Promise<Array<{ id: string; name: string; url: string; description: string }>> {
  const cached = cache.get<Array<{ id: string; name: string; url: string; description: string }>>('sources');
  if (cached) return cached;

  const response = await fetch(GOOGLE_SHEETS_CSV_URL);
  if (!response.ok) throw new Error(`Failed to fetch sources: ${response.status}`);

  const csvData = await response.text();
  const records = parse(csvData, { columns: false, skip_empty_lines: true, trim: true, quote: '"', escape: '"' });
  if (records.length === 0) throw new Error("No data found in Google Sheets CSV");

  const getUserFriendlyDescription = (name: string): string => {
    const descriptions: Record<string, string> = {
      'Pasquines': 'Independent Puerto Rican news and analysis',
      'Google News - U.S. Civic Info': 'Civic news and government updates',
      'Diálogo UPR': 'University of Puerto Rico news and academic perspectives',
      'Las Noticias TeleOnce': 'Local Puerto Rican television news',
      'Sin Comillas': 'Independent journalism and investigative reporting',
      'Noticentro WAPA': 'WAPA TV news and current events',
      'Centro de Periodismo Investigativo': 'Investigative journalism and in-depth reporting',
    };
    return descriptions[name] || `News and updates from ${name}`;
  };

  const sources = records.slice(1).map((row: string[], index: number) => ({
    id: row[0]?.trim() || `source-${index + 1}`,
    name: row[1]?.trim() || '',
    url: row[2]?.trim() || '',
    description: getUserFriendlyDescription(row[1]?.trim() || ''),
  })).filter((s: { name: string }) => s.name);

  cache.set('sources', sources, CACHE_TTL.SOURCES);
  return sources;
}


// Interest matching keywords with stems to catch plurals and variations
const interestKeywords: Record<string, string[]> = {
  "Education": ["educat", "school", "universit", "student", "teacher", "classroom", "learning", "college", "escuela", "maestro", "aprendizaje"],
  "Healthcare": ["health", "hospital", "medical", "doctor", "patient", "medicin", "clinic", "salud", "médico", "paciente", "clínica"],
  "Transportation": ["transport", "traffic", "road", "highway", "transit", "metro", "tráfico", "carretera", "autobús", "tren"],
  "Environment": ["environment", "climat", "pollut", "energy", "energía", "agua", "reciclaje", "sostenibilidad", "ecolog"],
  "Housing": ["housing", "rent", "mortgage", "apartment", "vivienda", "alquiler", "hipoteca", "apartamento"],
  "Economy": ["econom", "employ", "tax", "budget", "financ", "trabajo", "empleo", "negocio", "impuesto", "presupuesto"],
  "Public Safety": ["safety", "police", "crime", "fire", "emergency", "seguridad", "policía", "crimen", "bombero", "emergencia"],
  "Infrastructure": ["infrastructur", "construction", "bridge", "building", "repair", "construcción", "puente", "edificio", "reparación"],
  "Technology": ["technolog", "internet", "digital", "computer", "software", "tecnología", "computadora"],
  "Community Development": ["communit", "development", "neighborhood", "local", "civic", "desarrollo", "comunidad", "vecindario", "ciudadan"],
  "Arts & Culture": ["culture", "museum", "theater", "music", "festival", "cultura", "museo", "teatro", "música"],
  "Sports & Recreation": ["sport", "park", "recreation", "fitness", "athletic", "deporte", "parque", "recreación", "ejercicio", "atlético"]
};

function matchArticleInterests(title: string, summary: string): string[] {
  const content = `${title} ${summary}`.toLowerCase();
  const matched = new Set<string>();
  
  for (const [interest, keywords] of Object.entries(interestKeywords)) {
    for (const keyword of keywords) {
      // Check if keyword appears as a substring (stems catch variations)
      if (content.includes(keyword.toLowerCase())) {
        matched.add(interest);
        break;
      }
    }
  }
  
  return Array.from(matched);
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up Replit Auth (before other routes)
  await setupAuth(app);
  registerAuthRoutes(app);

  // Final safety boundary for AI routes. Rejected payloads are evicted so a
  // retry generates a fresh response instead of reusing a poisoned cache hit.
  app.use((req, res, next) => {
    if (!isGuardedAiRequest(req)) return next();
    if (req.path.startsWith("/api/civic/") && typeof req.body?.location === "string" &&
        req.body.location.trim() && !usableLocation(req.body.location)) {
      return locationRequired(res);
    }

    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const validation = validateAiPayload(body);
        if (!validation.valid) {
          cache.deleteValue(body);
          return originalJson.call(res.status(502), {
            code: validation.code,
            error: validation.message,
          });
        }
      }
      return originalJson(body);
    }) as typeof res.json;

    next();
  });

  // User preferences routes
  app.get("/api/user/preferences/:userId", isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Get preferences error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/user/preferences/:userId", isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const preferences = updateUserPreferencesSchema.parse(req.body);
      
      const updatedUser = await storage.updateUserPreferences(userId, preferences);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update preferences error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  app.post("/api/user/:userId/complete-onboarding", isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const updatedUser = await storage.markOnboardingComplete(userId);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      try {
        await storage.createNotification({
          userId,
          title: "Welcome to Citizai!",
          message: "Your civic dashboard is ready. Explore your personalized feed, find your representatives, and stay informed about your community.",
          type: "welcome",
        });
      } catch (notifError) {
        console.error("Error creating welcome notification:", notifError);
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Complete onboarding error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get user's saved articles with full article data
  app.get("/api/user/:userId/saved-articles", isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const savedArticleIds = user.readLaterArticles || [];
      
      if (savedArticleIds.length === 0) {
        return res.json([]);
      }

      // Get full article data for each saved article
      const articles = await storage.getArticlesByIds(savedArticleIds);
      const tagsByArticle = await storage.getSavedArticleTags(userId);
      res.json(articles.map(article => ({ ...article, personalTags: tagsByArticle[article.id] || [] })));
    } catch (error) {
      console.error("Get saved articles error:", error);
      res.status(500).json({ error: "Failed to get saved articles" });
    }
  });

  app.put("/api/user/:userId/read-later", isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const { articleIds } = z.object({ articleIds: z.array(z.string()) }).parse(req.body);
      
      const updatedUser = await storage.updateUserReadLater(userId, articleIds);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update read later error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  app.put("/api/user/:userId/saved-articles/:articleId/tags", isAuthenticated, async (req, res) => {
    try {
      const { userId, articleId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const { tags } = z.object({
        tags: z.array(z.string().trim().min(1).max(40)).max(10),
      }).parse(req.body);
      const user = await storage.getUser(userId);
      if (!user || !user.readLaterArticles?.includes(articleId)) {
        return res.status(404).json({ error: "Saved article not found" });
      }
      const normalized = Array.from(new Map(tags.map(tag => [tag.toLocaleLowerCase(), tag])).values());
      await storage.setSavedArticleTags(userId, articleId, normalized);
      res.json({ tags: normalized });
    } catch (error) {
      if (error instanceof z.ZodError) return res.status(400).json({ error: "Invalid tags" });
      console.error("Update saved article tags error:", error);
      res.status(500).json({ error: "Failed to update tags" });
    }
  });

  app.post("/api/user/:userId/follow", isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const { articleId, articleTitle } = z.object({ 
        articleId: z.string(), 
        articleTitle: z.string() 
      }).parse(req.body);
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const currentFollowed = user.followedIssues || [];
      const newFollowed = [...currentFollowed, articleId];
      
      const updatedUser = await storage.updateFollowedIssues(userId, newFollowed);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Follow issue error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  app.delete("/api/user/:userId/follow/:issueId", isAuthenticated, async (req, res) => {
    try {
      const { userId, issueId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const currentFollowed = user.followedIssues || [];
      const newFollowed = currentFollowed.filter(id => id !== issueId);
      
      const updatedUser = await storage.updateFollowedIssues(userId, newFollowed);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Unfollow issue error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  // Notification routes
  app.get("/api/user/:userId/notifications", isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Get notifications error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/user/:userId/notifications/:notificationId/read", isAuthenticated, async (req, res) => {
    try {
      const { userId, notificationId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const notification = await storage.getNotification(notificationId);
      if (!notification) return res.status(404).json({ error: "Notification not found" });
      if (notification.userId !== userId) return res.status(403).json({ error: "Forbidden" });
      const updatedNotification = await storage.markNotificationRead(notificationId, userId);
      
      if (!updatedNotification) {
        return res.status(404).json({ error: "Notification not found" });
      }

      res.json(updatedNotification);
    } catch (error) {
      console.error("Mark notification as read error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/user/:userId/notifications/read-all", isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      if ((req.user as any)?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      await storage.markAllNotificationsRead(userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Mark all notifications as read error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Civic events routes
  app.get("/api/civic-events", async (req, res) => {
    try {
      const events = await storage.getCivicEvents();
      res.json(events);
    } catch (error) {
      console.error("Get civic events error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/civic-events", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user?.claims?.sub;

      const eventData = z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        date: z.string(),
        time: z.string().optional(),
        location: z.string().optional(),
        type: z.string(),
        url: z.string().optional(),
        isNational: z.boolean().optional(),
      }).parse(req.body);

      const event = await storage.createCivicEvent({
        ...eventData,
        date: new Date(eventData.date),
        createdBy: userId || null,
      });
      res.json(event);
    } catch (error) {
      console.error("Create civic event error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/civic-events/:id", isAuthenticated, async (req, res) => {
    try {
      const event = await storage.getCivicEvent(req.params.id);
      if (!event) return res.status(404).json({ error: "Event not found" });
      const userId = (req.user as any)?.claims?.sub;
      if (!userId || event.createdBy !== userId) return res.status(403).json({ error: "Forbidden" });
      const deleted = await storage.deleteCivicEvent(req.params.id, userId);
      if (!deleted) return res.status(404).json({ error: "Event not found" });
      res.json({ success: true });
    } catch (error) {
      console.error("Delete civic event error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/civic-events/seed", async (req, res) => {
    try {
      const existingEvents = await storage.getCivicEvents();
      if (existingEvents.length > 0) {
        return res.json({ message: "Events already seeded", count: existingEvents.length });
      }

      const now = new Date();
      const yr = now.getFullYear();
      const seedEvents = [
        // Tax
        {
          title: "Federal Tax Filing Deadline",
          description: "Federal income tax returns due for the previous tax year. File or request an extension by midnight.",
          date: new Date(yr, 3, 15),
          time: "11:59 PM",
          type: "Deadline",
          url: "https://www.irs.gov",
          isNational: true,
        },
        // FAFSA
        {
          title: "FAFSA Priority Deadline",
          description: "Many states and colleges use FAFSA data for financial aid. Check your state's priority deadline.",
          date: new Date(yr, 1, 15),
          time: "11:59 PM",
          type: "Deadline",
          url: "https://studentaid.gov",
          isNational: true,
        },
        // Open Enrollment
        {
          title: "ACA Open Enrollment Begins",
          description: "Annual window to enroll in or change health insurance coverage through the marketplace.",
          date: new Date(yr, 10, 1),
          time: "All Day",
          type: "Deadline",
          url: "https://www.healthcare.gov",
          isNational: true,
        },
        {
          title: "ACA Open Enrollment Deadline",
          description: "Last day to enroll in a health insurance plan through the ACA marketplace for the upcoming year.",
          date: new Date(yr, 11, 15),
          time: "11:59 PM",
          type: "Deadline",
          url: "https://www.healthcare.gov",
          isNational: true,
        },
        // Voter Registration Day
        {
          title: "National Voter Registration Day",
          description: "Nationwide effort to register eligible voters. Check and confirm your registration status.",
          date: new Date(yr, 8, 15),
          time: "All Day",
          type: "Civic Awareness",
          url: "https://nationalvoterregistrationday.org",
          isNational: true,
        },
        // Constitution Day
        {
          title: "Constitution Day",
          description: "Commemorates the signing of the U.S. Constitution on September 17, 1787.",
          date: new Date(yr, 8, 17),
          type: "Civic Awareness",
          url: "https://www.archives.gov/founding-docs/constitution",
          isNational: true,
        },
        // Independence Day
        {
          title: "Independence Day",
          description: "Federal holiday celebrating the Declaration of Independence adopted on July 4, 1776.",
          date: new Date(yr, 6, 4),
          type: "National Holiday",
          isNational: true,
        },
        // Election Day 2026 midterms
        {
          title: "Midterm Election Day 2026",
          description: "All 435 House seats and 34 Senate seats are up for election. Check your polling location.",
          date: new Date(2026, 10, 3),
          time: "Varies by state",
          type: "Election",
          url: "https://www.vote.gov",
          isNational: true,
        },
        // Election Day 2028 presidential
        {
          title: "Presidential Election Day 2028",
          description: "US Presidential election. Register early and confirm your polling location.",
          date: new Date(2028, 10, 7),
          time: "Varies by state",
          type: "Election",
          url: "https://www.vote.gov",
          isNational: true,
        },
        // Veterans Day
        {
          title: "Veterans Day",
          description: "Federal holiday honoring all military veterans. Many government offices and banks closed.",
          date: new Date(yr, 10, 11),
          type: "National Holiday",
          isNational: true,
        },
        // Martin Luther King Jr. Day
        {
          title: "Martin Luther King Jr. Day",
          description: "Federal holiday honoring Dr. King. Many localities hold civic events and volunteer drives.",
          date: new Date(yr, 0, 20),
          type: "National Holiday",
          isNational: true,
        },
        // Earth Day
        {
          title: "Earth Day",
          description: "Annual event supporting environmental protection. Many local cleanups and civic events.",
          date: new Date(yr, 3, 22),
          type: "Civic Awareness",
          url: "https://www.earthday.org",
          isNational: true,
        },
        // Open Government Week
        {
          title: "Open Government Week",
          description: "Week of events supporting transparency, participation, and collaboration in government.",
          date: new Date(yr, 2, 17),
          time: "All Week",
          type: "Civic Awareness",
          url: "https://www.whitehouse.gov",
          isNational: true,
        },
        // Census Day 2030
        {
          title: "Census Day 2030",
          description: "The decennial U.S. Census counts every person living in the U.S. Participation is required by law.",
          date: new Date(2030, 3, 1),
          time: "All Day",
          type: "Civic Awareness",
          url: "https://www.census.gov",
          isNational: true,
        },
      ];

      let created = 0;
      for (const event of seedEvents) {
        // Include events in the future, or civic awareness events regardless of date
        const sixMonthsAgo = new Date(now.getTime() - 1000 * 60 * 60 * 24 * 180);
        if (event.date >= sixMonthsAgo) {
          await storage.createCivicEvent(event);
          created++;
        }
      }

      res.json({ message: "Events seeded successfully", count: created });
    } catch (error) {
      console.error("Seed civic events error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Article routes
  app.get("/api/articles", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const articles = await storage.getArticles(limit);
      res.json(articles);
    } catch (error) {
      console.error("Get articles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/articles/personalized/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const limit = parseInt(req.query.limit as string) || 20;
      const user = await storage.getUser(userId);
      const sourceNames = await resolveSourceNames(user?.sources);
      const articles = await storage.getPersonalizedArticles(userId, limit, sourceNames);
      res.json(articles);
    } catch (error) {
      console.error("Get personalized articles error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Feed routes with language translation
  app.get("/api/feed/personalized", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }

      const limit = parseInt(req.query.limit as string) || 20;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const sourceNames = await resolveSourceNames(user.sources);

      // Use feedTypes from query param if provided, otherwise fall back to user's saved feedTypes.
      // An explicitly empty array means "user deselected all" → pass [] so all articles are returned.
      // null/undefined means "never configured" → pass undefined so storage skips the filter.
      let feedTypes: string[] | undefined;
      const feedTypesParam = req.query.feedTypes as string;
      if (feedTypesParam !== undefined) {
        feedTypes = feedTypesParam.split(",").filter(Boolean);
      } else if (user.feedTypes != null) {
        feedTypes = user.feedTypes;
      }

      const articles = await storage.getPersonalizedArticles(userId, limit, sourceNames, feedTypes);
      res.json(articles);
    } catch (error) {
      console.error("Get personalized feed error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/feed/discover", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const articles = await storage.getArticles(limit);
      res.json(articles);
    } catch (error) {
      console.error("Get discover feed error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Civic positions routes
  app.post("/api/user/:userId/positions", isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      const authUser = req.user as any;
      const authUserId = authUser?.claims?.sub;
      if (authUserId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const positionData = z.object({
        issue: z.string().min(1),
        stance: z.string().min(1),
        priority: z.string().default("medium"),
        reasoning: z.string().optional(),
      }).parse(req.body);
      const position = await storage.createCivicPosition({ ...positionData, userId });
      res.json(position);
    } catch (error) {
      console.error("Create civic position error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  app.get("/api/user/:userId/positions", isAuthenticated, async (req, res) => {
    try {
      const { userId } = z.object({ userId: z.string().min(1) }).parse(req.params);
      const authUser = req.user as any;
      const authUserId = authUser?.claims?.sub;
      if (authUserId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const positions = await storage.getUserCivicPositions(userId);
      res.json(positions);
    } catch (error) {
      console.error("Get civic positions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/user/:userId/positions/:positionId", isAuthenticated, async (req, res) => {
    try {
      const { userId, positionId } = z.object({
        userId: z.string().min(1),
        positionId: z.string().min(1),
      }).parse(req.params);
      const authUser = req.user as any;
      if (authUser?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const data = z.object({
        issue: z.string().min(1).optional(),
        stance: z.string().min(1).optional(),
        priority: z.string().optional(),
        reasoning: z.string().optional(),
      }).parse(req.body);
      const updated = await storage.updateCivicPosition(positionId, userId, data);
      if (!updated) return res.status(404).json({ error: "Position not found" });
      res.json(updated);
    } catch (error) {
      console.error("Update civic position error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  app.delete("/api/user/:userId/positions/:positionId", isAuthenticated, async (req, res) => {
    try {
      const { userId, positionId } = z.object({
        userId: z.string().min(1),
        positionId: z.string().min(1),
      }).parse(req.params);
      const authUser = req.user as any;
      const authUserId = authUser?.claims?.sub;
      if (authUserId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }
      await storage.deleteCivicPosition(positionId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete civic position error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Issue reports routes
  app.post("/api/user/:userId/reports", isAuthenticated, async (req, res) => {
    try {
      const { userId } = z.object({ userId: z.string().min(1) }).parse(req.params);
      const authUser = req.user as any;
      if (authUser?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const { insertIssueReportSchema } = await import("@shared/schema");
      const data = insertIssueReportSchema.parse({ ...req.body, userId });
      const report = await storage.createIssueReport(data);
      res.status(201).json(report);
    } catch (error) {
      console.error("Create issue report error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/user/:userId/reports", isAuthenticated, async (req, res) => {
    try {
      const { userId } = z.object({ userId: z.string().min(1) }).parse(req.params);
      const authUser = req.user as any;
      if (authUser?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const reports = await storage.getUserIssueReports(userId);
      res.json(reports);
    } catch (error) {
      console.error("Get issue reports error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/user/:userId/reports/:reportId", isAuthenticated, async (req, res) => {
    try {
      const { userId, reportId } = z.object({
        userId: z.string().min(1),
        reportId: z.string().min(1),
      }).parse(req.params);
      const authUser = req.user as any;
      if (authUser?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      await storage.deleteIssueReport(reportId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete issue report error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.patch("/api/user/:userId/reports/:reportId/status", isAuthenticated, async (req, res) => {
    try {
      const { userId, reportId } = z.object({
        userId: z.string().min(1),
        reportId: z.string().min(1),
      }).parse(req.params);
      const { status } = z.object({
        status: z.enum(["submitted", "in-progress", "resolved"]),
      }).parse(req.body);
      const authUser = req.user as any;
      if (authUser?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const updated = await storage.updateIssueReportStatus(reportId, userId, status);
      if (!updated) return res.status(404).json({ error: "Report not found" });
      res.json(updated);
    } catch (error) {
      console.error("Update report status error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.patch("/api/user/:userId/reports/:reportId", isAuthenticated, async (req, res) => {
    try {
      const { userId, reportId } = z.object({
        userId: z.string().min(1),
        reportId: z.string().min(1),
      }).parse(req.params);
      const data = z.object({
        status: z.enum(["submitted", "in-progress", "resolved"]).optional(),
      }).parse(req.body);
      const authUser = req.user as any;
      if (authUser?.claims?.sub !== userId) return res.status(403).json({ error: "Forbidden" });
      const updated = await storage.updateIssueReport(reportId, userId, data);
      if (!updated) return res.status(404).json({ error: "Report not found" });
      res.json(updated);
    } catch (error) {
      console.error("Update issue report error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // AI-powered impact analysis
  app.post("/api/articles/:articleId/analyze-impact", async (req, res) => {
    try {
      const { articleId } = req.params;
      const { userId } = z.object({ userId: z.string() }).parse(req.body);
      
      // Get user data for personalization
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // For now, get article data from the request body since we don't have real articles yet
      const { articleTitle, articleSummary } = z.object({
        articleTitle: z.string(),
        articleSummary: z.string(),
      }).parse(req.body);

      const profileLocation = await resolveAiLocation(req, undefined, userId);
      if (!profileLocation) return locationRequired(res);

      // Create personalized prompt based on user data
      const userContext = `User Profile:
- Location: ${profileLocation}
- Interests: ${user.interests?.length ? user.interests.join(', ') : 'Not specified'}
- News Sources: ${user.sources?.length ? user.sources.join(', ') : 'Not specified'}`;

      const prompt = `As a civic information assistant, analyze how this news article specifically impacts this user. Provide a personalized, actionable explanation in 2-3 sentences.

${userContext}

Article: "${articleTitle}"
Summary: ${articleSummary}

Focus on:
1. Direct impacts on their location/community
2. Relevance to their stated interests
3. Actionable insights they can use

Response should be conversational, specific, and helpful - not generic civic advice.`;

      // Call Gemini API using SDK
      const result = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      const analysis = result.text;

      if (!analysis || analysis.length === 0) {
        throw new Error('No analysis returned from Gemini API');
      }

      res.json({ 
        analysis: analysis.trim(),
        articleId,
        userId 
      });

    } catch (error) {
      console.error("Impact analysis error:", error);
      res.status(500).json({ error: "Failed to analyze impact" });
    }
  });

  // Live officials from Wikidata (cached 24h)
  app.get("/api/civic/officials", async (req, res) => {
    try {
      const { state } = z.object({ state: z.string().min(1) }).parse(req.query);
      const cacheKey = `officials:${state.toLowerCase()}`;
      const cached = cache.get<Array<{ name: string; title: string }>>(cacheKey);
      if (cached) return res.json(cached);

      const officials = await fetchWikidataOfficials(state);
      cache.set(cacheKey, officials, CACHE_TTL.OFFICIALS);
      res.json(officials);
    } catch (err) {
      console.error("Error fetching officials from Wikidata:", err);
      res.json([]);
    }
  });

  // AI-powered position suggestions
  app.post("/api/civic/position-suggestions", async (req, res) => {
    try {
      const { issue, stance, reasoning, userLocation } = z.object({
        issue: z.string(),
        stance: z.string(),
        reasoning: z.string().optional(),
        userLocation: z.string().optional()
      }).parse(req.body);

      const prompt = `As a civic engagement advisor, provide 5 specific, actionable suggestions for someone who wants to take action on a civic issue.

Issue: "${issue}"
Their stance: ${stance}
${reasoning ? `Their reasoning: ${reasoning}` : ''}
${userLocation ? `Location: ${userLocation}` : ''}

Provide exactly 5 practical action items they can take to make their voice heard on this issue. Focus on:
- Contacting representatives
- Joining local organizations
- Attending public meetings
- Community organizing
- Using civic tools and resources

Format: Return only a JSON array of 5 strings, each being one actionable suggestion. Keep each suggestion under 100 characters.
Example: ["Contact your city council member about this issue", "Attend the next town hall meeting", ...]`;

      const result = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      const parsedSuggestions = parseAiJson(result.text, res, /\[[\s\S]*\]/);
      if (!parsedSuggestions) return;
      const suggestions: string[] = parsedSuggestions;
      if (!Array.isArray(suggestions) || suggestions.length === 0) {
        return aiFailure(res, AI_INVALID_RESPONSE, "The AI service returned no position suggestions.");
      }

      res.json({ suggestions });
    } catch (error) {
      console.error("Position suggestions error:", error);
      res.status(500).json({ error: "Failed to generate suggestions" });
    }
  });

  // AI-powered issue reporting guidance
  app.post("/api/civic/report-guidance", async (req, res) => {
    try {
      const { issueType, description, location, userLocation } = z.object({
        issueType: z.string(),
        description: z.string(),
        location: z.string().optional(),
        userLocation: z.object({
          city: z.string(),
          state: z.string()
        }).optional()
      }).parse(req.body);

      if (!userLocation) return res.status(400).json({ code: "LOCATION_REQUIRED", error: "A user or profile location is required." });
      const locationContext = [userLocation.city.trim(), userLocation.state.trim()].filter(Boolean).join(", ");
      if (!usableLocation(locationContext)) return locationRequired(res);

      const prompt = `As a civic services expert for ${locationContext}, provide guidance on how to report this community issue.

Issue Type: ${issueType}
Description: ${description}
${location ? `Specific location: ${location}` : ''}

Provide a JSON response with this structure:
{
  "priority": "High" or "Medium" or "Low",
  "contacts": [
    {
      "name": "Agency or department name",
      "phone": "Phone number",
      "website": "Website URL",
      "description": "Brief description of what they handle"
    }
  ],
  "onlineReporting": {
    "available": true,
    "url": "URL for online reporting",
    "description": "Description of online reporting"
  },
  "expectedTimeframe": "Expected response time",
  "tips": ["Tip 1", "Tip 2", "Tip 3", "Tip 4"]
}

Provide accurate, helpful information based on the issue type.`;

      const result = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

       const guidance = parseAiJson(result.text, res, /\{[\s\S]*\}/);
       if (!guidance) return;

      res.json({ guidance, issueType });
    } catch (error) {
      console.error("Report guidance error:", error);
      res.status(500).json({ error: "Failed to generate guidance" });
    }
  });

  // Sources route - fetch from Google Sheets CSV (cached)
  app.get("/api/sources", async (req, res) => {
    try {
      const sources = await fetchSourcesList();
      res.json(sources);
    } catch (error) {
      console.error("Error fetching sources:", error);
      res.status(500).json({ 
        error: "Failed to fetch sources from Google Sheets",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Fetch and store articles from RSS feeds (rate-limited via cache)
  app.post("/api/fetch-articles", async (req, res) => {
    try {
      if (cache.has('rss_fetch_lock')) {
        return res.json({ success: true, articlesCreated: 0, sourcesProcessed: 0, cached: true });
      }
      cache.set('rss_fetch_lock', true, CACHE_TTL.RSS_FETCH);

      const GOOGLE_SHEETS_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSYK6LLFrOdJlcpHW3nvFc7tVGgVxcDIcEUqderQj8abiyCBUWsvczlHA7ilhCyc_W8wJDNxjhUMxrH/pub?gid=0&single=true&output=csv";
      
      const response = await fetch(GOOGLE_SHEETS_CSV_URL);
      if (!response.ok) {
        throw new Error(`Failed to fetch sources: ${response.status}`);
      }
      
      const csvData = await response.text();
      const records = parse(csvData, {
        columns: false,
        skip_empty_lines: true,
        trim: true,
        quote: '"',
        escape: '"'
      });
      
      const sources = records.slice(1).map((row: string[]) => ({
        id: row[0]?.trim() || '',
        name: row[1]?.trim() || '',
        url: row[2]?.trim() || '',
        language: row[3]?.trim()?.toLowerCase() || 'es' // Column 4 for language, default to Spanish
      })).filter(source => source.name && source.url);
      
      let articlesCreated = 0;
      const errors: string[] = [];
      
      // Fetch articles from each RSS feed
      for (const source of sources) {
        try {
          console.log(`Fetching RSS feed from ${source.name}: ${source.url}`);
          const feed = await rssParser.parseURL(source.url);
          
          for (const item of feed.items.slice(0, 5)) { // Get latest 5 articles per source
            try {
              // Create a stable, unique ID based on the article's link or guid
              const uniqueIdentifier = item.guid || item.link || '';
              if (!uniqueIdentifier) continue;
              
              const articleId = `${source.id}-${Buffer.from(uniqueIdentifier).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 50)}`;
              
              // Try to create the article - let database handle uniqueness
              const title = item.title || 'Untitled';
              const summary = (item.contentSnippet || item.content || item.description || 'No summary available').substring(0, 500);
              
              const article = {
                id: articleId,
                title,
                summary,
                source: source.name,
                url: item.link || source.url,
                publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
                language: source.language, // Use language from source
                isEvent: false,
                matchedInterests: matchArticleInterests(title, summary)
              };
              
              try {
                await storage.createArticle(article);
                articlesCreated++;
              } catch (createError: any) {
                // Silently skip duplicates (unique constraint violations)
                if (!createError?.message?.includes('duplicate') && !createError?.message?.includes('unique')) {
                  throw createError;
                }
              }
            } catch (articleError) {
              console.error(`Error creating article from ${source.name}:`, articleError);
            }
          }
        } catch (feedError) {
          const errorMsg = `Failed to fetch feed from ${source.name}: ${feedError instanceof Error ? feedError.message : 'Unknown error'}`;
          console.error(errorMsg);
          errors.push(errorMsg);
        }
      }
      
      if (articlesCreated > 0) {
        try {
          const allUsers = await storage.getAllUsers();
          for (const user of allUsers) {
            if (!user.interests?.length || !user.onboardingComplete) continue;
            
            const unreadCount = await storage.getUnreadNotificationCount(user.id);
            if (unreadCount >= 20) continue;
            
            await storage.createNotification({
              userId: user.id,
              title: "New Articles Available",
              message: `${articlesCreated} new article${articlesCreated > 1 ? 's' : ''} matching your interests just arrived.`,
              type: "new_content",
            });
          }
        } catch (notifError) {
          console.error("Error creating notifications:", notifError);
        }
      }

      res.json({ 
        success: true, 
        articlesCreated,
        sourcesProcessed: sources.length,
        errors: errors.length > 0 ? errors : undefined
      });
      
    } catch (error) {
      console.error("Error fetching articles:", error);
      res.status(500).json({ error: "Failed to fetch articles from RSS feeds" });
    }
  });

  // Civic Help AI endpoint - provides localized civic resources using Gemini
  app.post("/api/civic-help", async (req, res) => {
    try {
      const { question, userId } = z.object({
        question: z.string().min(1),
        userId: z.string().optional()
      }).parse(req.body);

      const profileLocation = await resolveAiLocation(req, undefined, userId);
      if (!profileLocation) return locationRequired(res);
      const userContext = `User is located in: ${profileLocation}`;

      const prompt = `You are a civic assistant helping citizens navigate local government resources and services. 
${userContext}

User Question: "${question}"

Provide a helpful, concise response (2-3 sentences) with specific resources, contact information, or next steps. If location-specific, tailor the response to their area. Focus on practical, actionable guidance.`;

      const geminiApiKey = process.env.GEMINI_API_KEY;
      if (!geminiApiKey) {
        throw new Error('GEMINI_API_KEY not configured');
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: prompt }]
            }]
          })
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      const answer = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!answer) {
        throw new Error('No answer returned from Gemini API');
      }

      res.json({ 
        answer: answer.trim(),
        question 
      });

    } catch (error) {
      console.error("Civic help error:", error);
      res.status(500).json({ error: "Failed to get civic help" });
    }
  });

  // Translate article content using Gemini AI (cached)
  app.post("/api/translate", async (req, res) => {
    try {
      const { text, targetLanguage, sourceLanguage } = z.object({
        text: z.string().min(1),
        targetLanguage: z.string().min(2),
        sourceLanguage: z.string().optional()
      }).parse(req.body);

      const textHash = Buffer.from(text).toString('base64url').substring(0, 64);
      const cacheKey = `translate:${targetLanguage}:${sourceLanguage || 'auto'}:${textHash}:${text.length}`;
      const cachedTranslation = cache.get<string>(cacheKey);
      if (cachedTranslation) {
        return res.json({ translation: cachedTranslation, targetLanguage, sourceLanguage: sourceLanguage || 'auto' });
      }

      const langNames: Record<string, string> = {
        en: "English",
        es: "Spanish",
        fr: "French",
        de: "German",
        pt: "Portuguese"
      };

      const targetLangName = langNames[targetLanguage] || targetLanguage;
      const sourceLangName = sourceLanguage ? langNames[sourceLanguage] || sourceLanguage : "the original language";

      const prompt = `Translate the following text from ${sourceLangName} to ${targetLangName}. Only output the translation, nothing else:

${text}`;

      const result = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      const translation = result.text;
      
      if (!translation) {
        throw new Error('No translation returned from Gemini API');
      }

      const trimmedTranslation = translation.trim();
      cache.set(cacheKey, trimmedTranslation, CACHE_TTL.TRANSLATE);

      res.json({ 
        translation: trimmedTranslation,
        targetLanguage,
        sourceLanguage: sourceLanguage || 'auto'
      });

    } catch (error) {
      console.error("Translation error:", error);
      res.status(500).json({ error: "Failed to translate text" });
    }
  });

  // Legislative status route — calendar-based for 119th Congress (2025-2027)
  app.get("/api/legislative-status", async (req, res) => {
    try {
      const cached = cache.get<any[]>('legislative_status');
      if (cached) return res.json(cached);

      // Returns true if the given date falls within a known recess window.
      // Dates are in ET (US legislative calendar). Month is 1-indexed.
      function inRecess(date: Date, windows: [number, number, number, number, number, number][]): boolean {
        // windows: [startYear, startMonth, startDay, endYear, endMonth, endDay]
        const ts = date.getTime();
        return windows.some(([sy, sm, sd, ey, em, ed]) => {
          const start = new Date(sy, sm - 1, sd).getTime();
          const end   = new Date(ey, em - 1, ed, 23, 59, 59).getTime();
          return ts >= start && ts <= end;
        });
      }

      const now = new Date();
      const dow = now.getDay(); // 0=Sun, 6=Sat
      const isWeekend = dow === 0 || dow === 6;

      // 119th US Congress recess windows (based on official schedule)
      const usRecessWindows: [number, number, number, number, number, number][] = [
        [2026, 1, 1,  2026, 1, 4],    // New Year's
        [2026, 2, 14, 2026, 2, 22],   // Presidents' Day
        [2026, 3, 28, 2026, 4, 12],   // Spring
        [2026, 5, 23, 2026, 6, 1],    // Memorial Day
        [2026, 7, 2,  2026, 7, 12],   // July 4th
        [2026, 8, 1,  2026, 9, 7],    // August recess
        [2026, 10, 10, 2026, 10, 18], // Columbus Day
        [2026, 11, 21, 2026, 11, 29], // Thanksgiving
        [2026, 12, 19, 2027, 1, 4],   // Christmas / New Year
      ];

      // PR Legislature recess windows (Asamblea Legislativa de Puerto Rico)
      const prRecessWindows: [number, number, number, number, number, number][] = [
        [2026, 1, 1,  2026, 1, 9],    // New Year's break
        [2026, 4, 6,  2026, 4, 12],   // Easter / Semana Santa
        [2026, 7, 1,  2026, 8, 31],   // Summer recess
        [2026, 11, 25, 2026, 11, 27], // Thanksgiving
        [2026, 12, 18, 2027, 1, 10],  // Holiday recess
      ];

      const usInRecess  = isWeekend || inRecess(now, usRecessWindows);
      const prInRecess  = isWeekend || inRecess(now, prRecessWindows);

      const legislativeStatus = [
        { id: "us_senate", name: "U.S. Senate", status: usInRecess ? "In Recess" : "In Session", lastUpdated: now.toISOString() },
        { id: "us_house",  name: "U.S. House",  status: usInRecess ? "In Recess" : "In Session", lastUpdated: now.toISOString() },
        { id: "pr_senate", name: "PR Senate",   status: prInRecess ? "In Recess" : "In Session", lastUpdated: now.toISOString() },
        { id: "pr_house",  name: "PR House",    status: prInRecess ? "In Recess" : "In Session", lastUpdated: now.toISOString() },
      ];

      // Short TTL so status refreshes each day
      cache.set('legislative_status', legislativeStatus, 60 * 60 * 6); // 6 hours
      res.json(legislativeStatus);
    } catch (error) {
      console.error("Error fetching legislative status:", error);
      res.status(500).json({ error: "Failed to fetch legislative status" });
    }
  });

  // ─── Bill search (Gemini-powered) ───────────────────────────────────────────
  app.post("/api/bills/search", isAuthenticated, async (req, res) => {
    try {
      const { query, state } = req.body;
      if (!query?.trim()) return res.status(400).json({ error: "Query required" });

      const cacheKey = `bills_search_${query.toLowerCase().trim()}_${state || ""}`;
      const cached = cache.get<any>(cacheKey);
      if (cached) return res.json(cached);

      const model = genAI.models;
      const locationHint = state ? ` The user is located in ${state}.` : "";
      const prompt = `You are a US legislative research assistant. The user searched for: "${query}".${locationHint}

Return a JSON object with a "bills" array of up to 6 relevant US federal bills (recent or historically significant) matching this topic. For each bill:
- billNumber: the official bill number (e.g., "H.R. 1234" or "S. 567")
- title: the full official title (keep it concise)
- status: one of "Introduced", "In Committee", "Passed House", "Passed Senate", "Signed into Law", "Vetoed", "Failed"
- sponsor: "Rep. [Name] (XX)" or "Sen. [Name] (XX)" format
- summary: 2-3 sentence plain-English summary of what the bill does and who it affects
- introduced: year introduced (e.g., "2024" or "2025")
- lastAction: brief description of the most recent action
- url: a Congress.gov URL in the format https://www.congress.gov/bill/[congress]th-congress/[house|senate]-bill/[number]
- relevance: one short phrase explaining why this is relevant to the search

Prioritize bills from the 118th-119th Congress (2023-2026). Return only valid JSON, no markdown.`;

      const response = await model.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { responseMimeType: "application/json" },
      });

       const text = requireAiText(response.text, res);
       if (!text) return;
       const parsed = parseAiJson(text, res, /\{[\s\S]*\}/);
       if (!parsed) return;
      const result = { bills: parsed.bills || [] };
      cache.set(cacheKey, result, 60 * 60 * 6); // 6 hours
      res.json(result);
    } catch (error) {
      console.error("Bill search error:", error);
      res.status(500).json({ error: "Failed to search bills" });
    }
  });

  // ─── Multi-turn civic chat ───────────────────────────────────────────────────
  app.post("/api/civic-chat", isAuthenticated, async (req, res) => {
    try {
      const { message, history = [], language = "en", location } = req.body;
      if (!message?.trim()) return res.status(400).json({ error: "Message required" });

      const model = genAI.models;
      const profileLocation = await resolveAiLocation(req, location);
      const systemContext = `You are a knowledgeable, friendly civic assistant for Citizai — a platform that helps US residents understand and participate in government.${profileLocation ? ` The user is in ${profileLocation}.` : " The user's location is unknown; do not assume a city or provide unverified local specifics. Ask them to add their location for local guidance."}
Answer questions about voting, government structure, elected officials, civic processes, local government, public policy, and community engagement.
Keep answers concise (under 200 words) but actionable. Provide specific steps when relevant. If the user's language is Spanish, respond in Spanish.
Language: ${language === "es" ? "Spanish" : "English"}.`;

      const contents = [
        ...history.map((m: { role: string; content: string }) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }],
        })),
        { role: "user", parts: [{ text: message }] },
      ];

      const response = await model.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          systemInstruction: systemContext,
          maxOutputTokens: 400,
        },
      });

       const text = requireAiText(response.text, res);
       if (!text) return;
       res.json({ response: text });
    } catch (error) {
      console.error("Civic chat error:", error);
      res.status(500).json({ error: "Failed to generate response" });
    }
  });

  // ─── AI weekly civic digest ──────────────────────────────────────────────────
  app.post("/api/digest", isAuthenticated, async (req, res) => {
    try {
      const { userId, interests = [], location = "", language = "en" } = req.body;
      if (!userId) return res.status(400).json({ error: "userId required" });
      const profileLocation = await resolveAiLocation(req, location, userId);
      if (!profileLocation) return locationRequired(res);

      const cacheKey = `digest_${userId}_${profileLocation}_${new Date().toDateString()}`;
      const cached = cache.get<any>(cacheKey);
      if (cached) return res.json(cached);

      // Fetch recent articles to summarize
      const articles = await storage.getArticles(20);
      const articleSnippets = articles
        .slice(0, 10)
        .map((a) => `- "${a.title}" (${a.source}): ${a.summary.slice(0, 150)}`)
        .join("\n");

      const model = genAI.models;
      const lang = language === "es" ? "Spanish" : "English";
      const prompt = `You are writing a personalized civic digest for a resident of ${profileLocation}.
Their interests: ${interests.length > 0 ? interests.join(", ") : "general civic topics"}.

Recent civic news:
${articleSnippets}

Write a brief, friendly civic digest in ${lang} with these sections (use plain text, no markdown headers):
1. ONE sentence "This week in civic life" intro tailored to their interests and location.
2. "Top stories" — 3 bullet points summarizing the most relevant stories for their interests (1 sentence each).
3. "Your action item" — ONE specific civic action they could take this week based on current events (e.g., attend a meeting, contact a rep, check voter registration).
4. A closing line encouraging civic participation.

Keep total length under 200 words. Be conversational and positive.`;

      const response = await model.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 350 },
      });

       const content = requireAiText(response.text, res);
       if (!content) return;
       const digest = {
         content,
        generatedAt: new Date().toISOString(),
        location: profileLocation,
        interests,
      };

      cache.set(cacheKey, digest, 60 * 60 * 12); // 12 hours
      res.json(digest);
    } catch (error) {
      console.error("Digest error:", error);
      res.status(500).json({ error: "Failed to generate digest" });
    }
  });

  // Trending issues derived from recent article keywords
  app.get("/api/feed/trending", async (req, res) => {
    try {
      const cacheKey = "trending_issues_v1"
      const cached = cache.get(cacheKey)
      if (cached) return res.json(cached)

      // Pull 50 most recent articles
      const articles = await storage.getRecentArticles(50)
      const counts: Record<string, number> = {}
      for (const article of articles) {
        if (article.matchedInterests) {
          for (const kw of article.matchedInterests) {
            const key = kw.toLowerCase().trim()
            if (key.length > 2) counts[key] = (counts[key] || 0) + 1
          }
        }
      }
      const trending = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([keyword, count]) => ({ keyword, count }))

      cache.set(cacheKey, trending, 1800) // 30 min cache
      res.json(trending)
    } catch (error) {
      console.error("Trending issues error:", error)
      res.status(500).json({ error: "Failed to get trending issues" })
    }
  })

  // AI-enhance a draft message to an official
  app.post("/api/civic/enhance-message", async (req, res) => {
    const { draft, officialName, officialTitle, location, positions } = req.body;
    if (!draft || !officialName) return res.status(400).json({ error: "draft and officialName required" });

    try {
      const constituentLocation = await resolveAiLocation(req, location);
      if (!constituentLocation) return locationRequired(res);
      const positionContext = (positions || [])
        .slice(0, 5)
        .map((p: any) => `- ${p.stance.replace(/-/g, " ")} "${p.issue}"${p.reasoning ? ": " + p.reasoning : ""}`)
        .join("\n");

      const prompt = `You are helping a constituent write a more compelling and persuasive letter to their elected official.

Official: ${officialTitle || "Elected Official"} ${officialName}
Constituent location: ${constituentLocation}
${positionContext ? `\nConstituent's stated positions:\n${positionContext}` : ""}

Original draft:
"""
${draft}
"""

Rewrite this constituent letter to be more persuasive, specific, and professional. Keep the same points and structure, but:
- Open with a strong personal hook
- Make policy requests more specific and actionable  
- Add one sentence acknowledging the official's previous work if applicable
- Close with a clear call to action
- Keep the tone respectful and nonpartisan
- Keep it under 250 words

Return ONLY the improved letter text. No explanation, no meta-commentary.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 500 },
      });

       const enhanced = requireAiText(response.text, res);
       if (!enhanced) return;
       res.json({ enhanced });
    } catch (error) {
      console.error("Enhance message error:", error);
      res.status(500).json({ error: "Failed to enhance message" });
    }
  });

  // Civic letter generator
  app.post("/api/civic/generate-letter", async (req, res) => {
    const { officialName, issueType, userContext, tone, language } = req.body;
    if (!issueType) return res.status(400).json({ error: "issueType required" });
    const cacheKey = `letter:${issueType}:${tone}:${(userContext || "").slice(0, 60)}:${officialName || ""}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const lang = language === "es" ? "Spanish" : "English";
      const officialLine = officialName ? `The letter is addressed to: ${officialName}.` : "Address the letter generically to 'Dear Elected Official'.";
      const contextLine = userContext ? `The constituent's specific concern: ${userContext}` : "";
      const prompt = `Write a ${tone} constituent letter in ${lang} about: ${issueType}. ${officialLine} ${contextLine}

The letter should:
- Open with a greeting
- Identify the writer as a constituent
- Clearly state the issue and what action is requested
- Be respectful, nonpartisan, and fact-based
- Close with a professional sign-off using "[Your Name]" as placeholder
- Be 3–4 paragraphs, under 350 words

Return ONLY the letter text, no JSON, no markdown.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 500 },
      });

       const letter = requireAiText(response.text, res);
       if (!letter) return;
      const result = { letter };
      cache.set(cacheKey, result, 3600);
      res.json(result);
    } catch (error) {
      console.error("Letter generator error:", error);
      res.status(500).json({ error: "Failed to generate letter" });
    }
  });

  // District info lookup
  app.post("/api/civic/district-info", async (req, res) => {
    const { location } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `district:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `Provide district and jurisdiction information for a resident of: ${location}.

Return ONLY valid JSON (no markdown):
{
  "congressionalDistrict": "e.g. California's 12th Congressional District",
  "stateLegislativeDistrict": "State house/assembly district number or name",
  "stateSenatorialDistrict": "State senate district number or name",
  "countyOrBorough": "County or borough name",
  "municipality": "City or town name",
  "voterRegistrationUrl": "Official voter registration URL for this state",
  "pollingLocatorUrl": "Official polling place locator URL for this state",
  "notes": "One sentence of helpful local context (optional, can be empty string)"
}

Use accurate information. If a field is unknown, use "N/A".`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 350 },
      });

       const result = parseAiJson(response.text, res, /\{[\s\S]*\}/);
       if (!result) return;
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("District info error:", error);
      res.status(500).json({ error: "Failed to get district info" });
    }
  });

  // Vote by mail info by location/state
  app.post("/api/civic/vote-by-mail", async (req, res) => {
    const { location } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `vbm:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `Provide accurate vote-by-mail information for a resident of: ${location}.

Return ONLY valid JSON (no markdown):
{
  "state": "State name",
  "applicationDeadline": "General deadline description (e.g. '7 days before Election Day' or specific date if known)",
  "returnDeadline": "When ballots must be received or postmarked",
  "requestUrl": "Official state election website URL for mail ballot requests",
  "notes": "One sentence of important info (e.g. no-excuse required, postmark vs receipt rules)",
  "isUniversalVBM": true or false (true if all registered voters can vote by mail without excuse)
}

Use only accurate, official information. If exact dates are unknown, describe the rule (e.g. '15 days before the election').`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 300 },
      });

       const result = parseAiJson(response.text, res, /\{[\s\S]*\}/);
       if (!result) return;
      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("VBM info error:", error);
      res.status(500).json({ error: "Failed to get vote-by-mail info" });
    }
  });

  // Daily civic briefing — AI-generated personalized summary
  app.post("/api/civic/daily-briefing", async (req, res) => {
    try {
      const { location, interests, language } = req.body;
      const briefingLocation = await resolveAiLocation(req, location);
      if (!briefingLocation) return locationRequired(res);
      const today = new Date().toISOString().slice(0, 10);
      const cacheKey = `briefing:${briefingLocation}:${(interests || []).join(",").slice(0, 60)}:${language}:${today}`;
      const cached = cache.get(cacheKey);
      if (cached) return res.json(cached);
      const lang = language === "es" ? "Spanish" : "English";
      const interestList = (interests || []).slice(0, 5).join(", ") || "general civic matters";
      const prompt = `Generate a brief daily civic briefing in ${lang} for a resident of ${briefingLocation} who cares about: ${interestList}.

Today's date: ${today}

Return ONLY valid JSON (no markdown):
{
  "headline": "One compelling sentence summarizing the civic landscape for this person today (max 20 words)",
  "points": [
    "Brief civic fact or action item relevant to this person (1-2 sentences)",
    "Another brief civic fact or action item (1-2 sentences)",
    "A third brief civic fact or action item (1-2 sentences)"
  ],
  "civicTip": "One actionable civic engagement tip for today (1 sentence)"
}

Focus on: local government updates, voting deadlines, community meetings, policy changes, civic participation opportunities. Be specific but nonpartisan.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 400 },
      });

       const result = parseAiJson(response.text, res, /\{[\s\S]*\}/);
       if (!result) return;
      cache.set(cacheKey, result, 43200); // 12h cache
      res.json(result);
    } catch (error) {
      console.error("Daily briefing error:", error);
      res.status(500).json({ error: "Failed to generate briefing" });
    }
  });

  // Civic petition generator
  app.post("/api/civic/generate-petition", async (req, res) => {
    const { issue, goal, language } = req.body;
    if (!issue) return res.status(400).json({ error: "issue required" });
    const cacheKey = `petition:${issue.slice(0, 80)}:${(goal || "").slice(0, 40)}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const lang = language === "es" ? "Spanish" : "English";
      const goalLine = goal ? `The desired outcome: ${goal}` : "";
      const prompt = `Write a civic petition in ${lang} about this issue: ${issue}. ${goalLine}

Return ONLY valid JSON (no markdown):
{
  "title": "Short compelling petition title (max 12 words)",
  "body": "2-3 paragraph petition body that describes the problem, its impact on the community, and what change is needed. Nonpartisan and factual. Under 250 words.",
  "callToAction": "One-sentence call to action for signing or sharing (max 20 words)"
}`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 500 },
      });

       const result = parseAiJson(response.text, res, /\{[\s\S]*\}/);
       if (!result) return;
      cache.set(cacheKey, result, 3600);
      res.json(result);
    } catch (error) {
      console.error("Petition generator error:", error);
      res.status(500).json({ error: "Failed to generate petition" });
    }
  });

  // Local civic organizations and resources by location
  app.post("/api/civic/local-resources", async (req, res) => {
    const { location } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `local_resources:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `List 6 real, active local civic organizations or government resources for residents of: ${location}.

Return ONLY valid JSON array (no markdown):
[
  {
    "name": "Organization or resource name",
    "type": "Government" | "Nonprofit" | "Community" | "Legal Aid" | "Advocacy" | "Library" | "Media",
    "description": "One sentence about what they do for residents",
    "url": "Official website if known, else empty string"
  }
]

Include a mix of: city/county government portals, local nonprofits, community organizations, legal aid, library systems. Focus on organizations that help residents participate in civic life.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

       const resources = parseAiJson(response.text, res, /\[[\s\S]*\]/);
       if (!resources) return;
       if (!Array.isArray(resources) || resources.length === 0) {
         return aiFailure(res, AI_INVALID_RESPONSE, "The AI service returned no local resources.");
       }

      cache.set(cacheKey, resources, 86400); // 24h cache
      res.json(resources);
    } catch (error) {
      console.error("Local resources error:", error);
      res.status(500).json({ error: "Failed to get local resources" });
    }
  });

  // Quick contact info for officials
  app.post("/api/civic/contact-info", async (req, res) => {
    const { location } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `contact_info:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `List the top 4 elected officials for a resident of: ${location}.
For each, provide their real contact information.

Return ONLY valid JSON (no markdown):
{
  "contacts": [
    {
      "name": "Full name",
      "title": "Official title (e.g. U.S. Senator, Mayor, State Representative)",
      "email": "official contact email or empty string",
      "phone": "official phone number or empty string",
      "website": "official .gov website or empty string",
      "contactPage": "direct contact/constituent services page URL or empty string"
    }
  ]
}

Include at minimum: their U.S. Senators, U.S. Representative, and Governor. Use official government contact pages. If unsure of exact email, provide the contact page URL instead.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });

       const result = parseAiJson(response.text, res, /\{[\s\S]*\}/);
       if (!result) return;
       if (!Array.isArray(result.contacts) || result.contacts.length === 0) {
         return aiFailure(res, AI_INVALID_RESPONSE, "The AI service returned no contact information.");
       }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Contact info error:", error);
      res.status(500).json({ error: "Failed to get contact info" });
    }
  });

  // Civic fact-check: verify a claim about civics, government, or policy
  app.post("/api/civic/fact-check", async (req, res) => {
    const { claim } = req.body;
    if (!claim || typeof claim !== "string") return res.status(400).json({ error: "claim required" });
    const cacheKey = `factcheck:${claim.toLowerCase().trim().slice(0, 100)}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a nonpartisan civic fact-checker. A user submitted this claim:

"${claim}"

Evaluate whether this is TRUE, FALSE, MOSTLY TRUE, MOSTLY FALSE, or UNVERIFIABLE based on publicly available information about US government, law, policy, or civics.

Respond ONLY with valid JSON (no markdown):
{
  "verdict": "TRUE" | "FALSE" | "MOSTLY TRUE" | "MOSTLY FALSE" | "UNVERIFIABLE",
  "explanation": "2-3 sentence nonpartisan explanation of your verdict",
  "sources": ["Source name or URL 1", "Source name or URL 2"]
}`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 400 },
      });

       const result = parseAiJson(response.text, res, /\{[\s\S]*\}/);
       if (!result) return;

      cache.set(cacheKey, result, 3600);
      res.json(result);
    } catch (error) {
      console.error("Fact-check error:", error);
      res.status(500).json({ error: "Failed to fact-check" });
    }
  });

  // Upcoming elections by location
  app.post("/api/elections/upcoming", async (req, res) => {
    const { location } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });

    const cacheKey = `elections:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    try {
      const today = new Date().toISOString().slice(0, 10);
      const prompt = `Today is ${today}. List upcoming US elections and civic voting deadlines for: ${location}.

Return ONLY a JSON array (no markdown, no explanation) with up to 6 items. Each item:
{
  "title": "Election or deadline name",
  "date": "Month Day, Year",
  "type": "Primary" | "General" | "Special" | "Runoff" | "Registration Deadline" | "Ballot Deadline" | "Local",
  "notes": "One sentence of key context (optional)",
  "url": "Official source URL if known, else empty string"
}

Include local, state, and federal. If no elections are imminent in the next 18 months, return your best estimate of next major elections. Only return JSON.`;

      const model = genAI.models;
      const response = await model.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let raw = (response.text || "").trim();
      // Strip markdown code fences if present
      raw = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/, "").trim();
       const elections = parseAiJson(raw, res, /^\[[\s\S]*\]$/);
       if (!elections) return;
      const result = { elections, location, generatedAt: new Date().toISOString() };
      cache.set(cacheKey, result, 60 * 60 * 6); // 6-hour cache
      res.json(result);
    } catch (error) {
      console.error("Elections error:", error);
      res.status(500).json({ error: "Failed to fetch upcoming elections" });
    }
  });

  // Personalized issues for a user based on location + interests
  app.post("/api/civic/issues-for-me", async (req, res) => {
    const { location, interests, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const interestStr = (interests || []).join(", ") || "general civic issues";
    const cacheKey = `issues_for_me:${location.toLowerCase().trim()}:${interestStr.slice(0, 60)}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `A resident of ${location} is interested in: ${interestStr}.

List the top 5 current civic, policy, or legislative issues most likely to directly affect their daily life based on their location and interests.

Return ONLY valid JSON (no markdown):
{
  "issues": [
    {
      "issue": "${isSpanish ? "Nombre del tema en español" : "Issue name (short, 5 words max)"}",
      "relevance": "${isSpanish ? "Por qué les afecta (1 oración)" : "Why it directly affects them (1 sentence)"}",
      "action": "${isSpanish ? "Acción específica que pueden tomar" : "One specific action they can take right now"}",
      "urgency": "high" | "medium" | "low"
    }
  ]
}

Focus on issues that are currently active, locally relevant, and match their stated interests. Be specific to their location.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { issues: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { issues: [] };
      } catch {
        result = { issues: [] };
      }

      cache.set(cacheKey, result, 43200); // 12h cache
      res.json(result);
    } catch (error) {
      console.error("Issues-for-me error:", error);
      res.status(500).json({ error: "Failed to get personalized issues" });
    }
  });

  // Volunteer opportunities — AI-sourced local volunteering
  app.post("/api/civic/volunteer", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `volunteer:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 volunteer opportunities in ${location}, United States across different causes.

Return ONLY valid JSON (no markdown):
{
  "opportunities": [
    {
      "organization": "${isSpanish ? "Nombre de la organización" : "Organization name"}",
      "cause": "food" | "environment" | "education" | "animals" | "seniors" | "youth" | "civic" | "health" | "housing",
      "description": "${isSpanish ? "Descripción breve de la oportunidad" : "What volunteers do (1-2 sentences)"}",
      "commitment": "${isSpanish ? "Compromiso de tiempo" : "Time commitment (e.g. 4 hrs/month, weekends, flexible)"}",
      "skills": ["Skill 1", "Skill 2", "...2-3 skills needed or null"],
      "url": "https://... or null",
      "phone": "Phone or null"
    }
  ]
}

Include variety: food bank, habitat for humanity or housing, tutoring/literacy, environmental cleanup, animal shelter, senior companion, youth mentoring, community garden. Use real organizations known in ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { opportunities: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { opportunities: [] };
      } catch { result = { opportunities: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Volunteer error:", error);
      res.status(500).json({ error: "Failed to get volunteer opportunities" });
    }
  });

  // Youth programs — AI-sourced local youth activities and programs
  app.post("/api/civic/youth-programs", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `youth_programs:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 youth programs and activities for children and teens in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "programs": [
    {
      "name": "${isSpanish ? "Nombre del programa" : "Program name"}",
      "type": "afterschool" | "sports" | "arts" | "stem" | "summer-camp" | "mentorship" | "job-training" | "leadership",
      "ageRange": "${isSpanish ? "Rango de edad" : "Age range (e.g. 6-12 or 14-18)"}",
      "description": "${isSpanish ? "Descripción breve" : "What the program offers (1-2 sentences)"}",
      "cost": "${isSpanish ? "Costo" : "'Free', 'Low-cost', or cost info"}",
      "schedule": "${isSpanish ? "Horario" : "When it runs (e.g. Mon-Fri 3-6pm, Summer only, Saturdays)"}",
      "location": "${isSpanish ? "Ubicación" : "Where it's held or null"}",
      "phone": "Phone or null",
      "url": "https://... or null"
    }
  ]
}

Include: YMCA/Boys & Girls Club programs, city parks afterschool, summer camp, youth sports leagues, coding/STEM programs, arts programs, job training for teens. Use real programs in ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { programs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { programs: [] };
      } catch { result = { programs: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Youth programs error:", error);
      res.status(500).json({ error: "Failed to get youth programs" });
    }
  });

  // Senior transportation — AI-sourced local senior transport services
  app.post("/api/civic/senior-transportation", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `senior_transport:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 transportation services for seniors and people with disabilities in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "services": [
    {
      "name": "${isSpanish ? "Nombre del servicio" : "Service name"}",
      "type": "paratransit" | "senior-van" | "volunteer-driver" | "rideshare-discount" | "medical-transport" | "grocery-shuttle",
      "description": "${isSpanish ? "Descripción breve" : "What this service provides (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who qualifies (age, disability status, etc.)"}",
      "cost": "${isSpanish ? "Costo" : "'Free', fare amount, or sliding scale info"}",
      "howToSchedule": "${isSpanish ? "Cómo programar un viaje" : "How to arrange a ride (1 sentence)"}",
      "phone": "Phone or null",
      "url": "https://... or null"
    }
  ]
}

Include: ADA paratransit, senior center van/bus, volunteer driver program (RSVP or AAA), medical transport/NEMT, Uber/Lyft senior discount program, grocery delivery/shuttle. Use real service names for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { services: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { services: [] };
      } catch { result = { services: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Senior transportation error:", error);
      res.status(500).json({ error: "Failed to get senior transportation info" });
    }
  });

  // Neighborhood improvement — AI-sourced local improvement grant programs
  app.post("/api/civic/neighborhood-improvement", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `neighborhood_improvement:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 neighborhood and community improvement programs available in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "programs": [
    {
      "name": "${isSpanish ? "Nombre del programa" : "Program name"}",
      "type": "facade" | "beautification" | "streetscape" | "housing-rehab" | "community-grant" | "blight-removal" | "park-improvement",
      "description": "${isSpanish ? "Descripción breve" : "What this program does (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who can apply (property owners, nonprofits, neighborhood associations, etc.)"}",
      "fundingAmount": "${isSpanish ? "Monto de financiamiento" : "Grant or loan amount available or null"}",
      "applicationProcess": "${isSpanish ? "Proceso de solicitud" : "How to apply (1 sentence)"}",
      "deadline": "${isSpanish ? "Fecha límite" : "Application deadline or 'Rolling' or null"}",
      "contact": "Department name and/or phone or null",
      "url": "https://... or null"
    }
  ]
}

Include: facade improvement grants, community beautification programs, CDBG-funded housing rehab, neighborhood association mini-grants, blight abatement, park improvement through LWCF. Be specific to ${location} where known.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { programs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { programs: [] };
      } catch { result = { programs: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Neighborhood improvement error:", error);
      res.status(500).json({ error: "Failed to get neighborhood improvement programs" });
    }
  });

  // Environment — AI-sourced local air/water quality and green programs
  app.post("/api/civic/environment", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `environment:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Describe environmental conditions and programs for residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "airQualityInfo": "${isSpanish ? "Información sobre calidad del aire" : "Air quality context for this area (1-2 sentences, mention typical AQI range)"}",
  "aqiMonitorUrl": "https://www.airnow.gov or state-specific URL",
  "waterQualityInfo": "${isSpanish ? "Información sobre calidad del agua" : "Drinking water source and quality overview (1-2 sentences)"}",
  "waterReportUrl": "https://... local water utility consumer confidence report or null",
  "superfundSites": "${isSpanish ? "Información sobre sitios superfund" : "Brief note about any EPA Superfund sites nearby or 'No active Superfund sites in immediate area'"}",
  "climateRisks": ["Risk 1", "Risk 2", "...3-5 climate risks specific to this region"],
  "greenPrograms": [
    { "name": "Program name", "description": "Brief description (1 sentence)", "url": "https://... or null" }
  ],
  "reportPollutionUrl": "https://... EPA or state pollution report form or null",
  "reportPollutionPhone": "1-800-... or null"
}

Include 3-4 green programs (e.g. solar incentives, EV charging, tree planting, recycling rebates). Climate risks should reflect actual regional hazards (wildfires, floods, heat, hurricanes, tornadoes, etc.) for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { airQualityInfo: "Check airnow.gov for current AQI.", aqiMonitorUrl: "https://www.airnow.gov", waterQualityInfo: "Contact your water utility for the annual consumer confidence report.", superfundSites: "Check EPA.gov/superfund for sites near you.", climateRisks: [], greenPrograms: [], reportPollutionUrl: "https://www.epa.gov/enforcement/report-environmental-violation" };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Environment error:", error);
      res.status(500).json({ error: "Failed to get environmental info" });
    }
  });

  // Community events — AI-suggested local community events and gatherings
  app.post("/api/civic/community-events", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `community_events:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 typical recurring or seasonal community events in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "events": [
    {
      "name": "${isSpanish ? "Nombre del evento" : "Event name"}",
      "type": "festival" | "town-hall" | "farmers-market" | "cleanup" | "cultural" | "sports" | "civic-meeting",
      "date": "${isSpanish ? "Fecha o temporada" : "Date or season (e.g. July 4th, Every Saturday June-Oct, First Tuesday monthly)"}",
      "time": "${isSpanish ? "Hora" : "Time if applicable or null"}",
      "location": "${isSpanish ? "Ubicación" : "Venue or park name"}",
      "description": "${isSpanish ? "Descripción breve" : "What happens at this event (1-2 sentences)"}",
      "cost": "${isSpanish ? "Costo" : "'Free' or admission info"}",
      "organizer": "${isSpanish ? "Organizador" : "City department or organization that runs it"}",
      "url": "https://... event page or null"
    }
  ]
}

Include: farmers market, summer concert series, town hall or city council meeting, neighborhood cleanup, cultural festival, 4th of July event, holiday parade, or other recurring events known in ${location}. Use real events if known.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { events: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { events: [] };
      } catch { result = { events: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Community events error:", error);
      res.status(500).json({ error: "Failed to get community events" });
    }
  });

  // Small business resources — AI-sourced local small business support
  app.post("/api/civic/small-business", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `small_business:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 small business resources and support programs for entrepreneurs in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "resources": [
    {
      "name": "${isSpanish ? "Nombre del recurso" : "Organization or program name"}",
      "type": "sbdc" | "licensing" | "loan" | "mentorship" | "incubator" | "grants" | "women-minority",
      "description": "${isSpanish ? "Descripción breve" : "What this provides (1-2 sentences)"}",
      "services": ["Consulting", "Business plan help", "...3-5 services"],
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who can use this (1 sentence)"}",
      "phone": "Phone or null",
      "url": "https://... or null",
      "free": true or false
    }
  ]
}

Include: local SBDC (Small Business Development Center), SBA district office, SCORE mentorship chapter, city/county business licensing office, local CDFIs or microloan programs, women/minority business centers, local chamber of commerce. Use real names for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { resources: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { resources: [] };
      } catch { result = { resources: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Small business error:", error);
      res.status(500).json({ error: "Failed to get small business resources" });
    }
  });

  // Grants — AI-sourced local and state grant opportunities
  app.post("/api/civic/grants", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `grants:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 grant opportunities available to residents, nonprofits, or small businesses in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "grants": [
    {
      "name": "${isSpanish ? "Nombre de la subvención" : "Grant program name"}",
      "type": "individual" | "nonprofit" | "business" | "arts" | "housing" | "education" | "environment",
      "description": "${isSpanish ? "Descripción breve" : "What this grant funds (1-2 sentences)"}",
      "amount": "${isSpanish ? "Monto disponible" : "Grant amount range (e.g. Up to $10,000 or $500-$5,000)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who can apply (1 sentence)"}",
      "deadline": "${isSpanish ? "Fecha límite" : "Next deadline or 'Rolling' or 'Annual' or null"}",
      "agency": "${isSpanish ? "Agencia que otorga" : "Funding agency name"}",
      "url": "https://... or null"
    }
  ]
}

Include: city arts grant, state small business grant, federal CDBG grants, environmental grants, HUD housing grants, community foundation grants, local workforce development. Mix individual, nonprofit, and business grants for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { grants: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { grants: [] };
      } catch { result = { grants: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Grants error:", error);
      res.status(500).json({ error: "Failed to get grant info" });
    }
  });

  // Job center — AI-sourced local job training and employment resources
  app.post("/api/civic/jobs", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `jobs:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 local job training and employment resources for residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "resources": [
    {
      "name": "${isSpanish ? "Nombre del recurso" : "Organization or program name"}",
      "type": "workforce-center" | "job-training" | "apprenticeship" | "resume-help" | "unemployment" | "disability-employment" | "youth",
      "description": "${isSpanish ? "Descripción breve" : "What services are provided (1-2 sentences)"}",
      "services": ["Career counseling", "Resume help", "Job fair", "...3-5 services"],
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who can use this resource (1 sentence)"}",
      "address": "${isSpanish ? "Dirección" : "Street address or null"}",
      "phone": "Phone or null",
      "url": "https://... or null",
      "free": true or false
    }
  ]
}

Include: American Job Center (CareerOneStop), state unemployment office, local apprenticeship programs, community college workforce training, vocational rehabilitation, youth employment programs. Use actual agency names for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { resources: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { resources: [] };
      } catch { result = { resources: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Jobs error:", error);
      res.status(500).json({ error: "Failed to get job resources" });
    }
  });

  // Health clinics — AI-sourced local community health centers
  app.post("/api/civic/health-clinics", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `health_clinics:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 community health clinics and low-cost medical services in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "clinics": [
    {
      "name": "${isSpanish ? "Nombre de la clínica" : "Clinic name"}",
      "type": "community-health" | "free-clinic" | "mental-health" | "dental" | "vision" | "urgent-care" | "womens-health",
      "description": "${isSpanish ? "Descripción breve" : "What services this clinic provides (1-2 sentences)"}",
      "accepts": ["Medicaid", "Medicare", "Uninsured", "Sliding scale"],
      "address": "${isSpanish ? "Dirección" : "Street address"}",
      "hours": "${isSpanish ? "Horario" : "Hours of operation"}",
      "phone": "Phone or null",
      "url": "https://... or null",
      "slidingScale": true or false
    }
  ]
}

Include: Federally Qualified Health Center (FQHC), free clinic, mental health center, dental clinic, women's health clinic. Use actual clinic names known for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { clinics: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { clinics: [] };
      } catch { result = { clinics: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Health clinics error:", error);
      res.status(500).json({ error: "Failed to get clinic info" });
    }
  });

  // Housing authority — AI-sourced affordable housing programs
  app.post("/api/civic/housing", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `housing:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 affordable housing programs for residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "programs": [
    {
      "name": "${isSpanish ? "Nombre del programa" : "Program name"}",
      "type": "public-housing" | "section-8" | "rental-assistance" | "homebuyer" | "weatherization" | "homelessness" | "senior-housing",
      "description": "${isSpanish ? "Descripción breve" : "What this program provides (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Income limits or other requirements (1 sentence)"}",
      "waitlistStatus": "open" | "closed" | "unknown",
      "waitlistNote": "${isSpanish ? "Nota sobre la lista de espera" : "Brief waitlist context or null"}",
      "phone": "Phone or null",
      "url": "https://... application or info URL or null"
    }
  ]
}

Include: Local Housing Authority public housing, Section 8 Housing Choice Voucher, emergency rental assistance, first-time homebuyer programs, weatherization assistance, homeless services, senior housing. Use real agency names for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { programs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { programs: [] };
      } catch { result = { programs: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Housing error:", error);
      res.status(500).json({ error: "Failed to get housing info" });
    }
  });

  // Crisis lines — AI-sourced local and national crisis hotlines
  app.post("/api/civic/crisis-lines", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `crisis_lines:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List crisis hotlines and mental health resources for residents of ${location}, United States. Include national lines AND any local lines specific to ${location}.

Return ONLY valid JSON (no markdown):
{
  "lines": [
    {
      "name": "${isSpanish ? "Nombre de la línea" : "Hotline name"}",
      "type": "suicide" | "domestic-violence" | "sexual-assault" | "substance" | "mental-health" | "youth" | "veteran" | "lgbtq" | "general",
      "description": "${isSpanish ? "Descripción breve" : "What crisis this line helps with (1 sentence)"}",
      "phone": "Phone number",
      "textOption": "Text number and keyword (e.g. Text HOME to 741741) or null",
      "chatUrl": "https://... chat option URL or null",
      "available": "${isSpanish ? "Disponibilidad horaria" : "Hours (e.g. 24/7 or Mon-Fri 9am-9pm)"}",
      "local": true or false
    }
  ]
}

Always include: 988 Suicide & Crisis Lifeline, National DV Hotline (1-800-799-7233), SAMHSA (1-800-662-4357), Crisis Text Line (741741), Veterans Crisis Line (988 press 1), Trevor Project (LGBTQ+), any local ${location} crisis lines. 8-10 lines total.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { lines: [
        { name: "988 Suicide & Crisis Lifeline", type: "suicide", description: "Free, confidential crisis support for people in distress.", phone: "988", textOption: "Text 988", chatUrl: "https://988lifeline.org/chat/", available: "24/7", local: false },
        { name: "Crisis Text Line", type: "general", description: "Text-based crisis counseling for any type of crisis.", phone: "741741", textOption: "Text HOME to 741741", available: "24/7", local: false }
      ]};
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Crisis lines error:", error);
      res.status(500).json({ error: "Failed to get crisis resources" });
    }
  });

  // Recycling guide — AI-sourced local waste & recycling guide
  app.post("/api/civic/recycling", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `recycling:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Describe recycling and waste collection in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "curbsidePickupDay": "${isSpanish ? "Día de recogida en la acera" : "Typical pickup schedule (e.g. Weekly on collection day, varies by neighborhood)"}",
  "bulkPickupInfo": "${isSpanish ? "Recogida de artículos voluminosos" : "Bulk item / large appliance pickup info (1-2 sentences)"}",
  "accepted": ["Cardboard", "Glass bottles", "Plastic #1 and #2", "...8-10 accepted materials"],
  "notAccepted": ["Plastic bags", "Styrofoam", "Food waste", "...5-7 not accepted items"],
  "hazardousWasteInfo": "${isSpanish ? "Información sobre residuos peligrosos" : "Household hazardous waste (HHW) disposal options (1-2 sentences)"}",
  "hazardousWasteUrl": "https://... HHW drop-off locator or null",
  "electronicsInfo": "${isSpanish ? "Información sobre desechos electrónicos" : "E-waste disposal options (1-2 sentences)"}",
  "compostInfo": "${isSpanish ? "Información sobre compostaje" : "Compost/green waste program info (1-2 sentences)"}",
  "lookupUrl": "https://... address lookup for pickup schedule or null",
  "scheduleUrl": "https://... city waste management page or null"
}

Use real recycling guidelines for ${location} or its county waste management program.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { curbsidePickupDay: "Weekly", bulkPickupInfo: "Contact city for bulk pickup scheduling.", accepted: [], notAccepted: [], hazardousWasteInfo: "Check with your county hazardous waste program.", electronicsInfo: "Visit e-stewards.org for certified recyclers.", compostInfo: "Contact city for composting programs." };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Recycling error:", error);
      res.status(500).json({ error: "Failed to get recycling info" });
    }
  });

  // Public transit — AI-sourced local public transit info
  app.post("/api/civic/transit", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `transit:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List public transit options available in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "modes": [
    {
      "mode": "bus" | "rail" | "subway" | "ferry" | "light-rail" | "commuter" | "paratransit",
      "operator": "${isSpanish ? "Nombre del operador de transporte" : "Transit agency name (e.g. MTA, BART, Metro)"}",
      "coverage": "${isSpanish ? "Cobertura del servicio" : "Service area (1 sentence)"}",
      "fare": "${isSpanish ? "Tarifa" : "Base adult fare (e.g. $2.75 per ride)"}",
      "fareCard": "${isSpanish ? "Tarjeta de transporte" : "Transit card name (e.g. ORCA, Clipper) or null"}",
      "reducedFare": "${isSpanish ? "Tarifa reducida" : "Who gets reduced fare and amount"}",
      "scheduleUrl": "https://... or null",
      "appName": "Official app name or null",
      "tripPlannerUrl": "https://... trip planner URL or null"
    }
  ]
}

Include all transit modes available: local bus, express bus, light rail, subway/metro, commuter rail, ferry, ADA paratransit. Use real transit agency names for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { modes: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { modes: [] };
      } catch { result = { modes: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Transit error:", error);
      res.status(500).json({ error: "Failed to get transit info" });
    }
  });

  // School district info — AI-sourced public school district information
  app.post("/api/civic/schools", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `schools:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Describe the public school district serving ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "districtName": "${isSpanish ? "Nombre del distrito escolar" : "Official school district name"}",
  "superintendent": "${isSpanish ? "Nombre del superintendente" : "Superintendent's name or 'See district website'"}",
  "boardMeetingSchedule": "${isSpanish ? "Horario de reuniones de la junta" : "School board meeting schedule (e.g. 2nd Tuesday monthly)"}",
  "boardMeetingUrl": "https://... or null",
  "enrollmentUrl": "https://... enrollment page or null",
  "numSchools": 12,
  "gradeRange": "K-12",
  "specialPrograms": ["IB Program", "Dual Language", "STEM Academy", "...3-5 programs"],
  "currentIssues": ["Budget discussion for 2024-25", "New superintendent search", "...2-3 current topics"],
  "budgetNote": "${isSpanish ? "Nota sobre el presupuesto" : "Brief budget context (e.g. $245 million annual budget, per-pupil spending)"}",
  "reportCardUrl": "https://... state report card URL or null"
}

Use the actual school district name and known facts for ${location}. Include real programs this district is known for.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { districtName: "Local Unified School District", superintendent: "See district website", boardMeetingSchedule: "Monthly", numSchools: 0, gradeRange: "K-12", specialPrograms: [], currentIssues: [], budgetNote: "See district website" };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Schools error:", error);
      res.status(500).json({ error: "Failed to get school district info" });
    }
  });

  // Animal services — AI-sourced local animal shelter and control services
  app.post("/api/civic/animal-services", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `animal_services:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List animal services available to residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "services": [
    {
      "name": "${isSpanish ? "Nombre del servicio" : "Service or organization name"}",
      "type": "shelter" | "spay-neuter" | "licensing" | "lost-found" | "wildlife" | "ordinance",
      "description": "${isSpanish ? "Descripción breve" : "What this service provides (1-2 sentences)"}",
      "address": "${isSpanish ? "Dirección" : "Address or null"}",
      "hours": "Hours or null",
      "phone": "Phone or null",
      "url": "https://... or null",
      "free": true or false
    }
  ]
}

Include: local animal shelter (adoption/surrender), animal control (bite reports), low-cost spay/neuter clinic, pet licensing requirements, lost & found pet resources, wildlife conflict reporting. Use real shelter name if known for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { services: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { services: [] };
      } catch { result = { services: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Animal services error:", error);
      res.status(500).json({ error: "Failed to get animal services" });
    }
  });

  // Voting guide — comprehensive voter information for location
  app.post("/api/civic/voting-guide", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `voting_guide:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Provide comprehensive voter information for ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "registrationUrl": "https://... state voter registration URL",
  "registrationDeadlineNote": "${isSpanish ? "Nota sobre fecha límite de registro" : "How far before election registration must be complete (e.g. 15 days before election)"}",
  "checkRegistrationUrl": "https://... URL to check registration status",
  "votingMethods": [
    { "method": "In-person on Election Day", "available": true, "howTo": "Brief how-to" },
    { "method": "Early in-person voting", "available": true or false, "howTo": "How many days before etc." },
    { "method": "Absentee / Mail-in ballot", "available": true or false, "howTo": "How to request one" },
    { "method": "Drop box return", "available": true or false, "howTo": "Where to find drop boxes" }
  ],
  "idRequirements": "${isSpanish ? "Requisitos de identificación" : "What ID is required to vote in this state"}",
  "pollingPlaceFinder": "https://www.vote.gov or state-specific polling place finder URL",
  "earlyVotingNote": "${isSpanish ? "Información sobre votación anticipada" : "Early voting period and locations (1-2 sentences)"}",
  "absenteeNote": "${isSpanish ? "Información sobre voto en ausencia" : "Absentee/mail-in voting rules for this state (1-2 sentences)"}",
  "sampleBallotUrl": "https://... or null",
  "language211": true or false,
  "accessibilityNote": "${isSpanish ? "Información de accesibilidad" : "ADA accommodations available at polling places (1 sentence)"}"
}

Use actual state election law for the state ${location} is in. Use real URLs from state.gov or sos.state URLs.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = {
        registrationUrl: "https://www.vote.gov",
        registrationDeadlineNote: "Check your state's requirements",
        checkRegistrationUrl: "https://www.vote.gov/register/",
        votingMethods: [],
        idRequirements: "Varies by state",
        pollingPlaceFinder: "https://www.vote.gov",
        earlyVotingNote: "Early voting availability varies by state.",
        absenteeNote: "Contact your county clerk for absentee ballot requests.",
        language211: true,
        accessibilityNote: "All polling places must be accessible under the ADA."
      };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Voting guide error:", error);
      res.status(500).json({ error: "Failed to get voting guide" });
    }
  });

  // Infrastructure projects — AI-sourced local capital improvement projects
  app.post("/api/civic/infrastructure", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `infrastructure:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5-6 major infrastructure projects underway or planned for ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "projects": [
    {
      "name": "${isSpanish ? "Nombre del proyecto" : "Project name"}",
      "type": "road" | "bridge" | "transit" | "utility" | "park" | "building" | "water",
      "status": "planning" | "funded" | "construction" | "completed",
      "location": "${isSpanish ? "Ubicación del proyecto" : "Street address or neighborhood"}",
      "budget": "${isSpanish ? "Presupuesto" : "Project budget (e.g. $45 million)"}",
      "timeline": "${isSpanish ? "Cronograma" : "Completion date or timeline (e.g. Q4 2025)"}",
      "description": "${isSpanish ? "Descripción breve" : "What this project does (1-2 sentences)"}",
      "fundingSource": "${isSpanish ? "Fuente de financiamiento" : "Funding source (e.g. Federal Infrastructure Act, City Bond, State DOT)"}",
      "url": "https://... project page or null"
    }
  ]
}

Include mix of: road/highway improvements, transit expansions, water/sewer upgrades, park renovations, public building projects. Use known or likely projects for ${location} based on its size, infrastructure age, and recent news.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { projects: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { projects: [] };
      } catch { result = { projects: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Infrastructure error:", error);
      res.status(500).json({ error: "Failed to get infrastructure projects" });
    }
  });

  // Contractor lookup — AI-sourced contractor verification guide
  app.post("/api/civic/contractor-lookup", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `contractor:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Provide a guide to verifying contractors in ${location}, United States (state licensing board info and best practices).

Return ONLY valid JSON (no markdown):
{
  "licenseBoard": "${isSpanish ? "Nombre del organismo de licencias del estado" : "State contractor licensing board name and state"}",
  "lookupUrl": "https://... state license lookup URL or null",
  "verificationSteps": [
    "${isSpanish ? "Paso 1 de verificación" : "Step 1: What to check first"}", 
    "5-6 steps total"
  ],
  "redFlags": ["Red flag 1", "Red flag 2", "...5-6 red flags to watch for"],
  "contractTips": ["Contract tip 1", "...4-5 tips for the contract/agreement"],
  "commonScams": ["Common scam type in ${location} or generally"],
  "bondInsuranceNote": "${isSpanish ? "Nota sobre fianza y seguro" : "What bonding and insurance to require from contractors (1-2 sentences)"}"
}

Use actual state licensing board for the state ${location} is in. Include specific lookup URL for the state's contractor verification database.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { licenseBoard: "State Contractor Licensing Board", verificationSteps: [], redFlags: [], contractTips: [], commonScams: [], bondInsuranceNote: "Require proof of general liability insurance and worker's compensation." };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Contractor lookup error:", error);
      res.status(500).json({ error: "Failed to get contractor info" });
    }
  });

  // Neighborhood watch — AI-sourced community safety programs
  app.post("/api/civic/neighborhood-watch", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `neighborhood_watch:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List community safety programs and neighborhood watch resources for ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "programs": [
    {
      "name": "${isSpanish ? "Nombre del programa" : "Program name"}",
      "type": "neighborhood-watch" | "community-patrol" | "tip-line" | "app" | "program",
      "description": "${isSpanish ? "Descripción breve" : "What this program does (1-2 sentences)"}",
      "howToJoin": "${isSpanish ? "Cómo participar" : "How residents can join or participate (1 sentence)"}",
      "contact": "Phone, email, or contact info or null",
      "url": "https://... or null"
    }
  ]
}

Include: local police neighborhood watch program, anonymous tip line, mobile safety apps (Neighbors by Ring, Nextdoor), citizen patrol programs, community policing units. Be specific to ${location} where possible.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 500 },
      });

      let result: any = { programs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { programs: [] };
      } catch { result = { programs: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Neighborhood watch error:", error);
      res.status(500).json({ error: "Failed to get neighborhood watch info" });
    }
  });

  // City budget — AI-sourced city budget breakdown
  app.post("/api/civic/budget", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `city_budget:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Provide a breakdown of the city/county budget for ${location}, United States for the most recent fiscal year.

Return ONLY valid JSON (no markdown):
{
  "totalBudget": "${isSpanish ? "Presupuesto total" : "Total budget (e.g. $2.1 billion)"}",
  "fiscalYear": "2024 or 2024-25",
  "lines": [
    {
      "department": "${isSpanish ? "Departamento" : "Department or category name"}",
      "amount": "${isSpanish ? "Monto" : "Dollar amount (e.g. $450 million)"}",
      "percentOfTotal": 22,
      "trend": "up" | "down" | "stable",
      "changeFromPrior": "${isSpanish ? "Cambio respecto al año anterior" : "% change from prior year (e.g. +3.2% or -1.5%)"}",
      "note": "${isSpanish ? "Nota breve" : "One brief note about this spending area or null"}"
    }
  ]
}

Include 7-8 major budget categories: Public Safety (Police/Fire), Education/Schools, Public Works/Infrastructure, Parks & Recreation, Health & Human Services, Debt Service, Administration, Capital Projects. Use realistic figures for ${location}'s population and economy.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { totalBudget: "Unknown", fiscalYear: "2024", lines: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Budget error:", error);
      res.status(500).json({ error: "Failed to get budget data" });
    }
  });

  // Building permits — AI-sourced local permit guide
  app.post("/api/civic/permits", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `permits:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Describe common building and business permit types for ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "permits": [
    {
      "name": "${isSpanish ? "Nombre del permiso" : "Permit type name"}",
      "type": "building" | "electrical" | "plumbing" | "demolition" | "sign" | "business" | "event",
      "description": "${isSpanish ? "Descripción breve" : "What this permit covers (1-2 sentences)"}",
      "whenNeeded": "${isSpanish ? "Cuándo se necesita" : "When this permit is required (1 sentence)"}",
      "avgCost": "${isSpanish ? "Costo promedio" : "Typical fee range"}",
      "avgTimeline": "${isSpanish ? "Tiempo promedio de aprobación" : "Typical approval time (e.g. 2-4 weeks)"}",
      "requiredDocs": ["Document 1", "Document 2", "Document 3"],
      "applyUrl": "https://... or null",
      "phone": "Building department phone or null"
    }
  ]
}

Include: Residential Building Permit, Electrical Permit, Plumbing Permit, Demolition Permit, Business License, Sign Permit, Special Event Permit. Use real ${location} building department info where known.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { permits: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { permits: [] };
      } catch { result = { permits: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Permits error:", error);
      res.status(500).json({ error: "Failed to get permit info" });
    }
  });

  // Library services — AI-sourced local public library info
  app.post("/api/civic/library", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `library:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Describe public library services in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "branches": [
    {
      "name": "${isSpanish ? "Nombre de la sucursal" : "Library branch name (e.g. Main Branch, Eastside Branch)"}",
      "address": "${isSpanish ? "Dirección" : "Street address"}",
      "hours": "${isSpanish ? "Horario de atención" : "Hours of operation (e.g. Mon-Fri 9am-8pm, Sat 10am-5pm)"}",
      "services": ["Service 1", "Service 2", "Service 3", "Service 4"],
      "digitalResources": ["Libby/OverDrive", "Kanopy", "LinkedIn Learning", "...2-4 digital resources"],
      "upcomingProgram": "${isSpanish ? "Próximo programa o evento" : "A notable upcoming program or event or null"}",
      "cardUrl": "https://... URL to get a library card or null",
      "url": "https://... library website or null"
    }
  ]
}

Include main branch and 1-2 branches. Services include: free WiFi, computer access, 3D printing, job search, notary, passport applications, story time, ESL classes, homework help. Use actual library system for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { branches: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { branches: [] };
      } catch { result = { branches: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Library error:", error);
      res.status(500).json({ error: "Failed to get library info" });
    }
  });

  // Tax help — AI-sourced local tax assistance programs and exemptions
  app.post("/api/civic/tax-help", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `tax_help:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 tax assistance programs, exemptions, and credits for residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "resources": [
    {
      "name": "${isSpanish ? "Nombre del recurso o programa" : "Resource or program name"}",
      "type": "filing-help" | "exemption" | "payment-plan" | "credit" | "deadline" | "property-tax",
      "description": "${isSpanish ? "Descripción breve" : "What this provides (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who qualifies (income, age, disability, etc.)"}",
      "benefit": "${isSpanish ? "Beneficio estimado" : "Dollar savings or benefit description or null"}",
      "deadline": "${isSpanish ? "Fecha límite" : "Key date or deadline or null"}",
      "phone": "Phone number or null",
      "url": "https://... or null"
    }
  ]
}

Include: VITA free tax prep, Earned Income Tax Credit, local property tax exemption (senior/veteran/homestead), state income tax refund, IRS payment plan, local tax assessor. Be specific to ${location} and its state.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { resources: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { resources: [] };
      } catch { result = { resources: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Tax help error:", error);
      res.status(500).json({ error: "Failed to get tax resources" });
    }
  });

  // Accessibility — AI-sourced disability and accessibility services
  app.post("/api/civic/accessibility", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `accessibility:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 disability and accessibility resources for residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "resources": [
    {
      "name": "${isSpanish ? "Nombre del recurso" : "Resource name"}",
      "type": "mobility" | "vision" | "hearing" | "developmental" | "mental-health" | "transit" | "financial",
      "description": "${isSpanish ? "Descripción breve" : "What this resource provides (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who qualifies (disability type, income, age)"}",
      "phone": "Phone or null",
      "url": "https://... or null"
    }
  ]
}

Include: ADA paratransit, Independent Living Center, disability employment services, SSI/SSDI benefits help, vision/hearing centers, mental health services, local assistive technology program. Be specific to ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { resources: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { resources: [] };
      } catch { result = { resources: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Accessibility error:", error);
      res.status(500).json({ error: "Failed to get accessibility resources" });
    }
  });

  // Parks & recreation — AI-sourced local parks and recreation facilities
  app.post("/api/civic/parks", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `parks:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 notable parks, trails, and recreation facilities in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "parks": [
    {
      "name": "${isSpanish ? "Nombre del parque" : "Park or facility name"}",
      "type": "city-park" | "regional-park" | "trail" | "recreation-center" | "pool" | "sports-complex" | "community-garden",
      "amenities": ["Playground", "Dog park", "Sports fields", "...list 3-6 amenities"],
      "address": "${isSpanish ? "Dirección" : "Street address"}",
      "hours": "${isSpanish ? "Horario" : "Hours of operation or 'Dawn to dusk'"}",
      "admission": "${isSpanish ? "Admisión" : "'Free' or cost info"}",
      "upcomingEvent": "${isSpanish ? "Próximo evento" : "Any notable upcoming event or null"}",
      "url": "https://... or null"
    }
  ]
}

Include a mix of parks for all ages: neighborhood parks, trails, recreation centers, pools. Use real parks known to exist in ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { parks: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { parks: [] };
      } catch { result = { parks: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Parks error:", error);
      res.status(500).json({ error: "Failed to get parks info" });
    }
  });

  // Food assistance — AI-sourced local food assistance programs
  app.post("/api/civic/food-assistance", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `food_assistance:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 food assistance programs and resources in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "resources": [
    {
      "name": "${isSpanish ? "Nombre del recurso" : "Program or organization name"}",
      "type": "snap" | "food-bank" | "school-meals" | "senior-meals" | "wic" | "community-fridge",
      "description": "${isSpanish ? "Descripción breve" : "Brief description (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who qualifies (income, household size, etc.)"}",
      "free": true or false,
      "address": "${isSpanish ? "Dirección" : "Address or 'Multiple locations' or null"}",
      "hours": "Hours of operation or null",
      "phone": "Phone or null",
      "url": "https://... or null"
    }
  ]
}

Include: local SNAP office, Feeding America food bank, WIC office, school free meal program, senior nutrition program, any local food pantries. Be specific to ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { resources: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { resources: [] };
      } catch { result = { resources: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Food assistance error:", error);
      res.status(500).json({ error: "Failed to get food assistance info" });
    }
  });

  // Energy assistance — AI-sourced local energy bill assistance programs
  app.post("/api/civic/energy-assistance", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `energy_assistance:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 energy assistance or utility discount programs available to residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "programs": [
    {
      "name": "${isSpanish ? "Nombre del programa" : "Program name"}",
      "type": "liheap" | "weatherization" | "utility-discount" | "solar" | "efficiency" | "emergency",
      "description": "${isSpanish ? "Descripción breve" : "What the program provides (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who qualifies (income, household size, etc.)"}",
      "benefit": "${isSpanish ? "Beneficio" : "Dollar amount, % discount, or services provided"}",
      "phone": "Phone or null",
      "url": "https://... or null"
    }
  ]
}

Include: LIHEAP (federal), state weatherization program, local utility shutoff prevention, solar incentives (IRA federal credits), Home Energy Score program. Be specific to ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 500 },
      });

      let result: any = { programs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { programs: [] };
      } catch { result = { programs: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Energy assistance error:", error);
      res.status(500).json({ error: "Failed to get energy programs" });
    }
  });

  // Childcare resources — AI-sourced local childcare and early education programs
  app.post("/api/civic/childcare", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `childcare:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 childcare and early education programs available to families in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "programs": [
    {
      "name": "${isSpanish ? "Nombre del programa" : "Program name"}",
      "type": "subsidy" | "preschool" | "headstart" | "afterschool" | "summer" | "disability",
      "ageRange": "${isSpanish ? "Rango de edad" : "Age range served (e.g. 0-5 years)"}",
      "cost": "${isSpanish ? "Costo" : "Cost or 'Free', 'Income-based', 'Sliding scale'"}",
      "description": "${isSpanish ? "Descripción breve" : "What the program provides (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who qualifies (income, age, location)"}",
      "phone": "Phone or null",
      "url": "https://... or null"
    }
  ]
}

Include: Child Care Assistance Program (CCAP), Head Start, Pre-K programs, school-age childcare subsidies, summer programs, Early Intervention for disabilities. Be specific to ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { programs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { programs: [] };
      } catch { result = { programs: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Childcare error:", error);
      res.status(500).json({ error: "Failed to get childcare resources" });
    }
  });

  // Veteran benefits — AI-sourced local veteran services
  app.post("/api/civic/veteran-benefits", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `vet_benefits:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 veteran benefits and services available to veterans in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "benefits": [
    {
      "name": "${isSpanish ? "Nombre del beneficio" : "Benefit or service name"}",
      "type": "health" | "education" | "housing" | "employment" | "disability" | "burial" | "financial",
      "description": "${isSpanish ? "Descripción breve" : "What this provides (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Service branch, discharge status, or other requirements"}",
      "localResource": "${isSpanish ? "Recurso local en ${location}" : "Local resource in ${location} (e.g. VA Medical Center name) or null"}",
      "phone": "Phone or null",
      "url": "https://... or null"
    }
  ]
}

Include: VA healthcare, GI Bill education, VA home loans, disability compensation, vocational rehab, PTSD resources, local VSOs (VFW, American Legion). Include the local VA medical center for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { benefits: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { benefits: [] };
      } catch { result = { benefits: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Veteran benefits error:", error);
      res.status(500).json({ error: "Failed to get veteran benefits" });
    }
  });

  // Disaster preparedness — AI-sourced local emergency prep guide
  app.post("/api/civic/disaster-prep", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `disaster_prep:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Create a disaster preparedness guide for ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "localRisks": [
    { "risk": "Natural hazard type (e.g. Earthquake, Hurricane, Wildfire)", "level": "high" | "moderate" | "low", "note": "Brief context for this location" }
  ],
  "kitItems": ["72-hour kit item 1", "item 2", ...8-10 items total],
  "emergencyContacts": [
    { "name": "Contact name (e.g. Local Emergency Mgmt, Red Cross)", "number": "Phone number" }
  ],
  "evacuationInfo": "Local evacuation guidance (1-2 sentences)",
  "shelterInfo": "How to find emergency shelters in ${location} (1 sentence)",
  "alertSystem": "Local emergency alert system name (e.g. Wireless Emergency Alerts, CodeRED)",
  "alertUrl": "https://... signup URL or null",
  "femaUrl": "https://www.fema.gov/disaster/${location.toLowerCase().replace(/\s/g, "-")}-resources or https://www.ready.gov",
  "shelterInfo": "How to find Red Cross shelters: redcross.org/shelter"
}

Tailor local risks to the geography and climate of ${location}. Include 3-5 local risks.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = {
        localRisks: [], kitItems: [], emergencyContacts: [],
        evacuationInfo: "Follow local authorities' instructions.", shelterInfo: "Find shelters at redcross.org",
        alertSystem: "Wireless Emergency Alerts (WEA)", alertUrl: null,
        femaUrl: "https://www.ready.gov"
      };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Disaster prep error:", error);
      res.status(500).json({ error: "Failed to get disaster prep info" });
    }
  });

  // Legal aid — AI-sourced free legal assistance organizations
  app.post("/api/civic/legal-aid", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `legal_aid:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 free or low-cost legal aid organizations serving ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "organizations": [
    {
      "name": "${isSpanish ? "Nombre de la organización" : "Organization name"}",
      "areas": ["Housing", "Family", "Immigration", "Employment", "Consumer Debt", "Benefits", "Criminal"],
      "free": true or false,
      "incomeLimit": "${isSpanish ? "Límite de ingresos" : "Income eligibility limit (e.g. 200% federal poverty level) or null"}",
      "description": "${isSpanish ? "Descripción breve" : "What they help with (1-2 sentences)"}",
      "phone": "Phone number or null",
      "url": "https://... or null"
    }
  ]
}

Include: local legal aid society, law school clinic, bar association referral service, PAIR project (immigration), tenant legal aid. Be specific to ${location} or the surrounding region.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { organizations: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { organizations: [] };
      } catch { result = { organizations: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Legal aid error:", error);
      res.status(500).json({ error: "Failed to get legal aid resources" });
    }
  });

  // Election calendar — AI-estimated upcoming elections for location
  app.post("/api/civic/elections", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `elections:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    const now = new Date();
    const year = now.getFullYear();
    try {
      const prompt = `List upcoming elections in ${location}, United States in ${year} and ${year + 1}.

Return ONLY valid JSON (no markdown):
{
  "elections": [
    {
      "name": "${isSpanish ? "Nombre de la elección" : "Election name (e.g. 2024 General Election, March Primary)"}",
      "type": "primary" | "general" | "special" | "runoff" | "local",
      "date": "${isSpanish ? "Fecha de la elección" : "Election date (Month Day, Year)"}",
      "registrationDeadline": "${isSpanish ? "Fecha límite de registro" : "Voter registration deadline"}",
      "earlyVotingStart": "${isSpanish ? "Inicio del voto anticipado" : "Early voting start date or null"}",
      "offices": ["List of offices on the ballot"],
      "location": "${isSpanish ? "Ubicación o área" : "Geographic area (e.g. citywide, statewide, countywide)"}",
      "infoUrl": "https://... or null"
    }
  ]
}

Include federal (House, Senate), state (governor, legislature), and local elections (mayor, city council, school board). Cover primaries and generals for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { elections: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { elections: [] };
      } catch { result = { elections: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Elections error:", error);
      res.status(500).json({ error: "Failed to get election calendar" });
    }
  });

  // Local business resources — AI-sourced small business government resources
  app.post("/api/civic/local-business", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `local_biz:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 government programs, resources, or requirements for small businesses in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "programs": [
    {
      "program": "${isSpanish ? "Nombre del programa" : "Program or resource name"}",
      "type": "license" | "permit" | "incentive" | "training" | "loan" | "zoning",
      "description": "${isSpanish ? "Descripción breve" : "Brief description (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Elegibilidad" : "Who this is for (1 sentence)"}",
      "benefit": "${isSpanish ? "Beneficio" : "What the business gains (1 sentence)"}",
      "agency": "${isSpanish ? "Agencia responsable" : "Issuing agency or department"}",
      "url": "https://... or null"
    }
  ]
}

Include: business license requirements, SBA loans, city grants, SCORE mentoring, enterprise zones, minority/women-owned business programs. Be specific to ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { programs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { programs: [] };
      } catch { result = { programs: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Local business error:", error);
      res.status(500).json({ error: "Failed to get business resources" });
    }
  });

  // Senior services — AI-sourced local senior citizen services
  app.post("/api/civic/senior-services", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `senior_services:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 government or nonprofit services for senior citizens (65+) in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "services": [
    {
      "name": "${isSpanish ? "Nombre del servicio" : "Service name"}",
      "type": "health" | "transportation" | "meals" | "housing" | "legal" | "social" | "benefits",
      "description": "${isSpanish ? "Descripción breve" : "What the service provides (1-2 sentences)"}",
      "eligibility": "${isSpanish ? "Requisitos de elegibilidad" : "Who qualifies (age, income, location)"}",
      "free": true or false,
      "phone": "Phone number or null",
      "address": "Address or 'Multiple locations' or null",
      "url": "https://... or null"
    }
  ]
}

Include: Area Agency on Aging, Meals on Wheels, senior transportation, Medicare assistance, senior centers, SNAP for seniors, legal aid. Be specific to ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { services: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { services: [] };
      } catch { result = { services: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Senior services error:", error);
      res.status(500).json({ error: "Failed to get senior services" });
    }
  });

  // Immigrant resources — AI-sourced local immigrant and newcomer resources
  app.post("/api/civic/immigrant-resources", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `immigrant_resources:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 resources for immigrants and newcomers in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "resources": [
    {
      "name": "${isSpanish ? "Nombre del recurso" : "Resource name"}",
      "type": "legal-aid" | "language" | "health" | "employment" | "housing" | "education" | "know-your-rights",
      "description": "${isSpanish ? "Descripción breve" : "What this resource provides (1-2 sentences)"}",
      "languages": ["Spanish", "English", "...other languages served"],
      "free": true or false,
      "phone": "Phone number or null",
      "url": "https://... or null"
    }
  ]
}

Include: legal aid societies, ESL classes, immigration legal services, DACA resources, Know Your Rights workshops, refugee resettlement agencies, naturalization assistance. Be specific to ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { resources: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { resources: [] };
      } catch { result = { resources: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Immigrant resources error:", error);
      res.status(500).json({ error: "Failed to get immigrant resources" });
    }
  });

  // Rent control & tenant rights — AI-sourced local housing laws
  app.post("/api/civic/rent-control", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `rent_control:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Describe rent control laws and tenant rights in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "hasRentControl": true or false,
  "coverageType": "${isSpanish ? "Tipo de cobertura" : "Coverage scope (e.g. 'Pre-1978 apartments only', 'All rentals', 'No local rent control, state law applies')"}",
  "maxAnnualIncrease": "${isSpanish ? "Aumento máximo permitido" : "Max % allowed per year or null"}",
  "exemptions": ["Common exemptions from rent control"],
  "tenantRights": ["Key tenant rights in ${location} (5-6 items)"],
  "landlordObligations": ["Key landlord obligations"],
  "reportingAgency": "${isSpanish ? "Agencia de denuncias" : "Agency to report violations or null"}",
  "reportingPhone": "Phone or null",
  "reportingUrl": "https://... or null",
  "pendingLegislation": "${isSpanish ? "Legislación pendiente o null" : "Any pending rent control legislation or null"}",
  "summary": "${isSpanish ? "Resumen de las leyes de vivienda" : "2-3 sentence summary of housing law situation in this city"}"
}

Use accurate local knowledge. Include state preemption if applicable (e.g. some states ban local rent control).`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { hasRentControl: false, coverageType: "Unknown", exemptions: [], tenantRights: [], landlordObligations: [], summary: "Unable to retrieve rent control data." };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Rent control error:", error);
      res.status(500).json({ error: "Failed to get rent control data" });
    }
  });

  // Crime statistics — AI-sourced local public safety data
  app.post("/api/civic/crime-stats", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `crime_stats:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Provide public safety statistics for ${location}, United States from recent FBI UCR or local police data.

Return ONLY valid JSON (no markdown):
{
  "safetyRating": "very safe" | "safe" | "average" | "below average" | "high crime",
  "year": "Most recent data year",
  "source": "Data source (e.g. FBI UCR 2023, Local PD Annual Report)",
  "stats": [
    {
      "category": "${isSpanish ? "Categoría de crimen" : "Crime category (e.g. Violent Crime, Property Crime, Burglary)"}",
      "rate": "${isSpanish ? "Tasa por 100,000 habitantes" : "Rate per 100,000 residents"}",
      "trend": "up" | "down" | "stable",
      "comparison": "${isSpanish ? "Comparación con promedio nacional" : "vs. national average (e.g. 15% below national average)"}",
      "note": "${isSpanish ? "Nota adicional" : "Brief additional context or null"}"
    }
  ]
}

Include 5 categories: Violent Crime overall, Homicide, Property Crime, Burglary/Theft, Motor Vehicle Theft. Use known data or reasonable estimates.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { safetyRating: "average", year: "2023", source: "AI estimate", stats: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Crime stats error:", error);
      res.status(500).json({ error: "Failed to get crime statistics" });
    }
  });

  // Water quality report — AI-sourced local tap water quality data
  app.post("/api/civic/water-quality", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `water_quality:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Summarize the tap water quality for ${location}, United States based on EPA data and utility reports.

Return ONLY valid JSON (no markdown):
{
  "overallRating": "excellent" | "good" | "acceptable" | "poor" | "unknown",
  "provider": "${isSpanish ? "Nombre del proveedor de agua" : "Water utility provider name"}",
  "source": "${isSpanish ? "Fuente de agua (río, acuífero, etc.)" : "Water source (river, reservoir, groundwater, etc.)"}",
  "lastTested": "${isSpanish ? "Fecha del último análisis" : "Year of most recent Consumer Confidence Report"}",
  "contaminants": [
    {
      "name": "Contaminant name",
      "level": "Detected level vs. EPA limit",
      "safe": true or false,
      "notes": "Brief note"
    }
  ],
  "violations": [
    {
      "violation": "Violation description",
      "date": "Year",
      "resolved": true or false
    }
  ],
  "reportUrl": "https://... or null",
  "tips": ["Tip 1 for residents", "Tip 2"]
}

Include 4-5 commonly tested contaminants (lead, nitrates, chlorine, PFAS, bacteria). Use accurate data from EPA's ECHO database or public utility records for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { overallRating: "unknown", provider: "Unknown", source: "Unknown", lastTested: "Unknown", contaminants: [], violations: [], tips: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch { /* use defaults */ }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Water quality error:", error);
      res.status(500).json({ error: "Failed to get water quality data" });
    }
  });

  // Ballot measures tracker — AI-sourced local ballot propositions
  app.post("/api/civic/propositions", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `propositions:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 4-5 recent or upcoming ballot measures, propositions, or referendums for ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "propositions": [
    {
      "number": "Proposition number or letter",
      "title": "${isSpanish ? "Título de la medida" : "Ballot measure title"}",
      "type": "ballot-measure" | "bond" | "constitutional-amendment" | "ordinance" | "referendum",
      "status": "upcoming" | "passed" | "failed" | "active",
      "election": "${isSpanish ? "Elección en que aparece" : "Election (e.g. November 2024 General)"}",
      "summary": "${isSpanish ? "Resumen de la medida" : "What the measure does (2-3 sentences)"}",
      "fiscalImpact": "${isSpanish ? "Impacto fiscal estimado" : "Estimated fiscal impact (1 sentence)"}",
      "proArgument": "${isSpanish ? "Argumento a favor" : "Main argument in favor (1 sentence)"}",
      "conArgument": "${isSpanish ? "Argumento en contra" : "Main argument against (1 sentence)"}",
      "result": "${isSpanish ? "Resultado (si aplicable)" : "Result if passed/failed (e.g. '58% Yes') or null"}"
    }
  ]
}

Include mix of recent measures (2022-2024) and any upcoming ones. Cover topics: housing, taxes, education, infrastructure, public safety.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { propositions: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { propositions: [] };
      } catch { result = { propositions: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Propositions error:", error);
      res.status(500).json({ error: "Failed to get ballot measures" });
    }
  });

  // Government jobs — AI-suggested local government job openings
  app.post("/api/civic/government-jobs", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `gov_jobs:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 government or public sector job openings near ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "jobs": [
    {
      "title": "${isSpanish ? "Título del puesto" : "Job title"}",
      "agency": "${isSpanish ? "Agencia o departamento" : "Hiring agency or department"}",
      "type": "federal" | "state" | "local" | "nonprofit",
      "salary": "${isSpanish ? "Rango salarial" : "Salary range or 'Competitive'"}",
      "deadline": "${isSpanish ? "Fecha límite de solicitud" : "Application deadline or 'Open until filled'"}",
      "description": "${isSpanish ? "Descripción breve del puesto" : "Brief job description (1-2 sentences)"}",
      "applyUrl": "https://... or null"
    }
  ]
}

Include federal, state, county, city jobs. Cover range of: law enforcement, public health, administration, engineering, social services, education. Use usajobs.gov URLs where applicable.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { jobs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { jobs: [] };
      } catch { result = { jobs: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Government jobs error:", error);
      res.status(500).json({ error: "Failed to get government jobs" });
    }
  });

  // Public opinion polls — AI-summarized recent polls on civic issues
  app.post("/api/civic/polls", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `polls:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Summarize 3 recent public opinion polls relevant to ${location}, United States or nationally. Include polls from 2024-2025 on civic issues.

Return ONLY valid JSON (no markdown):
{
  "polls": [
    {
      "topic": "${isSpanish ? "Tema" : "Poll topic"}",
      "question": "${isSpanish ? "Pregunta de la encuesta" : "Poll question text"}",
      "results": [
        { "label": "Option A", "percent": 52 },
        { "label": "Option B", "percent": 35 },
        { "label": "Undecided", "percent": 13 }
      ],
      "source": "${isSpanish ? "Fuente" : "Polling organization (e.g. Gallup, Pew, AP-NORC)"}",
      "date": "${isSpanish ? "Fecha" : "Month Year"}",
      "sampleSize": "1,234",
      "trend": "up" | "down" | "stable",
      "interpretation": "${isSpanish ? "Interpretación breve" : "1-sentence interpretation of what this means"}"
    }
  ]
}

Cover topics: presidential approval, local government trust, key policy issues (healthcare, climate, economy). Use accurate recent poll data.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { polls: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { polls: [] };
      } catch { result = { polls: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Polls error:", error);
      res.status(500).json({ error: "Failed to get polling data" });
    }
  });

  // Transportation updates — AI-sourced local transit and road updates
  app.post("/api/civic/transportation", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `transportation:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 transportation updates, transit changes, or road projects in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "updates": [
    {
      "route": "${isSpanish ? "Nombre de ruta o proyecto" : "Route name, road, or project (e.g. Route 12 Bus, Highway 101 Widening)"}",
      "type": "bus" | "rail" | "subway" | "bike-share" | "ferry" | "road",
      "status": "operating" | "disrupted" | "planned-change" | "new",
      "update": "${isSpanish ? "Descripción de la actualización" : "Brief description of the update or status (1-2 sentences)"}",
      "effectiveDate": "${isSpanish ? "Fecha efectiva" : "Effective date or timeframe or null"}",
      "infoUrl": "https://... or null"
    }
  ]
}

Include mix of: normal operating routes, any known disruptions, planned expansions, new bike-share programs, road construction. Be specific to ${location}'s transit system.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { updates: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { updates: [] };
      } catch { result = { updates: [] }; }

      cache.set(cacheKey, result, 43200); // 12h cache
      res.json(result);
    } catch (error) {
      console.error("Transportation error:", error);
      res.status(500).json({ error: "Failed to get transportation updates" });
    }
  });

  // Health services — AI-sourced local public health resources
  app.post("/api/civic/health-services", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `health_services:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 public health services available to residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "services": [
    {
      "name": "${isSpanish ? "Nombre del servicio" : "Service name"}",
      "type": "clinic" | "hospital" | "mental-health" | "insurance" | "vaccination" | "food-assistance",
      "free": true or false,
      "description": "${isSpanish ? "Descripción breve" : "What the service provides (1-2 sentences)"}",
      "address": "${isSpanish ? "Dirección" : "Street address or 'Multiple locations' or null"}",
      "phone": "Phone number or null",
      "website": "https://... or null"
    }
  ]
}

Include: federally qualified health centers, county health department, mental health hotlines, vaccination clinics, Medicaid/CHIP enrollment, food banks. Be specific to ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { services: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { services: [] };
      } catch { result = { services: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Health services error:", error);
      res.status(500).json({ error: "Failed to get health services" });
    }
  });

  // Public meetings — AI-estimated upcoming public meetings for location
  app.post("/api/civic/public-meetings", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `public_meetings:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    const now = new Date();
    const monthYear = now.toLocaleString("en-US", { month: "long", year: "numeric" });
    try {
      const prompt = `List 6 upcoming public government meetings in ${location}, United States for ${monthYear} and the following months.

Return ONLY valid JSON (no markdown):
{
  "meetings": [
    {
      "title": "${isSpanish ? "Título de la reunión" : "Meeting title"}",
      "body": "${isSpanish ? "Organismo convocante" : "Governing body (e.g. City Council, School Board)"}",
      "date": "${isSpanish ? "Fecha aproximada" : "Approximate date (Month Day, Year)"}",
      "time": "${isSpanish ? "Hora" : "Start time or TBD"}",
      "location": "${isSpanish ? "Lugar" : "Physical address or 'Virtual' or 'Hybrid'"}",
      "virtual": true or false,
      "agendaUrl": "https://... or null",
      "type": "city-council" | "school-board" | "planning" | "zoning" | "committee" | "town-hall"
    }
  ]
}

Include typical recurring meetings (city council, school board, planning commission, zoning board, town halls). Use realistic recurring schedules for ${location}.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { meetings: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { meetings: [] };
      } catch { result = { meetings: [] }; }

      cache.set(cacheKey, result, 43200); // 12h cache
      res.json(result);
    } catch (error) {
      console.error("Public meetings error:", error);
      res.status(500).json({ error: "Failed to get public meetings" });
    }
  });

  // Grants & funding — AI-suggested local grants and funding opportunities
  app.post("/api/civic/grants", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `grants:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 active grant programs or funding opportunities available to residents, nonprofits, or small businesses in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "grants": [
    {
      "name": "${isSpanish ? "Nombre del programa de subvención" : "Grant or program name"}",
      "amount": "${isSpanish ? "Monto disponible" : "Available funding amount or range"}",
      "type": "individual" | "nonprofit" | "small-business" | "community",
      "deadline": "${isSpanish ? "Fecha límite" : "Application deadline or 'Rolling'"}",
      "eligibility": "${isSpanish ? "Criterios de elegibilidad" : "Who qualifies (1 sentence)"}",
      "description": "${isSpanish ? "Descripción" : "What the grant funds (1-2 sentences)"}",
      "applyUrl": "https://... or null"
    }
  ]
}

Include federal grants (grants.gov), state grants, and any local ${location} grants. Cover housing, small business, education, and community development.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { grants: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { grants: [] };
      } catch { result = { grants: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Grants error:", error);
      res.status(500).json({ error: "Failed to get grants" });
    }
  });

  // Public safety alerts — AI-sourced local safety and emergency alerts
  app.post("/api/civic/safety-alerts", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `safety_alerts:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List any current or recent public safety alerts, advisories, or emergency notices for ${location}, United States. If none are known, return an empty array.

Return ONLY valid JSON (no markdown):
{
  "alerts": [
    {
      "type": "${isSpanish ? "Tipo de alerta" : "Alert type (e.g. Air Quality, Water Advisory, Weather, Public Health)"}",
      "severity": "critical" | "warning" | "advisory",
      "title": "${isSpanish ? "Título de la alerta" : "Alert title"}",
      "description": "${isSpanish ? "Descripción breve" : "Brief description (1-2 sentences)"}",
      "actionRequired": "${isSpanish ? "Acción requerida" : "What residents should do"}",
      "source": "https://... or null"
    }
  ]
}

Only include alerts you have high confidence are real and current. If unsure, return an empty array. Be conservative — do not fabricate alerts.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 500 },
      });

      let result: any = { alerts: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { alerts: [] };
      } catch { result = { alerts: [] }; }

      cache.set(cacheKey, result, 3600); // 1h cache for safety alerts
      res.json(result);
    } catch (error) {
      console.error("Safety alerts error:", error);
      res.status(500).json({ error: "Failed to get safety alerts" });
    }
  });

  // Environmental indicators — AI-sourced local environmental data
  app.post("/api/civic/environment", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `environment:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Describe 5 environmental indicators for ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "items": [
    {
      "topic": "${isSpanish ? "Tema ambiental" : "Environmental topic (e.g. Air Quality, Water Quality, Green Space)"}",
      "metric": "${isSpanish ? "Métrica clave" : "Key metric or rating (e.g. AQI 42 - Good, 89% water quality compliance)"}",
      "trend": "improving" | "worsening" | "stable",
      "description": "${isSpanish ? "Descripción breve" : "1-2 sentence description of current state"}",
      "localAction": "${isSpanish ? "Acción local que el ciudadano puede tomar" : "One thing a local resident can do about this"}",
      "dataUrl": "https://... or null"
    }
  ]
}

Include: air quality, water quality, green space access, waste management, climate risk. Use EPA data or known local conditions where possible.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { items: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { items: [] };
      } catch { result = { items: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Environment error:", error);
      res.status(500).json({ error: "Failed to get environment data" });
    }
  });

  // School board tracker — AI-sourced local school board activity
  app.post("/api/civic/school-board", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `school_board:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Describe 5 current school board issues, policies, or upcoming meetings in ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "items": [
    {
      "topic": "${isSpanish ? "Tema de la junta escolar" : "School board topic"}",
      "type": "policy" | "budget" | "election" | "meeting" | "curriculum",
      "date": "${isSpanish ? "Fecha (mes y año)" : "Approximate date or timeframe"}",
      "status": "${isSpanish ? "Estado actual" : "Current status (1 sentence)"}",
      "impact": "${isSpanish ? "Impacto en la comunidad" : "How this affects students and families (1 sentence)"}",
      "actionUrl": "https://... or null"
    }
  ]
}

Include: superintendent changes, budget votes, curriculum policies, upcoming elections, and public meetings. Be specific to ${location} school district.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { items: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { items: [] };
      } catch { result = { items: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("School board error:", error);
      res.status(500).json({ error: "Failed to get school board info" });
    }
  });

  // Housing policy & programs — AI-sourced local housing assistance
  app.post("/api/civic/housing-policy", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `housing_policy:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 housing programs, policies, or assistance programs available to residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "programs": [
    {
      "program": "${isSpanish ? "Nombre del programa" : "Program or policy name"}",
      "type": "rental-assistance" | "homeownership" | "zoning" | "affordable-housing" | "eviction-protection",
      "eligibility": "${isSpanish ? "Criterios de elegibilidad" : "Who qualifies (1 sentence)"}",
      "status": "active" | "pending" | "expired",
      "description": "${isSpanish ? "Descripción breve" : "What the program provides (1-2 sentences)"}",
      "applyUrl": "https://... or null"
    }
  ]
}

Include federal programs (Section 8, HUD), state programs, and any local ${location} programs. Cover renters, homeowners, and low-income households.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { programs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { programs: [] };
      } catch { result = { programs: [] }; }

      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Housing policy error:", error);
      res.status(500).json({ error: "Failed to get housing policy" });
    }
  });

  // Local political landscape — AI overview of key local political issues
  app.post("/api/civic/local-politics", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `local_politics:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Describe the current local political landscape in ${location}, United States. Focus on active issues, recent elections, and ways to participate.

Return ONLY valid JSON (no markdown):
{
  "items": [
    {
      "topic": "${isSpanish ? "Tema político local" : "Local political topic (e.g. Mayor's re-election bid, School Board budget fight)"}",
      "status": "${isSpanish ? "Estado actual" : "Current status in 1-2 sentences"}",
      "nextAction": "${isSpanish ? "Próxima acción o evento" : "Upcoming vote, meeting, or deadline"}",
      "howToParticipate": "${isSpanish ? "Cómo participar" : "Specific way a citizen can get involved"}",
      "urgency": "high" | "medium" | "low",
      "source": "https://... or null"
    }
  ]
}

Generate 5 items covering: local elections, city council issues, school board, housing/zoning, budget. Be specific to ${location} and nonpartisan.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { items: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { items: [] };
      } catch {
        result = { items: [] };
      }

      cache.set(cacheKey, result, 21600); // 6h cache
      res.json(result);
    } catch (error) {
      console.error("Local politics error:", error);
      res.status(500).json({ error: "Failed to get local politics" });
    }
  });

  // Local budget breakdown — AI-estimated municipal/county budget by category
  app.post("/api/civic/budget-breakdown", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `budget_breakdown:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    const currentYear = new Date().getFullYear();
    try {
      const prompt = `Estimate the municipal or county budget for ${location}, United States for fiscal year ${currentYear} or ${currentYear - 1}.

Return ONLY valid JSON (no markdown):
{
  "totalBudget": "$X.X billion / $XXX million",
  "fiscalYear": "${currentYear}",
  "lines": [
    {
      "category": "${isSpanish ? "Nombre de la categoría" : "Category (e.g. Public Safety, Education, Infrastructure)"}",
      "amount": "$XX million",
      "percentOfTotal": 25,
      "trend": "up" | "down" | "flat",
      "note": "${isSpanish ? "Nota breve" : "1-sentence note about what this funds"}"
    }
  ]
}

Include 8 categories: Public Safety/Police, Education, Infrastructure/Roads, Parks & Recreation, Public Health, Housing, Debt Service, Administration/General Government. Use realistic estimates for the city size.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { lines: [], totalBudget: "Unknown", fiscalYear: String(currentYear) };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : result;
      } catch {
        result = { lines: [], totalBudget: "Unknown", fiscalYear: String(currentYear) };
      }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Budget breakdown error:", error);
      res.status(500).json({ error: "Failed to get budget breakdown" });
    }
  });

  // Civics quiz — AI-generated quiz questions about U.S. government
  app.post("/api/civic/civics-quiz", async (req, res) => {
    try {
      const prompt = `Generate 5 civics quiz questions about the U.S. government, Constitution, and civic participation. Vary difficulty from easy to hard.

Return ONLY valid JSON (no markdown):
{
  "questions": [
    {
      "question": "The quiz question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Brief explanation of why this answer is correct (1-2 sentences)"
    }
  ]
}

Include topics like: branches of government, constitutional amendments, how laws are made, voting rights history, landmark Supreme Court cases, federalism, civil liberties. Make questions interesting and educational.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });

      let result: any = { questions: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { questions: [] };
      } catch {
        result = { questions: [] };
      }

      res.json(result); // no cache — fresh questions each time
    } catch (error) {
      console.error("Civics quiz error:", error);
      res.status(500).json({ error: "Failed to generate quiz" });
    }
  });

  // Legislator search — AI-powered lookup of elected representatives
  app.post("/api/civic/legislator-search", async (req, res) => {
    const { query } = req.body;
    if (!query) return res.status(400).json({ error: "query required" });
    try {
      const prompt = `Look up elected legislators matching this query: "${query}". This may be a name, state, or zip code.

Return ONLY valid JSON (no markdown):
{
  "legislators": [
    {
      "name": "Full name",
      "title": "Official title (e.g. Senator, Representative)",
      "party": "D" | "R" | "I" | "other",
      "chamber": "senate" | "house" | "state-senate" | "state-house",
      "state": "State name",
      "district": "District number or null",
      "phone": "Phone number or null",
      "email": "Email or null",
      "website": "https://... or null",
      "committees": ["Committee 1", "Committee 2"],
      "nextElection": "Year or null"
    }
  ]
}

Return up to 4 most relevant legislators. Use accurate data. If it's a zip code, return the federal House representative and two senators for that area.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { legislators: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { legislators: [] };
      } catch {
        result = { legislators: [] };
      }

      res.json(result); // no cache — could be stale easily
    } catch (error) {
      console.error("Legislator search error:", error);
      res.status(500).json({ error: "Failed to search legislators" });
    }
  });

  // Community organizations — AI-suggested local civic orgs
  app.post("/api/civic/community-orgs", async (req, res) => {
    const { location, interests, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const interestStr = (interests || []).join(", ") || "civic engagement";
    const cacheKey = `community_orgs:${location.toLowerCase().trim()}:${interestStr.slice(0, 40)}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 community organizations in or near ${location}, United States relevant to someone interested in: ${interestStr}.

Return ONLY valid JSON (no markdown):
{
  "orgs": [
    {
      "name": "${isSpanish ? "Nombre de la organización" : "Organization name"}",
      "type": "${isSpanish ? "Tipo (ej. Advocacy, Nonprofit, Civic League)" : "Type (e.g. Advocacy Group, Nonprofit, Civic League, Political Committee)"}",
      "mission": "${isSpanish ? "Misión en 1 oración" : "Mission/purpose in 1 sentence"}",
      "website": "https://... or null",
      "engagementLevel": "easy" | "moderate" | "active"
    }
  ]
}

Include local chapters of national orgs (NAACP, League of Women Voters, ACLU, AARP, etc.) and local-specific orgs. easy = attend meetings, moderate = committee work, active = leadership/advocacy.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { orgs: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { orgs: [] };
      } catch {
        result = { orgs: [] };
      }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Community orgs error:", error);
      res.status(500).json({ error: "Failed to get community organizations" });
    }
  });

  // Issue map — AI-mapped civic issues by level for user's interests
  app.post("/api/civic/issue-map", async (req, res) => {
    const { location, interests, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const interestStr = (interests || []).join(", ") || "general civic issues";
    const cacheKey = `issue_map:${location.toLowerCase().trim()}:${interestStr.slice(0, 40)}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Map the top 5 civic issues for a resident of ${location} who cares about: ${interestStr}. Include federal, state, and local levels.

Return ONLY valid JSON (no markdown):
{
  "issues": [
    {
      "issue": "${isSpanish ? "Nombre del tema cívico" : "Civic issue name"}",
      "level": "federal" | "state" | "local",
      "currentStatus": "${isSpanish ? "Estado actual (1 oración)" : "Current status in 1 sentence"}",
      "keyPlayers": "${isSpanish ? "Actores clave" : "Key government players involved (e.g. City Council, State Legislature, Congress)"}",
      "yourRole": "${isSpanish ? "Cómo puede participar el ciudadano" : "Specific action a citizen can take right now"}",
      "urgency": "high" | "medium" | "low"
    }
  ]
}

Be specific to ${location} where possible. Mix federal, state, and local issues. Be nonpartisan and factual.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { issues: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { issues: [] };
      } catch {
        result = { issues: [] };
      }

      cache.set(cacheKey, result, 21600); // 6h cache
      res.json(result);
    } catch (error) {
      console.error("Issue map error:", error);
      res.status(500).json({ error: "Failed to get issue map" });
    }
  });

  // Taxpayer receipt — how federal tax dollars are spent
  app.post("/api/civic/taxpayer-receipt", async (req, res) => {
    const { income, federalTax } = req.body;
    if (!income || !federalTax) return res.status(400).json({ error: "income and federalTax required" });
    const taxAmount = parseFloat(federalTax);
    if (isNaN(taxAmount) || taxAmount <= 0) return res.status(400).json({ error: "invalid tax amount" });
    try {
      // Federal budget allocation percentages (FY2025 approximate)
      const allocations = [
        { category: "Social Security", percentage: 22, description: "Retirement and disability benefits for 70+ million Americans" },
        { category: "Medicare & Medicaid", percentage: 24, description: "Health coverage for seniors, low-income families, and disabled" },
        { category: "Military & Defense", percentage: 13, description: "Department of Defense, veterans benefits, and national security" },
        { category: "Interest on Debt", percentage: 13, description: "Interest payments on the national debt" },
        { category: "Education & Labor", percentage: 6, description: "Public schools, job training, Pell Grants, and worker protections" },
        { category: "Transportation & Housing", percentage: 5, description: "Highways, transit, HUD housing assistance, and infrastructure" },
        { category: "Veterans Benefits", percentage: 4, description: "VA hospitals, disability compensation, and pension programs" },
        { category: "Agriculture & Food", percentage: 3, description: "SNAP food assistance, farm subsidies, and rural programs" },
        { category: "Science & Environment", percentage: 2, description: "NASA, EPA, NIH research, and climate programs" },
        { category: "International Affairs", percentage: 1, description: "Foreign aid, diplomacy, and international organizations" },
        { category: "Justice & Law", percentage: 1, description: "FBI, courts, federal prisons, and border security" },
        { category: "Other Programs", percentage: 6, description: "General government operations, disaster relief, and other programs" },
      ];

      const lines = allocations.map(a => ({
        category: a.category,
        amount: Math.round((taxAmount * a.percentage) / 100),
        percentage: a.percentage,
        description: a.description,
      }));

      res.json({ lines, totalTax: taxAmount, income });
    } catch (error) {
      console.error("Taxpayer receipt error:", error);
      res.status(500).json({ error: "Failed to calculate receipt" });
    }
  });

  // Volunteer opportunities — AI-suggested civic volunteer roles
  app.post("/api/civic/volunteer-opps", async (req, res) => {
    const { location, interests, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const interestStr = (interests || []).join(", ") || "general civic engagement";
    const cacheKey = `volunteer_opps:${location.toLowerCase().trim()}:${interestStr.slice(0, 40)}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 volunteer opportunities in ${location} for someone interested in: ${interestStr}.

Return ONLY valid JSON (no markdown):
{
  "opportunities": [
    {
      "organization": "${isSpanish ? "Nombre de la organización" : "Organization name"}",
      "role": "${isSpanish ? "Título del rol de voluntariado" : "Volunteer role title"}",
      "focus": "${isSpanish ? "Área de enfoque" : "Focus area (e.g. Elections, Housing, Civic Education, Environment)"}",
      "commitment": "${isSpanish ? "Compromiso de tiempo" : "Time commitment (e.g. 2 hrs/week, One-time event)"}",
      "description": "${isSpanish ? "Descripción breve (1 oración)" : "Brief description (1 sentence)"}",
      "website": "https://... or null"
    }
  ]
}

Include a mix of local government, nonprofits, and community groups. Be specific to ${location} where possible.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { opportunities: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { opportunities: [] };
      } catch {
        result = { opportunities: [] };
      }

      cache.set(cacheKey, result, 21600); // 6h cache
      res.json(result);
    } catch (error) {
      console.error("Volunteer opps error:", error);
      res.status(500).json({ error: "Failed to get volunteer opportunities" });
    }
  });

  // Compare candidates — AI side-by-side candidate profiles
  app.post("/api/civic/compare-candidates", async (req, res) => {
    const { candidateA, candidateB } = req.body;
    if (!candidateA || !candidateB) return res.status(400).json({ error: "two candidates required" });
    try {
      const prompt = `Create a nonpartisan side-by-side comparison of these two political figures: "${candidateA}" and "${candidateB}".

Return ONLY valid JSON (no markdown):
{
  "race": "The race or office they are associated with (e.g. U.S. Senate - Texas 2026)",
  "a": {
    "name": "Full name",
    "party": "D" | "R" | "I" | "G" | "L" | "other",
    "position": "Current or sought office",
    "background": "1-2 sentence professional background",
    "keyPositions": [
      { "issue": "Issue name", "stance": "Their position in 1 sentence" }
    ],
    "website": "https://... or null"
  },
  "b": {
    "name": "Full name",
    "party": "D" | "R" | "I" | "G" | "L" | "other",
    "position": "Current or sought office",
    "background": "1-2 sentence professional background",
    "keyPositions": [
      { "issue": "Issue name", "stance": "Their position in 1 sentence" }
    ],
    "website": "https://... or null"
  }
}

Include 3-4 key policy positions each. Be accurate and strictly nonpartisan.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });

      let result: any = {};
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : {};
      } catch {
        result = {};
      }

      res.json(result); // no cache — candidates may change
    } catch (error) {
      console.error("Compare candidates error:", error);
      res.status(500).json({ error: "Failed to compare candidates" });
    }
  });

  // Upcoming civic deadlines — AI-generated important dates for a location
  app.post("/api/civic/upcoming-deadlines", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `upcoming_deadlines:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    try {
      const prompt = `List 6 upcoming civic deadlines relevant to a resident of ${location}, United States. Today is ${today}. Focus on the next 6 months.

Return ONLY valid JSON (no markdown):
{
  "deadlines": [
    {
      "name": "${isSpanish ? "Nombre del plazo" : "Deadline name (e.g. Voter registration deadline, FAFSA priority deadline)"}",
      "date": "${isSpanish ? "Fecha (ej. 15 de octubre de 2026)" : "Date (e.g. October 15, 2026)"}",
      "category": "voting" | "tax" | "benefits" | "filing" | "permits",
      "description": "${isSpanish ? "Descripción breve (1 oración)" : "Brief 1-sentence description of what needs to be done"}",
      "actionUrl": "https://... or null"
    }
  ]
}

Include a mix of: voter registration, tax deadlines, benefit enrollment, permit renewals, and filing deadlines. Use accurate dates where possible.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { deadlines: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { deadlines: [] };
      } catch {
        result = { deadlines: [] };
      }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Upcoming deadlines error:", error);
      res.status(500).json({ error: "Failed to get upcoming deadlines" });
    }
  });

  // Daily civic news digest — AI summary of civic stories matching user interests
  app.post("/api/civic/news-digest", async (req, res) => {
    const { location, interests, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const interestStr = (interests || []).join(", ") || "general civic issues";
    const cacheKey = `news_digest:${location.toLowerCase().trim()}:${interestStr.slice(0, 40)}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    const today = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    try {
      const prompt = `Create a brief civic news digest for a resident of ${location} who cares about: ${interestStr}. Today is ${today}.

Return ONLY valid JSON (no markdown):
{
  "stories": [
    {
      "headline": "${isSpanish ? "Titular breve" : "Brief news headline"}",
      "summary": "${isSpanish ? "Resumen en 1-2 oraciones" : "1-2 sentence summary of civic significance"}",
      "source": "${isSpanish ? "Fuente probable" : "Likely source outlet (e.g. AP, local newspaper)"}",
      "category": "${isSpanish ? "Categoría" : "Category (e.g. Local Government, Housing, Education, Budget)"}",
      "importance": "high" | "medium" | "low"
    }
  ]
}

Generate 5 plausible, nonpartisan civic news stories relevant to their location and interests. Mix local, state, and federal levels.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { stories: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { stories: [] };
      } catch {
        result = { stories: [] };
      }

      cache.set(cacheKey, result, 21600); // 6h cache
      res.json(result);
    } catch (error) {
      console.error("News digest error:", error);
      res.status(500).json({ error: "Failed to get news digest" });
    }
  });

  // Democracy health score — AI graded civic metrics for a location
  app.post("/api/civic/democracy-score", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `democracy_score:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Assess the "democracy health" of ${location}, United States across 6 civic metrics.

Return ONLY valid JSON (no markdown):
{
  "metrics": [
    {
      "metric": "${isSpanish ? "Nombre de la métrica" : "Metric name (e.g. Voter Turnout, Civic Participation)"}",
      "score": 75,
      "benchmark": "${isSpanish ? "Contexto de referencia en 1 frase" : "1-sentence benchmark context (e.g. Above national average of 67%)"}",
      "grade": "A" | "B" | "C" | "D" | "F"
    }
  ]
}

Grade each metric (A=excellent, F=poor) based on real data where available. Include: voter turnout, access to civic information, local election competitiveness, representation diversity, public meeting accessibility, civic education quality. Be objective and nonpartisan.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 500 },
      });

      let result: any = { metrics: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { metrics: [] };
      } catch {
        result = { metrics: [] };
      }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Democracy score error:", error);
      res.status(500).json({ error: "Failed to get democracy score" });
    }
  });

  // Policy term explainer — AI plain-English civic term definitions
  app.post("/api/civic/policy-explain", async (req, res) => {
    const { term } = req.body;
    if (!term) return res.status(400).json({ error: "term required" });
    const cacheKey = `policy_explain:${term.toLowerCase().trim().slice(0, 60)}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `Explain the civic/political term "${term}" in plain English for a general audience.

Return ONLY valid JSON (no markdown):
{
  "term": "${term}",
  "plainEnglish": "A clear 1-2 sentence explanation that anyone can understand",
  "example": "A concrete real-world example showing how this works",
  "whyItMatters": "Why this term matters to ordinary citizens (1 sentence)"
}`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 300 },
      });

      let result: any = {};
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : {};
      } catch {
        result = {};
      }

      cache.set(cacheKey, result, 604800); // 7 day cache
      res.json(result);
    } catch (error) {
      console.error("Policy explain error:", error);
      res.status(500).json({ error: "Failed to explain term" });
    }
  });

  // Local civic amenities — AI-sourced key government offices
  app.post("/api/civic/local-amenities", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `local_amenities:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 6 key local government offices or civic services for residents of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "amenities": [
    {
      "name": "${isSpanish ? "Nombre de la oficina" : "Office name (e.g. City Clerk, DMV, Public Library Main Branch)"}",
      "type": "${isSpanish ? "Tipo (ej. Government, Library, Court)" : "Type (e.g. Government Office, Court, Library, Social Services)"}",
      "address": "Street address",
      "phone": "Main phone number or null",
      "website": "https://... or null",
      "note": "${isSpanish ? "Servicios principales en 1 frase" : "Key services provided in 1 sentence"}"
    }
  ]
}

Include: City/County Clerk, Public Library, DMV/MVA, Social Services, Housing Authority, Public Health Department. Use accurate local data.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { amenities: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { amenities: [] };
      } catch {
        result = { amenities: [] };
      }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Local amenities error:", error);
      res.status(500).json({ error: "Failed to get local amenities" });
    }
  });

  // Community events — AI suggestions for local civic events
  app.post("/api/civic/community-events", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `community_events:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List 5 types of upcoming civic community events typical for a resident of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "events": [
    {
      "name": "${isSpanish ? "Nombre del evento" : "Event name"}",
      "type": "${isSpanish ? "Tipo (ej. Town Hall, Volunteer Day)" : "Type (e.g. Town Hall, Volunteer Day, Public Hearing)"}",
      "date": "${isSpanish ? "Fecha aproximada o frecuencia" : "Approximate date or frequency (e.g. Monthly, Next Tuesday)"}",
      "location": "${isSpanish ? "Lugar" : "Venue or area"}",
      "description": "${isSpanish ? "Descripción breve (1 oración)" : "Brief description (1 sentence)"}",
      "registrationUrl": "https://... or null"
    }
  ]
}

Be nonpartisan and specific to local civic life. Include a mix of government meetings, volunteer opportunities, and community forums.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { events: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { events: [] };
      } catch {
        result = { events: [] };
      }

      cache.set(cacheKey, result, 14400); // 4h cache
      res.json(result);
    } catch (error) {
      console.error("Community events error:", error);
      res.status(500).json({ error: "Failed to get community events" });
    }
  });

  // Voter guide — AI-generated race and candidate overview
  app.post("/api/civic/voter-guide", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `voter_guide:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Create a brief nonpartisan voter guide for upcoming elections in ${location}, United States. Focus on the next 12 months.

Return ONLY valid JSON (no markdown):
{
  "races": [
    {
      "race": "${isSpanish ? "Nombre de la carrera electoral" : "Race name (e.g. U.S. Senate, State Governor, Mayor)"}",
      "candidates": "${isSpanish ? "Principales candidatos y partidos" : "Key candidates and parties (e.g. Jane Smith (D) vs. John Doe (R))"}",
      "keyIssues": "${isSpanish ? "Temas clave de esta carrera" : "Key issues in this race (brief)"}",
      "electionDate": "${isSpanish ? "Fecha de la elección" : "Election date (e.g. November 2026)"}",
      "votingMethod": "${isSpanish ? "Cómo se puede votar" : "How to vote in this race (e.g. General election, mail-in available)"}"
    }
  ]
}

List 4-5 races. Be nonpartisan. Use accurate data where possible.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      let result: any = { races: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { races: [] };
      } catch {
        result = { races: [] };
      }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Voter guide error:", error);
      res.status(500).json({ error: "Failed to get voter guide" });
    }
  });

  // Budget snapshot — AI summary of local government spending
  app.post("/api/civic/budget-snapshot", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `budget_snapshot:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Summarize the approximate local/municipal government budget breakdown for ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "categories": [
    {
      "category": "${isSpanish ? "Nombre de categoría" : "Budget category name"}",
      "amount": "Dollar amount (e.g. $45M, $1.2B)",
      "pctOfTotal": "Percentage of total budget (e.g. 28%)",
      "trend": "up" | "down" | "stable",
      "note": "${isSpanish ? "Una frase de contexto" : "One-phrase context or recent change"}"
    }
  ]
}

Include 6-8 categories: public safety, education, infrastructure, health & human services, parks/recreation, administration, debt service, utilities. Use approximate real figures for the most recent fiscal year available.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { categories: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { categories: [] };
      } catch {
        result = { categories: [] };
      }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Budget snapshot error:", error);
      res.status(500).json({ error: "Failed to get budget snapshot" });
    }
  });

  // Election history — AI summary of recent election results
  app.post("/api/civic/election-history", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `election_history:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Summarize the 5 most recent notable election results for ${location}, United States (mix of federal, state, and local).

Return ONLY valid JSON (no markdown):
{
  "results": [
    {
      "year": 2024,
      "type": "${isSpanish ? "Tipo de elección (ej. Presidential, Gubernatorial, City Council)" : "Election type (e.g. Presidential, Gubernatorial, U.S. Senate, City Council)"}",
      "winner": "${isSpanish ? "Nombre y partido del ganador" : "Winner name and party (e.g. Jane Smith (D))"}",
      "margin": "Victory margin (e.g. +4.2%, or Won by 1,240 votes)",
      "turnout": "Voter turnout percentage",
      "note": "${isSpanish ? "Detalle notable (opcional)" : "Notable detail if any (optional, null if none)"}"
    }
  ]
}

List in reverse chronological order (most recent first). Use accurate data where possible.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { results: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { results: [] };
      } catch {
        result = { results: [] };
      }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Election history error:", error);
      res.status(500).json({ error: "Failed to get election history" });
    }
  });

  // Local civic stats — AI-powered demographics and civic data summary
  app.post("/api/civic/local-stats", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `civic_stats:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Provide 6 key civic statistics for ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "stats": [
    {
      "label": "${isSpanish ? "Etiqueta breve (ej. Población)" : "Short label (e.g. Population)"}",
      "value": "Formatted value (e.g. 2.4M, 67%, $58,000)",
      "context": "${isSpanish ? "Una frase de contexto" : "One phrase of context (e.g. 2020 Census, ranked 5th in state)"}"
    }
  ]
}

Include a mix of: population, voter turnout (2022 midterms), median household income, number of elected officials, unemployment rate, and one civic engagement metric. Use real data where possible.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 500 },
      });

      let result: any = { stats: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { stats: [] };
      } catch {
        result = { stats: [] };
      }

      cache.set(cacheKey, result, 43200); // 12h cache
      res.json(result);
    } catch (error) {
      console.error("Civic stats error:", error);
      res.status(500).json({ error: "Failed to get civic stats" });
    }
  });

  // Civic writing assistant — AI drafts civic letters and documents
  app.post("/api/civic/writing-help", async (req, res) => {
    const { topic, letterType } = req.body;
    if (!topic || !letterType) return res.status(400).json({ error: "topic and letterType required" });
    const typeLabels: Record<string, string> = {
      "official-letter": "a formal letter to an elected official",
      "public-comment": "a public comment on a proposed government rule or regulation",
      "city-council": "a public comment to be delivered at a city council meeting",
      "petition-support": "a personal statement of support for a petition",
      "foia-request": "a Freedom of Information Act (FOIA) records request",
      "complaint-letter": "a formal complaint letter to a government agency",
    };
    const typeLabel = typeLabels[letterType] || "a civic letter";
    try {
      const prompt = `Write ${typeLabel} about the following topic:

"${topic}"

Requirements:
- Professional, respectful, and persuasive tone
- Clear subject and purpose in the first paragraph
- 2-3 body paragraphs with specific details and/or calls to action
- Strong closing paragraph
- Sign-off with placeholder for name and contact info
- 300-500 words total
- Do NOT use placeholders like [Your Name] inside the body — only at the signature line

Return ONLY the letter text with no commentary or explanation.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });

      const draft = response.text?.trim() || "";
      res.json({ draft });
    } catch (error) {
      console.error("Writing assistant error:", error);
      res.status(500).json({ error: "Failed to generate draft" });
    }
  });

  // Rep quick contacts — AI lookup for representative contact info
  app.post("/api/civic/rep-contacts", async (req, res) => {
    const { location, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const cacheKey = `rep_contacts:${location.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `List the current elected representatives for a resident of ${location}, United States.

Return ONLY valid JSON (no markdown):
{
  "reps": [
    {
      "name": "Full name",
      "title": "${isSpanish ? "Título del cargo" : "Official title (e.g. U.S. Senator, Governor, Mayor)"}",
      "district": "${isSpanish ? "Distrito o región (opcional)" : "District or region if applicable (optional)"}",
      "party": "D" | "R" | "I" | "other",
      "phone": "Phone number with area code",
      "website": "https://...",
      "email": "contact email if publicly known, else null"
    }
  ]
}

Include: U.S. Senators (2), U.S. House Representative (1), Governor. Use the most accurate publicly available contact info. If a field is unknown, use null.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });

      let result: any = { reps: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { reps: [] };
      } catch {
        result = { reps: [] };
      }

      cache.set(cacheKey, result, 86400); // 24h cache
      res.json(result);
    } catch (error) {
      console.error("Rep contacts error:", error);
      res.status(500).json({ error: "Failed to get representative contacts" });
    }
  });

  // Legislative pulse — AI summary of recent legislative activity
  app.post("/api/civic/legislative-updates", async (req, res) => {
    const { location, interests, language } = req.body;
    if (!location) return res.status(400).json({ error: "location required" });
    const interestStr = (interests || []).join(", ") || "general civic issues";
    const cacheKey = `legislative_pulse:${location.toLowerCase().trim()}:${interestStr.slice(0, 50)}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    const isSpanish = language === "es";
    try {
      const prompt = `Summarize 5 current legislative or policy developments relevant to a resident of ${location} who cares about: ${interestStr}.

Return ONLY valid JSON (no markdown):
{
  "updates": [
    {
      "chamber": "U.S. Congress" | "State Legislature" | "City/County",
      "topic": "${isSpanish ? "Nombre del tema (breve)" : "Topic name (brief)"}",
      "status": "${isSpanish ? "Estado actual" : "Current status (e.g. Passed committee, In debate, Signed into law)"}",
      "impact": "${isSpanish ? "Impacto en residentes locales (1 oración)" : "How it affects local residents (1 sentence)"}",
      "urgency": "high" | "medium" | "low"
    }
  ]
}

Focus on recent, real legislative developments. Be nonpartisan and specific to their location.`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });

      let result: any = { updates: [] };
      try {
        const text = response.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        result = match ? JSON.parse(match[0]) : { updates: [] };
      } catch {
        result = { updates: [] };
      }

      cache.set(cacheKey, result, 21600); // 6h cache
      res.json(result);
    } catch (error) {
      console.error("Legislative pulse error:", error);
      res.status(500).json({ error: "Failed to get legislative updates" });
    }
  });

  // Food Security
  app.post("/api/civic/food-security", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `food-security:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a food access expert. Generate a JSON object with food security resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "food-pantry|soup-kitchen|snap-enrollment|wic|senior-meals|school-meals|community-garden|gleaning|produce-market", "description": "...", "address": "...", "neighborhood": "...", "hours": "...", "requirements": "...", "cost": "...", "phone": "...", "url": "...", "languages": ["..."] } ] }
Include 7-8 resources: food bank, pantry, soup kitchen, SNAP enrollment, WIC office, community garden, farmers market.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Food security error:", error);
      res.status(500).json({ error: "Failed to get food security resources" });
    }
  });

  // Climate Action
  app.post("/api/civic/climate-action", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `climate-action:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a sustainability expert. Generate a JSON object with local climate action programs for ${location}.
Return: { "initiatives": [ { "name": "...", "type": "rebate|solar|ev|weatherization|tree-planting|composting|bike-share|clean-energy|emission-reduction|adaptation", "description": "...", "benefit": "...", "eligibility": "...", "deadline": "...", "url": "...", "savingsPerYear": "$X", "co2Reduction": "X lbs/year" } ] }
Include 6-7 programs: home weatherization rebates, solar tax credits, EV charger rebates, tree planting, composting, bike share.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { initiatives: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { initiatives: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Climate action error:", error);
      res.status(500).json({ error: "Failed to get climate initiatives" });
    }
  });

  // Homeless Resources
  app.post("/api/civic/homeless-resources", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `homeless-resources:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a homeless services expert. Generate a JSON object with shelter and housing crisis resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "emergency-shelter|transitional|permanent-housing|day-shelter|outreach|mental-health|detox|veterans|youth|domestic-violence", "description": "...", "availability": "open|call-first|waitlist|referral-only", "accepts": ["men","women","families","LGBTQ+","veterans","youth"], "phone": "...", "address": "...", "hours": "...", "url": "...", "pets": true/false, "couples": true/false } ] }
Include 6-7 resources: emergency shelter, transitional housing, day shelter, veterans housing, youth shelter, domestic violence shelter.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Homeless resources error:", error);
      res.status(500).json({ error: "Failed to get homeless resources" });
    }
  });

  // Citizen Journalism
  app.post("/api/civic/citizen-journalism", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `citizen-journalism:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civic transparency expert. Generate a JSON object with citizen journalism and government transparency tools for ${location}.
Return: { "tools": [ { "name": "...", "type": "foia|public-records|data-portal|watchdog|community-news|fact-check|transparency|local-journalism", "description": "...", "bestFor": ["..."], "url": "...", "free": true/false, "difficulty": "easy|moderate|advanced" } ] }
Include 7-8 tools: MuckRock FOIA, local open data portal, ProPublica, state public records portal, FactCheck.org, local alternative news, PACER, OpenSecrets.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { tools: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { tools: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Citizen journalism error:", error);
      res.status(500).json({ error: "Failed to get journalism tools" });
    }
  });

  // Eminent Domain
  app.post("/api/civic/eminent-domain", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `eminent-domain:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a property rights and eminent domain attorney. Generate a JSON object with eminent domain rights for property owners in ${location}.
Return: { "info": [ { "topic": "...", "type": "what-is-eminent-domain|just-compensation|condemnation-process|inverse-condemnation|right-to-fight|blight-designation|public-use-test|relocation-benefits|business-losses|legal-help", "description": "...", "stateRule": "...", "howToRespond": "...", "url": "...", "phone": "..." } ] }
Include 10 eminent domain topics for ${location}: 1) What is eminent domain — government power to take private property for public use with just compensation under 5th Amendment; 2) Just compensation in ${location} — fair market value as of taking date; you can reject the first offer and hire your own appraiser; 3) Condemnation process in ${location} — notice, negotiation, filing of complaint, trial if no agreement; 4) Inverse condemnation — when government damages property without formal taking in ${location}; regulatory taking when regulations go too far; 5) Right to challenge in ${location} — contest the public use justification or the amount offered; hire an eminent domain attorney (many work on contingency); 6) Blight designation — how "${location} redevelopment agencies use blight" to justify takings; post-Kelo (2005) reforms in ${location} state; 7) Public use test — constitutional requirement; Kelo v. New London allowed economic development; does ${location} state have stronger protections?; 8) Relocation benefits — federal Uniform Relocation Act entitles displaced residents to moving expenses + replacement housing; 9) Business losses from taking in ${location} — goodwill, inventory, equipment, loss of customers — may not be compensable unless your state law allows it; 10) Where to find eminent domain legal help in ${location}. Include Institute for Justice ij.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Eminent domain error:", error);
      res.status(500).json({ error: "Failed to get eminent domain info" });
    }
  });

  // Probate and Estate
  app.post("/api/civic/probate-estate", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `probate-estate:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an estate planning and probate attorney. Generate a JSON object with probate and estate law information for ${location}.
Return: { "info": [ { "topic": "...", "type": "what-is-probate|will-requirements|intestate-succession|small-estate-affidavit|executor-duties|creditor-claims|trust-vs-probate|beneficiary-rights|probate-court|estate-taxes", "description": "...", "stateRule": "...", "howToAccess": "...", "url": "...", "phone": "..." } ] }
Include 10 probate topics for ${location}: 1) What is probate — court-supervised process to distribute a deceased person's assets; when is it required in ${location}?; 2) Will requirements in ${location} — must be signed, witnessed by 2 adults; holographic (handwritten) wills — are they valid in ${location}?; 3) Intestate succession in ${location} — who inherits without a will? Spouse, children, parents, siblings — priority order under ${location} law; 4) Small estate affidavit in ${location} — threshold amount to skip full probate; how to use it; 5) Executor/personal representative duties in ${location} — inventory assets, notify creditors, pay debts, distribute to heirs; court supervision required; 6) Creditor claims in probate — how long creditors have to file claims in ${location} (usually 3–6 months after publication); 7) Living trust vs. probate in ${location} — revocable living trust avoids probate; pour-over wills; cost comparison; 8) Beneficiary rights — can contest a will in ${location} if undue influence, fraud, or lack of capacity; standing and deadlines; 9) ${location} Probate Court — which court handles probate, how to file petition; 10) Estate and inheritance taxes in ${location} — federal estate tax threshold 2024, state-level estate/inheritance tax if any. Include ${location} state bar's estate planning resources.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Probate estate error:", error);
      res.status(500).json({ error: "Failed to get probate estate info" });
    }
  });

  // Death Records
  app.post("/api/civic/death-records", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `death-records:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a vital records and coroner office expert. Generate a JSON object with death records and coroner information for ${location}.
Return: { "info": [ { "topic": "...", "type": "death-certificate|coroner-inquest|autopsy-rights|vital-records|cause-of-death|missing-persons|unclaimed-remains|burial-permits|genealogy-access|wrongful-death", "description": "...", "stateRule": "...", "howToAccess": "...", "cost": "...", "url": "...", "phone": "..." } ] }
Include 10 death records topics for ${location}: 1) How to get a death certificate in ${location} — who can order (immediate family), how to order online/in person, processing time, certified vs. informational copies; 2) ${location} County Coroner/Medical Examiner — when does coroner investigate? Sudden, unexpected, violent, suspicious, or unattended deaths; 3) Family rights regarding autopsy in ${location} — can family request or object to an autopsy? Medical examiner's authority vs. family wishes; 4) ${location} vital records office — where to order, fees ($10–$25 typically), VitalChek.com option; 5) Cause of death dispute — if family disagrees with official cause, can they get independent autopsy? How to request amendment to death certificate; 6) Missing persons reporting in ${location} — NamUs (National Missing and Unidentified Persons System): namus.nij.gov; no waiting period to report; 7) Unclaimed remains in ${location} — what happens to unclaimed bodies? County responsibility, notice requirements, indigent burial; 8) Burial and cremation permits in ${location} — required before disposition; funeral home handles typically; direct cremation and burial rules; 9) Genealogy access to old death records in ${location} — how many years before records become fully public (typically 50+ years); Ancestry.com, FamilySearch.org; 10) Wrongful death claims in ${location} — who can sue, statute of limitations, damages recoverable. Include CDC WONDER death data tools.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Death records error:", error);
      res.status(500).json({ error: "Failed to get death records info" });
    }
  });

  // Tax Appeal
  app.post("/api/civic/tax-appeal", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `tax-appeal:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a tax attorney and property assessment expert. Generate a JSON object with tax appeal and exemption information for ${location}.
Return: { "info": [ { "topic": "...", "type": "assessment-appeal|homestead-exemption|senior-exemption|veteran-exemption|informal-review|formal-hearing|state-tax-appeal|irs-audit|offer-in-compromise|installment-plan", "description": "...", "stateDetail": "...", "howToFile": "...", "deadline": "...", "url": "...", "phone": "..." } ] }
Include 10 tax appeal topics for ${location}: 1) How to appeal your property assessment in ${location} — informal review first, then formal Board of Equalization/Review hearing; gather comps; 2) Homestead exemption in ${location} — primary residence tax reduction; how to apply, annual amount saved; 3) Senior/elderly property tax exemption or freeze in ${location} — age 65+, income limit, how to apply; 4) Veteran property tax exemption in ${location} — disabled vet exemptions, 100% disabled = full exemption in many states; 5) Informal assessment review in ${location} — call/visit assessor before filing formal appeal; 30–50% of informal reviews result in reduction; 6) Formal appeal hearing in ${location} — Board of Equalization, Assessment Appeals Board; filing deadline (usually 30–90 days after assessment notice); 7) State income tax appeal in ${location} — disputing state tax bill; administrative process before tax court; 8) IRS audit response — correspondence audit vs. field audit; your rights under Taxpayer Bill of Rights; 9) Offer in Compromise in ${location} — settle federal tax debt for less; eligibility based on ability to pay; 10) IRS and ${location} state installment payment plan — how to apply online; fees and interest. Include IRS.gov and TAS 1-877-777-4778.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Tax appeal error:", error);
      res.status(500).json({ error: "Failed to get tax appeal info" });
    }
  });

  // Sports Betting
  app.post("/api/civic/sports-betting", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `sports-betting:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a sports betting law and gambling regulation expert. Generate a JSON object with sports betting rules for ${location}.
Return: { "info": [ { "topic": "...", "type": "state-legal-status|online-sportsbooks|problem-gambling|dfs-rules|tax-obligations|age-verification|consumer-protections|tribal-gaming|betting-integrity|sports-betting-fraud", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 sports betting topics for ${location}: 1) Sports betting legal status in ${location} — is it legal?; retail only or mobile?; which sportsbooks are licensed?; when it was legalized; 2) Licensed online sportsbooks in ${location} — which apps are legal to use?; how to verify a license; geo-fencing requirements; 3) Problem gambling resources in ${location} — NCPG hotline; self-exclusion program; ${location} responsible gambling agency; Gamblers Anonymous; 4) Daily Fantasy Sports (DFS) rules in ${location} — legal status; licensed operators (DraftKings, FanDuel); skill game vs. gambling classification; 5) Tax obligations for gambling winnings in ${location} — federal reporting ($600+ at 300:1 odds; $5,000+); W-2G forms; ${location} state income tax on winnings; deducting losses; 6) Age verification in ${location} — must be 21 to bet; ID verification; penalties for underage betting; operator requirements; 7) Consumer protections for sports bettors in ${location} — payout dispute process; ${location} gaming commission complaint process; chargeback rights; 8) Tribal gaming and casinos in ${location} — IGRA framework; tribal-state compacts; which tribes operate casinos; on-reservation betting rules; 9) Betting integrity and match-fixing — federal Wire Act; integrity monitoring organizations; how to report suspicious activity; 10) Sports betting fraud and scams — tipster scams; offshore unlicensed books; arbitrage betting bans; how to protect yourself. Include ncpgambling.org and 1-800-522-4700.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Sports betting error:", error);
      res.status(500).json({ error: "Failed to get sports betting info" });
    }
  });

  // Travel Rights
  app.post("/api/civic/travel-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `travel-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a consumer travel rights and airline law expert. Generate a JSON object with traveler rights.
Return: { "info": [ { "topic": "...", "type": "flight-delay|denied-boarding|lost-baggage|hotel-overbooking|cruise-rights|travel-insurance|tsa-rights|passport-rights|car-rental-rights|travel-complaint", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 traveler rights topics: 1) Flight delay and cancellation rights — DOT rules; automatic refund requirements (2024 rule); rebooking rights; what airlines owe you for long delays; EU261 for international flights; 2) Denied boarding (bumping) rights — involuntary bumping compensation (up to $1,550); your right to choose compensation form; how to handle being bumped; 3) Lost, damaged, or delayed baggage — $3,800 domestic liability limit; Montreal Convention for international; how to file a claim; what airlines must cover; 4) Hotel overbooking — no federal law; "walking" practices; what to demand; credit card dispute rights; 5) Cruise passenger rights — Cruise Passenger Protection Act; right to disembark; medical care rights; itinerary change rights; refund rights; 6) Travel insurance — what it covers (trip cancellation, medical, evacuation); what it doesn't; credit card travel protection; "cancel for any reason" policies; 7) TSA checkpoint rights — right to opt out of body scanner; right to film TSA (in public areas); what TSA can and cannot search; complaint process; 8) US passport rights — emergency passport services; rights if passport is wrongfully denied; name change on passport; dual citizenship rights; 9) Car rental rights — damage waiver decisions; credit card coverage; how to document pre-existing damage; fuel fraud; unexpected charges; 10) Filing travel complaints — DOT Aviation Consumer Protection; FTC; BBB; credit card chargeback. Include transportation.gov and 1-202-366-2220.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Travel rights error:", error);
      res.status(500).json({ error: "Failed to get travel rights info" });
    }
  });

  // Auto Repair Rights
  app.post("/api/civic/auto-repair", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `auto-repair:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an auto repair consumer rights and dealer fraud expert. Generate a JSON object with auto repair rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "repair-fraud|written-estimate|unauthorized-repairs|warranty-claims|mechanic-lien|towing-rights|dealer-fraud|odometer-fraud|salvage-title|state-auto-law", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 auto repair topics for ${location}: 1) Auto repair fraud in ${location} — common schemes (phantom repairs, unnecessary work); how to detect; getting a second opinion; documenting everything; 2) Written estimate rights in ${location} — ${location} law: must shops provide written estimates?; authorization before exceeding estimate; what shops must disclose; 3) Unauthorized repair charges in ${location} — shop cannot charge for work not authorized; how to dispute; small claims court; ${location} consumer protection remedies; 4) Warranty claims (Magnuson-Moss Warranty Act) — independent mechanics cannot void your warranty; dealer must prove aftermarket parts caused damage to deny warranty; how to enforce; 5) Mechanic's lien in ${location} — shop can hold your car until payment; notice requirements; storage fees; how to dispute a lien; 6) Towing rights in ${location} — maximum fees; notification requirements; right to recover personal belongings; non-consent tow vs. consent tow; 7) Car dealer fraud in ${location} — spot delivery (yo-yo) scam; payment packing; undisclosed prior accidents; how to unwind a fraudulent deal; 8) Odometer fraud — federal crime (49 U.S.C. § 32709); how to detect; NMVTIS check; vehiclehistory.gov; reporting; 9) Salvage and rebuilt title disclosure in ${location} — what must be disclosed; insurance implications; financing difficulty; how to check title history; 10) ${location} auto repair law — ${location} Motor Vehicle Repair Act (or equivalent); licensing requirements for shops; ${location} DMV or AG complaint process. Include reportfraud.ftc.gov and ${location} Attorney General.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Auto repair error:", error);
      res.status(500).json({ error: "Failed to get auto repair info" });
    }
  });

  // Workplace Privacy
  app.post("/api/civic/workplace-privacy", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `workplace-privacy:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a workplace privacy law and employee monitoring rights expert. Generate a JSON object with workplace privacy rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "computer-monitoring|email-privacy|camera-surveillance|drug-testing|biometric-data|gps-tracking|social-media-monitoring|medical-info|remote-work-monitoring|state-privacy-law", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 workplace privacy topics for ${location}: 1) Computer and internet monitoring at work — ECPA; employer right to monitor company systems; no reasonable expectation of privacy; what employees should know; 2) Email privacy in ${location} — work email can be read by employer; personal email on company systems; consent vs. notice; 3) Workplace camera surveillance in ${location} — where cameras are legal (work areas) and where they are not (bathrooms, locker rooms); ${location} state rules; notice requirements; 4) Drug testing rights in ${location} — when employers can test; pre-employment, random, post-accident; ${location} marijuana testing rules for private employers; ADA and addiction; 5) Biometric data in ${location} — BIPA (Illinois); ${location} biometric privacy law; fingerprints, face scans; consent requirements; private right of action; 6) GPS tracking on company vehicles in ${location} — generally legal; personal vehicle tracking; ${location} state rules; disclosure requirements; 7) Social media monitoring at work — NLRA protects concerted activity (including online posts about wages/working conditions); what employers can/cannot do; 8) Medical information privacy at work — ADA; HIPAA limited application; what employers can ask; accommodation requests; confidentiality requirements; 9) Remote work monitoring rights in ${location} — keyloggers; screenshot tools; activity tracking; ${location} disclosure requirements; limits on home monitoring; 10) ${location} state workplace privacy law — any ${location}-specific employee privacy law; stronger protections; complaint process. Include nlrb.gov and EEOC 1-800-669-4000.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Workplace privacy error:", error);
      res.status(500).json({ error: "Failed to get workplace privacy info" });
    }
  });

  // Trade Law
  app.post("/api/civic/trade-law", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `trade-law:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a US trade law, tariff, and import/export expert. Generate a JSON object with trade law impacts for ${location}.
Return: { "info": [ { "topic": "...", "type": "tariff-impact|trade-agreements|made-in-usa|import-restrictions|export-controls|buy-american|trade-adjustment|customs-rights|antidumping|sanctions", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 trade law topics for ${location}: 1) Current tariff impacts in ${location} — Section 301 China tariffs; Section 232 steel/aluminum tariffs; how tariffs affect consumers and businesses in ${location}; cost-pass-through; 2) Trade agreements affecting ${location} — USMCA (US-Mexico-Canada); existing FTAs; how to use preferential tariff rates; rules of origin; 3) "Made in USA" labeling requirements — FTC "all or virtually all" standard; how to qualify; state-level requirements; FTC enforcement; 4) Import restrictions and prohibited goods — CBP prohibited/restricted imports; counterfeit goods; sanctions; agricultural restrictions; 5) Export controls — EAR (Export Administration Regulations); ITAR for defense articles; denied parties list; BIS licenses; penalties; 6) Buy American Act and BABA — federal procurement requirements; covered contracts; waivers; small business set-asides; 7) Trade Adjustment Assistance (TAA) — if ${location} workers lost jobs due to import competition; how to apply; extended benefits; retraining programs; 8) Customs rights when importing — CBP broker selection; import duties calculation; first sale valuation; protest rights (28 U.S.C. § 1581); 9) Antidumping and countervailing duties — how to file a complaint if foreign competitors are dumping; how existing orders affect imports; 10) OFAC sanctions — which countries/entities are sanctioned; penalties for violation; license applications. Include ustr.gov and cbp.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Trade law error:", error);
      res.status(500).json({ error: "Failed to get trade law info" });
    }
  });

  // Deaf Rights
  app.post("/api/civic/deaf-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `deaf-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an ADA and Deaf/hard-of-hearing rights expert. Generate a JSON object with Deaf and hard of hearing rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "ada-interpreter|hospital-rights|court-interpreter|telecommunications|closed-captioning|education-rights|workplace-rights|relay-services|housing-rights|state-deaf-services", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 Deaf rights topics for ${location}: 1) ADA interpreter rights in ${location} — when businesses/governments must provide ASL interpreters; what "effective communication" means; who pays; how to request; 2) Hospital and medical interpreter rights in ${location} — Section 504 Rehabilitation Act; ADA Title II/III; right to qualified interpreter (not family member); how to enforce; 3) Court interpreter rights in ${location} — ADA Title II; Court Interpreters Act; ${location} state court rules for Deaf defendants and witnesses; 4) Telecommunications access — FCC rules; Telecommunications Relay Service (TRS); Video Relay Service (VRS); Video Remote Interpreting (VRI); IP Relay; 5) Closed captioning rights — FCC closed captioning rules for TV and online video; captioning quality requirements; how to file FCC complaint; 6) Education rights for Deaf students in ${location} — IDEA right to appropriate education; ASL as primary language; Deaf schools vs. mainstreaming; IEP interpreter provisions; 7) Workplace rights in ${location} — ADA Title I; what accommodations employers must provide (interpreter, captions, text alternatives); interactive process; 8) Telecommunications Relay Services — how to use TRS; Video Relay Service (VRS); Sprint/AT&T providers; 911 access for Deaf callers in ${location}; 9) Housing rights for Deaf/HoH in ${location} — Fair Housing Act reasonable accommodation (visual alarms, doorbells, strobes); how to request; 10) ${location} state Deaf services — ${location} state agency for Deaf; vocational rehabilitation; state-specific interpreter registries; licensure. Include nad.org and ADA hotline 1-800-514-0301.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Deaf rights error:", error);
      res.status(500).json({ error: "Failed to get Deaf rights info" });
    }
  });

  // Age Discrimination
  app.post("/api/civic/age-discrimination", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `age-discrimination:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an age discrimination law and elder rights expert. Generate a JSON object with age discrimination and elder rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "adea-basics|hiring-discrimination|layoff-targeting|mandatory-retirement|waiver-rights|elder-financial-abuse|nursing-home-rights|age-discrimination-housing|filing-complaint|state-age-protections", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 age discrimination topics for ${location}: 1) ADEA basics in ${location} — who is covered (40+, employers with 20+ employees); what is prohibited; burden of proof (Gross v. FBL Financial 2009 — "but for" causation); 2) Hiring age discrimination in ${location} — age biased job postings ("digital native," "recent grad"); interview questions that reveal age; disparate impact; what to document; 3) Layoff and RIF age targeting in ${location} — when an RIF disproportionately affects older workers; OWBPA requirements for RIF waivers; how to analyze a layoff; 4) Mandatory retirement age in ${location} — almost entirely illegal; exceptions (commercial pilots at 65; bona fide executive exception); state exceptions; 5) Signing age discrimination waivers (OWBPA) — 21-day consideration period; 7-day revocation; specific information required in waiver; class action waiver rules; 6) Elder financial abuse in ${location} — state elder abuse laws; Adult Protective Services (APS); criminal penalties; who can report; how to report; 7) Nursing home and elder care rights in ${location} — Nursing Home Reform Act (1987); right to dignity, privacy, participation in care; ${location} long-term care ombudsman; complaint process; 8) Age discrimination in housing in ${location} — Fair Housing Act does not cover age (exception: 55+ communities); ${location} state laws that may cover age; Section 202 housing; 9) Filing ADEA complaint in ${location} — EEOC charge (required before lawsuit); 180/300-day deadline; EEOC mediation; state agency filing; 10) ${location} state age discrimination protections — ${location} state law coverage (many states cover smaller employers); ${location} state human rights commission. Include eeoc.gov and 1-800-669-4000.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Age discrimination error:", error);
      res.status(500).json({ error: "Failed to get age discrimination info" });
    }
  });

  // Patent Rights
  app.post("/api/civic/patent-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `patent-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a patent law and intellectual property rights expert. Generate a JSON object with patent and IP rights information.
Return: { "info": [ { "topic": "...", "type": "what-is-patent|patent-vs-trademark|provisional-patent|patent-infringement|employee-invention|independent-inventor|patent-trolls|design-patent|trade-secret|frand-licensing", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 patent and IP topics: 1) What is a patent — utility patent (20 years); plant patent; novelty, non-obviousness, and utility requirements; first-inventor-to-file rule (post-AIA); 2) Patent vs. trademark vs. copyright vs. trade secret — key differences; which protection fits which type of innovation; 3) Provisional patent application — $320 small entity; 12-month "patent pending" window; what to include; converting to full application; 4) Patent infringement — literal infringement vs. doctrine of equivalents; indirect infringement; damages (lost profits, reasonable royalty); willful infringement; 5) Employee invention rights — assignment clauses in employment agreements; state limits on assignment (CA Labor Code 2870, MN, NC, WA, DE); shop right doctrine; 6) Independent inventor resources — USPTO Pro Se resources; inventor assistance programs; local PTAC; how to find a registered patent agent vs. attorney; 7) Patent trolls (NPEs) and defense — what they are; IPR (Inter Partes Review) challenge at USPTO; Alice Corp. ruling (software patents); how to respond to a demand letter; 8) Design patents — protect ornamental appearance (20 years); $760 fee; faster than utility; Apple v. Samsung; when to use vs. utility patent; 9) Trade secrets — DTSA (Defend Trade Secrets Act, 2016); what qualifies; reasonable measures to maintain secrecy; NDA best practices; criminal penalties for misappropriation; 10) FRAND licensing — standard essential patents; FRAND commitments; licensing disputes; how small companies can license standard patents. Include uspto.gov and pro se assistance 1-800-786-9199.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Patent rights error:", error);
      res.status(500).json({ error: "Failed to get patent rights info" });
    }
  });

  // Student Debt Relief
  app.post("/api/civic/student-debt", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `student-debt:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a federal student loan and higher education law expert. Generate a JSON object with student debt relief options for ${location}.
Return: { "info": [ { "topic": "...", "type": "income-driven-repayment|pslf|teacher-forgiveness|borrower-defense|closed-school|forbearance-deferment|private-loan-rights|default-rehabilitation|total-disability|state-programs", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 student debt topics for ${location}: 1) Income-Driven Repayment plans — SAVE, IBR, PAYE, ICR; payment caps; forgiveness after 20-25 years; how to enroll at studentaid.gov; 2) Public Service Loan Forgiveness (PSLF) — 120 qualifying payments; qualifying employers (government, 501c3); PSLF Waiver; Employment Certification Form; IDR required; 3) Teacher Loan Forgiveness — $17,500 for math/science teachers; $5,000 for others; 5 consecutive years in low-income school; how to apply; 4) Borrower Defense to Repayment — school misrepresentation or fraud; how to apply; what schools qualify; discharge process; 5) Closed School Discharge — if school closed while enrolled or within 180 days; automatic discharge for qualifying schools; 6) Forbearance and deferment options — economic hardship deferment; unemployment deferment; general forbearance; interest accrual; 7) Private student loan rights in ${location} — no federal programs; income-based repayment alternatives; refinancing; ${location} state AG actions against private lenders; statute of limitations; 8) Default rehabilitation in ${location} — getting out of default; 9 consecutive payments; fresh start; tax refund garnishment rights; 9) Total and Permanent Disability (TPD) Discharge — Social Security disability; VA disability; physician certification; 3-year monitoring; 10) ${location} state student loan relief programs — ${location} state forgiveness programs; Attorney General Student Loan Advocate office. Include studentaid.gov and 1-800-433-3243.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Student debt error:", error);
      res.status(500).json({ error: "Failed to get student debt info" });
    }
  });

  // Copyright Basics
  app.post("/api/civic/copyright-basics", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `copyright-basics:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a copyright and intellectual property law expert. Generate a JSON object with copyright law basics.
Return: { "info": [ { "topic": "...", "type": "what-is-copyright|fair-use|dmca-takedown|public-domain|creative-commons|registration|copyright-for-creators|copyright-infringement|moral-rights|ai-and-copyright", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 copyright topics: 1) What is copyright — automatic protection for original works; what is protected (literary, artistic, musical, software); what is NOT protected (facts, ideas, titles, names); 2) Fair use doctrine — 4-factor test; examples of fair use (commentary, parody, education, news); common misconceptions; YouTube Content ID; 3) DMCA takedown process — how to file a takedown; counter-notice rights; repeat infringer policies; Section 512 safe harbor for platforms; 4) Public domain works — what year works entered public domain in 2024; government works; how to find public domain content; 5) Creative Commons licenses — 6 license types (CC BY, CC BY-SA, CC BY-NC, etc.); what each allows; how to use CC content properly; 6) Copyright registration — how to register at copyright.gov; cost ($65 online); why register (required to sue; enables statutory damages); 7) Copyright for creators and content creators — watermarking; licensing your work; work-for-hire doctrine; independent contractor vs. employee; 8) Copyright infringement — what constitutes infringement; actual vs. statutory damages; statute of limitations (3 years); how to send a DMCA takedown; 9) Moral rights in the US — Visual Artists Rights Act (VARA): limited moral rights for fine art; US vs. international protection; 10) AI and copyright in 2024 — Copyright Office position on AI-generated works; Stability AI and Getty Images lawsuits; how to protect AI-assisted work. Include copyright.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Copyright basics error:", error);
      res.status(500).json({ error: "Failed to get copyright info" });
    }
  });

  // Religious Liberty
  app.post("/api/civic/religious-liberty", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `religious-liberty:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a First Amendment religious liberty and church-state law expert. Generate a JSON object with religious liberty rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "free-exercise|establishment-clause|workplace-accommodation|school-religious|rfra-protections|religious-land-use|conscientious-objection|religious-exemptions|military-chaplain|state-rfra", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 religious liberty topics for ${location}: 1) Free Exercise Clause — what the government cannot do; Employment Division v. Smith (1990) neutral law exception; Fulton v. Philadelphia (2021); how to invoke your rights; 2) Establishment Clause — what the government cannot do (state religion; coercive prayer); recent cases (Kennedy v. Bremerton School District 2022; American Legion v. American Humanist Assoc.); 3) Workplace religious accommodation in ${location} — Title VII duty to accommodate; Groff v. DeJoy (2023) strengthened standard; what accommodations employers must provide; 4) Religious expression in public schools — what students CAN do (student-led prayer, religious clubs, religious attire); what schools CANNOT do; 5) RFRA (Religious Freedom Restoration Act) — federal protections; compelling interest test; least restrictive means; Burwell v. Hobby Lobby (2014); 6) Religious Land Use and Institutionalized Persons Act (RLUIPA) — protects churches from zoning discrimination; equal treatment rule; substantial burden standard; 7) Conscientious objection — selective service religious exemption; history; what qualifies; how to apply; 8) Religious exemptions in ${location} — vaccine mandates; medical procedures; business licensing; ${location} specific religious exemption laws; 9) Military chaplain rights — service members' right to practice religion; chaplain access; no religious test for service; 10) ${location} state RFRA — does ${location} have a state RFRA?; scope of protections; relationship to federal RFRA. Include becketlaw.org and aclu.org/religious-freedom.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Religious liberty error:", error);
      res.status(500).json({ error: "Failed to get religious liberty info" });
    }
  });

  // Hazardous Waste / Environmental Rights
  app.post("/api/civic/hazardous-waste", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `hazardous-waste:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an environmental law and toxic waste rights expert. Generate a JSON object with hazardous waste and environmental rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "superfund-rights|environmental-justice|right-to-know|toxic-release|neighborhood-pollution|lead-paint|asbestos-rights|epa-complaint|contaminated-land|state-cleanup", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 toxic and environmental rights topics for ${location}: 1) Superfund (CERCLA) rights in ${location} — how to check if your neighborhood is near a Superfund site; EPA cleanup process; neighbors' right to participate in cleanup decisions; potential for compensation; 2) Environmental justice in ${location} — EJ communities; EJScreen tool; how to file an EJ complaint with EPA; Title VI and discriminatory siting of polluters; 3) Right-to-Know (EPCRA) — companies must report toxic releases (TRI); how to find TRI data for ${location}; MSDS sheets; community right to know about chemical accidents; 4) Toxic Release Inventory in ${location} — top polluters near ${location}; how to interpret TRI data; who to contact; 5) Neighborhood pollution complaints in ${location} — how to file air quality complaint; odor complaints; noise from industrial facilities; ${location} environmental agency; 6) Lead paint rights in ${location} — pre-1978 home disclosure requirements; EPA Lead Renovation Rule; free testing resources; landlord disclosure obligations; 7) Asbestos rights in ${location} — NESHAP regulations for demolition/renovation; landlord asbestos disclosure; schools asbestos inspection (AHERA); where to get testing; 8) Filing EPA environmental complaint in ${location} — EPA complaint portal; what complaints EPA accepts; state environmental agency complaint process; citizen suit provisions; 9) Contaminated land and brownfields in ${location} — your rights if you buy contaminated property; ASTM Phase I/II environmental assessments; liability protections (innocent purchaser defense); 10) ${location} state cleanup programs — voluntary cleanup programs; state brownfield grants; ${location} environmental agency contact. Include ejscreen.epa.gov and epa.gov/report-environmental-violations.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Hazardous waste error:", error);
      res.status(500).json({ error: "Failed to get hazardous waste info" });
    }
  });

  // Pension Rights
  app.post("/api/civic/pension-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `pension-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an ERISA, pension, and retirement benefits law expert. Generate a JSON object with pension and retirement rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "defined-benefit|defined-contribution|erisa-protections|pension-vesting|401k-rights|ira-rules|pension-divorce|pension-survivor|pbgc-insurance|state-pension-rules", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 pension and retirement rights topics for ${location}: 1) Defined-benefit pension plan rights — vesting schedules; accrual rules; summary plan description; right to annual statement; 2) Defined-contribution (401k/403b) plan rights — employer matching; vesting; investment options; fee disclosure (408(b)(2)); 3) ERISA fiduciary protections — employer's duty of loyalty and prudence; prohibited transactions; how to report a breach; 4) Pension vesting in ${location} — cliff vs. graded vesting; what vesting means; break-in-service rules; portability; 5) 401(k) participant rights — right to investment information; loan rules; hardship withdrawal rules; rollover rights; 6) IRA rules — traditional vs. Roth; contribution limits 2024; early withdrawal penalties; required minimum distributions (RMDs); 7) Dividing pensions in divorce (QDRO) in ${location} — how QDROs work; who drafts them; common mistakes; ${location} state community property rules if applicable; 8) Survivor benefit rights — automatic survivor annuity (QPSA/QJSA); waiver rules; how spouse can claim if widowed; 9) PBGC pension insurance — what PBGC covers; coverage limits; how to check if your plan is insured; filing a claim; 10) ${location} state/public employee pension rules — ${location} public employee pension system; funding status; state pension rights vs. private ERISA plans. Include dol.gov/ebsa and pbgc.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Pension rights error:", error);
      res.status(500).json({ error: "Failed to get pension rights info" });
    }
  });

  // Farmworker Rights
  app.post("/api/civic/farmworker-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `farmworker-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a farmworker rights and agricultural labor law expert. Generate a JSON object with farmworker rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "wage-protections|h2a-visa|housing-rights|child-labor|pesticide-safety|workers-comp|right-to-organize|field-sanitation|state-protections|legal-resources", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 farmworker rights topics for ${location}: 1) Minimum wage protections for farmworkers in ${location} — FLSA agricultural exemption; small farm exemptions; ${location} state minimum wage applicability; piece-rate wage rules; 2) H-2A guest worker visa rights — employer obligations (free housing, transportation, same wages); breach of contract options; 3) Housing rights for migrant farmworkers in ${location} — OSHA housing standards; utility access; freedom from rent deductions; 4) Child labor laws in agriculture in ${location} — federal exemptions allowing younger children on farms with parent consent; state rules stricter than federal; hazardous occupations restrictions; 5) Pesticide safety rights (EPA WPS) — right to training; right to know about pesticide applications; re-entry intervals; access to medical treatment; 6) Workers' compensation in ${location} for farmworkers — ${location} coverage rules (some states exclude small farms); filing process; 7) Right to organize for farmworkers — NLRA excludes most agricultural workers; states with state-level protections (CA, NY); UFW history; 8) Field sanitation rights — OSHA 29 CFR 1928: 1 toilet per 20 workers; potable water; hand-washing; shade in heat; 9) ${location}-specific farmworker protections — bonus ${location} state laws above federal floor; enforcement agency; complaint hotline; 10) Legal resources for farmworkers in ${location} — farmworker legal aid organizations; UFW Foundation; Farmworker Justice; CRLA (CA). Include farmworkerjustice.org and ufw.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Farmworker rights error:", error);
      res.status(500).json({ error: "Failed to get farmworker rights info" });
    }
  });

  // Service Animals
  app.post("/api/civic/service-animals", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `service-animals:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an ADA service animal and emotional support animal law expert. Generate a JSON object with service animal rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "ada-service-animal|esa-vs-service|housing-esa|airline-esa-rules|public-access-rights|business-rules|psychiatric-service|miniature-horses|documentation-rules|complaint-process", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 service animal topics for ${location}: 1) ADA service animal definition — only dogs (and miniature horses); must be task-trained; not pets; certification is not required; 2) Service animal vs. ESA (Emotional Support Animal) — key legal differences; which laws cover each; which provides more protection; 3) Housing rights for ESA owners in ${location} — Fair Housing Act; "no pets" policies don't apply; reasonable accommodation request process; what landlords can ask; 4) Airline rules for ESAs post-2021 — DOT changed rules; airlines may now ban ESAs; only psychiatric service dogs count for ADA access; how to prepare; 5) Public access rights with service animal in ${location} — all places open to public must admit service animal; no extra charge; where access may be limited; 6) What businesses can and cannot ask — only 2 permitted ADA questions; no proof or vest required; when removal is allowed (out of control, not housebroken); 7) Psychiatric Service Dog (PSD) rights — covered by ADA; must be task-trained (not just provide comfort); how to task-train; documentation; 8) Miniature horses as service animals — ADA specifically covers; factors businesses consider (size, housebroken); less common but legally recognized; 9) Documentation and "certification" fraud — no federal registry; online certification sites are scams; what documentation is actually useful (FHA letter from treating provider); 10) Filing complaints about service animal access denial in ${location} — ADA complaint with DOJ; ${location} state civil rights agency; ADA hotline. Include ADA hotline 1-800-514-0301.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Service animals error:", error);
      res.status(500).json({ error: "Failed to get service animal info" });
    }
  });

  // Press Rights
  app.post("/api/civic/press-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `press-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a First Amendment and journalism law expert. Generate a JSON object with press and journalist rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "shield-law|press-pass|filming-police|foia-media|newsroom-searches|reporter-privilege|prior-restraint|defamation-defense|citizen-journalism|press-freedom-orgs", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 press rights topics for ${location}: 1) ${location} shield law — does ${location} have a reporter privilege/shield law?; what sources are protected; what types of journalists qualify; civil vs. criminal proceedings; 2) Press pass and credentialing in ${location} — how to get press credentials in ${location}; which agencies issue them; what rights they confer; do freelancers and bloggers qualify; 3) Right to film police in ${location} — First Amendment right; circuit court rulings; what officers can and cannot do; what to do if ordered to stop filming; 4) FOIA access for journalists in ${location} — ${location} public records law; how media requests differ from citizen requests; expedited processing rules; fee waivers for media; 5) Newsroom searches and subpoenas in ${location} — Privacy Protection Act (1980) prohibits most newsroom searches; exceptions; subpoenas for reporter notes; third-party doctrine; 6) Reporter privilege and source protection in ${location} — ${location} shield law scope; what happens if you don't have privilege; how to protect sources proactively; 7) Prior restraint — near-absolute bar on government pre-publication censorship (Near v. Minnesota); Pentagon Papers; how to respond to court order not to publish; 8) Defamation law for journalists in ${location} — actual malice standard for public figures (NYT v. Sullivan); negligence for private figures; truth as absolute defense; SLAPP protections; 9) Citizen journalism rights in ${location} — bloggers and social media journalists; do they get same protections as professional journalists; 10) Press freedom organizations in ${location} — RCFP; SPJ; CPJ; local press freedom organizations in ${location}. Include rcfp.org and reporters.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Press rights error:", error);
      res.status(500).json({ error: "Failed to get press rights info" });
    }
  });

  // Zero Waste
  app.post("/api/civic/zero-waste", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `zero-waste:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a zero waste, recycling, and environmental policy expert. Generate a JSON object with recycling and zero waste rules for ${location}.
Return: { "info": [ { "topic": "...", "type": "recycling-mandates|composting-rules|plastic-bans|e-waste|hazardous-disposal|right-to-repair|food-waste|extended-producer-responsibility|zero-waste-programs|illegal-dumping", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 zero waste topics for ${location}: 1) Recycling mandates in ${location} — what must be recycled; mandatory vs. voluntary; penalties for contamination; single-stream vs. sorted recycling; 2) Composting rules in ${location} — mandatory composting laws (CA SB 1383); organics collection; backyard composting rules; community composting; 3) Single-use plastic bans in ${location} — plastic bag bans; straw bans; polystyrene foam bans; ${location} specific laws; fee requirements; 4) E-waste disposal in ${location} — manufacturer take-back programs; drop-off locations; Best Buy/Staples recycling; data destruction; 5) Hazardous household waste disposal in ${location} — paint; batteries; motor oil; medications; HHW drop-off events; 6) Right to repair laws in ${location} — electronics; farm equipment; medical devices; ${location} right-to-repair law status; 7) Food waste reduction programs in ${location} — food donation legal protections; Good Samaritan Act; surplus food apps; composting vs. donation hierarchy; 8) Extended Producer Responsibility (EPR) in ${location} — packaging EPR laws; tire recycling fees; mattress recycling; paint stewardship; 9) Zero waste programs in ${location} — ${location} city/county zero waste goals; diversion rates; programs available; how to participate; 10) Illegal dumping in ${location} — how to report; penalties; amnesty events; litter abatement. Include earth911.com and ${location} public works website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Zero waste error:", error);
      res.status(500).json({ error: "Failed to get zero waste info" });
    }
  });

  // Short-Term Rental
  app.post("/api/civic/short-term-rental", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `short-term-rental:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a short-term rental law and platform policy expert. Generate a JSON object with short-term rental rules for ${location}.
Return: { "info": [ { "topic": "...", "type": "local-permit|hoa-restrictions|tax-obligations|insurance-gap|platform-rules|neighbor-complaints|noise-ordinances|occupancy-limits|host-rights|guest-rights", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 short-term rental topics for ${location}: 1) ${location} STR permit requirements — does ${location} require a permit? Cost; process; primary residence requirements; caps on number of nights; 2) HOA/condo restrictions on STRs — enforceability of CC&R bans; retroactive bans; lease agreement restrictions; 3) Tax obligations in ${location} — occupancy/hotel tax; transient occupancy tax; state sales tax; Airbnb auto-collection vs. host responsibility; federal Schedule E; 4) Insurance gap for STR hosts — homeowner policy exclusions; Airbnb AirCover; VRBO protection; commercial landlord policies; 5) Platform rules and consequences — Airbnb/VRBO terms; what gets you banned; how to appeal; listing accuracy requirements; 6) Neighbor complaint procedures in ${location} — noise complaints; how to handle difficult guests; ${location} nuisance ordinances; host liability for guest behavior; 7) Noise ordinances applicable to STRs in ${location} — quiet hours; party house ordinances; ${location} STR noise rules; enforcement; 8) Occupancy limits in ${location} — maximum guests per square footage; fire code occupancy; platform limits; local requirements; 9) Host rights when a guest overstays in ${location} — if guest claims tenancy rights; eviction process for holdover guests; how to protect yourself (30-day rule); 10) Guest rights in ${location} STRs — consumer protection laws; refund rights; habitability standards; how to report unsafe properties. Include ${location} city planning/zoning website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Short-term rental error:", error);
      res.status(500).json({ error: "Failed to get short-term rental info" });
    }
  });

  // Mobile Home Rights
  app.post("/api/civic/mobile-home", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `mobile-home:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a manufactured housing and mobile home park resident rights expert. Generate a JSON object with mobile home resident rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "lot-rent-rights|eviction-protections|park-closure|titling-real-property|hud-standards|chattel-loan-trap|utility-billing|park-purchase-rights|tenant-org|state-mobile-home-law", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 mobile home rights topics for ${location}: 1) Lot rent rights in ${location} — rent increase notice requirements; caps on increases; lease vs. month-to-month; written rental agreement requirements; 2) Eviction protections in ${location} — just cause eviction from lot; notice periods; right to sell home in place; right to cure; 3) Park closure and relocation rights in ${location} — notice requirements (often 6-12 months); relocation assistance; right of first refusal to purchase park; 4) Titling manufactured home as real property in ${location} — converting from personal property to real property title; advantages (mortgage access, property tax, homestead exemption); process in ${location}; 5) HUD Code construction standards — applies to all homes built after June 1976; serial number; HUD label; how to check compliance; dispute process; 6) Chattel loan vs. mortgage in ${location} — why most manufactured homes use personal property loans; higher rates; shorter terms; how to refinance to real property mortgage; 7) Utility billing rights in ${location} — master metering vs. submetering; landlord markup limits; right to direct billing; 8) Resident right to purchase park in ${location} — right of first refusal laws; resident-owned community (ROC) model; ROC USA financing; 9) Mobile home tenant organizing in ${location} — forming a resident association; legal protections; ROC USA and NMHOA resources; 10) ${location} manufactured housing law — specific ${location} statute; regulatory agency; complaint process; warranty claims. Include mhaction.org and rocusa.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Mobile home error:", error);
      res.status(500).json({ error: "Failed to get mobile home info" });
    }
  });

  // Housing Cooperative
  app.post("/api/civic/housing-coop", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `housing-coop:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a housing cooperative law and community land trust expert. Generate a JSON object with housing cooperative information for ${location}.
Return: { "info": [ { "topic": "...", "type": "limited-equity-coop|market-rate-coop|coop-board-rights|sublet-rules|flip-tax|coop-vs-condo|buying-into-coop|coop-governance|coop-financing|conversion-to-coop", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 housing cooperative topics for ${location}: 1) Limited-equity co-ops (LECs) in ${location} — price-restricted co-ops; how LECs preserve affordability; examples near ${location}; how to buy in; 2) Market-rate co-ops in ${location} — how standard co-ops work; share ownership; proprietary lease; common in NYC and DC; 3) Co-op board rights and obligations — board authority; approval process for buyers and subletters; fiduciary duty; Fair Housing Act limits on rejections; 4) Subletting rules in co-ops — typical sublet restrictions; board approval process; sublet fees; how many years allowed; 5) Flip tax in co-ops — what it is; how calculated (% of sale price, profit, or original price); who pays; 6) Co-op vs. condo comparison — key legal and financial differences; which makes more sense in ${location}; financing differences; resale differences; 7) Buying into a housing co-op in ${location} — application process; financial requirements; interview; board approval; share loan; 8) Co-op governance rights — voting rights; access to financial records; annual meetings; right to run for board; removing board members; 9) Financing a co-op purchase in ${location} — share loans vs. mortgages; lenders that do co-op loans; down payment requirements; maintenance (carrying costs); 10) Converting rental to co-op in ${location} — tenant conversion rights; non-eviction vs. eviction plans; right of first refusal; ${location} conversion law. Include nasco.coop and uhab.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Housing coop error:", error);
      res.status(500).json({ error: "Failed to get housing coop info" });
    }
  });

  // Debt Collection Rights
  app.post("/api/civic/debt-collection", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `debt-collection:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a Fair Debt Collection Practices Act (FDCPA) and consumer rights expert. Generate a JSON object with debt collection rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "fdcpa-rights|cease-and-desist|debt-validation|statute-of-limitations|wage-garnishment|bank-levy|property-liens|harassment-prohibited|state-protections|sue-collector", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 debt collection rights topics for ${location}: 1) FDCPA rights overview — who is covered; what collectors can and cannot do; first contact rules; 2) Cease-and-desist letter — how to write one; certified mail; what happens after; collector rights post-cease; 3) Debt validation rights — right to request validation within 30 days; what collector must provide; what happens if they can't validate; 4) Statute of limitations in ${location} — time limits by debt type (credit card, medical, auto); zombie debt; what resets the clock; 5) Wage garnishment in ${location} — federal exemption (75% of disposable income); ${location} specific exemptions; head of household exemptions; how to stop; 6) Bank account levy in ${location} — how a levy works; exempt income (SS, disability, child support) in account; claiming exemptions; 7) Property liens in ${location} — how judgment liens work; homestead exemption in ${location}; lien on primary residence; 8) Prohibited harassment — calling times; frequency of calls; threatening language; false representations; 9) ${location} state debt collection protections — ${location} state FDCPA equivalent; stronger protections than federal; licensing requirements for collectors; 10) Suing debt collectors — FDCPA private right of action; $1,000 per violation; actual damages; attorney fees; how to find FDCPA attorney. Include consumerfinance.gov and 1-855-411-2372.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Debt collection error:", error);
      res.status(500).json({ error: "Failed to get debt collection info" });
    }
  });

  // Rideshare Rights
  app.post("/api/civic/rideshare", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `rideshare:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a rideshare regulation and gig economy law expert. Generate a JSON object with rideshare/gig transportation rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "driver-classification|passenger-rights|driver-earnings|surge-pricing|deactivation-rights|insurance-requirements|background-checks|accessibility-rights|local-regulations|turo-peer-rental", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 rideshare topics for ${location}: 1) Driver classification in ${location} — independent contractor vs. employee debate; CA AB5/Prop 22; what ${location} law says; pending legislation; 2) Passenger rights when using rideshare — right to see driver info; cancellation policy; rating systems; right to a safe ride; 3) Driver earnings transparency in ${location} — upfront pay disclosure (now required in many cities); earnings guarantees; how to calculate true earnings after expenses; 4) Surge pricing rules in ${location} — price gouging laws; ${location} emergency surge caps; consumer disclosure requirements; 5) Driver deactivation rights — platform deactivation process; appeal procedures; no-notice deactivations; California AB2293 worker protections; 6) Insurance requirements in ${location} — rideshare insurance gap (Period 1/2/3 coverage); ${location} TNC insurance mandate; personal auto policy exclusions; 7) Background check requirements — ${location} fingerprint vs. name-based checks; frequency; what disqualifies; 8) Accessibility rights for disabled passengers — ADA requirements; service animal rights; wheelchair-accessible vehicle requirements; 9) ${location} local TNC regulations — city permit requirements; airport access; congestion pricing zones; medallion displacement; 10) Peer-to-peer car rental (Turo/HyreCar) in ${location} — insurance during rental period; host liability; ${location} regulations; income tax implications. Include ${location} CPUC/PUC website if applicable.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Rideshare error:", error);
      res.status(500).json({ error: "Failed to get rideshare info" });
    }
  });

  // Anti-SLAPP
  app.post("/api/civic/anti-slapp", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `anti-slapp:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a First Amendment and anti-SLAPP law expert. Generate a JSON object with anti-SLAPP protections for ${location}.
Return: { "info": [ { "topic": "...", "type": "what-is-slapp|anti-slapp-law|special-motion|protected-speech|fee-shifting|public-participation|online-reviews|media-defendants|activist-protection|filing-response", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 anti-SLAPP topics for ${location}: 1) What is a SLAPP lawsuit — definition; how corporations use SLAPPs to silence critics; common plaintiffs and targets; chilling effect; 2) ${location} anti-SLAPP statute — does ${location} have an anti-SLAPP law? Strength of the law (weak/moderate/strong); comparison to federal SPEAK FREE Act; 3) Special motion to strike in ${location} — how to file; deadline; stay of discovery; burden-shifting analysis; 4) Protected speech and activities — speech on public issues; petitioning the government; religious exercise; artistic expression; 5) Fee-shifting provisions — if you win anti-SLAPP motion, plaintiff pays your attorney fees; mandatory vs. discretionary; 6) Public participation protections — attending public meetings; testifying; writing to elected officials; filing complaints; 7) Online reviews and Yelp/Google posts — SLAPP suits targeting negative reviews; ${location} anti-SLAPP applying to reviews; how to respond if sued; 8) Media and journalist protections — reporter's privilege; shield laws in ${location}; newsgathering protections; 9) Activist and advocacy protections — environmental activists; community organizing; picket/protest speech; 10) How to respond if served with a SLAPP in ${location} — immediate steps; anti-SLAPP motion timeline; find a First Amendment attorney; EFF and ACLU resources. Include rcfp.org and eff.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Anti-SLAPP error:", error);
      res.status(500).json({ error: "Failed to get anti-SLAPP info" });
    }
  });

  // Social Media Rights
  app.post("/api/civic/social-media-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `social-media-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a digital rights and social media law expert. Generate a JSON object with social media rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "section-230|content-moderation|account-bans|government-blocking|employer-monitoring|student-speech|data-privacy|platform-appeals|defamation-online|first-amendment-limits", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 social media rights topics for ${location}: 1) Section 230 and platform immunity — what it means; why platforms can moderate freely; current debate and proposed reforms; 2) Content moderation and your posts — no legal right to remain on a private platform; terms of service enforcement; appeals processes; 3) Account bans and suspensions — platform appeal procedures; data portability rights; account recovery; alternatives; 4) Government officials blocking you — First Amendment violation when officials block constituents on official accounts; Knight v. Trump; how to challenge blocking; 5) Employer monitoring of social media in ${location} — ${location} employer right to monitor; NLRA protection for concerted activity; what you can safely post; 6) Student speech online in ${location} — Mahanoy Area School District v. B.L. (2021); school authority limits over off-campus speech; ${location} student speech law; 7) Social media data privacy in ${location} — CCPA/CPRA (CA); right to delete; right to know what's collected; ${location} data privacy law; 8) Platform appeals — how to effectively appeal content removal or account suspension; documentation; escalation paths; 9) Online defamation — what constitutes defamation; opinion vs. fact; public vs. private figure standards; how to respond to false statements; 10) First Amendment limits online — what speech is NOT protected (threats, incitement, fraud) even on private platforms. Include eff.org and aclu.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Social media rights error:", error);
      res.status(500).json({ error: "Failed to get social media rights info" });
    }
  });

  // Medical Debt
  app.post("/api/civic/medical-debt", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `medical-debt:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a medical billing and consumer debt rights expert. Generate a JSON object with medical debt rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "billing-errors|charity-care|no-surprises-act|debt-collection-rules|credit-reporting|negotiating-bills|financial-assistance|balance-billing|state-protections|bankruptcy-option", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 medical debt topics for ${location}: 1) Common billing errors — duplicate charges, upcoding, unbundling; how to get itemized bill; audit checklist; 2) Hospital charity care in ${location} — nonprofit hospitals required to provide financial assistance; income thresholds (usually 200-400% FPL); how to apply; deadline to apply; 3) No Surprises Act (2022) — bans unexpected out-of-network bills from ER and in-network facilities; independent dispute resolution; Good Faith Estimates; 4) Medical debt collection rules — FDCPA protections; medical debt validation; time limits; right to dispute; 5) Medical debt and credit reporting — CFPB 2025 rule removing medical debt from credit reports; FCRA rights; disputing medical collections; 6) Negotiating medical bills in ${location} — how to request financial review; typical settlement ranges (20-60%); payment plans; medical billing advocates; 7) State and local financial assistance in ${location} — ${location} state medical assistance programs; hospital financial assistance programs; pharmaceutical assistance; 8) Balance billing protections in ${location} — ${location} state surprise billing law; emergency vs. non-emergency; in-network vs. out-of-network; 9) ${location} specific medical debt protections — ${location} state laws on medical debt; statute of limitations; income-based caps on medical debt; 10) Medical bankruptcy in ${location} — medical debt as discharge-able debt; Chapter 7 vs. 13; exemptions; alternatives before filing. Include cms.gov/nosurprises and consumerfinance.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Medical debt error:", error);
      res.status(500).json({ error: "Failed to get medical debt info" });
    }
  });

  // Parent Rights in Schools
  app.post("/api/civic/parent-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `parent-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a K-12 education law and parent rights expert. Generate a JSON object with parent rights in public schools for ${location}.
Return: { "info": [ { "topic": "...", "type": "school-records-ferpa|opt-out-rights|curriculum-transparency|library-books|discipline-rights|due-process|religious-accommodations|school-meals|transfer-rights|parent-councils", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 parent rights topics for ${location}: 1) FERPA school records rights — right to inspect and correct; what is in a student's record; timeline for school response; right to add statement of disagreement; 2) Opt-out rights in ${location} — standardized testing opt-out; sex education opt-out; survey opt-out; directory information opt-out; ${location} specific opt-out laws; 3) Curriculum transparency in ${location} — ${location} law on textbook/curriculum review; right to inspect instructional materials; notification requirements; 4) Library books and materials in ${location} — right to petition removal/addition; book challenge process; school board review; First Amendment limits on book banning; 5) Student discipline rights in ${location} — suspension: due process required for 10+ days; expulsion hearings; manifestation determination for IEP students; corporal punishment status in ${location}; 6) Due process for major discipline — right to hearing; right to have evidence reviewed; right to appeal; alternative educational placement during suspension; 7) Religious accommodations in ${location} schools — released time for religious instruction; absence for religious holidays; student prayer rights; teacher neutrality; 8) Free and reduced school meals in ${location} — eligibility thresholds; how to apply; confidentiality; ${location} universal free meal programs; 9) School transfer and choice rights in ${location} — open enrollment law; magnet schools; charter schools; inter-district transfers; McKinney-Vento for homeless students; 10) Parent advisory councils and governance in ${location} — Title I parent advisory committees; school site councils; PTSA rights; how to access school board meetings. Include ed.gov/ferpa.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Parent rights error:", error);
      res.status(500).json({ error: "Failed to get parent rights info" });
    }
  });

  // Credit Report Rights
  app.post("/api/civic/credit-report", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `credit-report:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a Fair Credit Reporting Act (FCRA) and consumer credit expert. Generate a JSON object with credit report rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "free-credit-report|dispute-errors|credit-freeze|credit-lock|fraud-alert|collection-accounts|score-factors|adverse-action|tenant-screening|state-protections", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 credit report rights topics for ${location}: 1) Free credit reports — AnnualCreditReport.com (free weekly through 2025+); three bureaus (Equifax, Experian, TransUnion); what's in your report; specialty reports (ChexSystems, LexisNexis); 2) Disputing errors under FCRA — 30-day investigation requirement; right to add 100-word statement; re-insertion protections; suing for willful violations; 3) Security/credit freeze — free at all bureaus; how to place, lift, and manage; different from credit lock; best identity theft protection; 4) Credit lock vs. freeze — lock can be lifted instantly; freeze more legally protected; Experian/Equifax offer free locks; pros and cons; 5) Fraud alerts — initial (1 year), extended (7 years for ID theft victims), active duty (1 year); free; one bureau must notify others; 6) Collection accounts on your report — 7-year reporting limit; paid vs. unpaid; pay for delete; medical debt removed under CFPB 2025 rule; zombie debt; 7) Credit score factors — payment history (35%), utilization (30%), length (15%), mix (10%), new credit (10%); how to improve; free scores; 8) Adverse action rights — right to free report if denied credit, housing, or employment; right to know which bureau; timeframe to request; 9) Tenant screening report rights — FCRA applies; free copy if denied housing; dispute tenant screening errors; CRAs that specialize in rental screening; 10) ${location} specific credit protections — ${location} state credit reporting laws; statute of limitations on debt; additional state freeze rights. Include AnnualCreditReport.com and CFPB consumerfinance.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Credit report error:", error);
      res.status(500).json({ error: "Failed to get credit report info" });
    }
  });

  // Bail System
  app.post("/api/civic/bail-system", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `bail-system:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a criminal justice and pretrial rights expert. Generate a JSON object with bail system information for ${location}.
Return: { "info": [ { "topic": "...", "type": "bail-bonds|cash-bail|own-recognizance|pretrial-detention|bail-hearing-rights|excessive-bail|bail-reform|alternatives-to-bail|bail-fund|detention-appeal", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 bail system topics for ${location}: 1) How bail bonds work in ${location} — bail bondsman fee (10-15% non-refundable); co-signer liability; collateral; license requirements; 2) Cash bail vs. commercial bail in ${location} — paying cash directly to court vs. using bondsman; return of cash bail; alternatives; 3) Own Recognizance (OR) release in ${location} — how to request OR; factors judges consider; supervised release conditions; 4) Pretrial detention rights in ${location} — right to bail hearing promptly; how long can you be held without bail hearing; 5) Your rights at a bail hearing in ${location} — right to counsel; presenting evidence; factors under ${location} bail statute; ability-to-pay analysis; 6) 8th Amendment excessive bail — constitutional prohibition; how to challenge excessive bail; Pugh v. Rainwater; 7) Bail reform in ${location} — has ${location} reformed bail? Risk assessment tools; NJ, IL, DC examples; current status; 8) Alternatives to monetary bail in ${location} — electronic monitoring; check-ins; pretrial services; GPS; supervised release; 9) Community bail funds in ${location} — how bail funds work; national bail fund network; eligibility; how to access; 10) Appealing pretrial detention in ${location} — bail review hearing; state appellate review; habeas corpus petition; public defender role. Include bailfundnetwork.org and aclu.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Bail system error:", error);
      res.status(500).json({ error: "Failed to get bail system info" });
    }
  });

  // Worker Cooperatives
  app.post("/api/civic/worker-cooperatives", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `worker-cooperatives:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a worker cooperative and cooperative business law expert. Generate a JSON object with worker cooperative information for ${location}.
Return: { "info": [ { "topic": "...", "type": "what-is-a-coop|forming-a-coop|coop-law|financing|worker-buyouts|member-rights|tax-benefits|coop-federations|conversion-process|examples", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 worker cooperative topics for ${location}: 1) What is a worker cooperative — worker-owned, democratically governed; one member one vote; profit sharing; how it differs from LLC/corporation; 2) Forming a worker coop in ${location} — ${location} cooperative corporation statute; articles of incorporation; bylaws; membership agreements; timeline; 3) ${location} cooperative law — specific cooperative statute in ${location}; if none, alternative entity types (LLC, benefit corp); multi-stakeholder coops; 4) Financing a worker coop in ${location} — CDFI lenders; SBA loans for coops; state cooperative development funds; member equity; patient capital; 5) Worker buyouts of existing businesses in ${location} — succession planning; financing a buyout; employee stock ownership plans (ESOPs) vs. coops; local programs; 6) Member rights in a worker coop — voting rights; patronage dividends; internal capital accounts; dispute resolution; exit rights; 7) Tax benefits of worker coops — Section 1042 rollover for sellers; patronage deductions; per-unit retain allocations; Subchapter T; 8) Cooperative federations and support in ${location} — USFWC; regional coop development organizations; ${location} specific support; NCEO for ESOPs; 9) Converting a business to worker ownership in ${location} — succession planning; valuation; financing structure; technical assistance; 10) Examples of successful worker coops near ${location} — sector-by-sector examples; how they got started; lessons learned. Include workers.coop and usfwc.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Worker cooperatives error:", error);
      res.status(500).json({ error: "Failed to get worker cooperative info" });
    }
  });

  // Traffic Violations
  app.post("/api/civic/traffic-violations", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `traffic-violations:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a traffic law and driver's rights expert. Generate a JSON object with traffic violation rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "fight-speeding-ticket|photo-radar|red-light-camera|driving-record|points-system|traffic-school|license-suspension|commercial-cdl|dui-charges|dmv-hearing", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 traffic violation topics for ${location}: 1) How to fight a speeding ticket in ${location} — contesting in court; requesting calibration records; officer's failure to appear; procedural defenses; 2) Photo radar speed cameras in ${location} — does ${location} use photo radar? Are tickets enforceable? Who is liable (owner vs. driver)? How to contest; 3) Red-light cameras in ${location} — ${location} red-light camera law; right to contest; constitutional challenges; vendor contracts; 4) Driving record in ${location} — how to get your record; how long violations stay; out-of-state violations; employers checking records; 5) ${location} points system — how many points for each violation; points leading to suspension; how to check your points; 6) Traffic school in ${location} — eligibility; how to request; cost; effect on insurance; online vs. in-person; 7) License suspension rights in ${location} — due process hearing rights; hardship/restricted license; reinstatement requirements; out-of-state license holders; 8) CDL/commercial driver violations in ${location} — stricter standards; personal vehicle violations affecting CDL; FMCSA consequences; how to protect your CDL; 9) DUI/DWI in ${location} — BAC limits; administrative vs. criminal; implied consent; license suspension timeline; defenses; 10) DMV hearing rights in ${location} — APS/administrative per se hearing; how to request; right to representation; preparing your case. Include ${location} DMV website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Traffic violations error:", error);
      res.status(500).json({ error: "Failed to get traffic violation info" });
    }
  });

  // Real Estate Scams
  app.post("/api/civic/real-estate-scams", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `real-estate-scams:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a real estate fraud and consumer protection expert. Generate a JSON object with real estate scam protections for ${location}.
Return: { "info": [ { "topic": "...", "type": "wire-fraud|deed-theft|predatory-lending|title-fraud|fake-listings|foreclosure-rescue|bait-and-switch|flipping-fraud|equity-stripping|report-fraud", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 real estate fraud topics for ${location}: 1) Wire fraud in real estate — email interception; fake wiring instructions; FBI IC3; how to verify wire instructions safely; 2) Deed theft / deed fraud in ${location} — how criminals transfer your title without consent; ${location} county recorder free fraud alerts; title insurance; 3) Predatory lending in ${location} — loan flipping; balloon payments; yield spread premiums; steering to high-cost loans; CFPB complaints; 4) Title fraud in ${location} — fake title companies; uninsured closings; ALTA best practices; title insurance protection; 5) Fake rental listings and rental scams in ${location} — Google maps/Craigslist fake listings; never wire rent; in-person verification; 6) Foreclosure rescue scams in ${location} — upfront fee scams; deed transfer "rescue"; HUD-approved counseling as free alternative; 7) Bait-and-switch in real estate advertising — fair housing advertising rules; UDAP violations; reporting to ${location} real estate board; 8) Illegal property flipping fraud — inflated appraisals; straw buyers; mortgage fraud; FBI Real Estate Fraud Unit; 9) Equity stripping in ${location} — sale-leaseback scams targeting seniors; predatory refinancing; HOEPA protections; 10) How to report real estate fraud in ${location} — FBI IC3, FTC, HUD OIG 1-800-347-3735, ${location} AG, ${location} real estate licensing board. Include HUD OIG and IC3.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Real estate scams error:", error);
      res.status(500).json({ error: "Failed to get real estate scam info" });
    }
  });

  // Deed Restrictions
  app.post("/api/civic/deed-restrictions", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `deed-restrictions:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a real estate and property law expert. Generate a JSON object with deed restriction and CC&R information for ${location}.
Return: { "info": [ { "topic": "...", "type": "covenants-ccrs|racially-restrictive-covenants|challenging-restrictions|hoa-enforcement|variance-process|solar-access-rights|fence-restrictions|short-term-rental-bans|commercial-use-limits|expiration-rules", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 deed restriction topics for ${location}: 1) CC&Rs (Covenants, Conditions and Restrictions) — what they are; how to find yours; who enforces them; running with the land; 2) Racially restrictive covenants in ${location} — void under Fair Housing Act/Shelley v. Kraemer; ${location} law allowing removal from public record; how to have your deed updated; 3) Challenging deed restrictions in ${location} — changed conditions doctrine; unreasonable restrictions; violation by grantor; court action; 4) HOA enforcement of deed restrictions in ${location} — notice and cure periods; fines; foreclosure risk; due process requirements; ${location} HOA law; 5) Variance process in ${location} — request a variance from a specific restriction; HOA amendment vote; who has authority; 6) Solar panel rights vs. deed restrictions in ${location} — many states prohibit restrictions on solar panels (CA, TX, FL, NY); ${location} solar access law; 7) Fence and landscaping restrictions — height limits; material requirements; historic district rules; neighbor disputes; 8) Short-term rental (Airbnb) bans in deed restrictions — enforceability in ${location}; HOA power to ban; zoning vs. deed restriction interaction; 9) Home business and commercial use restrictions — work from home rights; home occupation permits vs. deed restrictions; what triggers enforcement; 10) Expiration and amendment of deed restrictions in ${location} — Marketable Title Acts; sunset clauses; how many owners must vote to amend; ${location} specific rules. Include ${location} county recorder website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Deed restrictions error:", error);
      res.status(500).json({ error: "Failed to get deed restriction info" });
    }
  });

  // Tenant Organizing
  app.post("/api/civic/tenant-organizing", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `tenant-organizing:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a tenant rights and housing organizing expert. Generate a JSON object with tenant organizing information for ${location}.
Return: { "info": [ { "topic": "...", "type": "tenant-union-formation|rent-strike-rights|collective-bargaining|retaliation-protections|just-cause-eviction|building-wide-issues|hoa-alternatives|national-organizations|legal-support|media-and-pressure", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 tenant organizing topics for ${location}: 1) Forming a tenant union in ${location} — legal right to organize; how to form; no formal registration required; building-level vs. city-wide; 2) Rent strike rights in ${location} — legal requirements before striking (usually: written notice, escrow account, specific legal grounds); when it's legal; risks; 3) Collective bargaining with landlord in ${location} — does ${location} require landlords to negotiate with tenant unions? Good-faith bargaining; master lease agreements; 4) Anti-retaliation protections for organizing in ${location} — ${location} law on retaliation for union activity; eviction protection; First Amendment rights; 5) Just cause eviction and organizing in ${location} — does ${location} have just cause eviction protection? How organizing relates to eviction rights; 6) Addressing building-wide issues through organizing — code violations, heat, water, pests affecting whole building; collective complaints to housing court; 7) Tenant association vs. HOA alternatives — informal vs. formal structures; tenant association bylaws; dues and governance; 8) National and ${location} tenant organizations — National Tenant Union Federation; ${location} statewide organizations; legal support organizations; 9) Legal support for tenant organizers in ${location} — legal aid; housing rights clinics; tenant lawyers who do union work; 10) Media and political pressure tactics in ${location} — city council testimony; media outreach; social media; effective pressure campaigns. Include tenantsunion.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Tenant organizing error:", error);
      res.status(500).json({ error: "Failed to get tenant organizing info" });
    }
  });

  // Kinship Care
  app.post("/api/civic/kinship-care", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `kinship-care:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a kinship care and child welfare law expert. Generate a JSON object with kinship caregiver rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "relative-placement|kinship-foster|legal-guardianship|kinship-adoption|subsidized-guardianship|benefits-for-kinship|educational-rights|healthcare-for-child|reunification-vs-permanency|support-programs", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 kinship care topics for ${location}: 1) Relative placement preference in ${location} — ASFA and federal requirement to consider relatives first; how to notify CPS you want the child; home study waiver options; 2) Kinship foster care in ${location} — becoming a licensed kinship foster parent; monthly board rate; support services; license requirements; 3) Legal guardianship for kinship caregivers in ${location} — LGBTQ+/non-relative caregivers; probate court vs. juvenile court; guardianship vs. custody; 4) Kinship adoption in ${location} — relinquishing parental rights; preferred placement for adoption; subsidized adoption vs. kinship guardianship; 5) Subsidized Guardianship Program (SGP/KinGAP) in ${location} — monthly stipend similar to foster care; Medicaid for child; eligibility; how to apply; 6) Benefits for kinship caregivers in ${location} — TANF child-only grants; food stamps for child; WIC; CCAP childcare assistance; kinship navigator program; 7) Educational rights for children in kinship care — McKinney-Vento school stability rights; school enrollment without custody papers; IEP rights; 8) Healthcare access for children in kinship care — Medicaid for foster/kinship children; CHIP; medical consent laws in ${location}; 9) Reunification vs. permanency planning — your role in case plan; timelines under ASFA (12-15 months); sibling placement rights; 10) Kinship support programs in ${location} — kinship navigator program; support groups; respite care; Grandfamilies.org. Include grandfamilies.org and childwelfare.gov/kinship.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Kinship care error:", error);
      res.status(500).json({ error: "Failed to get kinship care info" });
    }
  });

  // Airline Rights
  app.post("/api/civic/airline-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `airline-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a DOT airline passenger rights expert. Generate a JSON object with airline passenger rights relevant to travelers from ${location}.
Return: { "info": [ { "topic": "...", "type": "involuntary-bumping|voluntary-bumping|delay-compensation|cancellation-refund|baggage-rights|tarmac-delay|disability-rights|dot-complaint|price-transparency|credit-card-protection", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 airline rights topics: 1) Involuntary bumping — DOT mandated compensation up to $1,550; written denial of boarding required; same-day rebooking required; 2) Voluntary bumping — right to negotiate; get everything in writing; meal vouchers and hotel; understand actual value of compensation offered; 3) Delay compensation — DOT 2024 final rule: automatic cash refunds for significant delays (domestic: 3h, international: 6h); what airlines owe; 4) Cancellation refunds — automatic cash refund right (not just vouchers) for all airline-cancelled flights; 20 business day deadline; 5) Baggage rights — DOT limits airline liability ($3,800 domestic); delayed vs. lost procedures; fee transparency; carry-on rights; 6) Tarmac delay rule — 3 hours domestic, 4 hours international maximum before passengers must be deplaned; food and water after 2 hours; 7) Disability rights under ACAA — wheelchair assistance, seating accommodations, service animals, battery-powered wheelchair rules; how to file complaint; 8) DOT complaint process — airconsumer.dot.gov; what happens after filing; airline response requirement; FAA safety complaints; 9) Airfare price transparency — DOT full-fare advertising rule; ancillary fee disclosure; 24-hour free cancellation right on any ticket booked 7+ days out; 10) Credit card travel protections — trip cancellation/interruption coverage; delayed baggage coverage; dispute rights for non-performance; which cards offer best protections. Include airconsumer.dot.gov and 1-202-366-2220.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Airline rights error:", error);
      res.status(500).json({ error: "Failed to get airline rights info" });
    }
  });

  // Government Contracts
  app.post("/api/civic/government-contracts", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `government-contracts:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a government procurement and small business contracting expert. Generate a JSON object with government contracting information for ${location}.
Return: { "info": [ { "topic": "...", "type": "federal-contracting|state-local-bids|small-biz-set-asides|minority-certifications|sam-registration|prevailing-wage|prompt-payment|protest-rights|subcontracting|local-preference", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 government contracting topics for ${location}: 1) Federal contracting basics — SAM.gov registration (free, required); NAICS codes; capability statement; USASpending.gov to find opportunities; 2) ${location} state and local bidding — how to find ${location} state procurement opportunities; ${location} state procurement portal; local government bids; bid thresholds; 3) Small business set-asides — 23% federal small business goal; HUBZone; 8(a) program; WOSB; SDVOSB; definitions and size standards; 4) Minority and disadvantaged certifications in ${location} — DBE (Disadvantaged Business Enterprise); MBE; SBE; ${location} state certifications; mutual recognition; 5) SAM.gov registration — step-by-step; required documents; free (no fees to third parties); renewal annually; DUNS vs. UEI; 6) Prevailing wage requirements (Davis-Bacon) — federal construction contracts over $2,000; ${location} state prevailing wage law; covered work classifications; 7) Prompt Payment Act — federal agencies must pay within 30 days; interest on late payments; ${location} state prompt payment law for public contracts; 8) Bid protest rights — GAO protest (federal); Court of Federal Claims; ${location} state protest procedures; deadlines; 9) Subcontracting on government contracts — small business subcontracting plans; flow-down clauses; payment rights; ${location} local subcontracting requirements; 10) Local preference programs in ${location} — does ${location} city/county give preference to local businesses? Percentage preferences; how to qualify. Include sam.gov and sbdc.net.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Government contracts error:", error);
      res.status(500).json({ error: "Failed to get government contract info" });
    }
  });

  // Hospital Billing
  app.post("/api/civic/hospital-billing", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `hospital-billing:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a healthcare billing and patient rights expert. Generate a JSON object with hospital billing rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "surprise-billing-act|charity-care|itemized-bill-rights|negotiating-bills|medical-debt-rights|collection-protections|insurance-appeals|prior-auth-rights|price-transparency|nonprofit-hospital", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 hospital billing topics for ${location}: 1) No Surprises Act (2022) — balance billing ban for emergency services and out-of-network providers at in-network facilities; IDR process; what to do if billed illegally; 2) Charity care / financial assistance in ${location} — nonprofit hospitals must provide financial assistance (IRS 501(r)); income thresholds; how to apply; ${location} state charity care requirements; 3) Right to itemized bill — you have the right to request an itemized bill; how to review for errors; common billing errors; 4) Negotiating hospital bills in ${location} — always negotiate (hospitals do it); medical billing advocates; payment plans; income-based discounts; 5) Medical debt rights in ${location} — CFPB rules on medical debt credit reporting (under $500 cannot appear on credit reports, 2024); statute of limitations on medical debt in ${location}; 6) Collection protections for medical debt in ${location} — nonprofit hospitals cannot sue or report to credit bureaus without first offering financial assistance; ${location} state protections; 7) Insurance appeals in ${location} — internal appeal (30-60 day deadline); external independent review (IRO); ${location} state external review law; 8) Prior authorization rights in ${location} — GOLD CARDA Act; appeal rights; emergency overrides; ${location} state prior auth reform laws; 9) Price transparency rights — hospitals must post prices (CMS rule 2021); how to use shoppable services list; healthcare bluebook; 10) Nonprofit hospital charity care obligations — IRS Form 990; community benefit requirement; how to report non-compliance. Include patientadvocate.org and cms.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Hospital billing error:", error);
      res.status(500).json({ error: "Failed to get hospital billing info" });
    }
  });

  // Tolls
  app.post("/api/civic/tolls", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `tolls:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a transportation and toll road rights expert. Generate a JSON object with toll road rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "state-toll-authority|ezpass-ipass|disputing-tolls|rental-car-tolls|low-income-discounts|toll-by-mail|violations-and-fines|license-suspension|congestion-pricing|appeal-process", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 toll topics for ${location}: 1) ${location} toll authority — which agency manages tolls in ${location}? Major toll roads/bridges; how to pay; official website to avoid scam sites; 2) E-ZPass / I-Pass / SunPass interoperability — which transponders work in ${location}; where to get one; discount vs. cash toll rates; 3) Disputing a toll charge in ${location} — how to contest an incorrect toll; evidence to provide; timeline; 4) Rental car toll charges — rental companies charge administrative fees ($15-25/day) on top of actual tolls; how to use personal transponder; 5) Low-income toll discounts in ${location} — does ${location} offer income-based discounts? How to apply; qualifying criteria; 6) Toll-by-mail in ${location} — license plate billing process; response timeline; how to pay without transponder; 7) Toll violations and fines in ${location} — what triggers violation notices; fine amounts; late payment penalties; 8) License suspension for unpaid tolls in ${location} — when does ${location} suspend registration or license for toll debt? Amnesty programs; 9) Congestion pricing in ${location} — does ${location} use congestion pricing? NYC congestion pricing zone; variable rate toll systems; 10) Appeal process for toll violations in ${location} — how to appeal; what evidence helps; administrative hearing process; court appeal. Include ${location} toll authority official website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Tolls error:", error);
      res.status(500).json({ error: "Failed to get toll info" });
    }
  });

  // Grandparents Rights
  app.post("/api/civic/grandparents-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `grandparents-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a family law expert specializing in grandparents' rights. Generate a JSON object with grandparents' rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "visitation-statute|custody-standard|troxel-limitation|standing-to-petition|when-parents-disagree|grandparent-adoption|dependency-cases|military-family|step-grandparents|mediation", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 grandparents' rights topics for ${location}: 1) ${location} grandparent visitation statute — what law governs grandparent visitation in ${location}? Who can petition? What must be shown?; 2) Best interests of child standard in ${location} — factors the court weighs; relationship history; prior caretaking role; 3) Troxel v. Granville limitation — Supreme Court requires special weight to fit parents' decisions; how ${location} courts apply this; burden of proof; 4) Who has standing to petition in ${location} — relationship requirements; prior visitation history; grandparent as prior caretaker; 5) When parents disagree with each other — stronger case when one parent supports visitation; divorcing families; 6) Grandparent adoption in ${location} — when can grandparents adopt? Parental rights termination required; kinship adoption preferences; 7) Dependency/CPS cases in ${location} — grandparents as preferred placement; ASFA requirements; kinship foster care; reunification vs. adoption; 8) Military family protections — when parent deployed; Servicemembers Civil Relief Act effects on custody; grandparent standing; 9) Step-grandparents and non-biological grandparents in ${location} — legal standing; in loco parentis doctrine; 10) Mediation before litigation — family mediation to resolve disputes; avoid adversarial court process; preserve relationships. Include ${location} family court resources.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Grandparents rights error:", error);
      res.status(500).json({ error: "Failed to get grandparents rights info" });
    }
  });

  // Restorative Justice
  app.post("/api/civic/restorative-justice", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `restorative-justice:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a criminal justice reform and restorative justice expert. Generate a JSON object with restorative justice programs for ${location}.
Return: { "info": [ { "topic": "...", "type": "diversion-programs|victim-offender-mediation|community-conferencing|circle-sentencing|school-rj|juvenile-rj|drug-courts|mental-health-courts|community-service|how-to-access", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 restorative justice topics for ${location}: 1) Diversion programs in ${location} — pre-arrest/pre-trial diversion; who is eligible; how to request; impact on criminal record; 2) Victim-offender mediation in ${location} — voluntary process; trained facilitators; what happens; outcomes (restitution, apology, accountability); 3) Community conferencing in ${location} — group process including families and community members; when used; how to access; 4) Circle sentencing in ${location} — indigenous-origin process; peacemaking circles; how courts use it; 5) School-based restorative justice in ${location} — alternatives to suspension; restorative circles in schools; ${location} state education department guidance; 6) Juvenile restorative justice in ${location} — teen court; youth accountability boards; sealing juvenile records after RJ completion; 7) Drug courts in ${location} — eligibility; what participation requires; graduation requirements; record outcomes; 8) Mental health courts in ${location} — diversion for mental illness; competency restoration; treatment requirements; GAINS Center; 9) Community service sentencing in ${location} — when offered; hour requirements; approved organizations; completion verification; 10) How to access RJ programs in ${location} — ask public defender; contact DA office; nonprofit RJ organizations in ${location}; RJOY and National Institute of Justice resources. Include ojjdp.gov and restorativejustice.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Restorative justice error:", error);
      res.status(500).json({ error: "Failed to get restorative justice info" });
    }
  });

  // Crypto Rights
  app.post("/api/civic/crypto-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `crypto-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a cryptocurrency law and consumer protection expert. Generate a JSON object with cryptocurrency rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "federal-regulation|state-law|tax-obligations|crypto-fraud|exchange-rights|defi-risks|nft-rights|cbdc|mining-rules|bankruptcy-crypto", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 cryptocurrency topics for ${location}: 1) Federal crypto regulation — SEC vs CFTC jurisdiction; which cryptos are securities; Howey test; registration requirements; 2) ${location} state crypto law — money transmitter license; BitLicense equivalent; ${location} DFPI or financial regulator rules; 3) Crypto tax obligations — IRS Form 8949; every trade is taxable; staking rewards as income; cost basis methods; 4) Crypto fraud and scams — rug pulls, pig butchering, fake exchanges; how to report: FTC, IC3, SEC, ${location} AG; recovery options; 5) Exchange rights in ${location} — account termination rights; asset recovery process if exchange fails; SIPC does NOT cover crypto; 6) DeFi risks and regulations — unregulated status; rug pull liability; smart contract risks; anonymous founders; 7) NFT rights — IP ownership vs. token ownership distinction; NFT fraud; tax treatment as collectibles; 8) CBDC — Central Bank Digital Currency; US FedNow vs digital dollar; privacy concerns; ${location} legislative activity; 9) Crypto mining rules in ${location} — energy use regulations; zoning for mining operations; ${location} mining ordinances; noise regulations; 10) Bankruptcy and crypto — exchange bankruptcy (FTX/Celsius): filing proof of claim; crypto as property in bankruptcy estate; tax implications of losses. Include IC3.gov and sec.gov/tcr.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Crypto rights error:", error);
      res.status(500).json({ error: "Failed to get crypto rights info" });
    }
  });

  // Lemon Law
  app.post("/api/civic/lemon-law", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `lemon-law:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a consumer protection and lemon law expert. Generate a JSON object with lemon law rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "state-lemon-law|federal-magnuson-moss|qualifying-defects|repair-attempts|buyback-refund|used-car-lemons|arbitration-program|dealer-fraud|as-is-sales|how-to-file", "description": "...", "stateRule": "...", "yourRight": "...", "url": "...", "phone": "..." } ] }
Include 10 lemon law topics for ${location}: 1) ${location} lemon law — what vehicles are covered? Mileage/time limits; new vs. used; leased vehicles; 2) Federal Magnuson-Moss Warranty Act — federal warranty law applies to all states; attorney fees provision; implied warranty of merchantability; 3) Qualifying defects in ${location} — must substantially impair use, value, or safety; cosmetic defects typically excluded; what qualifies; 4) Number of repair attempts required in ${location} — how many attempts for same defect? How many total days out of service? ${location} specific threshold; 5) Buyback/refund rights in ${location} — full refund (purchase price minus mileage deduction) OR replacement vehicle; who calculates offset; 6) Used car lemons in ${location} — does ${location} cover used cars? Federal implied warranty; certified pre-owned (CPO) coverage; 7) ${location} arbitration program — mandatory arbitration before lawsuit? BBB Auto Line or state program; how to prepare your case; 8) Dealer fraud vs. lemon law — odometer rollback, salvage title concealment, prior damage — separate claims under state consumer fraud law; 9) "As-is" sales — can dealers waive warranty? Limits on as-is sales for consumer protection; 10) How to file a lemon law claim in ${location} — certified mail to manufacturer; arbitration demand; lawsuit in ${location} courts; statute of limitations. Include NHTSA complaints: nhtsa.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Lemon law error:", error);
      res.status(500).json({ error: "Failed to get lemon law info" });
    }
  });

  // Smoking Ordinances
  app.post("/api/civic/smoking-ordinances", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `smoking-ordinances:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public health law and smoking ordinance expert. Generate a JSON object with smoking and vaping rules for ${location}.
Return: { "info": [ { "topic": "...", "type": "workplace-ban|restaurant-bar-ban|outdoor-restrictions|apartment-smoking|vaping-ecig|cannabis-smoking|secondhand-smoke-rights|hotel-rights|tenant-protections|cessation-resources", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 smoking ordinance topics for ${location}: 1) Workplace smoking ban in ${location} — state clean indoor air act; enforcement; employer obligations; exemptions; 2) Restaurant and bar smoking ban in ${location} — ${location} law; local ordinance variations; hookah bar exemptions; 3) Outdoor smoking restrictions in ${location} — parks, beaches, bus stops, building entrances; local ${location} ordinances; distance requirements; 4) Apartment and multi-unit housing smoking rules in ${location} — HUD public housing smoking ban (2018); private landlord policies; smoke-free lease addendum; 5) Vaping and e-cigarettes in ${location} — does ${location} treat vaping same as smoking in public places? FDA regulation; PACT Act; 6) Cannabis smoking rules in ${location} — where can you legally consume cannabis in ${location}? Consumption lounges; outdoor rules; housing rules; 7) Secondhand smoke rights in ${location} — if neighbor's smoke enters your apartment; health code violation; lease remedies; 8) Hotel and accommodation smoking rights in ${location} — most hotels 100% smoke-free; rights if exposed; ADA implications; 9) Tenant protections against landlord smoking in ${location} — landlord cannot smoke in common areas; enforcing no-smoking lease clauses; breaking lease due to smoke; 10) Free cessation resources in ${location} — 1-800-QUIT-NOW national quitline; ${location} state quitline; Medicaid cessation coverage; free NRT programs. Include 1-800-784-8669.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Smoking ordinances error:", error);
      res.status(500).json({ error: "Failed to get smoking ordinance info" });
    }
  });

  // Arbitration Rights
  app.post("/api/civic/arbitration", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `arbitration:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a consumer and employment arbitration law expert. Generate a JSON object with forced arbitration rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "mandatory-arbitration|class-action-waiver|opt-out-rights|consumer-arbitration|employment-arbitration|arbitration-fees|appeal-rights|state-protections|aaa-jams-rules|how-to-use", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 arbitration topics for ${location}: 1) What is mandatory arbitration — forced arbitration clauses in consumer and employment contracts; FAA (Federal Arbitration Act); why companies use them; 2) Class action waivers — most mandatory arbitration clauses ban class actions; AT&T v. Concepcion; Epic Systems v. Lewis; 3) Opt-out rights — many companies allow opting out within 30–60 days; how to identify and use opt-out clause; template opt-out letter; 4) Consumer arbitration rights — AAA Consumer Due Process Protocol; JAMS minimum standards; arbitrator neutrality requirements; how to demand arbitration; 5) Employment arbitration in ${location} — EFAA 2022 (you can opt out of forced arbitration for sexual assault/harassment claims); NLRA labor rights; 6) Arbitration fees in ${location} — companies usually pay for arbitration (if consumer rules apply); AAA consumer filing fee cap $200; what happens if you can't afford fees; 7) Appeal rights in arbitration — very limited grounds to vacate award; "manifest disregard" standard; court review limitations; 8) ${location} state protections against arbitration — does ${location} limit forced arbitration? (CA, NJ have strong protections); PAGA exception in CA; 9) AAA and JAMS rules — demand letter requirements; arbitrator selection process; discovery limitations; evidence rules; 10) When to use arbitration vs. court — small claims court usually exempt from arbitration clauses; statute of limitations still applies; strategic considerations. Include adr.org (AAA) and jamsadr.com.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Arbitration error:", error);
      res.status(500).json({ error: "Failed to get arbitration info" });
    }
  });

  // Pest Control / Habitability
  app.post("/api/civic/pest-control", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `pest-control:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a tenant and habitability rights expert. Generate a JSON object with pest control and habitability rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "landlord-duty|bedbug-law|mold-rights|rodent-infestation|pesticide-disclosure|rent-withholding|repair-deduct|health-code-complaint|section-8-inspection|move-out-rights", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 pest and habitability topics for ${location}: 1) Landlord duty to provide habitable unit in ${location} — implied warranty of habitability; pest infestations violate it; written notice requirements; 2) Bedbug law in ${location} — does ${location} have specific bedbug disclosure law? Landlord notification timeline; inspection requirements; tenant rights when bedbugs found; 3) Mold rights in ${location} — toxic mold health risks; landlord duty to remediate; ${location} mold disclosure law; how to document; 4) Rodent/cockroach infestation rights in ${location} — reporting to health department; health code violations; timeline for landlord action; 5) Pesticide disclosure in ${location} — right to know what pesticides are used; FIFRA federal law; state notification requirements; re-entry intervals; 6) Rent withholding / rent escrow in ${location} — can you legally withhold rent? Exact steps required to avoid eviction; escrow programs; 7) Repair-and-deduct in ${location} — allowed in ${location}? Dollar limits; written notice first; what qualifies; 8) Health code complaint in ${location} — how to file anonymous complaint with housing/health department; inspector access rights; retaliation protections; 9) Section 8 / HCV inspection standards — HQS inspection requirements; what fails inspection; tenant rights when voucher unit fails; 10) Move-out rights when unit is uninhabitable — constructive eviction; breaking lease without penalty; getting security deposit back; displacement assistance. Include local health department contact.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Pest control error:", error);
      res.status(500).json({ error: "Failed to get pest control info" });
    }
  });

  // Prisoner Rights
  app.post("/api/civic/prisoner-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `prisoner-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a prisoners' rights and constitutional law expert. Generate a JSON object with incarcerated persons' rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "eighth-amendment|conditions-of-confinement|medical-care|solitary-confinement|religious-rights|grievance-process|legal-access|mail-phone-rights|prea-protections|reentry-planning", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 prisoner rights topics for ${location}: 1) Eighth Amendment (cruel and unusual punishment) — Estelle v. Gamble; deliberate indifference standard; excessive force; 2) Conditions of confinement in ${location} — food, water, shelter, sanitation, reasonable safety; unconstitutional overcrowding; 3) Medical and mental health care rights — Eighth Amendment requires "adequate" care; how to demand care; filing complaints; ${location} DOCR standards; 4) Solitary confinement in ${location} — ${location} laws limiting solitary; UN Mandela Rules (15-day limit); how to challenge; 5) Religious rights in prison (RLUIPA) — Religious Land Use and Institutionalized Persons Act; strong protection; diet, worship, religious items; 6) Grievance process in ${location} — PLRA exhaustion requirement; how to properly exhaust; keeping records; time limits; 7) Legal access rights (Bounds v. Smith) — right to courts; law library access; legal mail protections; attorney-client privilege; 8) Mail and phone rights — inspection vs. censorship; attorney mail is privileged; phone rates; restrictions; 9) PREA protections — zero tolerance; how to report sexual abuse; PREA hotline; retaliation protections; 10) Reentry planning in ${location} — discharge planning rights; ID documents upon release; Medicaid reinstatement; reentry services in ${location}. Include ACLU Prison Project: aclu.org/prison and PREA hotline 1-800-4-NO-ABUSE.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Prisoner rights error:", error);
      res.status(500).json({ error: "Failed to get prisoner rights info" });
    }
  });

  // Selective Service
  app.post("/api/civic/selective-service", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `selective-service:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a Selective Service and military draft law expert. Generate a JSON object with Selective Service registration requirements for ${location}.
Return: { "info": [ { "topic": "...", "type": "who-must-register|how-to-register|deadline|consequences|conscientious-objector|noncitizen-rules|benefits-affected|women-registration|disability-exemption|draft-process", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 Selective Service topics for ${location}: 1) Who must register in ${location} — male citizens and immigrants ages 18–25; exceptions; dual citizens; 2) How to register — online at sss.gov; at post office; automatic FAFSA registration; state driver's license registration; 3) Registration deadline — within 30 days of 18th birthday; late registration possible until age 26; 4) Consequences of not registering — cannot get federal student aid, federal jobs, citizenship for immigrants; felony charge (rarely prosecuted); 5) Conscientious objector status in ${location} — must document sincere beliefs BEFORE potential draft; religious and non-religious grounds; 6) Noncitizen registration rules — undocumented immigrants, green card holders, most visa holders must register; who is exempt; 7) Federal benefits affected by non-registration — Pell grants, federal student loans, federal job training, federal jobs, citizenship; 8) Women and Selective Service — current law (not required for women) vs. congressional proposals; court cases; 9) Disability and medical exemptions — registration still required but medical deferment in actual draft; process for deferment; 10) How the draft process works — lottery system; order of call; physical/mental examination; deferments and exemptions in active draft. Include sss.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Selective service error:", error);
      res.status(500).json({ error: "Failed to get selective service info" });
    }
  });

  // Public Comments
  app.post("/api/civic/public-comments", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `public-comments:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an administrative law and civic participation expert. Generate a JSON object with public comment and rulemaking participation opportunities for ${location}.
Return: { "info": [ { "topic": "...", "type": "notice-comment|how-to-comment|federal-register|state-rulemaking|effective-comments|public-hearings|eis-scoping|local-planning|impact-of-comments|find-open-rules", "description": "...", "stateRule": "...", "howTo": "...", "url": "...", "phone": "..." } ] }
Include 10 public comment topics for ${location}: 1) Notice and comment rulemaking — APA Section 553; agencies must publish proposed rules and accept public comments; legally binding process; 2) How to comment effectively — specific, factual, original comments carry more weight than form letters; structure: identify yourself, state position, provide evidence; 3) Federal Register and Regulations.gov — how to search for open rules on regulations.gov; subscribe to agency alerts; comment deadline tracking; 4) ${location} state rulemaking process — ${location} Administrative Procedure Act equivalent; state agency rules; where to find proposed ${location} rules; 5) Writing effective public comments — lead with impact, use data, explain real-world effects, avoid policy arguments only; example structure; 6) Attending public hearings and town halls in ${location} — local government meetings; speaking time limits; how to sign up for public comment; 7) Environmental Impact Statement (EIS) scoping in ${location} — NEPA comment opportunities; projects near ${location}; how to request scoping meetings; 8) Local planning and zoning comments in ${location} — planning commission meetings; variance hearings; general plan updates; how to comment on specific projects; 9) Impact and follow-up — agencies must respond to substantive comments in final rule; how to track whether your comment influenced the outcome; 10) Finding currently open rules and comment periods — Regulations.gov search; ${location} state register; local government agendas. Include regulations.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Public comments error:", error);
      res.status(500).json({ error: "Failed to get public comment info" });
    }
  });

  // Cybersecurity
  app.post("/api/civic/cybersecurity", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `cybersecurity:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a cybersecurity law and consumer protection expert. Generate a JSON object with cybersecurity rights and resources for ${location}.
Return: { "info": [ { "topic": "...", "type": "data-breach-rights|credit-freeze|report-cybercrime|ransomware|phishing|state-privacy-law|healthcare-breach|government-hacking|iot-security|children-online", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 cybersecurity topics for ${location}: 1) Data breach notification rights in ${location} — companies must notify you within how many days? What info triggers notification? ${location} breach law specifics; 2) Free credit freeze — freeze at Equifax, Experian, TransUnion (free under FCRA); thaw process; fraud alert vs. freeze; 3) Reporting cybercrime in ${location} — IC3.gov (FBI), local FBI field office, ${location} AG cybercrime unit; 4) Ransomware — what to do if you or your employer is hit; don't pay (usually); report to CISA and FBI; 5) Phishing scams — how to report: FTC reportfraud.ftc.gov, forward to spam@uce.gov; recovering from phishing; 6) ${location} consumer data privacy law — does ${location} have a comprehensive privacy law (like CCPA in CA, CPA in CO)? Key rights; 7) Healthcare data breach (HIPAA) — breach notification requirements; how to file complaint with HHS OCR; 8) Government hacking and Section 1030 (CFAA) — computer fraud law; when government can hack; your rights in investigation; 9) IoT and smart home security in ${location} — state IoT security laws; default password rules; 10) Children's online privacy (COPPA) in ${location} — under 13 protections; parents' rights to access/delete data; how to report. Include CISA.gov and IC3.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Cybersecurity error:", error);
      res.status(500).json({ error: "Failed to get cybersecurity info" });
    }
  });

  // Intern Rights
  app.post("/api/civic/intern-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `intern-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a labor law and internship rights expert. Generate a JSON object with intern and unpaid internship rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "paid-vs-unpaid|dol-primary-beneficiary|minimum-wage|harassment-protections|workers-comp|nda-limits|academic-credit|non-compete|federal-interns|state-protections", "description": "...", "stateRule": "...", "yourRight": "...", "url": "...", "phone": "..." } ] }
Include 10 intern rights topics for ${location}: 1) Paid vs. unpaid internships — when must an internship be paid? For-profit companies must pay unless intern is the "primary beneficiary"; 2) DOL 7-factor primary beneficiary test — all 7 factors to determine if unpaid internship is legal; most common violations; 3) Minimum wage rights for interns in ${location} — if entitled to pay, must receive at least ${location} minimum wage; back pay if unpaid illegally; 4) Anti-harassment protections for interns in ${location} — does ${location} law explicitly cover unpaid interns? (NY, CA, IL, DC do; federal Title VII may not cover unpaid interns); 5) Workers' compensation for interns in ${location} — paid interns covered; unpaid interns usually NOT covered; what to do if injured; 6) NDA limits for interns — NDAs are generally enforceable but cannot cover illegal activity; "garden leave" provisions; 7) Academic credit and internships — using academic credit as substitute for pay is generally not legal alone; school must also be the beneficiary; 8) Non-compete agreements for interns in ${location} — generally unenforceable; FTC rule (if in effect) on non-competes; 9) Federal government internship rights — USAJOBS Pathways program; Hatch Act political activity restrictions for federal interns; 10) ${location} specific intern protections — any state laws specifically covering interns; ${location} AG labor enforcement. Include WHD.dol.gov and 1-866-487-9243.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Intern rights error:", error);
      res.status(500).json({ error: "Failed to get intern rights info" });
    }
  });

  // Housing Discrimination
  app.post("/api/civic/housing-discrimination", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `housing-discrimination:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a fair housing law expert. Generate a JSON object with housing discrimination rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "fair-housing-act|protected-classes|steering|redlining|source-of-income|disability-accommodation|familial-status|how-to-file|hud-complaint|state-law", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 fair housing topics for ${location}: 1) Fair Housing Act of 1968 — prohibits discrimination in sale, rental, and financing of housing; covers advertising too; 2) Federal protected classes — race, color, national origin, religion, sex, familial status, disability; 3) Steering in ${location} — illegal practice of directing buyers/renters to particular neighborhoods based on protected class; how to identify and report; 4) Redlining and lending discrimination in ${location} — HMDA data: are loans denied at higher rates in certain neighborhoods? CFPB enforcement; 5) Source of income discrimination in ${location} — does ${location} protect Section 8/housing voucher holders? List of states that do; 6) Disability accommodation in ${location} — mandatory reasonable accommodation and modification; emotional support animal rights; landlord cannot charge extra for service animals; 7) Familial status protection — protection for families with children under 18; exceptions: 55+ senior housing; 8) How to file a fair housing complaint in ${location} — HUD complaint (free, 1 year deadline) vs. private lawsuit (2 years); 9) HUD fair housing complaint process — investigation timeline; conciliation vs. ALJ hearing vs. federal court; 10) ${location} fair housing laws — does ${location} add protected classes (sexual orientation, gender identity, source of income, citizenship)? ${location} human rights commission. Include hud.gov/fairhousing and 1-800-669-9777.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Housing discrimination error:", error);
      res.status(500).json({ error: "Failed to get housing discrimination info" });
    }
  });

  // Gun Violence Prevention
  app.post("/api/civic/gun-violence-prevention", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `gun-violence-prevention:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public health and gun violence prevention expert. Generate a JSON object with gun violence prevention resources for ${location}.
Return: { "info": [ { "topic": "...", "type": "background-checks|ghost-guns|red-flag-reporting|domestic-violence-guns|community-intervention|buyback-programs|safe-storage-laws|shooting-survivor-resources|advocacy-orgs|research-data", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 gun violence prevention topics for ${location}: 1) Universal background checks in ${location} — does ${location} require background checks for private sales and gun shows? Federal NICS system; 2) Ghost guns (unserialized) in ${location} — state regulations on privately made firearms; ATF rule on serialization; 3) Red flag/ERPO reporting in ${location} — can you report someone in crisis? Who can file? How quickly does it work?; 4) Domestic violence and guns in ${location} — federal Lautenberg Amendment: DV misdemeanor conviction = federal gun prohibition; ${location} state DV surrender laws; 5) Community violence intervention (CVI) programs in ${location} — credible messenger programs, hospital-based violence intervention; evidence base; 6) Gun buyback programs in ${location} — no-questions-asked buybacks; effectiveness debate; upcoming events; 7) Safe gun storage laws in ${location} — child access prevention (CAP) laws; storage requirements; free gun locks (Project Childsafe); 8) Resources for shooting survivors in ${location} — trauma-informed care; victim compensation funds; Everytown Survivor Network; 9) Gun violence prevention advocacy organizations in ${location} — Moms Demand Action, Brady Campaign, Everytown, Giffords; local chapters; 10) Gun violence data for ${location} — Gun Violence Archive, CDC WISQARS data; how to use data for advocacy. Include gunviolencearchive.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Gun violence prevention error:", error);
      res.status(500).json({ error: "Failed to get gun violence prevention info" });
    }
  });

  // DMV Rights
  app.post("/api/civic/dmv-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `dmv-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a DMV and motor vehicle law expert. Generate a JSON object with driver and vehicle rights information for ${location}.
Return: { "info": [ { "topic": "...", "type": "license-requirements|id-card|real-id|suspension-appeal|sr-22|title-transfer|registration|lemon-law|autonomous-vehicles|undocumented-license", "description": "...", "stateRule": "...", "howTo": "...", "fee": "...", "url": "...", "phone": "..." } ] }
Include 10 DMV topics for ${location}: 1) Driver's license requirements in ${location} — age, tests required (written, vision, road), fees, graduated license for teens; 2) State ID card in ${location} — who can get one, documents required, cost, uses; 3) REAL ID compliance in ${location} — REAL ID required for domestic flights/federal buildings since May 2025; how to upgrade; 4) License suspension appeal in ${location} — administrative hearing request deadline (critical!); hardship/occupational license; 5) SR-22 certificate in ${location} — not insurance, just proof; when required; how long to maintain; cost impact on premiums; 6) Vehicle title transfer in ${location} — when buying/selling a car; forms needed; deadline to avoid penalties; 7) Vehicle registration in ${location} — fees, emissions/smog test requirements, annual renewal; late fees; 8) ${location} Lemon Law — how many repair attempts trigger lemon status; refund vs. replacement; how to file; 9) Autonomous/self-driving vehicles in ${location} — current rules for AVs; testing, liability, registration; 10) Driver's license for undocumented residents in ${location} — does ${location} allow undocumented residents to obtain a driver's license? Which license type? Include ${location} DMV website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("DMV rights error:", error);
      res.status(500).json({ error: "Failed to get DMV rights info" });
    }
  });

  // Lobbying Ethics
  app.post("/api/civic/lobbying-ethics", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `lobbying-ethics:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a government ethics and lobbying law expert. Generate a JSON object with lobbying and ethics rules for ${location}.
Return: { "info": [ { "topic": "...", "type": "what-is-lobbying|disclosure-rules|citizen-lobbying|revolving-door|gift-rules|ethics-complaints|dark-money|grassroots-lobbying|foreign-agent|local-ethics", "description": "...", "stateRule": "...", "howTo": "...", "url": "...", "phone": "..." } ] }
Include 10 lobbying/ethics topics for ${location}: 1) What is lobbying — professional advocacy to influence legislation or regulations; who must register; federal LDA thresholds; 2) ${location} lobbying disclosure rules — who must register as a lobbyist in ${location}; quarterly reporting; compensation disclosure; 3) Citizen lobbying — any citizen can contact their representative; this is NOT regulated lobbying; how to be effective; 4) Revolving door in ${location} — cooling-off periods for former officials/legislators who become lobbyists; federal 1-year ban for members; 5) Gift rules for officials in ${location} — what gifts/meals can officials legally accept from lobbyists? ${location} gift limits; 6) How to file an ethics complaint in ${location} — state ethics commission; House/Senate Ethics Committees; anonymous reporting; 7) Dark money and 501(c)(4)s — political spending without donor disclosure; IRS rules on social welfare organizations; 8) Grassroots lobbying in ${location} — organizing constituents to contact legislators; disclosure when paid; 9) FARA — Foreign Agents Registration Act; must register if lobbying for foreign government/entity; 10) ${location} local ethics rules — city/county ethics commissions; conflict of interest disclosures; public official financial disclosures. Include OpenSecrets.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Lobbying ethics error:", error);
      res.status(500).json({ error: "Failed to get lobbying ethics info" });
    }
  });

  // Nonprofit Rights
  app.post("/api/civic/nonprofit-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `nonprofit-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a nonprofit law and charity regulation expert. Generate a JSON object with nonprofit and charity law information for ${location}.
Return: { "info": [ { "topic": "...", "type": "501c3-basics|starting-nonprofit|board-duties|financial-transparency|political-activity|state-registration|donor-rights|charity-fraud|dissolution|fiscal-sponsorship", "description": "...", "stateRule": "...", "howTo": "...", "url": "...", "phone": "..." } ] }
Include 10 nonprofit topics for ${location}: 1) 501(c)(3) basics — tax-exempt status; public charity vs. private foundation; deductibility of donations; annual Form 990 requirement; 2) Starting a nonprofit in ${location} — incorporate as nonprofit corporation under ${location} law + apply for federal 501(c)(3); Form 1023 vs 1023-EZ; IRS processing time; 3) Board fiduciary duties — duty of care, loyalty, and obedience; personal liability risks; D&O insurance; 4) Financial transparency requirements — Form 990 is public (ProPublica Nonprofit Explorer); ${location} audit requirements based on revenue; 5) Political activity limits — 501(c)(3)s cannot endorse candidates; limited lobbying allowed (5% rule); issue advocacy vs. electioneering; 6) ${location} charity registration — most states require charities to register before soliciting donations; ${location} filing requirements; 7) Donor rights — donors may request financial info; restricted vs. unrestricted gifts; written acknowledgment for gifts over $250; 8) Charity fraud in ${location} — reporting to ${location} Attorney General's charity office; IRS Form 13909 complaint; warning signs; 9) Nonprofit dissolution in ${location} — how to properly wind down; assets must go to another 501(c)(3); IRS final Form 990; 10) Fiscal sponsorship in ${location} — umbrella organization for projects not yet incorporated; due diligence; fee structures. Include IRS.gov/charities and ProPublica Nonprofit Explorer.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Nonprofit rights error:", error);
      res.status(500).json({ error: "Failed to get nonprofit rights info" });
    }
  });

  // HOA Rights
  app.post("/api/civic/hoa-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `hoa-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a homeowners association law expert. Generate a JSON object with HOA rights and protections for homeowners in ${location}.
Return: { "info": [ { "topic": "...", "type": "hoa-authority|cc-and-rs|board-elections|assessment-disputes|fine-process|meeting-rights|records-access|foreclosure-risk|state-protections|dispute-resolution", "description": "...", "stateRule": "...", "yourRight": "...", "url": "...", "phone": "..." } ] }
Include 10 HOA topics for ${location}: 1) HOA legal authority in ${location} — CC&Rs are binding contracts; HOA is governed by state law and its own governing documents; what HOAs can and cannot enforce; 2) CC&Rs (Covenants, Conditions &amp; Restrictions) in ${location} — how to read them; which rules override state law (answer: state law wins); amendment process; 3) Board elections in ${location} — right to vote and run for HOA board; quorum requirements; election fraud remedies; 4) Assessment disputes in ${location} — right to receive an itemized budget; attend budget meetings; challenge special assessments; 5) Fine process due process in ${location} — notice requirement; hearing before fining; cure period; max fines under ${location} law; 6) Right to attend HOA meetings in ${location} — open meeting requirements; executive session limits; notice requirements; 7) Financial records access in ${location} — right to inspect HOA books; annual financial statement; 990 requirement; 8) HOA foreclosure risk in ${location} — can HOA foreclose for unpaid dues? Super-lien status in ${location}; redemption rights; 9) ${location} HOA reform laws — recent legislative changes; caps on fines, parking rules, flag/sign display laws, solar panel rights; 10) Dispute resolution in ${location} — internal dispute process; state mediation; small claims court; attorney general complaints. Include CAI (Community Associations Institute) resources.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("HOA rights error:", error);
      res.status(500).json({ error: "Failed to get HOA rights info" });
    }
  });

  // Vaccine Policy
  app.post("/api/civic/vaccine-policy", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `vaccine-policy:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public health law expert. Generate a JSON object with vaccine policy and exemption information for ${location}.
Return: { "info": [ { "topic": "...", "type": "school-requirements|medical-exemption|religious-exemption|philosophical-exemption|employer-mandate|healthcare-worker|vaccine-injury-compensation|waiver-process|travel-vaccines|state-registry", "description": "...", "stateRule": "...", "howTo": "...", "url": "...", "phone": "..." } ] }
Include 10 vaccine policy topics for ${location}: 1) School immunization requirements in ${location} — required vaccines for K-12, childcare; which vaccines are mandated; 2) Medical exemption process in ${location} — doctor must certify; school/childcare form; CDC recognized contraindications; 3) Religious exemption in ${location} — is it available? Written statement required? What triggers review?; 4) Philosophical/personal belief exemption in ${location} — is it available? (only ~17 states allow this); how to file; 5) Employer vaccine mandates in ${location} — healthcare workers, federal contractors; EEOC religious/medical accommodation process; 6) Healthcare worker vaccination rules in ${location} — flu, hepatitis B, COVID-19 requirements for hospital staff; 7) National Vaccine Injury Compensation Program (VICP) — how to file a claim; covered vaccines; compensation amounts; hrsa.gov/vicp; 8) How to apply for a vaccine exemption waiver in ${location} — school waiver form, deadlines, annual vs. permanent; 9) Travel vaccine recommendations — CDC recommended vaccines for common international travel; where to get travel vaccines in ${location}; 10) ${location} immunization registry (IIS) — opt-in or opt-out; how to get your vaccination records. Include CDC immunization schedules.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Vaccine policy error:", error);
      res.status(500).json({ error: "Failed to get vaccine policy info" });
    }
  });

  // Surveillance Rights
  app.post("/api/civic/surveillance-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `surveillance-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civil liberties and digital rights attorney. Generate a JSON object with government surveillance rights for residents of ${location}.
Return: { "info": [ { "topic": "...", "type": "cctv-cameras|facial-recognition|license-plate-readers|cell-phone-tracking|social-media-monitoring|drone-surveillance|stingray-devices|warrant-requirements|opt-out-rights|local-ban", "description": "...", "stateRule": "...", "yourRight": "...", "url": "...", "phone": "..." } ] }
Include 10 surveillance rights topics for ${location}: 1) Public CCTV cameras in ${location} — right to film in public places; can police demand you stop filming?; 2) Facial recognition in ${location} — has ${location} banned or regulated facial recognition? ACLU CCOPS ordinances; 3) Automatic license plate readers (ALPRs) in ${location} — how long is data retained? Can you opt out? Public records request for your plate; 4) Cell phone location tracking — Carpenter v. United States (2018) requires warrant for historical location data; cell tower dumps; 5) Social media monitoring by law enforcement in ${location} — undercover social media accounts; First Amendment implications; 6) Drone surveillance rules in ${location} — FAA regulations + state drone privacy laws; warrant requirement for persistent aerial surveillance; 7) Stingray/IMSI-catcher devices in ${location} — fake cell towers used by police to intercept communications; warrant requirements in ${location}; 8) 4th Amendment warrant requirements — what triggers a warrant for surveillance; exceptions (emergency, plain view, consent); 9) Opt-out and data deletion rights in ${location} — state privacy laws (CCPA in CA); right to request deletion of data; 10) Local surveillance bans in ${location} — which cities/counties have banned facial recognition or other surveillance. Include EFF.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Surveillance rights error:", error);
      res.status(500).json({ error: "Failed to get surveillance rights info" });
    }
  });

  // Petition Rights
  app.post("/api/civic/petition-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `petition-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a First Amendment and civil liberties attorney. Generate a JSON object with petition, assembly, and protest rights for ${location}.
Return: { "info": [ { "topic": "...", "type": "free-assembly|protest-permits|counter-protest|online-petition|government-petition|sidewalk-canvassing|free-speech-zones|police-interaction|civil-disobedience|redress-of-grievances", "description": "...", "stateRule": "...", "yourRight": "...", "url": "...", "phone": "..." } ] }
Include 10 petition/assembly topics for ${location}: 1) Right to assemble in ${location} — 1st Amendment protects peaceful assembly on public property; time/place/manner restrictions must be content-neutral; 2) Protest permit requirements in ${location} — when is a permit required? (large marches, sound amplification, street closures); how to apply; 3) Counter-protest rights — right to counter-protest exists but must stay separate from the permitted event; police duties; 4) Online petitions and Change.org — do online petitions have legal effect? When do they matter (corporate vs. government targets); 5) Petitioning government in ${location} — how to submit a formal petition to city council, state legislature; petition to redress grievances is constitutionally protected; 6) Sidewalk canvassing and signature gathering in ${location} — rights in public areas; restrictions near polling places; private property limitations; 7) Free speech zones in ${location} — constitutionality contested; must be narrowly tailored; recent court cases; 8) Interacting with police during protests in ${location} — you have the right to record; don't physically resist; invoke right to remain silent if arrested; 9) Civil disobedience — knowingly breaking a law as political protest; accepting legal consequences; legal defense strategies; 10) Right to petition government for redress of grievances in ${location} — attend public comment, write officials, file legal petitions. Include ACLU.org and NLG.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Petition rights error:", error);
      res.status(500).json({ error: "Failed to get petition rights info" });
    }
  });

  // Border Rights
  app.post("/api/civic/border-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `border-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an immigration and civil liberties attorney. Generate a JSON object with border and checkpoint rights for people near ${location}.
Return: { "info": [ { "topic": "...", "type": "port-of-entry|interior-checkpoint|phone-search|100-mile-zone|citizenship-question|customs-search|asylum-process|cbp-complaint|legal-representation|travel-documents", "description": "...", "stateRule": "...", "yourRight": "...", "url": "...", "phone": "..." } ] }
Include 10 border rights topics for ${location}: 1) Rights at ports of entry (airport/land border) — US citizens: must answer citizenship questions, may refuse other questions; non-citizens: may be denied entry; 2) Interior checkpoint rights near ${location} — USBP checkpoints up to 100 miles from border; you may state citizenship and refuse to answer more; 3) Phone and device searches at border — CBP can search devices at ports of entry without a warrant; after Alasaad (1st Cir 2021) basic search without warrant but advanced search requires reasonable suspicion; 4) The 100-mile border zone near ${location} — CBP claims expanded authority; affects 2/3 of US population; know your rights here; 5) Citizenship question — only US citizens are legally required to answer; others may remain silent (non-citizen consequences at border); 6) Customs and baggage search — CBP may search all luggage at entry; "border exception" to 4th Amendment; 7) Asylum process at the border — right to claim asylum at any port of entry or after crossing; credible fear interview; 8) Filing a CBP complaint in ${location} — CBP Office of Professional Responsibility; DHS civil rights complaint; ACLU reporting; 9) Right to legal representation — no right to government-appointed attorney for immigration; right to contact your attorney; 10) Travel documents for ${location} area travel — passport, passport card, REAL ID, trusted traveler programs (Global Entry, NEXUS). Include ACLU border rights resources.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Border rights error:", error);
      res.status(500).json({ error: "Failed to get border rights info" });
    }
  });

  // Payday Loans
  app.post("/api/civic/payday-loans", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `payday-loans:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a consumer financial protection expert. Generate a JSON object with payday loan and predatory lending protections for ${location}.
Return: { "info": [ { "topic": "...", "type": "state-law|rate-cap|cfpb-protections|military-protections|alternatives|debt-trap-cycle|collection-limits|predatory-lending|credit-union-options|complaint-process", "description": "...", "stateRule": "...", "action": "...", "url": "...", "phone": "..." } ] }
Include 10 topics for ${location}: 1) ${location} payday loan state law — is it legal? Loan amount cap, term limits, rollover rules; 2) APR cap in ${location} — does ${location} have an interest rate cap? (36% APR is the consumer protection standard); 3) CFPB protections — CFPB payday rule: lenders must assess ability to repay; complaint at consumerfinance.gov; 4) Military Lending Act — 36% APR cap for active duty military and dependents nationwide; 5) Alternatives to payday loans in ${location} — credit union PALs, 211 emergency funds, employer advances, earned wage access apps; 6) The debt trap cycle — how rollovers trap borrowers; average borrower takes 8 loans per year; 7) Collection limits in ${location} — payday lenders cannot garnish wages without a court judgment; state debt collection laws; 8) Predatory lending warning signs — upfront fees, no credit check, pressure tactics, auto-access to bank account; 9) Federal credit union payday alternative loans (PALs) in ${location} — max 28% APR, up to $2,000, 1–12 month terms; 10) How to file a complaint in ${location} against a payday lender — state banking regulator + CFPB. Include 1-855-411-2372.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Payday loans error:", error);
      res.status(500).json({ error: "Failed to get payday loan info" });
    }
  });

  // Solar Energy
  app.post("/api/civic/solar-energy", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `solar-energy:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a solar energy policy and consumer rights expert. Generate a JSON object with solar energy rights and incentives for ${location}.
Return: { "info": [ { "topic": "...", "type": "net-metering|solar-rights-law|hoa-restrictions|interconnection|federal-tax-credit|state-incentives|community-solar|battery-storage|utility-opposition|permitting", "description": "...", "stateRule": "...", "howToAccess": "...", "url": "...", "phone": "..." } ] }
Include 10 solar topics for ${location}: 1) Net metering in ${location} — does the utility credit you for excess solar power? Rate, cap, and current policy status; 2) Solar rights law in ${location} — does state law prevent HOAs from banning solar panels? Solar access rights; 3) HOA solar restrictions in ${location} — what can and cannot be restricted by HOA under ${location} law; 4) Interconnection process in ${location} — how to connect solar system to the grid; timeline and utility requirements; 5) Federal Investment Tax Credit (ITC) — 30% credit on solar installation cost through 2032 under Inflation Reduction Act; bonus credits for low-income areas; 6) ${location} state solar incentives — rebates, property tax exemption on solar, sales tax exemption; 7) Community solar in ${location} — subscribe to a community solar farm (for renters or those who can't install); 8) Battery storage incentives in ${location} — incentives for home battery storage (e.g., Tesla Powerwall); self-consumption rules; 9) Utility opposition tactics in ${location} — how utilities fight net metering and solar growth; how to participate in rate proceedings; 10) Solar permitting in ${location} — local permit requirements; SolarApp+ streamlined permitting; typical cost and timeline. Include dsireusa.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Solar energy error:", error);
      res.status(500).json({ error: "Failed to get solar energy info" });
    }
  });

  // Municipal Bonds
  app.post("/api/civic/muni-bonds", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `muni-bonds:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a municipal finance expert and government accountability advocate. Generate a JSON object with municipal bond and local government debt information for ${location}.
Return: { "info": [ { "topic": "...", "type": "what-are-muni-bonds|general-obligation|revenue-bonds|bond-measure-vote|tax-exempt-status|accountability|cafr-report|debt-limit|bond-rating|citizen-oversight", "description": "...", "localDetail": "...", "howToAccess": "...", "url": "...", "phone": "..." } ] }
Include 10 municipal bond topics for ${location}: 1) What are municipal bonds — debt issued by ${location} local governments to fund public projects; tax-exempt interest for investors; 2) General obligation bonds in ${location} — backed by tax revenue, require voter approval in most states; how to vote on them; 3) Revenue bonds in ${location} — repaid by project revenue (water, tolls, airports); no voter approval usually required; 4) How to vote on bond measures in ${location} — when they appear on ballot, how to research them; 5) Tax-exempt status — federal income tax exemption for muni bond interest; higher-income investors benefit most; 6) Government accountability for bond proceeds — how are bond proceeds tracked? Citizen oversight committees; 7) CAFR/ACFR report in ${location} — annual comprehensive financial report (public document); where to find ${location}'s ACFR; 8) ${location} debt limits — constitutional or statutory limits on how much local governments can borrow; what happens when limit is exceeded; 9) Bond credit ratings for ${location} — Moody's, S&P, Fitch ratings; what downgrades mean for taxpayers; 10) Citizen oversight of bond spending in ${location} — independent oversight committees, annual audits, how to get involved. Include emma.msrb.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Muni bonds error:", error);
      res.status(500).json({ error: "Failed to get municipal bond info" });
    }
  });

  // Wildlife Conservation
  app.post("/api/civic/wildlife-conservation", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `wildlife-conservation:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a wildlife conservation law expert. Generate a JSON object with wildlife protection and conservation laws for ${location}.
Return: { "info": [ { "topic": "...", "type": "endangered-species|migratory-birds|wildlife-trafficking|state-protected|hunting-conflict|habitat-protection|report-poaching|nuisance-wildlife|wildlife-rehab|citizen-science", "description": "...", "stateRule": "...", "whatToDo": "...", "url": "...", "phone": "..." } ] }
Include 10 wildlife conservation topics for ${location}: 1) Endangered species in ${location} — federally listed species in the region; ESA Section 7 consultation for government projects; 2) Migratory bird protections — Migratory Bird Treaty Act (MBTA) covers 1,000+ species; what is and isn't allowed under permits; 3) Wildlife trafficking laws in ${location} — state and federal penalties for trafficking protected species; CITES international treaty; 4) ${location} state protected species — species protected under ${location} state law beyond federal ESA; 5) Human-wildlife conflict in ${location} — coexistence strategies for common conflicts (deer, bears, coyotes, mountain lions, alligators); 6) Habitat protection in ${location} — critical habitat designations, wetland protections, conservation easements; 7) How to report poaching in ${location} — state game warden hotline, Operation Game Thief, USFWS tip line 1-844-FWS-TIPS; 8) Nuisance wildlife handling in ${location} — who to call, permitted trappers, what can/cannot be done without a permit; 9) Wildlife rehabilitation in ${location} — licensed wildlife rehabbers; what to do if you find injured wildlife; 10) Citizen science opportunities in ${location} — iNaturalist, eBird, Christmas Bird Count, wildlife monitoring programs. Include USFWS and ${location} state wildlife agency.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Wildlife conservation error:", error);
      res.status(500).json({ error: "Failed to get wildlife conservation info" });
    }
  });

  // Hunting and Fishing
  app.post("/api/civic/hunting-fishing", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `hunting-fishing:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a wildlife biologist and hunting/fishing regulation expert. Generate a JSON object with hunting and fishing regulations for ${location}.
Return: { "rules": [ { "topic": "...", "type": "license-requirements|season-dates|bag-limits|public-lands|private-land-access|poaching-reporting|tribal-rights|waterway-access|tag-system|youth-programs", "description": "...", "stateRule": "...", "howToAccess": "...", "cost": "...", "url": "...", "phone": "..." } ] }
Include 10 hunting/fishing topics for ${location}: 1) License requirements — who needs one, online purchase, reciprocity with neighboring states; 2) Season dates — deer, elk, waterfowl, turkey key dates; 3) Bag limits for common game species; 4) Public land hunting — BLM, National Forest, state game lands; 5) Private land access — Walk-In Areas program, No Trespassing rules; 6) Poaching tip line for ${location} — reward programs; 7) Tribal treaty rights near ${location}; 8) Waterway fishing access in ${location} — public access points, wade fishing rights; 9) Tag and lottery system for limited draw tags; 10) Youth hunting and fishing programs — free licenses, mentored hunts. Include ${location} state fish and wildlife agency website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rules: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Hunting fishing error:", error);
      res.status(500).json({ error: "Failed to get hunting/fishing info" });
    }
  });

  // Firearm Rights
  app.post("/api/civic/firearm-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `firearm-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a firearms law attorney. Generate a JSON object with firearm laws for ${location}.
Return: { "laws": [ { "topic": "...", "type": "purchase-rules|background-check|carry-permit|constitutional-carry|storage-laws|prohibited-persons|assault-weapons|red-flag-law|castle-doctrine|registration", "description": "...", "stateRule": "...", "whatToDo": "...", "url": "...", "phone": "..." } ] }
Include 10 firearm law topics for ${location}: 1) How to buy a firearm — FFL dealer, private sale rules, waiting period; 2) Background check — NICS, state point-of-contact; 3) Concealed carry permit — shall-issue vs may-issue, training requirements; 4) Constitutional carry — does ${location} allow permitless carry? Where is carry prohibited?; 5) Safe storage laws — child access prevention, liability for unsecured guns; 6) Prohibited persons under federal law — felons, domestic violence, mental health adjudications; 7) Assault weapons restrictions in ${location} — magazine limits, feature bans; 8) Red flag / ERPO in ${location} — who can petition, temporary removal; 9) Castle Doctrine and Stand Your Ground in ${location}; 10) Firearm registration — is it required? Serial number laws. Include ATF atf.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { laws: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Firearm rights error:", error);
      res.status(500).json({ error: "Failed to get firearm rights info" });
    }
  });

  // Apprenticeships
  app.post("/api/civic/apprenticeships", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `apprenticeships:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a workforce development expert and registered apprenticeship coordinator. Generate a JSON object with apprenticeship and trade training programs for ${location}.
Return: { "info": [ { "topic": "...", "type": "registered-apprenticeship|trade-unions|pre-apprenticeship|community-college|employer-programs|pay-while-training|journeyman-journey|women-minorities|finding-programs|state-resources", "description": "...", "stateDetail": "...", "howToApply": "...", "cost": "Free|Varies", "url": "...", "phone": "..." } ] }
Include 10 apprenticeship topics for ${location}: 1) What is a DOL Registered Apprenticeship — paid on-the-job training + classroom, journeyman card; 2) Union apprenticeships in ${location} — IBEW, UA, LIUNA, Carpenters; 3) Pre-apprenticeship programs — often free; 4) Community college trade programs near ${location} — HVAC, welding, automotive, CNC; 5) Non-union employer apprenticeships; 6) Pay during apprenticeship — starting 40–50% of journeyman, rising each year; 7) Path to journeyman in ${location} — years required, advancement; 8) Programs for women and minorities — Sister in Brotherhood, Helmets to Hardhats for veterans; 9) How to apply — apprenticeship.gov, ${location} State Apprenticeship Agency; 10) ${location} state incentives and resources. Include apprenticeship.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Apprenticeships error:", error);
      res.status(500).json({ error: "Failed to get apprenticeship info" });
    }
  });

  // Mediation ADR
  app.post("/api/civic/mediation-adr", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `mediation-adr:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a mediator and alternative dispute resolution (ADR) specialist. Generate a JSON object with mediation and dispute resolution resources for ${location}.
Return: { "info": [ { "topic": "...", "type": "community-mediation|court-mediation|arbitration|family-mediation|landlord-tenant-adr|workplace-mediation|small-claims-adr|neighborhood-dispute|restorative-justice|online-dispute", "description": "...", "stateDetail": "...", "howToAccess": "...", "cost": "Free|Sliding scale|Varies", "url": "...", "phone": "..." } ] }
Include 10 mediation/ADR topics for ${location}: 1) Community mediation centers — free or low-cost, neutral mediators; 2) Court-ordered mediation — many courts require it before trial; 3) Binding arbitration — faster than court, required by many contracts; 4) Family mediation — divorce, custody, child support; 5) Landlord-tenant mediation — deposits, repairs, lease disputes; 6) EEOC mediation for employment discrimination (free); 7) Small claims ADR — free mediators available on small claims day in ${location}; 8) Neighbor dispute resolution — noise, fences, trees; 9) Restorative justice — victim-offender dialogue, alternative to prosecution; 10) Online dispute resolution — eBay, BBB, ODR platforms. Include NAFCM nafcm.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Mediation ADR error:", error);
      res.status(500).json({ error: "Failed to get mediation ADR info" });
    }
  });

  // Bike Rights
  app.post("/api/civic/bike-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `bike-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a bicycle transportation attorney and cycling advocacy expert. Generate a JSON object with cyclist rights and bike laws for ${location}.
Return: { "rights": [ { "topic": "...", "type": "lane-rights|road-rules|sidewalk-rules|helmet-law|bike-theft|dooring|trail-access|e-bike-rules|bike-share|advocacy", "description": "...", "stateRule": "...", "howToExercise": "...", "url": "...", "phone": "..." } ] }
Include 10 cyclist rights topics for ${location}: 1) Lane rights — cyclists have full lane rights in ${location} state (except highways); right to "take the lane" for safety, 2) Road rules — stop signs, traffic signals, hand signals — same laws as cars in ${location}, 3) Sidewalk rules — is it legal to ride on sidewalks in ${location} city? (varies by city ordinance), 4) Helmet laws — does ${location} state/city require helmets? (under 18 in many states), 5) Bike theft prevention and recovery — register your bike serial number, report theft to ${location} PD, 6) Dooring — car door opened into cyclist is a violation in ${location} — how to file a claim, 7) Multi-use trail access in ${location} — local trail rights, speed limits, etiquette, 8) E-bike classification laws in ${location} — Class 1/2/3 rules, where each class is allowed, 9) Bike-share programs in ${location} — Lyft, Lime, Bird availability, helmet requirements, 10) Bike advocacy organizations in ${location} — how to advocate for better bike infrastructure, protected lanes. Include League of American Bicyclists bikeleague.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Bike rights error:", error);
      res.status(500).json({ error: "Failed to get bike rights info" });
    }
  });

  // Animal Rights
  app.post("/api/civic/animal-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `animal-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an animal welfare law expert and humane law enforcement specialist. Generate a JSON object with animal welfare laws and reporting for ${location}.
Return: { "rights": [ { "topic": "...", "type": "cruelty-reporting|fighting-ring|abandonment|dogfighting|pet-in-heat|livestock-welfare|hoarding|tenant-pet-rights|service-animal|wildlife-protection", "description": "...", "stateRule": "...", "howToReport": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 animal welfare topics for ${location}: 1) How to report animal cruelty in ${location} — local animal control, ASPCA, or sheriff if rural, 2) Dogfighting and cockfighting — federal felony + ${location} state felony; anonymous tip line, 3) Animal abandonment laws in ${location} — penalties for abandoning pets, 4) Outdoor pets in extreme weather — does ${location} have laws requiring shelter for outdoor pets (heat/cold thresholds)?, 5) Livestock welfare — USDA and ${location} agriculture dept oversight for farms, 6) Animal hoarding — when does "too many pets" become cruelty in ${location}? Who investigates?, 7) Tenant pet rights in ${location} — pet deposits, breed restrictions, service/assistance animal rights under FHA, 8) Service animals — ADA rights: dogs only, cannot be denied access anywhere, no fee or documentation required, 9) Wildlife protection — can you keep a wild animal in ${location}? Migratory Bird Treaty Act protections, 10) Best evidence to provide when reporting cruelty in ${location} — photos, dates, addresses. Include ASPCA aspca.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Animal rights error:", error);
      res.status(500).json({ error: "Failed to get animal rights info" });
    }
  });

  // Government Audit Rights
  app.post("/api/civic/gov-audit-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `gov-audit-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a government accountability and transparency expert. Generate a JSON object with government audit and accountability resources for ${location}.
Return: { "rights": [ { "topic": "...", "type": "financial-audit|performance-audit|citizen-request|inspector-general|whistleblower|grand-jury|gao-report|state-auditor|local-audit|online-databases", "description": "...", "stateProcess": "...", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 government accountability topics for ${location}: 1) What a financial audit covers — revenues, expenditures, compliance with budget in ${location} — annual audit required for most governments, 2) Performance audit — evaluates whether government programs are achieving intended results in ${location}, 3) How to request an audit of ${location} agency — contact ${location} state auditor or county auditor with specific concern, 4) Inspector General offices — independent watchdogs for federal and ${location} state agencies — how to file a complaint, 5) Whistleblower protection in ${location} — file complaint at OSC.gov or ${location} state equivalent if retaliated against, 6) County Grand Jury reports in ${location} — civil grand juries investigate local government; reports are public, 7) GAO (federal) reports — gao.gov hosts all federal performance audits; search by agency or topic, 8) ${location} State Auditor — name, website, how to contact for complaints about state agencies, 9) Local government audit — where to find ${location} city/county annual comprehensive financial report (ACFR), 10) Online spending databases — USASpending.gov (federal), ${location} transparent spending portal. Include GAO gao.gov and USASpending.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Gov audit rights error:", error);
      res.status(500).json({ error: "Failed to get gov audit rights info" });
    }
  });

  // Whistleblower
  app.post("/api/civic/whistleblower", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `whistleblower:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a whistleblower rights attorney and government fraud expert. Generate a JSON object with whistleblower protection and reporting information for ${location}.
Return: { "info": [ { "topic": "...", "type": "federal-protection|state-protection|osha-retaliation|false-claims-act|sec-reporting|irs-whistleblower|epa-reporting|healthcare-fraud|anonymous-tips|legal-help", "description": "...", "stateRule": "...", "howToReport": "...", "potentialReward": "...", "url": "...", "phone": "..." } ] }
Include 10 whistleblower topics for ${location}: 1) Federal whistleblower protections — over 50 federal statutes protect different types of reporters; key ones include SOX, Dodd-Frank, FCA, 2) ${location} state whistleblower protection law — does ${location} protect state/local government employee whistleblowers? Private sector employees?, 3) OSHA retaliation complaint — if employer retaliates for safety reporting in ${location}, file 11(c) complaint within 30 days at OSHA, 4) False Claims Act (Qui Tam) — report Medicare/Medicaid fraud, defense contractor fraud; reward 15–30% of government recovery, 5) SEC whistleblower program — report securities fraud; reward 10–30% of sanctions over $1M — submit at sec.gov/whistleblower, 6) IRS whistleblower — report tax cheats; reward up to 30% of recovered taxes — submit Form 211, 7) EPA environmental violations — report illegal dumping, permit violations in ${location} to EPA Region enforcement, 8) Healthcare fraud reporting — CMS fraud hotline, OIG hotline for Medicare/Medicaid fraud in ${location}, 9) Staying anonymous — FBI tip line, 211, state AG, anonymous reporting options that don't require name, 10) Legal help before reporting — attorney-client privilege protects your conversations; get advice before submitting documents. Include Government Accountability Project whistleblower.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Whistleblower error:", error);
      res.status(500).json({ error: "Failed to get whistleblower info" });
    }
  });

  // Urban Planning
  app.post("/api/civic/urban-planning", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `urban-planning:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an urban planner and land use attorney. Generate a JSON object with urban planning and zoning participation tools for ${location}.
Return: { "tools": [ { "topic": "...", "type": "general-plan|zoning-appeal|variance|conditional-use|environmental-review|public-comment|historic-preservation|density-bonus|annexation|planning-commission", "description": "...", "localProcess": "...", "howToParticipate": "...", "cost": "Free|Filing fee", "url": "...", "phone": "..." } ] }
Include 10 urban planning participation topics for ${location}: 1) General Plan — master land use blueprint for ${location}; how citizens can comment during updates (done every 5–10 years), 2) Zoning appeals — how to appeal a zoning decision in ${location} to the Board of Zoning Appeals, 3) Variance request — how to request an exception to zoning rules in ${location} (hardship required), 4) Conditional use permit — how to apply for uses requiring extra approval in ${location} (car wash, group home, etc.), 5) CEQA/NEPA environmental review — how to comment on environmental impact reports for ${location} projects, 6) Planning Commission public comment — how to speak at ${location} Planning Commission hearings (usually 3 minutes each), 7) Historic preservation — how to nominate a building for historic landmark status in ${location}, 8) Density bonus law — California or other state density bonus for affordable housing in ${location}, 9) Annexation — what it means when cities annex unincorporated areas near ${location}, 10) How to organize neighbors to oppose or support a development in ${location}. Include ${location} planning department website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { tools: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Urban planning error:", error);
      res.status(500).json({ error: "Failed to get urban planning info" });
    }
  });

  // Pro Se Litigation
  app.post("/api/civic/pro-se-litigation", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `pro-se-litigation:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a legal aid attorney and court access specialist. Generate a JSON object with pro se (self-represented) litigation resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "when-to-go-pro-se|court-forms|legal-research|filing-fees|service-of-process|discovery|motions|trial-prep|self-help-center|unbundled-legal", "description": "...", "localDetail": "...", "howToAccess": "...", "cost": "Free|Filing fee", "url": "...", "phone": "..." } ] }
Include 10 pro se litigation topics for ${location}: 1) When is pro se appropriate — small claims, landlord-tenant, traffic, some family court matters in ${location}; when you really need an attorney, 2) Court forms — where to find free court forms for ${location} state courts (state court website, self-help center), 3) Legal research — free case law at Google Scholar, CourtListener.com, Westlaw/LexisNexis at law school libraries near ${location}, 4) Fee waivers (IFP) — how to request filing fee waiver in ${location} courts if you can't afford fees, 5) Service of process — how to properly serve the defendant in ${location} (certified mail, sheriff, process server), 6) Discovery basics — requests for production, interrogatories, depositions for self-represented litigants in ${location}, 7) Writing motions — format and content of motions in ${location} state courts, 8) Trial preparation — exhibits, witness lists, opening/closing statements in ${location} court, 9) Self-Help Center at ${location} courthouse — free forms, guidance (not legal advice), 10) Unbundled legal services — hire an attorney just for specific tasks (document review, coaching) at lower cost in ${location}. Include LawHelp.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Pro se litigation error:", error);
      res.status(500).json({ error: "Failed to get pro se litigation info" });
    }
  });

  // Food Bank Finder
  app.post("/api/civic/food-bank-finder", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `food-bank-finder:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a food security and nutrition program expert. Generate a JSON object with food bank and nutrition program resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "food-bank|food-pantry|snap-enrollment|school-meals|senior-nutrition|wic|community-fridge|summer-meals|mobile-pantry|disaster-food", "description": "...", "eligibility": "...", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 food assistance resources for ${location}: 1) Regional food bank serving ${location} — name, address, how to find nearest pantry (use Feeding America map), 2) Local food pantries in ${location} — faith-based and community pantries, typically no documentation required, 3) SNAP enrollment in ${location} — how to apply, income limits, ${location} state benefits portal, 4) Free school meals — all students in ${location} USD may qualify for free/reduced lunch; apply at school, 5) Senior nutrition program — Meals on Wheels and congregate dining for seniors in ${location} (60+), 6) WIC — Women, Infants, Children nutrition benefits in ${location} for pregnant/breastfeeding women and children under 5, 7) Community fridge network in ${location} — 24/7 no-questions refrigerators stocked with free food (urban areas), 8) Summer meal program in ${location} — free meals for children 18 and under when school is out, 9) Mobile food pantry — schedule for food distribution trucks in ${location} neighborhoods, 10) Disaster food assistance — D-SNAP benefits after declared disaster in ${location}. Include 211 phone number.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Food bank finder error:", error);
      res.status(500).json({ error: "Failed to get food bank info" });
    }
  });

  // Record Sealing
  app.post("/api/civic/record-sealing", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `record-sealing:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a criminal law and reentry attorney specializing in record relief. Generate a JSON object with record sealing and clean slate information for ${location}.
Return: { "info": [ { "topic": "...", "type": "sealing-vs-expungement|eligible-offenses|waiting-period|how-to-file|automatic-sealing|juvenile-records|arrest-records|civil-effect|fbi-records|clean-slate-laws", "description": "...", "stateRule": "...", "howToAccess": "...", "cost": "Free|Filing fee", "url": "...", "phone": "..." } ] }
Include 10 record sealing topics for ${location}: 1) Sealing vs. expungement in ${location} — what's the difference? Sealing hides from public; expungement destroys the record in ${location} state law, 2) Which offenses are eligible for sealing in ${location} — misdemeanors, low-level felonies, drug offenses, 3) Waiting periods in ${location} — how long after completing sentence before you can petition for sealing (1–7 years typically), 4) How to file for record sealing in ${location} — which court, which forms, what documents needed, 5) Automatic / Clean Slate sealing in ${location} — does ${location} automatically seal eligible records? (PA, UT, OK, IL, MI, CA, NY have Clean Slate laws), 6) Juvenile records — are juvenile records automatically sealed in ${location} at age 18? When can they be opened?, 7) Arrest records — can you seal an arrest that didn't lead to conviction in ${location}? (usually yes for dismissals), 8) Civil effects of sealing — can you legally say "no" to the conviction on job/housing applications after sealing in ${location}?, 9) FBI/federal record — state sealing does NOT remove from FBI NCIC database — separate federal process, 10) Organizations offering free record sealing help in ${location}. Include cleanslateinitiative.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Record sealing error:", error);
      res.status(500).json({ error: "Failed to get record sealing info" });
    }
  });

  // Hurricane Prep
  app.post("/api/civic/hurricane-prep", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `hurricane-prep:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an emergency management and hurricane preparedness expert. Generate a JSON object with hurricane preparedness resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "evacuation-zone|surge-risk|go-bag|shelter-locations|insurance|alert-system|before-storm|after-storm|fema-aid|mobile-home", "description": "...", "localDetail": "...", "howToAccess": "...", "cost": "Free|Varies", "url": "...", "phone": "..." } ] }
Include 10 hurricane preparedness topics for ${location}: 1) Find your evacuation zone — how to look up your zone in ${location} county (A/B/C zones or 1–5), 2) Storm surge risk — check your storm surge zone in ${location}, highest risk is zone A near coast, 3) Go-bag essentials — 3+ days supplies, medications, important documents, water, N95 masks, cash, phone charger, 4) Public shelter locations in ${location} — where to go if you can't evacuate, pet-friendly shelters, 5) Flood and wind insurance — flood insurance requires separate NFIP or private policy; ${location} market conditions, 6) Emergency alert registration — sign up for ${location} county CodeRED, Nixle, or county alerts + Wireless Emergency Alerts, 7) Before the storm — board windows or install shutters, fill gas tanks, charge devices, secure outdoor items in ${location}, 8) After the storm — don't drive through flooded roads, document damage, wait for all-clear, 9) FEMA disaster assistance — how to apply at DisasterAssistance.gov after declaration for ${location}, 10) Mobile home safety — if in ${location}, mobile/manufactured home residents should evacuate for Category 1+ storms. Include ${location} emergency management website and FEMA 1-800-621-3362.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Hurricane prep error:", error);
      res.status(500).json({ error: "Failed to get hurricane prep info" });
    }
  });

  // Earthquake Prep
  app.post("/api/civic/earthquake-prep", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `earthquake-prep:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an earthquake preparedness and seismic safety expert. Generate a JSON object with earthquake preparedness resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "drop-cover-hold|seismic-zone|structural-retrofit|gas-shutoff|emergency-kit|after-quake|tsunami-risk|insurance|fema-aid|alert-system", "description": "...", "localDetail": "...", "howToAccess": "...", "cost": "Free|Varies", "url": "...", "phone": "..." } ] }
Include 10 earthquake preparedness topics for ${location}: 1) Drop, cover, and hold on — the correct action during shaking (NOT stand in doorways), 2) ${location} seismic zone — is ${location} in a high-risk zone? (CA, WA, OR, AK, HI, NV, UT, SC, TN — be accurate), 3) Structural retrofit programs — soft-story retrofit requirements or incentive programs in ${location}, 4) Gas shutoff — how to turn off your gas in ${location}, when to do it, who to call (PG&E, SoCalGas, etc.), 5) Emergency kit — 72-hour supplies, water (1 gallon/person/day), food, first aid, wrench for gas, cash, phone backup, 6) Immediately after quake — check for injuries, gas leaks, structural damage in ${location}, do not use elevators, 7) Tsunami risk — if ${location} is coastal, does a major quake trigger a tsunami warning?, 8) Earthquake insurance — California Earthquake Authority or private options in ${location} — standard homeowner's insurance does NOT cover earthquakes, 9) FEMA individual assistance after earthquake declaration for ${location}, 10) ShakeAlert or early warning system in ${location} — wireless emergency alerts, MyShake app. Include earthquake.usgs.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Earthquake prep error:", error);
      res.status(500).json({ error: "Failed to get earthquake prep info" });
    }
  });

  // LGBTQ+ Rights
  app.post("/api/civic/lgbtq-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `lgbtq-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civil rights attorney specializing in LGBTQ+ rights. Generate a JSON object with LGBTQ+ legal rights and resources for ${location}.
Return: { "rights": [ { "right": "...", "type": "employment|housing|healthcare|name-gender-change|marriage-family|conversion-therapy|anti-discrimination|hate-crime|youth-protection|local-resource", "description": "...", "stateProtection": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 LGBTQ+ rights topics for ${location}: 1) Employment non-discrimination — Bostock v. Clayton County (2020) protects LGBTQ+ workers under Title VII federally; does ${location} state have additional protections?, 2) Housing non-discrimination — Fair Housing Act applies; does ${location} state/city add sexual orientation and gender identity?, 3) Healthcare non-discrimination — Section 1557 of ACA prohibits discrimination in federally funded healthcare; ${location} state rules, 4) Legal name and gender marker change — process in ${location} state — court petition or administrative process, IDs updated, 5) Marriage and family rights — Obergefell v. Hodges (2015) same-sex marriage; adoption rights in ${location}, 6) Conversion therapy — is it banned for minors in ${location}? (20+ states ban it — be accurate), 7) State anti-discrimination law in ${location} — comprehensive state non-discrimination law? (21 states + DC have them), 8) Hate crime reporting and protections in ${location} — sexual orientation and gender identity covered in federal Matthew Shepard Act, 9) Youth and school protections — GSA rights, anti-bullying laws in ${location} schools, 10) LGBTQ+ organizations and legal aid in ${location}. Include Trevor Project 1-866-488-7386.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("LGBTQ rights error:", error);
      res.status(500).json({ error: "Failed to get LGBTQ+ rights info" });
    }
  });

  // Credit Rights
  app.post("/api/civic/credit-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `credit-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a consumer finance and credit law attorney. Generate a JSON object with credit and debt rights for residents of ${location}.
Return: { "rights": [ { "right": "...", "type": "free-report|dispute-error|debt-collection|credit-freeze|adverse-action|medical-debt|student-loan-credit|eviction-record|credit-repair-scam|state-law", "description": "...", "stateRule": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 credit rights topics for ${location}: 1) Free credit reports — weekly from all 3 bureaus at AnnualCreditReport.com (no sign-up scam — use exact URL), 2) How to dispute credit report errors — send certified letter to Equifax/Experian/TransUnion, must investigate within 30 days (FCRA), 3) Debt collector rights under FDCPA — no calls before 8am or after 9pm, no harassment, must send written debt validation, 4) Free credit freeze — freeze credit at all 3 bureaus to prevent new accounts (free since 2018), 5) Adverse action notice — if denied credit in ${location}, creditor must tell you why and which bureau they used, 6) Medical debt — medical bills under $500 no longer on credit reports (2025 CFPB rule); ${location} state rules, 7) Student loan credit reporting — in default, on income-driven plan — how it affects your credit in ${location}, 8) Eviction record — rental background checks in ${location} — some states limit use of eviction records, 9) Credit repair scam red flags — never pay upfront, never dispute accurate info, "new credit identity" is illegal, 10) ${location} state credit laws — some states (CA, NY, MA) have stronger consumer credit protections than federal law. Include CFPB consumerfinance.gov.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Credit rights error:", error);
      res.status(500).json({ error: "Failed to get credit rights info" });
    }
  });

  // Campaign Finance
  app.post("/api/civic/campaign-finance", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `campaign-finance:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a campaign finance law and election transparency expert. Generate a JSON object with campaign finance information for ${location}.
Return: { "info": [ { "topic": "...", "type": "contribution-limits|disclosure|dark-money|pac-super-pac|public-financing|small-donor-match|look-up-donors|foreign-money|complaint|state-rules", "description": "...", "stateRule": "...", "howToAccess": "...", "url": "...", "phone": "..." } ] }
Include 10 campaign finance topics for ${location}: 1) Federal contribution limits — $3,300 per candidate per election (2024), $41,300 to national parties, 2) FEC disclosure — how to look up who donated to ${location} congressional candidates at FEC.gov/data, 3) Dark money — 501(c)(4) social welfare orgs that can spend unlimited money without disclosing donors, 4) PACs vs. Super PACs — differences, unlimited independent expenditures, no coordination, 5) Public campaign financing — does ${location} state have public financing for campaigns? (AZ, CT, ME, MN have it), 6) Small donor matching — does ${location} city have small donor matching programs (NYC does — 8:1 match), 7) How to look up ${location} state campaign donors — ${location} Secretary of State or elections website, 8) Foreign money ban — illegal under FECA for foreign nationals to donate to US campaigns, 9) How to file an FEC complaint — anonymous tips accepted at fec.gov, 10) ${location} state contribution limits and disclosure rules — some states have stricter rules than federal. Include FEC.gov, OpenSecrets.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Campaign finance error:", error);
      res.status(500).json({ error: "Failed to get campaign finance info" });
    }
  });

  // Lead Exposure
  app.post("/api/civic/lead-exposure", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `lead-exposure:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public health and environmental safety expert specializing in lead poisoning prevention. Generate a JSON object with lead exposure resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "water-testing|paint-disclosure|lead-paint-removal|children-testing|tenant-rights|worker-protection|soil-contamination|report-violation|remediation-help|legal-remedies", "description": "...", "stateRule": "...", "howToAccess": "...", "cost": "Free|Low cost", "url": "...", "phone": "..." } ] }
Include 10 lead exposure topics for ${location}: 1) Free water lead testing in ${location} — contact your water utility or health department, especially if home built before 1986, 2) Lead paint disclosure — sellers and landlords must disclose known lead paint in pre-1978 housing (federal law), 3) How to safely address lead paint in ${location} — certified renovator required for disturbing >6 sq ft (EPA RRP rule), 4) Free blood lead testing for children under 6 in ${location} — contact local WIC, health dept, or pediatrician, 5) Tenant rights when lead is found in rental unit in ${location} — landlord must remediate before re-renting, 6) OSHA lead standard for workers — permissible exposure limits, blood monitoring, PPE requirements in ${location}, 7) Soil lead contamination — common near highways, smelters, demolition sites — free soil testing resources in ${location}, 8) How to report lead violations to ${location} public health or EPA, 9) Remediation assistance grants for low-income homeowners in ${location} — HUD Lead Hazard Reduction grants, 10) Legal remedies if your child has been lead poisoned — civil suit, class action history. Include EPA lead hotline 1-800-424-5323.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Lead exposure error:", error);
      res.status(500).json({ error: "Failed to get lead exposure info" });
    }
  });

  // Wildfire Prep
  app.post("/api/civic/wildfire-prep", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `wildfire-prep:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a wildfire preparedness and emergency management expert. Generate a JSON object with wildfire preparedness resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "evacuation-plan|go-bag|defensible-space|fire-insurance|air-quality|alert-system|utility-shutoff|debris-cleanup|fema-assistance|prevention", "description": "...", "stateResource": "...", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 wildfire prep topics for ${location}: 1) How to create a family evacuation plan with 2 routes out of ${location} neighborhood, 2) Go-bag essentials — documents (copies of ID, insurance, medications, 3 days supplies, phone charger, cash, N95 masks, 3) Defensible space around home — clearance zones required in ${location} if in wildland-urban interface, 4) Fire insurance — ${location} state insurance market status (CA, CO, TX facing non-renewals?), how to shop, last resort FAIR plan, 5) Real-time air quality during wildfire smoke — AirNow.gov, PurpleAir, ${location} county alerts, 6) Emergency alert systems in ${location} — sign up for Wireless Emergency Alerts, ${location} county Nixle or CodeRED, 7) Utility shutoff safety — PG&E-style Public Safety Power Shutoffs in ${location} — how to prepare, 8) Post-fire debris cleanup — state-supervised debris removal programs, toxic ash precautions, permit requirements in ${location}, 9) FEMA individual assistance after wildfire declaration — how to apply at DisasterAssistance.gov, 10) Wildfire prevention — report illegal campfires, fire-resistant landscaping, fire-safe councils in ${location}. Include FEMA 1-800-621-3362.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Wildfire prep error:", error);
      res.status(500).json({ error: "Failed to get wildfire prep info" });
    }
  });

  // Term Limits
  app.post("/api/civic/term-limits", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `term-limits:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a political science and election law expert. Generate a JSON object with term limits information for ${location}.
Return: { "info": [ { "topic": "...", "type": "federal-limits|state-limits|local-limits|initiative-history|court-rulings|pros-cons|how-to-push|recall-alternative|incumbent-data|advocacy", "description": "...", "stateStatus": "...", "howToEngage": "...", "url": "...", "phone": "..." } ] }
Include 10 term limits topics for ${location}: 1) Federal term limits — Congress has NO term limits (U.S. Term Limits v. Thornton 1995); President: 2 terms (22nd Amendment), 2) ${location} state legislative term limits — does ${location} have them? (15 states do — CA, MI, OH, FL, etc.), 3) ${location} state executive term limits — governor term limits in ${location}, 4) Local term limits in ${location} city/county — mayor, city council members, 5) Ballot initiative history — how states have added/repealed term limits through citizen initiative, 6) Key court rulings on term limits — Thornton, other state cases, 7) Arguments for and against term limits — fresh perspectives vs. loss of expertise, 8) How to push for term limits in ${location} — petition drive, legislative advocacy, 9) Recall as an alternative — how recall elections work in ${location}, 10) Incumbent longevity data — how long current ${location} legislators have served. Be accurate about whether ${location} state has term limits.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Term limits error:", error);
      res.status(500).json({ error: "Failed to get term limits info" });
    }
  });

  // College Rights
  app.post("/api/civic/college-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `college-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a higher education law attorney and student rights advocate. Generate a JSON object with college and university student rights for ${location}.
Return: { "rights": [ { "right": "...", "type": "ferpa|title-ix|due-process|free-speech-campus|ada-accommodation|financial-aid-appeal|grade-dispute|housing|mental-health|advocacy", "description": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 student rights topics relevant to colleges in ${location}: 1) FERPA — right to see your own educational records and control who gets them, how to request at your college, 2) Title IX — protects against sex discrimination and sexual harassment/assault on campus — file OCR complaint at ed.gov/ocr, 3) Due process before suspension/expulsion — right to notice, hearing, and appeal at ${location} colleges, 4) Free speech on campus — public universities in ${location} must respect 1st Amendment; private colleges vary by policy, 5) ADA/Section 504 accommodations — right to disability accommodations through Disability Services office, 6) Financial aid appeals — how to appeal aid award reduction at ${location} schools (appeals office), 7) Grade dispute — academic grievance process at colleges in ${location}, 8) Housing rights — lease terms, deposit rights, habitability standards in campus and off-campus housing, 9) Mental health services — campus counseling center rights, confidentiality, emergency resources in ${location}, 10) Student government and advocacy — how to change college policies through shared governance. Include OCR complaint URL ed.gov/ocr.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("College rights error:", error);
      res.status(500).json({ error: "Failed to get college rights info" });
    }
  });

  // Data Privacy
  app.post("/api/civic/data-privacy", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `data-privacy:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a data privacy attorney and digital rights expert. Generate a JSON object with data privacy rights for residents of ${location}.
Return: { "rights": [ { "right": "...", "type": "data-deletion|opt-out|data-broker|medical-privacy|financial-privacy|state-law|children-coppa|workplace-monitoring|breach-notification|complaint", "description": "...", "stateRule": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 data privacy rights for ${location}: 1) Right to delete your data — request deletion from companies under ${location} state law (CA CCPA, CO, CT, VA, TX etc.), 2) Right to opt out of data sale — does ${location} state law require opt-out link? (many do), 3) Data broker removal — how to remove yourself from Spokeo, WhitePages, BeenVerified, etc., 4) HIPAA medical privacy — right to access, copy, and request amendment of medical records, 5) Financial privacy — FCRA right to free credit report, GLBA opt-out for bank data sharing, 6) ${location} state privacy law — what rights does it grant? (CCPA in CA, CPA in CO, CTDPA in CT, VCDPA in VA, TDPSA in TX, or none yet), 7) COPPA — children under 13 have enhanced privacy rights online, 8) Workplace monitoring — right to notice in ${location} if employer monitors email/devices, 9) Data breach notification — ${location} must notify you if your data is breached, timeframe, 10) Where to file privacy complaints in ${location} — state AG office, FTC, or OCR for HIPAA. Include FTC complaint URL ftc.gov/complaint.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Data privacy error:", error);
      res.status(500).json({ error: "Failed to get data privacy info" });
    }
  });

  // Ballot Initiative
  app.post("/api/civic/ballot-initiative", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `ballot-initiative:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a direct democracy and election law expert. Generate a JSON object with ballot initiative and referendum information for ${location}.
Return: { "info": [ { "topic": "...", "type": "direct-initiative|indirect-initiative|referendum|recall|signature-gathering|title-summary|campaign-finance|legal-review|ballot-argument|state-availability", "description": "...", "stateRule": "...", "howToStart": "...", "cost": "Free|Filing fee", "url": "...", "phone": "..." } ] }
Include 10 ballot initiative topics for ${location}: 1) Does ${location} state allow citizen ballot initiatives? (26 states allow — be accurate if ${location} is one), 2) Direct initiative — citizens write and vote directly on the law, process in ${location}, 3) Indirect initiative — citizens gather signatures, legislature acts first, then voters decide in ${location} if applicable, 4) Citizen referendum — legislature passes a law but citizens can refer it to voters for repeal, 5) Signature requirements in ${location} — what % of registered voters needed? Which elections count? (usually 5–10%), 6) How to gather signatures legally in ${location} — paid vs. volunteer circulators, registration requirements, 7) Title and summary process — AG or Secretary of State writes the official title in ${location}, 8) Campaign finance disclosure for ballot measures — who regulates in ${location}?, 9) Writing a ballot argument for the voter guide in ${location} — pro and con, word limits, 10) Local ballot initiatives in ${location} city/county — often lower thresholds than statewide. Include ${location} Secretary of State elections website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Ballot initiative error:", error);
      res.status(500).json({ error: "Failed to get ballot initiative info" });
    }
  });

  // Gerrymandering / Redistricting
  app.post("/api/civic/gerrymandering", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `gerrymandering:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an election law and redistricting expert. Generate a JSON object with gerrymandering and redistricting information for ${location}.
Return: { "info": [ { "topic": "...", "type": "what-is-it|who-draws-maps|independent-commission|racial-gerrymandering|legal-challenge|public-comment|census-connection|state-process|federal-standard|advocacy", "description": "...", "stateContext": "...", "howToEngage": "...", "url": "...", "phone": "..." } ] }
Include 10 redistricting/gerrymandering topics for ${location}: 1) What is gerrymandering — partisan vs. racial, cracking and packing techniques, 2) Who draws district maps in ${location} — legislature, governor, independent commission (CA, AZ, MI, CO, WA have commissions), 3) Independent redistricting commission status in ${location} — does one exist? How to apply to serve?, 4) Racial gerrymandering — illegal under VRA Section 2, how to identify and challenge in ${location}, 5) How to legally challenge a gerrymander in ${location} — standing, which court, recent precedents, 6) Public comment process — when and how to testify at ${location} redistricting hearings, 7) Census connection — why 2030 Census data will reshape ${location}'s maps in 2031, 8) ${location} state redistricting timeline and current map status (post-2020 maps), 9) Federal standards — equal population (one person one vote), VRA compliance, contiguity, 10) How to get involved with anti-gerrymandering advocacy in ${location}. Include redistrictingdatahub.org.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Gerrymandering error:", error);
      res.status(500).json({ error: "Failed to get gerrymandering info" });
    }
  });

  // Bail Process
  app.post("/api/civic/bail-process", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `bail-process:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a criminal defense attorney and pretrial justice expert. Generate a JSON object explaining the bail and pretrial release system in ${location}.
Return: { "resources": [ { "topic": "...", "type": "arraignment|bail-hearing|bond-types|bail-bondsman|release-conditions|bail-reform-law|pretrial-services|bail-fund|revocation|appeal", "description": "...", "stateRule": "...", "howToAccess": "...", "cost": "Free|Varies", "url": "...", "phone": "..." } ] }
Include 10 bail/pretrial topics for ${location}: 1) Arraignment — when and where it happens in ${location} courts, typically within 24–72 hours of arrest, 2) How bail is set — judge's factors (flight risk, danger, ties to community) in ${location}, 3) Types of bonds: cash bond, surety bond (bondsman), own recognizance (OR) release, 4) Bail bondsman — costs 10–15% non-refundable premium in ${location} (non-refundable even if innocent), 5) Standard release conditions in ${location} — drug testing, check-ins, no travel, no contact orders, 6) ${location} state bail reform — has cash bail been reformed or eliminated in ${location}? (NJ, DC, KY have eliminated it), 7) Pretrial services program in ${location} — supervision as alternative to money bail, 8) Community bail funds in ${location} — nonprofits that post bail for low-income defendants, 9) Bail revocation — what causes it and right to hearing in ${location}, 10) Appealing bail conditions — motion to reduce bail, factors courts consider. Include local public defender or legal aid contact.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Bail process error:", error);
      res.status(500).json({ error: "Failed to get bail process info" });
    }
  });

  // Parole and Probation
  app.post("/api/civic/parole-probation", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `parole-probation:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a criminal defense and reentry attorney. Generate a JSON object explaining parole and probation in ${location}.
Return: { "info": [ { "topic": "...", "type": "parole-vs-probation|conditions|reporting|violation|revocation|early-termination|travel-permission|employment|housing|restoration", "description": "...", "stateRule": "...", "howToAccess": "...", "cost": "Free|Monthly fee", "url": "...", "phone": "..." } ] }
Include 10 parole/probation topics for ${location}: 1) Difference between parole (early release from prison) and probation (instead of prison) in ${location}, 2) Standard conditions — no new crimes, report to PO, drug tests, no firearms, curfew in ${location}, 3) Reporting to probation/parole officer in ${location} — frequency, what to bring, 4) Technical violations — missed check-in, positive drug test, missed curfew — consequences in ${location}, 5) Revocation hearing process — right to hearing, right to attorney in ${location}, 6) How to request early termination of probation in ${location} — petition process, factors, 7) Travel permission — how to request permission to travel out of ${location} county/state, 8) Employment rights on supervision — must disclose to employer? Can you work in certain fields?, 9) Housing restrictions on parole in ${location} — sex offender residency restrictions, halfway house requirements, 10) Rights restoration after probation completion in ${location} — voting, gun rights, expungement eligibility. Include ${location} DOC or probation department contact.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { info: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Parole/probation error:", error);
      res.status(500).json({ error: "Failed to get parole/probation info" });
    }
  });

  // Security Deposit
  app.post("/api/civic/security-deposit", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `security-deposit:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a tenant rights and landlord-tenant law expert. Generate a JSON object with security deposit laws for renters in ${location}.
Return: { "rules": [ { "topic": "...", "type": "cap-limit|return-timeline|itemized-deductions|normal-wear|interest|banking-requirement|dispute|small-claims|penalties|move-in-checklist", "description": "...", "stateRule": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 security deposit topics for ${location}: 1) Maximum deposit limit in ${location} state — 1 month? 2 months? No cap? (be accurate), 2) Deadline to return deposit in ${location} — how many days after move-out? (usually 14–30 days), 3) Itemized deductions — landlord must provide written list of deductions in ${location}, 4) Normal wear and tear cannot be deducted — define what counts as normal in ${location}, 5) Interest on deposits — does ${location} require landlord to pay interest on held deposits?, 6) Separate banking requirement — must ${location} landlord keep deposit in escrow/separate account?, 7) How to dispute unfair deductions — demand letter, mediation options in ${location}, 8) Small claims court for deposit — limit, how to file in ${location}, 9) Penalties for landlord violations in ${location} — double/triple damages, attorney fees, 10) Move-in inspection checklist — photograph everything, get landlord signature, certified mail for forwarding address. Include ${location} tenant rights org or AG consumer protection.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rules: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Security deposit error:", error);
      res.status(500).json({ error: "Failed to get security deposit info" });
    }
  });

  // First Amendment
  app.post("/api/civic/first-amendment", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `first-amendment:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a First Amendment attorney and civil liberties expert. Generate a JSON object with First Amendment rights relevant to residents of ${location}.
Return: { "rights": [ { "right": "...", "type": "free-speech|assembly|protest-permit|press-freedom|religious-freedom|petition|social-media|government-retaliation|limits|local-org", "description": "...", "stateContext": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 First Amendment topics for ${location}: 1) Free speech in public forums — sidewalks, parks in ${location} are traditional public forums, 2) Right to peacefully assemble and protest in ${location} — what's protected, 3) Protest permits in ${location} — when required (50+ people?), how to get one, can city deny based on content?, 4) Press freedom — right to record police and public officials in public spaces in ${location} state, 5) Religious freedom — free exercise and establishment clause protections in ${location}, 6) Right to petition government officials — how to formally petition ${location} city council, 7) Social media and free speech — government officials cannot block constituents on official accounts (Knight First Amendment), 8) Government retaliation for speech — Section 1983 claim if city retaliates for political speech, 9) Limits on First Amendment — true threats, incitement, obscenity, defamation are NOT protected, 10) ACLU chapter or civil liberties org in ${location} that handles free speech cases. Include ACLU contact info.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("First amendment error:", error);
      res.status(500).json({ error: "Failed to get First Amendment info" });
    }
  });

  // Foreclosure Prevention
  app.post("/api/civic/foreclosure-prevention", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `foreclosure-prevention:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a housing counselor and foreclosure prevention attorney. Generate a JSON object with foreclosure prevention resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "loss-mitigation|forbearance|loan-modification|hud-counselor|mediation|redemption|bankruptcy|scam-warning|state-program|legal-aid", "description": "...", "timeline": "...", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 foreclosure prevention topics for ${location}: 1) Loss mitigation — contact servicer immediately when behind on payments (call the number on your statement), 2) Forbearance — temporary pause/reduction of payments (must request in writing), 3) Loan modification — permanently change loan terms, HAMP ended but servicers still do it, 4) Free HUD-approved housing counselor in ${location} — can negotiate with lender on your behalf, 5) ${location} state foreclosure mediation program (many states require mediation before foreclosure), 6) Right of redemption in ${location} — can you pay off and reclaim after foreclosure sale?, 7) Chapter 13 bankruptcy — automatic stay stops foreclosure, allows catch-up over 3–5 years, 8) Foreclosure rescue scams — deed transfer fraud, upfront fee scams, 9) ${location} state homeowner assistance fund (HAF) — federal COVID-era funds still available in some states, 10) Legal aid for foreclosure defense in ${location}. Include HUD counseling hotline 1-800-569-4287.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Foreclosure prevention error:", error);
      res.status(500).json({ error: "Failed to get foreclosure prevention info" });
    }
  });

  // Military SCRA
  app.post("/api/civic/military-scra", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `military-scra:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a military JAG attorney and SCRA expert. Generate a JSON object with Servicemembers Civil Relief Act rights for military in ${location}.
Return: { "rights": [ { "right": "...", "type": "interest-cap|eviction-protection|lease-termination|mortgage|auto-repossession|storage|court-stay|default-judgment|voter-registration|sba-resource", "description": "...", "stateBonus": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 SCRA rights for ${location} servicemembers: 1) Interest rate cap — 6% on pre-service debts (credit cards, student loans, mortgages) — send written request + orders, 2) Eviction protection — landlord needs court order, can delay eviction up to 3 months, 3) Lease termination — can terminate any lease with 30 days notice + deployment orders (effective 30 days after next rent due), 4) Mortgage foreclosure protection — no foreclosure without court order while on active duty, 5) Auto repossession — cannot repossess without court order, 6) Storage unit — landlord cannot auction without court order if you're deployed, 7) Court stay — can delay civil court cases (divorces, debt suits) while deployed, 8) Default judgment protection — court must appoint attorney before entering default judgment, 9) Voter registration — UOCAVA allows absentee voting in home state regardless of current duty station, 10) ${location} state additional military protections beyond SCRA (many states have enhanced laws). Include Military OneSource 1-800-342-9647.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Military SCRA error:", error);
      res.status(500).json({ error: "Failed to get SCRA info" });
    }
  });

  // Open Meeting Law
  app.post("/api/civic/open-meeting-law", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `open-meeting-law:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a government transparency and press freedom attorney. Generate a JSON object with open meeting law rights for residents of ${location}.
Return: { "rights": [ { "topic": "...", "type": "public-access|notice-requirement|executive-session|public-comment|minutes|remote-meeting|complaint|enforcement|recordings|quorum", "description": "...", "stateRule": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 open meeting topics for ${location}: 1) ${location} state Open Meetings Act/Sunshine Law — name and coverage (city councils, school boards, county commissions), 2) Meeting notice requirements in ${location} — how many days advance notice required?, 3) Executive session (closed meeting) — permitted reasons in ${location} (personnel, litigation, real estate), 4) Public comment period — how long, how to sign up to speak at ${location} city council, 5) Meeting minutes — how quickly must they be published in ${location}?, 6) Remote/Zoom meetings — when are they permitted in ${location} under sunshine law?, 7) How to file a complaint if a ${location} public body violates open meeting law, 8) AG enforcement — ${location} AG handles open government violations, civil fines/voiding votes, 9) Your right to record audio/video of public meetings in ${location}, 10) Quorum rules — minimum members needed for official business in ${location}. Include ${location} AG office website.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Open meeting law error:", error);
      res.status(500).json({ error: "Failed to get open meeting law info" });
    }
  });

  // Naturalization
  app.post("/api/civic/naturalization", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `naturalization:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a USCIS-accredited immigration legal expert. Generate a JSON object with US naturalization and citizenship guidance for ${location} residents.
Return: { "steps": [ { "topic": "...", "type": "eligibility|green-card|n400-form|biometrics|interview|civics-test|oath-ceremony|dual-citizenship|fee-waiver|local-resource", "description": "...", "requirement": "...", "howToAccess": "...", "cost": "$760 + $85 biometrics (2024)", "url": "...", "phone": "..." } ] }
Include 10 naturalization topics for ${location}: 1) Eligibility — 5 years LPR (3 if married to US citizen), good moral character, English, civics, 2) Maintaining green card status — continuous residence, physical presence, travel rules, 3) Filing Form N-400 online at my.uscis.gov — current processing time, 4) Biometrics appointment at ${location} area USCIS Application Support Center, 5) Naturalization interview at ${location} USCIS field office — what to bring, 6) 100 civics test questions — pass 6 of 10 at interview, study resources, 7) Oath of Allegiance ceremony — scheduling, what happens, passport application right after, 8) Dual citizenship rules — does ${location}'s country of origin allow it? (general guidance), 9) Fee waiver Form I-912 — available for income below 400% FPL, 10) Free or low-cost naturalization help in ${location} — BIA-accredited orgs, legal aid, USCIS-funded citizenship grants. Include USCIS contact 1-800-375-5283.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { steps: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Naturalization error:", error);
      res.status(500).json({ error: "Failed to get naturalization info" });
    }
  });

  // Minimum Wage
  app.post("/api/civic/minimum-wage", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `minimum-wage:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a wage and hour law expert. Generate a JSON object with minimum wage and wage protection info for ${location}.
Return: { "wages": [ { "topic": "...", "type": "state-minimum|local-minimum|tipped-workers|overtime|sick-leave|pay-stub|stolen-wages|schedule-notice|tip-pooling|complaint", "description": "...", "currentRate": "$XX.XX/hour", "effectiveDate": "Jan 2025", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 wage topics for ${location}: 1) ${location} state minimum wage (current rate and next scheduled increase), 2) ${location} city/county local minimum wage if higher (e.g. major cities like LA, NYC, Seattle often exceed state), 3) Tipped worker minimum wage in ${location} state and tip credit rules, 4) Overtime: federal FLSA requires 1.5x for over 40 hours/week — ${location} rules, 5) Paid sick leave requirements in ${location} state/city, 6) Right to a pay stub showing hours and deductions in ${location}, 7) Wage theft — how to file a claim with ${location} state Labor Department and US DOL WHD, 8) Predictive scheduling / advance notice laws in ${location} if applicable, 9) Tip pooling rules — who can be included, front-of-house only, 10) How to file a wage complaint with ${location} state labor agency + federal DOL. Include DOL WHD hotline 1-866-487-9243. Be accurate about ${location}'s actual current minimum wage rate.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { wages: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Minimum wage error:", error);
      res.status(500).json({ error: "Failed to get minimum wage info" });
    }
  });

  // Union Rights
  app.post("/api/civic/union-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `union-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a labor law attorney and union organizing expert. Generate a JSON object with union and labor organizing rights for workers in ${location}.
Return: { "rights": [ { "right": "...", "type": "organizing|collective-bargaining|strike|unfair-labor-practice|dues|weingarten|nlrb-complaint|public-sector|at-will|right-to-work", "description": "...", "stateRule": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 labor rights for ${location}: 1) NLRA Section 7 right to organize and join a union (protects most private sector), 2) How to start a union organizing campaign at your workplace, 3) Right to strike — protected concerted activity, limitations, 4) Employer unfair labor practices — interference, domination, discrimination (file at NLRB within 6 months), 5) Union dues — agency fees, Beck rights, right-to-work in ${location} state (is ${location} right-to-work?), 6) Weingarten rights — right to union rep during investigatory interview, 7) How to file an NLRB charge at nlrb.gov or regional office near ${location}, 8) Public sector union rights in ${location} state — teachers, state/city workers, 9) At-will employment vs. just-cause termination under union contract, 10) AFL-CIO or major unions organizing in ${location} industry (healthcare, retail, warehouse, teacher unions). Be accurate about whether ${location}'s state is right-to-work.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Union rights error:", error);
      res.status(500).json({ error: "Failed to get union rights info" });
    }
  });

  // Freelancer Rights
  app.post("/api/civic/freelancer-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `freelancer-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an independent contractor, gig worker, and freelance law expert. Generate a JSON object with freelancer and gig worker rights for ${location}.
Return: { "rights": [ { "topic": "...", "type": "written-contract|classification|payment-protection|taxes|health-insurance|retirement|ip-rights|non-compete|deductions|city-law", "description": "...", "stateRule": "...", "howToAccess": "...", "cost": "Free|Varies", "url": "...", "phone": "..." } ] }
Include 10 freelancer/gig rights for ${location}: 1) NYC-style Freelance Isn't Free Act — does ${location} city/state have it? (NYC, IL, Columbus have it), 2) Worker classification — AB5/misclassification risks in ${location} state and how to report, 3) Payment protection — how to collect unpaid invoices including small claims court, 4) Quarterly estimated taxes (Form 1040-ES) — deadlines, self-employment tax, 5) ACA marketplace health insurance options for freelancers in ${location}, 6) Solo 401(k) / SEP-IRA retirement options for self-employed, 7) Who owns the IP you create — contract clauses to watch for, 8) Non-compete agreement enforceability in ${location} state (many states now limit or ban them), 9) Top self-employment tax deductions (home office, health insurance, equipment, mileage), 10) Freelancers Union — free resources and group health insurance. Include IRS self-employed page URL.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Freelancer rights error:", error);
      res.status(500).json({ error: "Failed to get freelancer rights info" });
    }
  });

  // Medicare Help
  app.post("/api/civic/medicare-help", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `medicare-help:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a Medicare benefits counselor and SHIP advisor. Generate a JSON object with Medicare guidance for residents of ${location}.
Return: { "programs": [ { "program": "...", "type": "part-a|part-b|part-c|part-d|medigap|enrollment|low-income|appeal|ship-counseling|fraud", "description": "...", "eligibility": "...", "cost": "$XXX/month or Free", "enrollmentWindow": "...", "howToApply": "...", "url": "...", "phone": "..." } ] }
Include 10 Medicare programs/topics: 1) Medicare Part A — hospital coverage (premium-free if 40+ quarters SS), 2) Medicare Part B — outpatient/doctor visits ($174.70/month standard 2024), 3) Medicare Advantage (Part C) — private plan options in ${location}, 4) Medicare Part D — prescription drug plans in ${location}, 5) Medigap/Supplement insurance — fills Part A/B gaps, 6) Initial Enrollment Period — 7 months around 65th birthday, avoiding late penalties, 7) Extra Help/LIS program for low-income Part D savings in ${location}, 8) Medicare Savings Programs (QMB, SLMB, QI) in ${location} — pays premiums for low-income, 9) How to appeal a Medicare denial — 5 levels of appeal, 10) Free SHIP counseling in ${location} (State Health Insurance Assistance Program). Include Medicare helpline 1-800-633-4227.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Medicare help error:", error);
      res.status(500).json({ error: "Failed to get Medicare info" });
    }
  });

  // Scam Prevention
  app.post("/api/civic/scam-prevention", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `scam-prevention:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a consumer fraud and scam prevention expert. Generate a JSON object with common scams targeting residents of ${location}.
Return: { "alerts": [ { "scam": "...", "type": "phone|email-phishing|romance|government-impersonation|lottery|crypto|job|charity|grandparent|report", "description": "...", "redFlags": ["..."], "howToReport": "...", "recovery": "...", "url": "...", "phone": "..." } ] }
Include 10 scam alerts for ${location}: 1) IRS/SSA impersonation phone calls demanding gift cards, 2) Medicare/health insurance phishing (especially Medicare open enrollment), 3) Romance scams on dating apps asking for wire transfers, 4) Government grant scam — "you've been selected for a free grant", 5) Lottery/prize scam requiring upfront fee, 6) Crypto investment scam (pig butchering), 7) Fake job offer requiring personal info or upfront payment, 8) Charity scam after local disasters in ${location} area, 9) Grandparent scam — "grandma, I'm in jail, don't tell mom", 10) How to report to FTC at ReportFraud.ftc.gov, ${location} state AG, and FBI IC3. Include 2–3 red flags per scam. Include FTC fraud report phone 1-877-382-4357.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { alerts: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Scam prevention error:", error);
      res.status(500).json({ error: "Failed to get scam prevention info" });
    }
  });

  // Workplace Safety
  app.post("/api/civic/workplace-safety", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `workplace-safety:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an OSHA compliance and workplace safety expert. Generate a JSON object with workplace safety rights for workers in ${location}.
Return: { "rights": [ { "right": "...", "type": "osha-right|hazard-report|ppe|heat-safety|retaliation|inspection|training|workers-comp|whistleblower|state-plan", "description": "...", "howToExercise": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 workplace safety rights for ${location}: 1) Right to a safe workplace free from recognized hazards (OSHA General Duty Clause), 2) Right to report a hazard to OSHA confidentially without employer retaliation, 3) Right to request PPE (gloves, respirator, hard hat) at employer expense, 4) Heat illness prevention — ${location} state heat standard or OSHA heat rules, 5) Anti-retaliation: cannot be fired for reporting safety violations (OSHA 11(c)), file within 30 days, 6) Right to request OSHA inspection without employer knowing you filed, 7) Right to safety training in your language, 8) Workers' comp for injuries (no-fault, medical + wage replacement), 9) Whistleblower protections under OSHA Section 11(c) — file at osha.gov, 10) ${location} state OSHA plan (if exists — Cal/OSHA, NY, WA L&I etc.) — often stronger than federal. Include OSHA hotline 1-800-321-6742.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Workplace safety error:", error);
      res.status(500).json({ error: "Failed to get workplace safety info" });
    }
  });

  // Hate Crime
  app.post("/api/civic/hate-crime", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `hate-crime:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civil rights attorney and hate crime policy expert. Generate a JSON object with hate crime resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "definition|report-police|report-fbi|victim-services|legal-remedies|civil-rights|bias-incident|state-law|anti-hate-org|prevention", "description": "...", "stateProtection": "...", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 hate crime topics for ${location}: 1) What legally constitutes a hate crime in ${location} state (protected classes), 2) How to report a hate crime to local ${location} police department, 3) FBI hate crime tip line (tips.fbi.gov), 4) Victim services and counseling available after a hate crime in ${location}, 5) Civil rights remedies: DOJ Civil Rights Division complaint, 6) Difference between hate crime and bias incident in ${location} (non-criminal but still reported), 7) ${location} state hate crime law — penalties enhanced, which groups protected, 8) ADL or ACLU chapter in ${location} that handles hate crime cases, 9) Stop AAPI Hate, NAACP, CAIR, or other org relevant to ${location} demographics, 10) Community prevention programs and bystander intervention training in ${location}. Include DOJ Civil Rights 1-800-552-6843.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Hate crime error:", error);
      res.status(500).json({ error: "Failed to get hate crime resources" });
    }
  });

  // Police Accountability
  app.post("/api/civic/police-accountability", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `police-accountability:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civil rights attorney and police oversight expert. Generate a JSON object with police accountability resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "rights-during-stop|file-complaint|oversight-board|use-of-force|body-camera|records-request|lawsuit|doj-investigation|cop-watch|know-your-rights", "description": "...", "localInfo": "...", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 police accountability topics for ${location}: 1) Your rights during a police stop (remain silent, refuse search, record in public), 2) How to file a complaint against a ${location} police officer — Internal Affairs and civilian options, 3) ${location} civilian police oversight board or review commission — does one exist?, 4) ${location} state use-of-force laws and what they require, 5) Body camera footage requests in ${location} — public records process and timeline, 6) How to request a police report or officer disciplinary records in ${location}, 7) Filing a Section 1983 federal civil rights lawsuit — statute of limitations, 8) DOJ Civil Rights Division pattern-or-practice investigation, 9) Cop-watch or community accountability org in ${location}, 10) ACLU know-your-rights wallet cards and trainings in ${location}. Include ACLU hotline or local ACLU chapter. Be accurate about ${location}'s civilian oversight board status.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Police accountability error:", error);
      res.status(500).json({ error: "Failed to get police accountability info" });
    }
  });

  // Code Enforcement
  app.post("/api/civic/code-enforcement", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `code-enforcement:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a municipal code enforcement expert. Generate a JSON object with common code violations and how to handle them in ${location}.
Return: { "violations": [ { "violation": "...", "type": "property-maintenance|overgrown-vegetation|junk-vehicle|unpermitted-work|noise|trash|graffiti|sign|appeal|tenant-rights", "description": "...", "penalty": "$100–$500/day", "howToReport": "...", "howToComply": "...", "timeToCorrect": "10–30 days", "url": "...", "phone": "..." } ] }
Include 10 common code violations in ${location}: 1) Property maintenance violations (peeling paint, broken windows, roof damage), 2) Overgrown vegetation/weeds (city will abate and bill owner), 3) Junk vehicles on property — removal timeline, 4) Unpermitted construction/improvements in ${location}, 5) Noise ordinance violations — quiet hours in ${location}, 6) Illegal dumping/trash violations, 7) Graffiti on private property — owner responsibility, 8) Illegal signs (bandit signs, oversized), 9) How to appeal a code enforcement notice in ${location}, 10) Tenant rights when landlord gets cited — cannot be evicted for reporting habitability. Include ${location} code enforcement hotline/311 number.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { violations: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Code enforcement error:", error);
      res.status(500).json({ error: "Failed to get code enforcement info" });
    }
  });

  // Pedestrian Rights
  app.post("/api/civic/pedestrian-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `pedestrian-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a pedestrian safety and transportation equity expert. Generate a JSON object with pedestrian rights and resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "crosswalk-law|sidewalk-access|ada-complaint|report-hazard|jaywalking|vision-zero|safe-routes|school-crossing|liability|advocacy", "description": "...", "stateRule": "...", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 pedestrian topics for ${location}: 1) ${location} state crosswalk laws — drivers must yield to pedestrians, 2) Right of way in unmarked crosswalks in ${location}, 3) ADA sidewalk accessibility requirements and how to file a complaint, 4) How to report broken sidewalks and hazardous crosswalks to ${location} 311, 5) Jaywalking laws in ${location} — decriminalized in some states (CA, NV, MN), 6) Vision Zero programs in ${location} if any — goal of zero traffic fatalities, 7) Safe Routes to School program near ${location} schools, 8) School crossing guard program — how to request one, 9) If hit by a car — document scene, call 911, preserve evidence, legal rights, 10) Local pedestrian/walking advocacy org in ${location}. Include 311 phone number and ADA complaint URL (ada.gov).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Pedestrian rights error:", error);
      res.status(500).json({ error: "Failed to get pedestrian rights info" });
    }
  });

  // Criminal Justice Reform
  app.post("/api/civic/criminal-justice-reform", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `criminal-justice-reform:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a criminal justice reform policy expert. Generate a JSON object with criminal justice reform issues and advocacy resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "bail-reform|police-oversight|decarceration|restorative-justice|sentencing-reform|diversion-program|public-defender|wrongful-conviction|advocacy|data-transparency", "description": "...", "stateStatus": "Passed|Pending|Not yet introduced", "howToEngage": "...", "url": "...", "phone": "..." } ] }
Include 10 reform topics relevant to ${location}: 1) Bail reform status in ${location} state — cash bail still required or reformed?, 2) Police civilian oversight board in ${location} city — exists or campaign for it, 3) ${location} state decarceration and sentencing reform legislation, 4) Restorative justice programs in ${location} courts, 5) Drug diversion/treatment court programs instead of incarceration, 6) Public defender funding crisis — ${location} caseloads and advocacy, 7) Wrongful conviction review unit in ${location} state AG office, 8) Local criminal justice reform advocacy org in ${location}, 9) Police use-of-force data transparency laws in ${location} state, 10) Second Chance Act reentry funding programs in ${location}. Be accurate about ${location}'s current legislative status.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Criminal justice reform error:", error);
      res.status(500).json({ error: "Failed to get criminal justice reform info" });
    }
  });

  // Public Defender
  app.post("/api/civic/public-defender", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `public-defender:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a criminal defense attorney and right-to-counsel advocate. Generate a JSON object with public defender rights for people in ${location}.
Return: { "resources": [ { "topic": "...", "type": "right-to-counsel|appointment|eligibility|quality|conflict|misdemeanor|appeal|collateral-consequences|alternatives|complaint", "description": "...", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 topics about public defense in ${location}: 1) 6th Amendment right to counsel — when it applies (felonies, misdemeanors with jail time), 2) How to request a public defender at arraignment in ${location}, 3) Income eligibility for public defender in ${location} — financial affidavit process, 4) How to get a different PD if there's a conflict of interest, 5) PD representation in misdemeanor cases in ${location}, 6) Ineffective assistance of counsel claims — how to raise on appeal, 7) Collateral consequences of guilty plea (immigration, housing, employment), 8) Alternatives: law school clinics, legal aid, pro bono criminal defense in ${location}, 9) ${location} Public Defender's office contact info, 10) How to file a complaint against your attorney with ${location} state bar. Include ${location} PD office phone and state bar URL.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Public defender error:", error);
      res.status(500).json({ error: "Failed to get public defender info" });
    }
  });

  // Adoption
  app.post("/api/civic/adoption", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `adoption:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an adoption attorney and child welfare expert. Generate a JSON object with adoption pathways for families in ${location}.
Return: { "paths": [ { "pathway": "...", "type": "domestic-infant|foster-adopt|international|stepparent|kinship|embryo|adult|agency|independent", "description": "...", "timeline": "6–18 months", "cost": "$0–$5,000|$20,000–$50,000", "requirements": ["Home study required", "Background check"], "financialHelp": "Adoption tax credit up to $15,950 (2024)", "url": "...", "phone": "..." } ] }
Include 8 adoption pathways: 1) Foster-to-adopt through ${location} child welfare agency (low/no cost, monthly subsidy, college tuition waivers), 2) Private domestic infant adoption via licensed agency, 3) Independent/attorney-facilitated adoption, 4) International adoption (Hague Convention countries), 5) Stepparent adoption in ${location} family court (simplified process), 6) Kinship/relative adoption when child in foster care, 7) Adult adoption in ${location} (some states allow), 8) Embryo adoption/donation. For foster-adopt include ${location} state agency phone. Include federal Adoption Tax Credit and ${location} state adoption subsidy/assistance programs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { paths: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Adoption error:", error);
      res.status(500).json({ error: "Failed to get adoption info" });
    }
  });

  // Child Custody
  app.post("/api/civic/custody", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `custody:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a family law attorney expert in child custody. Generate a JSON object with custody guidance for ${location} family court.
Return: { "resources": [ { "topic": "...", "type": "legal-custody|physical-custody|parenting-plan|mediation|modification|enforcement|relocation|grandparent-rights|self-help|free-legal", "description": "...", "howToAccess": "...", "cost": "Free|$XX–$XXX", "url": "...", "phone": "..." } ] }
Include 10 custody topics: 1) Legal vs. physical custody distinction in ${location}, 2) Joint vs. sole custody standards (best interests of the child), 3) How to create a parenting plan/agreement, 4) Court-ordered mediation in ${location} (often free or low-cost through the court), 5) How to file for modification when circumstances change, 6) Enforcing a custody order if other parent violates it, 7) Relocating with a child — ${location} notice requirements, 8) Grandparent visitation rights in ${location}, 9) Self-help center at ${location} courthouse (free forms), 10) Free/low-cost family law legal aid in ${location}. Include courthouse self-help center URL and legal aid phone.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Custody error:", error);
      res.status(500).json({ error: "Failed to get custody info" });
    }
  });

  // Zoning
  app.post("/api/civic/zoning", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `zoning:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a land use attorney and city planning expert. Generate a JSON object with zoning and land use guidance for ${location}.
Return: { "resources": [ { "topic": "...", "type": "residential|commercial|variance|conditional-use|rezoning|accessory-dwelling|sign-permit|appeal|historic|lookup", "description": "...", "howToApply": "...", "fee": "$XXX", "processingTime": "4–6 weeks", "url": "...", "phone": "..." } ] }
Include 10 zoning topics for ${location}: 1) How to look up your parcel's zoning designation (GIS map link), 2) Residential zoning types (R1/R2/R3) and what each allows, 3) Commercial zoning and home-based business rules in ${location}, 4) How to apply for a variance when your project doesn't meet code, 5) Conditional Use Permit (CUP) process for special uses, 6) How to petition for rezoning in ${location}, 7) Accessory Dwelling Unit (ADU) rules and permitting in ${location}, 8) Sign permit requirements for businesses, 9) How to appeal a zoning decision to the ${location} Board of Zoning Appeals, 10) Historic district overlay rules and design review. Include ${location} Planning Department phone and zoning GIS map URL if available.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Zoning error:", error);
      res.status(500).json({ error: "Failed to get zoning info" });
    }
  });

  // Bicycle Rights
  app.post("/api/civic/bicycle-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `bicycle-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a bicycle law and safe streets advocacy expert. Generate a JSON object with bicycle rights and resources for ${location}.
Return: { "resources": [ { "topic": "...", "type": "traffic-law|bike-lane|helmet-law|registration|theft-recovery|infrastructure|e-bike|cargo-bike|safe-streets|advocacy", "description": "...", "stateRule": "...", "howToAccess": "...", "cost": "Free", "url": "...", "phone": "..." } ] }
Include 10 bicycle topics for ${location}: 1) ${location} state traffic laws for cyclists (right to use road, "dooring" law, passing distance), 2) Protected bike lane network map in ${location}, 3) Helmet law in ${location} — required for what ages?, 4) Bicycle registration (voluntary or required) in ${location}, 5) Stolen bike recovery — register serial number at 529 Garage, 6) Reporting dangerous infrastructure/potholes to ${location} 311, 7) E-bike classification and rules in ${location} (Class 1/2/3), 8) Bike share programs available in ${location} (Citi Bike, Lyft Bikes, etc.), 9) Safe streets advocacy org in or near ${location}, 10) Bicycle commuter tax benefit (employer-provided, up to $30/month). Include local bike coalition URL and 311 number.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Bicycle rights error:", error);
      res.status(500).json({ error: "Failed to get bicycle rights info" });
    }
  });

  // Special Education
  app.post("/api/civic/special-ed", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `special-ed:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a special education advocate and IDEA expert. Generate a JSON object with special education rights for families in ${location}.
Return: { "rights": [ { "right": "...", "type": "iep|504-plan|evaluation|placement|parent-rights|dispute-resolution|transition|extended-services|early-intervention", "description": "...", "ageRange": "Ages 3–21|Birth–3", "howToRequest": "...", "timeframe": "60 days|30 days", "url": "...", "phone": "..." } ] }
Include 9 rights under IDEA and Section 504: Right to free appropriate public education (FAPE) under IDEA, Right to request a free special ed evaluation (school has 60 days to respond), Individualized Education Program (IEP) team meeting rights, Least Restrictive Environment (LRE) placement rights, Prior Written Notice before any placement change, Parent surrogate rights if no parent available, Procedural safeguards and due process complaint, Mediation as an alternative to due process, Early Intervention (Part C) for birth-to-3 in ${location} (name the ${location} state EI program), Transition planning (IEP must include by age 16). Include ${location} state Parent Training and Info Center (PTI) phone.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Special ed error:", error);
      res.status(500).json({ error: "Failed to get special education info" });
    }
  });

  // Nonprofit
  app.post("/api/civic/nonprofit", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `nonprofit:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a nonprofit formation attorney and foundation expert. Generate a JSON object with steps and resources to start a 501(c)(3) in ${location}.
Return: { "steps": [ { "step": 1, "title": "...", "description": "...", "fee": "Free|$XXX", "timeframe": "...", "url": "..." } ], "resources": [ { "name": "...", "type": "incorporation|501c3-exemption|state-charity-registration|board-governance|fiscal-sponsorship|free-legal|accounting|fundraising|grant-writing", "description": "...", "cost": "Free|$XX", "url": "...", "phone": "..." } ] }
Include 6 steps: 1) Name your org and check availability with ${location} Secretary of State, 2) File Articles of Incorporation with ${location} ($50–$200), 3) Appoint a board (minimum 3 people), 4) File IRS Form 1023 or 1023-EZ at pay.gov ($275–$600), 5) Register with ${location} state charity registration office (if required), 6) Apply for state/local tax exemption. Include 7 free/low-cost resources: ${location} Nonprofit Association, local community foundation grantwriting help, Candid/GuideStar (nonprofit research + funding search), Nonprofit Ready free training (cnm.org), fiscal sponsorship alternative, local legal aid nonprofit law project, QuickBooks/Xero nonprofit discounts.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { steps: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Nonprofit error:", error);
      res.status(500).json({ error: "Failed to get nonprofit info" });
    }
  });

  // Occupational License
  app.post("/api/civic/occupational-license", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `occupational-license:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a professional licensing expert. Generate a JSON object with common occupational licenses in ${location}.
Return: { "licenses": [ { "occupation": "...", "licenseType": "...", "type": "healthcare|construction|cosmetology|real-estate|childcare|food-safety|legal|financial|education|transportation", "requirements": ["Education: ...", "Exam: ...", "Background check"], "fee": "$XXX", "renewalPeriod": "Annual|Biennial", "ceLdRequired": "X hours/year", "reciprocity": "Available from most states|Varies", "regulatoryBoard": "...", "url": "...", "phone": "..." } ] }
Include 10 licensed occupations in ${location}: Registered Nurse (RN), Cosmetologist/Barber, Real Estate Agent, Contractor/Builder, Childcare Provider/Family daycare, Food Handler/ServSafe, LPN, CNA, Electrician/Plumber, School Teacher. For each, include the ${location} state regulatory board name, real license fees, requirements, and CE hours. Include reciprocity info for nurses (NLC compact) and real estate (where applicable).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { licenses: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Occupational license error:", error);
      res.status(500).json({ error: "Failed to get occupational license info" });
    }
  });

  // Open Records / FOIA
  app.post("/api/civic/open-records", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `open-records:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a government transparency and FOIA expert. Generate a JSON object with records request guides for ${location}.
Return: { "tip": "...", "requests": [ { "type": "...", "requestType": "foia|state-public-records|local-records|police-records|court-records|property-records|school-records|health-records|appeals", "description": "...", "agency": "...", "howToFile": "...", "fee": "Free|$0.10/page", "responseDeadline": "20 business days|X days", "exemptions": "Personal privacy, national security, trade secrets", "url": "...", "phone": "..." } ] }
Include 9 record types for ${location}: Federal agency records via FOIA (foia.gov, 20 business days), ${location} state public records request (name the state law, e.g. CPRA in CA, FOIL in NY) with deadline, ${location} city/county records (contracts, budgets, meeting minutes), Police reports and body camera footage in ${location}, ${location} court records (state court website), ${location} county property/deed records (county assessor/recorder), School records (FERPA rights), Medical records (HIPAA right to access in 30 days), FOIA fee waiver for journalists/nonprofits. Tip: always request records in writing, cite the specific law.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { requests: [], tip: "" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Open records error:", error);
      res.status(500).json({ error: "Failed to get open records info" });
    }
  });

  // Caregiver Support
  app.post("/api/civic/caregiver", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `caregiver:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a family caregiver support specialist. Generate a JSON object with caregiver resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "respite-care|paid-leave|tax-credit|support-group|training|legal-planning|home-care|day-program|financial-aid", "description": "...", "eligibility": "...", "benefit": "Up to $X credit|X hours free respite", "cost": "Free|Sliding scale", "howToAccess": "...", "phone": "...", "url": "..." } ] }
Include 9 caregiver resources: ${location} Area Agency on Aging respite care program (call Eldercare Locator 1-800-677-1116), FMLA/PFML paid family leave for caregivers in ${location} state, Child and Dependent Care Tax Credit (federal, up to $3,000), Caregiver Action Network online support community, AARP caregiver training program, advance directive/power of attorney legal planning (free at some hospitals), Medicaid-funded home health aide or adult day program in ${location}, state Medicaid self-directed care allowing family members to be paid as caregivers, local nonprofit caregiver coalition in ${location}. Verify if ${location}'s state has paid family leave.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Caregiver error:", error);
      res.status(500).json({ error: "Failed to get caregiver resources" });
    }
  });

  // Refugee Services
  app.post("/api/civic/refugee", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `refugee:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a refugee resettlement and asylum expert. Generate a JSON object with refugee and asylum seeker resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "resettlement|asylum|work-authorization|cash-assistance|english-classes|healthcare|legal-aid|family-reunification|cultural-orientation", "description": "...", "eligibility": "Refugees|Asylees|All immigrants", "timeframe": "90 days|1 year", "cost": "Free", "howToAccess": "...", "phone": "...", "url": "..." } ] }
Include 9 resources: local resettlement agency in or near ${location} (IRC, USCRI, Catholic Charities, etc. — use the nearest real one), asylum application process and legal help, Employment Authorization Document (EAD) process, Refugee Cash Assistance (RCA) or Matching Grant program, free English classes through resettlement agency or adult school in ${location}, Refugee Medical Assistance (RMA) program, free legal aid for asylum cases (CLINIC, NIJC, PAIR Project), family reunification petition process, cultural orientation program from local resettlement agency.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Refugee error:", error);
      res.status(500).json({ error: "Failed to get refugee resources" });
    }
  });

  // Unhoused / Homeless Services
  app.post("/api/civic/unhoused", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `unhoused:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a homeless services and housing expert. Generate a JSON object with shelter and homeless services for ${location}.
Return: { "resources": [ { "name": "...", "type": "emergency-shelter|rapid-rehousing|transitional-housing|permanent-supportive|outreach|meal-program|storage|hygiene|benefits-help|211-hotline", "description": "...", "eligibility": "Anyone|Single adults|Families|Veterans|Youth", "hours": "24/7|7pm–7am", "cost": "Free", "howToAccess": "...", "phone": "...", "url": "..." } ] }
Include 10 services: 211 hotline for immediate referrals in ${location}, local emergency shelter (use real shelter name if known), family shelter, women's shelter, youth shelter (if applicable), outreach team/mobile unit in ${location}, meal program (soup kitchen/food pantry), safe storage for belongings, public hygiene center/shower, HUD-funded rapid rehousing and CoC program in ${location} continuum of care. Mark 211 as the first resource. Include Veterans and LGBTQ-specific shelters if available in ${location}.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Unhoused error:", error);
      res.status(500).json({ error: "Failed to get homeless services info" });
    }
  });

  // Human Trafficking
  app.post("/api/civic/trafficking", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `trafficking:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a human trafficking survivor services and law enforcement liaison expert. Generate a JSON object with anti-trafficking resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "hotline|survivor-services|legal-aid|t-visa|safe-harbor|shelter|healthcare|report-tip|prevention", "description": "...", "eligibility": "Trafficking survivors|Minors|All", "cost": "Free", "howToAccess": "...", "phone": "...", "textLine": "...", "url": "..." } ] }
Include 9 resources: National Human Trafficking Hotline (1-888-373-7888, text 233733), local survivor services org in or near ${location}, free immigration legal aid for T-Visa applications, T-Visa and U-Visa for trafficking victims (immigration protection + work auth), ${location} state safe harbor law for minors (protection from prosecution), emergency shelter/safe house for trafficking survivors near ${location}, trauma-informed healthcare at local FQHC or hospital, DHS tip reporting at tips.dhs.gov, local law enforcement specialized unit contact. Include textLine for hotline.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Trafficking error:", error);
      res.status(500).json({ error: "Failed to get trafficking resources" });
    }
  });

  // Community Garden
  app.post("/api/civic/community-garden", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `community-garden:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a community food systems and urban agriculture expert. Generate a JSON object with community garden and urban farming resources for ${location}.
Return: { "tip": "...", "resources": [ { "name": "...", "type": "community-plot|urban-farm|seed-library|composting|food-forest|school-garden|grow-grant|master-gardener|tool-lending", "description": "...", "eligibility": "...", "waitlist": true/false, "fee": "Free|$XX/season", "howToJoin": "...", "location": "Neighborhood or address", "phone": "...", "url": "..." } ] }
Include 8 resources for ${location}: city parks department community garden (plot rental), local urban farm/CSA program, public library seed lending library, city composting drop-off or pickup program, nearest food forest/gleaning program, master gardener extension program (state university cooperative extension), community garden small grant programs (USDA CFPG, local foundation), tool lending library at local library or makerspace. Mark waitlist:true if community garden plots typically have waitlists. Tip: start a new community garden with 501(c)(3) fiscally sponsored by local nonprofit.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [], tip: "" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Community garden error:", error);
      res.status(500).json({ error: "Failed to get community garden info" });
    }
  });

  // Indigenous Resources
  app.post("/api/civic/indigenous", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `indigenous:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a Native American tribal services and indigenous rights expert. Generate a JSON object with resources for indigenous and tribal community members in ${location}.
Return: { "tribes": "Names of tribal nations in or near ${location}", "resources": [ { "name": "...", "type": "health-services|education|legal-rights|tribal-government|housing|economic-development|cultural-preservation|land-rights|voting-rights", "description": "...", "eligibility": "Enrolled tribal members|All Native Americans|All residents", "cost": "Free|Low cost", "howToAccess": "...", "phone": "...", "url": "..." } ] }
Include known tribal nations in/near ${location}. Include 9 resources: Indian Health Service (IHS) clinic nearest to ${location} if applicable, BIA tribal enrollment and services, tribal college or scholarship programs for AI/AN students, Native American Rights Fund legal aid (narf.org), NCAI policy tools (ncai.org), USDA tribal agriculture programs, HUD Section 184 Indian Home Loan Guarantee, Native American voter registration and polling rights guides for ${location}, local cultural center or pow-wow listings.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [], tribes: "" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Indigenous error:", error);
      res.status(500).json({ error: "Failed to get indigenous resources" });
    }
  });

  // Privacy / Data Rights
  app.post("/api/civic/privacy", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `privacy:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a digital privacy and consumer data rights expert. Generate a JSON object with privacy rights and data protection tools for residents of ${location}.
Return: { "stateProtection": "One sentence on ${location} state data privacy law (e.g. CCPA for California, CPA for Colorado, etc.)", "rights": [ { "right": "...", "type": "data-deletion|opt-out|credit-freeze|surveillance-rights|workplace-privacy|medical-privacy|state-law|federal-law|free-tool", "description": "...", "howToExercise": "...", "appliesTo": "Big tech companies|Credit bureaus|Employers|Healthcare providers", "url": "...", "phone": "..." } ] }
Include current ${location} state data privacy law. Include 10 rights/tools: Right to know what data is collected (CCPA/state law), Right to delete personal data, Right to opt out of data sale, Free credit freeze at Equifax/Experian/TransUnion, Opt out of prescreened credit offers (optoutprescreen.com), HIPAA right to access/correct medical records, Right to request free annual credit report (annualcreditreport.com), FTC complaint for data misuse, Employer monitoring disclosure rights in ${location}, Local city/county facial recognition ban or surveillance ordinance if applicable.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [], stateProtection: "" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Privacy error:", error);
      res.status(500).json({ error: "Failed to get privacy info" });
    }
  });

  // Mortgage
  app.post("/api/civic/mortgage", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `mortgage:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a HUD-approved housing counselor. Generate a JSON object with mortgage and homebuyer programs for ${location}.
Return: { "tip": "...", "programs": [ { "name": "...", "type": "first-time-buyer|down-payment-assistance|fha-loan|va-loan|usda-loan|refinance|foreclosure-prevention|hud-counseling|reverse-mortgage", "description": "...", "eligibility": "...", "benefit": "Up to $X,XXX grant or X% interest rate", "downPayment": "3.5%", "creditScoreMin": "580", "url": "...", "phone": "..." } ] }
Include 9 programs: ${location} state/city First-Time Homebuyer program (down payment assistance), FHA loan (3.5% down, 580+ credit), VA loan for veterans ($0 down), USDA loan for rural areas ($0 down), Fannie Mae HomeReady (3% down, low income), Freddie Mac Home Possible (3% down), HUD-approved free counseling (1-800-569-4287), HAFA or state foreclosure prevention program, ${location} state housing finance agency programs. Tip: always compare APR not just interest rate.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [], tip: "" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Mortgage error:", error);
      res.status(500).json({ error: "Failed to get mortgage programs" });
    }
  });

  // Public Health
  app.post("/api/civic/public-health", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `public-health:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public health and community health expert. Generate a JSON object with free and low-cost public health services for ${location}.
Return: { "services": [ { "name": "...", "type": "free-clinic|vaccination|disease-screening|maternal-health|dental|vision|mental-health-crisis|substance-use|environmental-health|outbreak-alert", "description": "...", "eligibility": "All residents|Low income|Uninsured", "cost": "Free|Sliding scale", "howToAccess": "...", "phone": "...", "url": "..." } ] }
Include 10 services for ${location}: local ${location} county health department (immunizations, STI testing, TB testing), FQHC/community health center (all incomes, sliding scale), free dental clinics (local dental schools or free clinic), WIC program (maternal and infant nutrition), local mental health crisis line, 988 Suicide & Crisis Lifeline, Narcan distribution and substance use treatment, lead paint/environmental health testing, local outbreak/disease alert system signup, free vision screening programs. Use real ${location} county health department details where possible.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Public health error:", error);
      res.status(500).json({ error: "Failed to get public health info" });
    }
  });

  // Student Loan
  app.post("/api/civic/student-loan", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `student-loan:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a federal student loan and financial aid expert. Generate a JSON object with student loan relief and forgiveness programs.
Return: { "tip": "...", "programs": [ { "name": "...", "type": "income-driven-repayment|public-service-forgiveness|teacher-forgiveness|deferment|forbearance|refinance|discharge|state-relief|default-rehabilitation", "description": "...", "forgivenesAmount": "Remaining balance|$17,500", "eligibility": "...", "howToApply": "...", "timeToForgiveness": "10 years|20 years", "url": "...", "phone": "..." } ] }
Include 8 programs: SAVE income-driven repayment plan (5% of discretionary income), Public Service Loan Forgiveness PSLF (10 years government/nonprofit work), Teacher Loan Forgiveness ($17,500 for low-income schools), Total and Permanent Disability Discharge, Borrower Defense to Repayment (school fraud/closed school), economic hardship deferment, general forbearance, ${location} state student loan forgiveness or assistance programs if any exist. Tip: consolidate FFEL loans to access IDR and PSLF.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [], tip: "" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Student loan error:", error);
      res.status(500).json({ error: "Failed to get student loan info" });
    }
  });

  // Bankruptcy
  app.post("/api/civic/bankruptcy", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `bankruptcy:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a bankruptcy attorney advisor. Generate a JSON object with bankruptcy chapters and free resources for ${location}.
Return: { "chapters": [ { "chapter": "Chapter 7", "nickname": "Liquidation", "description": "...", "whoItHelps": "...", "fillingFee": "$338", "timeframe": "3–6 months", "whatItDoes": "...", "pros": ["...", "..."], "cons": ["...", "..."], "url": "..." } ], "resources": [ { "name": "...", "type": "legal-aid|free-counseling|court-filing|exemption-guide|trustee-locator|credit-counseling|rebuild-credit", "description": "...", "cost": "Free|$XXX", "phone": "...", "url": "..." } ] }
Include Chapter 7 ($338 fee, 3–6 months, liquidates unsecured debt, means test required), Chapter 13 ($313 fee, 3–5 year repayment plan, keeps assets, catches up on mortgage). Include 6 resources: local ${location} legal aid bankruptcy clinic, required pre-filing credit counseling (NFCC), US Trustee Program trustee locator, ${location} federal bankruptcy court self-help, ${location} state exemption guide (what assets are protected), free credit rebuilding resources post-bankruptcy. List specific pros/cons for each chapter.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { chapters: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Bankruptcy error:", error);
      res.status(500).json({ error: "Failed to get bankruptcy info" });
    }
  });

  // Heat Relief
  app.post("/api/civic/heat-relief", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `heat-relief:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a heat emergency preparedness and public health expert. Generate a JSON object with heat relief resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "cooling-center|utility-shutoff-protection|ac-assistance|emergency-alert|check-on-neighbor|heat-illness|low-income-utility|senior-outreach", "description": "...", "eligibility": "All residents|Low income|Seniors", "hours": "...", "cost": "Free", "howToAccess": "...", "phone": "...", "url": "..." } ], "safetyTips": [ { "tip": "...", "detail": "...", "forGroup": "Seniors|Children|Outdoor workers" } ] }
Include 8 resources: ${location} city/county cooling center locator (311 or city website), LIHEAP/HEAP summer cooling assistance, state or local AC unit assistance program, emergency alert system signup for heat advisories, utility shutoff moratorium during heat emergencies (if applicable in ${location}), senior wellness check program, hydration station map, heat-related illness recognition and 911 protocol. Include 5 safety tips (signs of heat stroke, hydration, checking on neighbors, pets, cars). Tailor specific details to ${location}'s climate and programs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { resources: [], safetyTips: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Heat relief error:", error);
      res.status(500).json({ error: "Failed to get heat relief info" });
    }
  });

  // Wage Theft
  app.post("/api/civic/wage-theft", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `wage-theft:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a wage theft and labor law expert. Generate a JSON object with wage theft information and recovery resources for ${location}.
Return: { "minimumWage": "$XX.XX/hour (as of 20XX)", "theftTypes": [ { "type": "...", "description": "...", "example": "...", "isIllegal": true } ], "resources": [ { "name": "...", "resourceType": "complaint|back-pay|retaliation-protection|record-keeping|legal-aid|class-action|state-labor|federal-dol", "description": "...", "howToFile": "...", "recoverableDamages": "Double back pay + attorney fees", "cost": "Free|Contingency", "phone": "...", "url": "..." } ] }
Include current minimum wage for ${location} (state + local if higher). Include 6 wage theft types (minimum wage violations, overtime theft, tip theft, off-the-clock work, illegal deductions, final paycheck delays). Include 7 recovery resources: DOL Wage and Hour Division complaint, ${location} state labor department claim, local worker center, legal aid wage theft clinic, private attorney (contingency), how to document stolen wages, how to file a class action.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { theftTypes: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Wage theft error:", error);
      res.status(500).json({ error: "Failed to get wage theft info" });
    }
  });

  // Naturalization
  app.post("/api/civic/naturalization", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `naturalization:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a USCIS naturalization expert. Generate a JSON object with the citizenship process and free resources for ${location}.
Return: { "processingTime": "X–X months", "steps": [ { "step": 1, "title": "...", "description": "...", "fee": "$XXX", "timeframe": "...", "tip": "...", "url": "..." } ], "resources": [ { "name": "...", "type": "eligibility-check|n400-form|civics-prep|free-classes|fee-waiver|legal-aid|language-help|fingerprinting|interview-prep", "description": "...", "cost": "Free|$XX", "phone": "...", "url": "..." } ] }
Include current USCIS N-400 processing time and 6 steps: check eligibility (5 years LPR, good moral character, English), complete N-400 at uscis.gov ($760 fee + $85 biometrics, or fee waiver), biometrics appointment, background check, interview + civics/English test, oath of allegiance ceremony. Include 7 free resources in ${location}: USCIS self-check tool, free civics test practice (uscis.gov), free citizenship classes at local library/community college/nonprofit in ${location}, fee waiver (Form I-912), CLINIC or local immigration legal aid, interpreter at USCIS interview (bring your own for some offices), USCIS Contact Center.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { steps: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Naturalization error:", error);
      res.status(500).json({ error: "Failed to get naturalization info" });
    }
  });

  // Rural Aid
  app.post("/api/civic/rural-aid", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `rural-aid:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a USDA Rural Development expert. Generate a JSON object with rural community programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "usda-rural-dev|broadband|water-sanitation|rural-health|farm-loans|rural-housing|rural-energy|community-facilities|rural-business", "description": "...", "eligibility": "Rural areas under X,XXX population|...", "benefit": "Up to $X,XXX grant|X% interest loan", "cost": "Free|Low interest", "howToApply": "...", "phone": "...", "url": "..." } ] }
Include 9 USDA and rural programs: USDA ReConnect broadband grants, USDA Single Family Housing Direct Loan (Section 502, very low income rural homebuyers), USDA Rural Repair and Rehabilitation grants (Section 504, elderly), Rural Health Clinic program and rural telehealth, FSA farm loans for beginning farmers, USDA Water and Environmental Programs (rural water/sewer), Rural Energy for America (REAP) grants/loans, Community Facilities grants for nonprofits/local gov, USDA Business and Industry (B&I) guaranteed loans. Tailor to ${location}.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Rural aid error:", error);
      res.status(500).json({ error: "Failed to get rural aid info" });
    }
  });

  // Business License
  app.post("/api/civic/business-license", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `business-license:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a small business licensing and permits expert. Generate a JSON object with business launch steps and license types for ${location}.
Return: { "steps": [ { "step": 1, "title": "...", "description": "...", "fee": "$X", "timeframe": "1–3 days|Instant", "url": "..." } ], "licenses": [ { "name": "...", "type": "general-business|professional-license|seller-permit|food-handler|home-occupation|ein|dba|zoning-permit|building-permit", "description": "...", "whoNeeds": "...", "fee": "Free|$X", "renewalPeriod": "Annual|Biennial", "url": "...", "phone": "..." } ] }
Include 5 launch steps for ${location}: choose business structure (LLC/sole prop/corp), register business name/DBA with ${location} county, get free EIN from IRS (irs.gov), apply for local ${location} business license, apply for state seller's permit if selling goods. Include 7 license types: General Business License from ${location} city/county, Seller's/Use Tax Permit (free), EIN from IRS (free), DBA/fictitious name, Home Occupation Permit, Food Handler's Permit (if food biz), state professional licenses (contractor/cosmetology/etc).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { steps: [], licenses: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Business license error:", error);
      res.status(500).json({ error: "Failed to get business license info" });
    }
  });

  // Civic Tech
  app.post("/api/civic/civic-tech", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `civic-tech:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civic technology and open government expert. Generate a JSON object with the best civic tech tools for residents of ${location}.
Return: { "tip": "one sentence on civic tech participation", "tools": [ { "name": "...", "type": "transparency|participation|petition|budget-tracking|legislation|contact-reps|open-data|meeting-alerts|mapping|accountability", "description": "...", "bestFor": "...", "platform": "web|mobile|both", "cost": "Free|$X/year", "url": "https://...", "openSource": true/false } ] }
Include 10 civic tools: GovTrack.us (federal legislation), OpenSecrets.org (money in politics), USASpending.gov (federal spending), local ${location} open data portal (data.cityname.gov), EveryAction/5Calls.org (contact reps), Change.org (petitions), SeeClickFix or 311 app (report local issues), Yelp for America (rate gov services), Ballotpedia (elections), Councilmatic or similar local meeting tracker for ${location}. Set openSource:true for fully open tools.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { tip: "", tools: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Civic tech error:", error);
      res.status(500).json({ error: "Failed to get civic tech info" });
    }
  });

  // Prison Visitation
  app.post("/api/civic/prison-visitation", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `prison-visitation:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an incarcerated persons' rights and family advocacy expert. Generate a JSON object with prison visitation rights and communication resources for ${location}.
Return: { "rights": [ { "right": "...", "authority": "Constitution|BOP|State DOC", "detail": "..." } ], "resources": [ { "name": "...", "type": "visit-scheduling|video-visit|phone-call|mail-rules|money-transfer|family-support|reentry-planning|legal-call|grievance", "description": "...", "howToUse": "...", "cost": "Free|$X/min|$X/visit", "phone": "...", "url": "..." } ] }
Include 5 rights (right to receive visits, attorney-client privileged calls, access to courts, right to mail, protection from retaliation for grievances). Include 8 resources for ${location}: state DOC visit scheduling portal, video visitation (Securus/GTL/Telmate), phone call rates and how to set up account, mail rules and scanning, JPay/GreenDot money transfers, local family support groups (Family Justice Center), reentry planning through case manager, how to file a grievance.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rights: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Prison visitation error:", error);
      res.status(500).json({ error: "Failed to get prison visitation info" });
    }
  });

  // Mental Health Court
  app.post("/api/civic/mental-health-court", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `mental-health-court:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a mental health court and diversion program expert. Generate a JSON object with treatment courts and crisis resources for ${location}.
Return: { "courts": [ { "name": "...", "type": "mental-health-court|drug-court|veterans-court|community-court|crisis-intervention|competency-restoration|jail-diversion|restorative-justice", "description": "...", "eligibility": "...", "outcome": "Charges dismissed|Reduced sentence|...", "howToApply": "...", "phone": "...", "url": "..." } ], "crisisResources": [ { "name": "...", "description": "...", "available": "24/7|Business hours", "cost": "Free", "phone": "...", "url": "..." } ] }
Include 6 diversion courts in ${location}: Mental Health Court (felony/misdemeanor), Drug Treatment Court, Veterans Treatment Court, Community Court for low-level offenses, CIT crisis intervention team pre-arrest diversion, Competency Restoration program. Include 4 crisis resources: 988 Lifeline, local mobile crisis unit, NAMI helpline, local community mental health center.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { courts: [], crisisResources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Mental health court error:", error);
      res.status(500).json({ error: "Failed to get mental health court info" });
    }
  });

  // Disaster Relief
  app.post("/api/civic/disaster-relief", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `disaster-relief:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a FEMA disaster relief and emergency assistance expert. Generate a JSON object with disaster relief programs and steps for ${location}.
Return: { "steps": [ { "step": 1, "title": "...", "description": "...", "timing": "Immediately|Within 24h|Within 30 days" } ], "programs": [ { "name": "...", "type": "fema-ia|sba-loan|snap-disaster|unemployment-disaster|housing-assistance|crisis-counseling|nfip-flood|state-program|nonprofit-relief", "description": "...", "eligibility": "...", "benefit": "$X,XXX max|Up to $X/month", "deadline": "60 days from declaration|...", "howToApply": "...", "phone": "...", "url": "..." } ] }
Include 4 immediate steps (document damage with photos, register with FEMA online/app, contact insurance, check for local shelter). Include 8 programs: FEMA Individual Assistance (IA) housing and personal property grants, SBA low-interest disaster loans, Disaster SNAP (D-SNAP), Disaster Unemployment Assistance (DUA), FEMA transitional housing, FEMA crisis counseling program, National Flood Insurance Program (NFIP), American Red Cross and local relief nonprofits in ${location}.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { steps: [], programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Disaster relief error:", error);
      res.status(500).json({ error: "Failed to get disaster relief info" });
    }
  });

  // Housing Voucher
  app.post("/api/civic/housing-voucher", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `housing-voucher:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a HUD housing assistance expert. Generate a JSON object with housing voucher and rental assistance programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "section-8|project-based|rapid-rehousing|emergency-housing|veterans-voucher|disability-voucher|shelter-plus-care|state-rental-assistance", "description": "...", "eligibility": "...", "waitlistStatus": "open|closed|lottery", "waitlistLength": "X months|N/A", "paymentStandard": "$X,XXX/mo for 1BR", "howToApply": "...", "phone": "...", "url": "..." } ], "rights": [ { "right": "...", "detail": "..." } ] }
Include 6-7 programs: Section 8/Housing Choice Voucher from local PHA in ${location} (with current waitlist status), project-based Section 8, rapid rehousing for homeless families, HUD-VASH veterans voucher, emergency housing voucher (EHV), state emergency rental assistance. Include 4 tenant rights (right to inspect unit, right to port voucher, right to reasonable accommodation, protection from landlord discrimination).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [], rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Housing voucher error:", error);
      res.status(500).json({ error: "Failed to get housing voucher info" });
    }
  });

  // Unemployment Insurance
  app.post("/api/civic/unemployment-insurance", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `unemployment-insurance:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a state unemployment insurance expert. Generate a JSON object with UI filing steps and programs for ${location}.
Return: { "weeklyBenefitRange": "$XXX–$XXX/week", "steps": [ { "step": 1, "title": "...", "description": "...", "deadline": "...", "url": "..." } ], "programs": [ { "name": "...", "type": "regular-ui|extended-benefits|trade-adjustment|disaster-ui|self-employed|misclassified|appeal|work-search", "description": "...", "eligibility": "...", "weeklyBenefit": "$XXX", "maxWeeks": "XX", "url": "...", "phone": "..." } ] }
Include weekly benefit range for ${location} and 4 filing steps (file online, serve waiting week, certify weekly, conduct work search). Include 6 programs: regular UI for ${location}, extended benefits (EB) when triggered, Trade Adjustment Assistance for trade-displaced workers, Disaster UI, how to appeal a denial, required work search activities.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { steps: [], programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Unemployment insurance error:", error);
      res.status(500).json({ error: "Failed to get unemployment insurance info" });
    }
  });

  // Prescription Drugs
  app.post("/api/civic/prescription-drugs", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `prescription-drugs:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a prescription drug access expert. Generate a JSON object with free and low-cost drug programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "manufacturer-pap|state-program|goodrx|cost-plus|medicare-lis|340b|community-pharmacy|generic-switch|pill-splitting", "description": "...", "eligibility": "Income under $X,XXX|Medicare Part D|...", "savings": "Up to 80%|Free", "cost": "Free|$X/prescription", "howToEnroll": "...", "phone": "...", "url": "..." } ] }
Include 9-10 programs: major manufacturer PAPs (NeedyMeds.org, RxAssist), GoodRx coupon cards (free), Mark Cuban Cost Plus Drugs (costplusdrugs.com), Medicare Extra Help/LIS, state pharmaceutical assistance program for ${location}, 340B community health center pharmacy, local free clinic pharmacy, tips on generic drug substitution (80% cheaper), Medicare drug price negotiations (Inflation Reduction Act $35 insulin cap, $2,000 OOP cap).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Prescription drugs error:", error);
      res.status(500).json({ error: "Failed to get prescription drug info" });
    }
  });

  // Criminal Record
  app.post("/api/civic/criminal-record", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `criminal-record:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a criminal record relief and expungement attorney. Generate a JSON object with record clearing options for ${location}.
Return: { "options": [ { "name": "...", "type": "expungement|sealing|set-aside|pardon|certificate-of-relief|record-check|background-check-rights|clean-slate", "description": "...", "eligibleOffenses": "Misdemeanors, non-violent felonies|...", "waitingPeriod": "X years after completion", "cost": "Free|$X filing fee", "automatedEligibility": true/false, "howToApply": "...", "url": "...", "phone": "..." } ], "rights": [ { "right": "...", "detail": "..." } ] }
Include 6-7 options for ${location}: expungement eligibility and process, record sealing, automatic Clean Slate eligibility (if ${location} has it), governor's pardon process, certificate of relief/good conduct, how to get a copy of your record, FCRA background check dispute rights. Include 4 background check rights (7-year rule for non-convictions, right to dispute errors, ban-the-box protections, right to see background check used against you).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { options: [], rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Criminal record error:", error);
      res.status(500).json({ error: "Failed to get criminal record info" });
    }
  });

  // Transit Access
  app.post("/api/civic/transit-access", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `transit-access:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public transit and ADA accessibility expert. Generate a JSON object with discounted transit programs and ADA rights for ${location}.
Return: { "rights": [ { "right": "...", "law": "ADA|FTA|ACAA", "detail": "..." } ], "programs": [ { "name": "...", "type": "paratransit|reduced-fare|free-transit|senior-pass|disability-pass|low-income-pass|bike-share|rideshare-subsidy", "description": "...", "eligibility": "...", "cost": "Free|$X/mo", "benefit": "...", "howToApply": "...", "phone": "...", "url": "..." } ] }
Include 4 ADA transit rights (paratransit required within 3/4 mile of fixed route, equal access, service animal rights, priority seating). Include 7-8 programs for ${location}: ADA paratransit service, senior/disability reduced fare, low-income transit pass, free transit for seniors/disabled in some cities, free transit for students, bikeshare low-income membership, Medicaid non-emergency transportation.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rights: [], programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Transit access error:", error);
      res.status(500).json({ error: "Failed to get transit access info" });
    }
  });

  // Senior Housing
  app.post("/api/civic/senior-housing", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `senior-housing:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a senior housing and elder care expert. Generate a JSON object with senior housing options and rights for ${location}.
Return: { "options": [ { "name": "...", "type": "independent-living|assisted-living|memory-care|nursing-home|norc|aging-in-place|section-202|naturally-occurring|continuing-care", "description": "...", "costRange": "$X,XXX–$X,XXX/mo", "medicaidCovered": true/false, "waitlist": "X–X months|N/A", "inspection": "https://...", "url": "...", "phone": "..." } ], "rights": [ { "right": "...", "detail": "..." } ], "resources": [ { "name": "...", "description": "...", "phone": "...", "url": "..." } ] }
Include 7 housing options: Independent living community, Assisted living, Memory care/Alzheimer's unit, Skilled nursing facility (Medicaid eligible), HUD Section 202 affordable senior housing (with waitlist), NORC/Village aging-in-place model, Continuing Care Retirement Community. Include 5 resident rights (dignity/privacy, right to discharge notice, grievance procedure, personalized care plan, right to visits). Include 3 resources: Eldercare Locator, Medicare Nursing Home Compare, Area Agency on Aging for ${location}.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { options: [], rights: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Senior housing error:", error);
      res.status(500).json({ error: "Failed to get senior housing info" });
    }
  });

  // Digital Access
  app.post("/api/civic/digital-access", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `digital-access:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a digital equity and broadband access expert. Generate a JSON object with free and low-cost internet programs for ${location}.
Return: { "speedTest": "https://broadbandmap.fcc.gov", "programs": [ { "name": "...", "type": "low-cost-internet|free-device|acp|digital-literacy|library-wifi|senior-tech|school-device|hotspot|broadband-map", "description": "...", "eligibility": "SNAP recipients|Medicaid|...", "benefit": "$X/mo internet|Free laptop|...", "cost": "Free|$X/mo", "howToApply": "...", "phone": "...", "url": "..." } ] }
Include 8-9 programs: ISP low-income plans (Comcast Internet Essentials, AT&T Access), free device programs through libraries or nonprofits, free WiFi at public libraries in ${location}, T-Mobile Connect/Spectrum community plans, Digital Equity Act funded programs in state, EveryoneOn.org, FCC broadband map to check coverage, senior tech training at AARP or libraries, school/student device lending programs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { speedTest: "https://broadbandmap.fcc.gov", programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Digital access error:", error);
      res.status(500).json({ error: "Failed to get digital access info" });
    }
  });

  // Gig Worker Rights
  app.post("/api/civic/gig-worker-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `gig-worker-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a labor rights and gig economy expert. Generate a JSON object with gig worker rights and resources for ${location}.
Return: { "rights": [ { "right": "...", "detail": "...", "status": "federal-law|some-states|proposed" } ], "taxTips": [ { "title": "...", "detail": "...", "savings": "..." } ], "resources": [ { "name": "...", "type": "misclassification-complaint|workers-comp|unemployment|tax-help|collective-action|portable-benefits|legal-aid|worker-org", "description": "...", "whoItHelps": "...", "cost": "Free|Low cost", "phone": "...", "url": "..." } ] }
Include 6 rights (minimum wage if misclassified as employee, anti-retaliation for reporting, workers comp in some states, NYC/CA platform worker rights, right to file misclassification complaint, right to organize). Include 4 self-employment tax tips (quarterly estimated taxes, deduct mileage/home office/phone, SE tax deduction, retirement accounts). Include 6-7 resources for ${location}.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rights: [], taxTips: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Gig worker rights error:", error);
      res.status(500).json({ error: "Failed to get gig worker rights info" });
    }
  });

  // Consumer Debt
  app.post("/api/civic/consumer-debt", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `consumer-debt:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a consumer debt and FDCPA expert. Generate a JSON object with consumer debt rights and resources for ${location}.
Return: { "rights": [ { "right": "...", "law": "FDCPA|FCRA|CFPB|State law", "detail": "..." } ], "statutes": [ { "debtType": "Credit Card", "years": "X years", "note": "..." } ], "resources": [ { "name": "...", "type": "debt-validation|cease-communication|credit-dispute|debt-settlement|bankruptcy|legal-aid|nonprofit-counseling|statute-of-limitations", "description": "...", "howToUse": "...", "cost": "Free|Low cost", "phone": "...", "url": "..." } ] }
Include 6 FDCPA rights (validation letter, cease communication, no harassment, no calls before 8am/after 9pm, no false statements, sue for violations). Include statute of limitations for 4 debt types in ${location} (credit card, medical, personal loan, auto). Include 7 resources: CFPB complaint, FTC resources, AnnualCreditReport.com dispute, NFCC counseling, local legal aid, bankruptcy clinic, debt settlement guidance.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rights: [], statutes: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Consumer debt error:", error);
      res.status(500).json({ error: "Failed to get consumer debt info" });
    }
  });

  // Public Safety
  app.post("/api/civic/public-safety", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `public-safety:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a community safety and civil rights expert. Generate a JSON object with public safety programs and rights for ${location}.
Return: { "programs": [ { "name": "...", "type": "neighborhood-watch|police-community|crime-report|safe-exchange|crisis-line|hate-crime|cybercrime|senior-safety|youth-program", "description": "...", "howToJoin": "...", "cost": "Free", "phone": "...", "url": "..." } ], "rights": [ { "right": "...", "detail": "..." } ] }
Include 8-9 programs: local neighborhood watch, community policing program, online crime reporting for ${location} PD, safe exchange zone at police station, 988 crisis line, hate crime reporting, IC3 cybercrime, senior fraud prevention, police youth explorer program. Include 5 rights in police encounters (right to remain silent, right to refuse consent to search, right to record police, right to leave if not detained, right to attorney).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { programs: [], rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Public safety error:", error);
      res.status(500).json({ error: "Failed to get public safety info" });
    }
  });

  // Courts Guide
  app.post("/api/civic/courts-guide", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `courts-guide:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a court navigator and legal aid expert. Generate a JSON object with court types and how to file cases in ${location}.
Return: { "courts": [ { "name": "...", "type": "small-claims|civil|family|probate|traffic|criminal|appeals|federal|administrative", "jurisdiction": "...", "filingFee": "$X", "dollarLimit": "$X,XXX", "howToFile": "...", "selfRepAllowed": true/false, "url": "...", "phone": "..." } ], "resources": [ { "name": "...", "description": "...", "cost": "Free", "phone": "...", "url": "..." } ] }
Include 7 court types in ${location}: Small Claims (dollar limit, filing fee), Civil Superior/District, Family Court, Probate/Estate, Traffic, state Appeals Court, and US District Court. Include 4 free legal help resources: court self-help center, state bar lawyer referral, legal aid society, online legal forms.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { courts: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Courts guide error:", error);
      res.status(500).json({ error: "Failed to get courts guide info" });
    }
  });

  // Disability Employment
  app.post("/api/civic/disability-employment", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `disability-employment:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a disability employment and ADA expert. Generate a JSON object with disability employment rights and resources for ${location}.
Return: { "rights": [ { "right": "...", "law": "ADA|Rehab Act|ADAAA|...", "detail": "..." } ], "resources": [ { "name": "...", "type": "vocational-rehab|ticket-to-work|ada-complaint|job-placement|accommodation-help|supported-employment|disability-disclosure|benefits-counseling", "description": "...", "whoItHelps": "...", "cost": "Free", "phone": "...", "url": "..." } ] }
Include 6 ADA workplace rights (reasonable accommodation, no discrimination, medical inquiry limits, accessible application process, return-to-work rights, anti-retaliation) and 7-8 resources: state vocational rehabilitation office in ${location}, SSA Ticket to Work, JAN accommodation network, EEOC complaint, state disability employment agency, supported employment program, WIPA benefits counseling.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rights: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Disability employment error:", error);
      res.status(500).json({ error: "Failed to get disability employment info" });
    }
  });

  // Identity Theft
  app.post("/api/civic/identity-theft", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `identity-theft:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an identity theft recovery expert. Generate a JSON object with identity theft recovery steps and resources.
Return: { "steps": [ { "step": 1, "title": "...", "description": "...", "urgency": "immediate|within-days|within-weeks", "url": "...", "phone": "..." } ], "resources": [ { "name": "...", "type": "credit-freeze|fraud-alert|ftc-report|irs-pin|government-id|credit-monitoring|legal-aid|medical-id-theft|child-id-theft", "description": "...", "cost": "Free|$X/mo", "deadline": "...", "phone": "...", "url": "..." } ] }
Include 6 recovery steps in order (report to FTC at identitytheft.gov, place credit freeze at all 3 bureaus, file police report, dispute fraudulent accounts, get IRS IP PIN, check medical records). Include 8-9 resources: FTC IdentityTheft.gov, Equifax/Experian/TransUnion free freeze, AnnualCreditReport.com, IRS IP PIN, state attorney general, SSA fraud line, local legal aid for ${location}, medical identity theft resolution.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { steps: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Identity theft error:", error);
      res.status(500).json({ error: "Failed to get identity theft info" });
    }
  });

  // Advance Directive
  app.post("/api/civic/advance-directive", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `advance-directive:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an elder law and advance care planning expert. Generate a JSON object with advance directive information for ${location}.
Return: { "stateRegistry": "...", "documents": [ { "name": "...", "type": "living-will|healthcare-proxy|durable-poa|polst|dnr|organ-donation|mental-health-directive|representative-payee", "description": "...", "whoNeedsIt": "...", "howToCreate": "...", "freeTemplateUrl": "...", "witnessRequired": "2 adults", "notaryRequired": true/false } ], "resources": [ { "name": "...", "description": "...", "cost": "Free|$X", "phone": "...", "url": "..." } ] }
Include 6-7 documents: Living Will, Healthcare Proxy/Power of Attorney for Healthcare, Durable Financial POA, POLST/MOST form, DNR, Organ Donation registration, Mental Health Advance Directive. Include state-specific witness/notary requirements for ${location}. Include 4-5 resources: caringinfo.org free templates, local Area Agency on Aging, legal aid, state registry link.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { documents: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Advance directive error:", error);
      res.status(500).json({ error: "Failed to get advance directive info" });
    }
  });

  // Benefit Appeals
  app.post("/api/civic/benefit-appeals", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `benefit-appeals:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public benefits attorney. Generate a JSON object with benefit appeal processes for ${location}.
Return: { "processes": [ { "program": "SNAP Food Stamps", "type": "snap|medicaid|unemployment|ssdi-ssa|housing|disability-insurance|va-benefits|chip|aca-marketplace", "denialReasons": ["..."], "deadline": "90 days from denial", "steps": ["Request hearing in writing","Gather documents","..."], "successRate": "X% when represented", "appealUrl": "...", "phone": "..." } ], "resources": [ { "name": "...", "description": "...", "cost": "Free", "phone": "...", "url": "..." } ] }
Include appeal processes for 6 programs: SNAP (fair hearing), Medicaid (state fair hearing), Unemployment Insurance (administrative appeal), SSDI/SSI (reconsideration then ALJ hearing — 45% approval with rep), Section 8/Housing (informal hearing), and ACA Marketplace (internal appeal then external review). Include 4-5 free appeal resources for ${location}.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { processes: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Benefit appeals error:", error);
      res.status(500).json({ error: "Failed to get benefit appeals info" });
    }
  });

  // Language Access
  app.post("/api/civic/language-access", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `language-access:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a language access and civil rights expert. Generate a JSON object with language access rights and resources for Limited English Proficient people in ${location}.
Return: { "rights": [ { "right": "...", "detail": "...", "applies": "All federally funded agencies|Healthcare|Courts|...", "federal": true/false } ], "resources": [ { "name": "...", "type": "interpreter-request|translated-docs|file-complaint|legal-aid|hotline|esi-program|government-services|court-interpreter", "description": "...", "languages": ["Spanish","Chinese","..."], "cost": "Free", "phone": "...", "url": "..." } ] }
Include 5-6 rights under Title VI Civil Rights Act, ACA Section 1557, and court interpreter rights. Include 6-7 resources: how to request a free interpreter at hospitals/courts/DMV, translated documents, how to file a language access complaint with HHS OCR, local multilingual legal aid, telephone interpreter services, court interpreter program.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { rights: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Language access error:", error);
      res.status(500).json({ error: "Failed to get language access info" });
    }
  });

  // Gov Transparency
  app.post("/api/civic/gov-transparency", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `gov-transparency:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a government transparency and open records expert. Generate a JSON object with FOIA and public records resources for ${location}.
Return: { "steps": [ { "step": 1, "title": "...", "description": "...", "deadline": "20 business days (federal)", "url": "..." } ], "resources": [ { "name": "...", "type": "foia-portal|state-open-records|spending-database|lobbying-disclosure|campaign-finance|court-records|property-records|meeting-minutes|whistleblower", "description": "...", "whatYouCanAccess": "...", "cost": "Free|$0.10/page", "responseTime": "...", "url": "...", "phone": "..." } ] }
Include 4 FOIA steps (identify agency, write request, submit, appeal if denied) and 8-10 databases: federal FOIA.gov, state open records law for ${location} (with response deadline), USASpending.gov, state lobbyist registry, FEC campaign finance, local property records, city council meeting minutes, whistleblower protection info.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { steps: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Gov transparency error:", error);
      res.status(500).json({ error: "Failed to get government transparency info" });
    }
  });

  // Juvenile Justice
  app.post("/api/civic/juvenile-justice", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `juvenile-justice:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a juvenile justice attorney and family advocate. Generate a JSON object with juvenile justice info for ${location}.
Return: { "rights": [ { "right": "...", "detail": "..." } ], "process": [ { "stage": "Arrest|Intake|Detention Hearing|...", "description": "...", "parentalRights": "...", "tip": "..." } ], "resources": [ { "name": "...", "type": "public-defender|diversion|expungement|family-support|legal-aid|mentoring|education-rights|detention-alternatives|reentry", "description": "...", "whoItHelps": "...", "cost": "Free|Low cost", "phone": "...", "url": "..." } ] }
Include 6 youth rights (Miranda, attorney, expungement eligibility, education in detention, confidential records, diversion programs), 4 process stages (arrest/referral, intake, detention hearing, adjudication), and 7-8 resources for ${location}.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rights: [], process: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Juvenile justice error:", error);
      res.status(500).json({ error: "Failed to get juvenile justice info" });
    }
  });

  // Pollution Report
  app.post("/api/civic/pollution-report", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `pollution-report:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an environmental health and pollution expert. Generate a JSON object with pollution reporting and environmental health resources for ${location}.
Return: { "localFacts": [ { "fact": "...", "detail": "...", "risk": "high|medium|low" } ], "resources": [ { "name": "...", "type": "report-pollution|air-quality|toxic-sites|superfund|industrial-permits|right-to-know|environmental-justice|health-impact|legal-help", "description": "...", "whatYouCanDo": "...", "phone": "...", "url": "..." } ] }
Include 4-5 local environmental health context facts (dominant industries, known pollutants, EJ communities, historical contamination in region) and 8-9 resources: EPA online reporting, state environmental hotline, AirNow.gov, EPA Toxics Release Inventory, state Superfund sites map, EPA EJScreen, Right-to-Know Network, local environmental justice group, environmental law legal aid.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { localFacts: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Pollution report error:", error);
      res.status(500).json({ error: "Failed to get pollution info" });
    }
  });

  // Immigration Court
  app.post("/api/civic/immigration-court", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `immigration-court:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an immigration attorney. Generate a JSON object with immigration legal resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "legal-aid|immigration-court|bond-hearing|asylum|know-your-rights|daca|naturalization|consulate|hotline|pro-bono", "description": "...", "cost": "Free|Low cost|Pro bono", "languages": ["Spanish","English"], "phone": "...", "url": "...", "address": "..." } ], "rights": [ { "right": "...", "detail": "...", "important": true/false } ] }
Include 7-8 resources: local non-profit immigration legal aid, immigration court address/phone, bond hearing info, asylum process overview, DACA renewal help, know-your-rights workshops, local consulate, deportation defense hotline. Include 6 constitutional rights that apply to all people regardless of status (remain silent, no entry without warrant, right to attorney, etc.).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [], rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Immigration court error:", error);
      res.status(500).json({ error: "Failed to get immigration court info" });
    }
  });

  // Price Transparency
  app.post("/api/civic/price-transparency", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `price-transparency:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a healthcare consumer advocate. Generate a JSON object with healthcare price transparency and patient rights info for ${location}.
Return: { "resources": [ { "name": "...", "type": "hospital-prices|drug-prices|insurance-appeal|charity-care|medical-debt|surprise-billing|cost-estimator|community-health-center", "description": "...", "potentialSavings": "Up to X%|$X,XXX", "howToUse": "...", "url": "...", "phone": "..." } ], "rights": [ { "right": "...", "detail": "...", "federal": true/false } ] }
Include 8-10 resources: hospital price lookup tool (CMS PriceTransparency), GoodRx/Mark Cuban Cost Plus Drugs, insurance appeal process, charity care application, medical debt negotiation, No Surprises Act protection, insurance cost estimator, local FQHC community health center. Include 5-6 patient rights including No Surprises Act, charity care access, right to itemized bill, right to appeal.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { resources: [], rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Price transparency error:", error);
      res.status(500).json({ error: "Failed to get price transparency info" });
    }
  });

  // Food Inspection
  app.post("/api/civic/food-inspection", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `food-inspection:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a food safety and public health expert. Generate a JSON object with food inspection and food safety resources for ${location}.
Return: { "recallUrl": "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts", "resources": [ { "name": "...", "type": "lookup-tool|grade-system|report-complaint|foodborne-illness|permit-check|farm-inspection|water-safety|recall-alerts", "description": "...", "whatYouCanFind": "...", "url": "...", "phone": "..." } ], "tips": [ { "tip": "...", "detail": "...", "warning": true/false } ] }
Include 6-7 resources: local health dept restaurant inspection lookup for ${location}, state grading system, how to report a complaint, CDC foodborne illness reporting, FDA recall alerts, USDA recall page. Include 5 warning signs/tips for identifying food safety problems.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 600 },
      });
      let result: any = { recallUrl: "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts", resources: [], tips: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Food inspection error:", error);
      res.status(500).json({ error: "Failed to get food inspection info" });
    }
  });

  // Reentry Services
  app.post("/api/civic/reentry-services", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `reentry-services:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a reentry specialist and social worker. Generate a JSON object with reentry services for formerly incarcerated people in ${location}.
Return: { "services": [ { "name": "...", "type": "housing|employment|id-restoration|benefits-restoration|record-sealing|substance-treatment|mental-health|peer-support|transitional-housing|job-training", "description": "...", "whoItHelps": "...", "cost": "Free|Low cost", "phone": "...", "url": "..." } ], "rights": [ { "right": "...", "detail": "..." } ] }
Include 8-10 services: free ID/driver's license restoration, transitional housing, ban-the-box employers, record sealing/expungement, SNAP eligibility restoration, Medicaid reinstatement, peer mentoring, substance use treatment, vocational training. Include 5 rights after release (voting rights restoration, SNAP access, right to apply for jobs, housing rights, etc.).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { services: [], rights: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Reentry services error:", error);
      res.status(500).json({ error: "Failed to get reentry services info" });
    }
  });

  // FAFSA Aid
  app.post("/api/civic/fafsa-aid", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `fafsa-aid:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a college financial aid expert. Generate a JSON object with FAFSA and college financial aid info for ${location}.
Return: { "freeHelpUrl": "...", "steps": [ { "step": 1, "title": "Create FSA ID", "description": "...", "deadline": "...", "url": "https://studentaid.gov" } ], "programs": [ { "name": "...", "type": "federal-grant|state-grant|federal-loan|work-study|scholarship|promise-program|community-college", "description": "...", "maxAmount": "$X,XXX", "eligibility": "...", "deadline": "...", "url": "..." } ] }
Include 5 FAFSA filing steps and 8-10 aid programs: Pell Grant (up to $7,395), Federal Work Study, state grant program for ${location}, subsidized/unsubsidized loans, local promise/free-community-college program, SNAP eligibility for college students, scholarship search resources.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { steps: [], programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("FAFSA aid error:", error);
      res.status(500).json({ error: "Failed to get FAFSA info" });
    }
  });

  // Tax Prep Help
  app.post("/api/civic/tax-prep-help", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `tax-prep-help:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a free tax preparation expert. Generate a JSON object with free tax prep sites and credits for ${location}.
Return: { "filingDeadline": "April 15, 2025", "sites": [ { "name": "...", "type": "vita|tce|myfreetaxes|free-file|state-prep|library|community-org", "description": "...", "incomeLimit": "Under $67,000", "cost": "Free", "ageRestriction": "60+|none", "address": "...", "phone": "...", "url": "...", "appointmentRequired": true/false } ], "credits": [ { "name": "EITC", "maxAmount": "$7,830", "whoQualifies": "...", "url": "https://irs.gov/eitc" } ] }
Include 5-6 sites: IRS VITA site in ${location}, TCE (Tax Counseling for Elderly), MyFreeTaxes.com (United Way), IRS Free File, state tax assistance, library program. Include 4-5 refundable credits: EITC, Child Tax Credit, Child/Dependent Care, American Opportunity Credit, Savers Credit.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { filingDeadline: "April 15, 2025", sites: [], credits: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Tax prep help error:", error);
      res.status(500).json({ error: "Failed to get tax prep info" });
    }
  });

  // Climate Resilience
  app.post("/api/civic/climate-resilience", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `climate-resilience:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a climate resilience and clean energy expert. Generate a JSON object with climate risks and resilience programs for ${location}.
Return: { "risks": [ { "hazard": "Extreme heat|Flooding|Wildfires|...", "riskLevel": "high|medium|low", "description": "...", "trend": "Increasing X% by 2050" } ], "resources": [ { "name": "...", "type": "rebate|grant|free-program|cooling-center|weatherization|tree-program|flood-protection|resilience-hub", "description": "...", "benefit": "Up to $X rebate|Free", "eligibility": "...", "phone": "...", "url": "..." } ] }
Include 4-5 local climate risks and 8-10 programs: Inflation Reduction Act home energy rebates, federal solar tax credit (30%), state utility rebates, free weatherization assistance, cooling center locations, community tree planting, flood insurance (NFIP), local resilience hub, EV rebate, heat pump rebate.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { risks: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Climate resilience error:", error);
      res.status(500).json({ error: "Failed to get climate resilience info" });
    }
  });

  // Foster Care
  app.post("/api/civic/foster-care", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `foster-care:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a child welfare expert. Generate a JSON object with foster care and adoption services for ${location}.
Return: { "keyFacts": [ { "fact": "...", "detail": "..." } ], "services": [ { "name": "...", "type": "become-foster-parent|adopt|kinship-care|foster-support|reunification|youth-aging-out|training|subsidy", "description": "...", "whoItHelps": "...", "benefit": "...", "monthlySubsidy": "$X-$Y/mo", "phone": "...", "url": "..." } ] }
Include 4 key facts (number of children in care, foster parent requirements, timeline, monthly subsidy range) and 6-7 services: how to become a foster parent, adoption process, kinship/relative placement, foster parent support groups, youth aging out programs (18+), free training, adoption subsidy.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { keyFacts: [], services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Foster care error:", error);
      res.status(500).json({ error: "Failed to get foster care info" });
    }
  });

  // Workers Comp
  app.post("/api/civic/workers-comp", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `workers-comp:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a workers' compensation attorney. Generate a JSON object with workers' comp info for ${location}.
Return: { "weeklyBenefitRate": "66.67% of average weekly wage, up to $X/week", "rights": [ { "right": "...", "detail": "..." } ], "steps": [ { "step": 1, "title": "...", "description": "...", "deadline": "...", "url": "..." } ], "resources": [ { "name": "...", "type": "state-agency|legal-aid|ombudsman|union|medical-provider|appeals", "description": "...", "cost": "Free|contingency", "phone": "...", "url": "..." } ] }
Include state weekly benefit cap, 6 worker rights (medical treatment, wage replacement, no retaliation, right to attorney, right to appeal, job reinstatement), 5 filing steps with deadlines, and 4 resources including state workers' comp board, injured worker advocate, legal aid.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { weeklyBenefitRate: "", rights: [], steps: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Workers comp error:", error);
      res.status(500).json({ error: "Failed to get workers comp info" });
    }
  });

  // Family Leave
  app.post("/api/civic/family-leave", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `family-leave:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a labor and employment law expert. Generate a JSON object with family and medical leave programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "fmla|state-paid-leave|sdl|pfml|pto|ada-accommodation|pregnancy|military-caregiver", "description": "...", "eligibility": "...", "duration": "Up to X weeks", "payRate": "Unpaid|X% of wages (up to $X/week)", "jobProtected": true/false, "howToRequest": "...", "deadline": "30 days notice", "phone": "...", "url": "..." } ] }
Include all applicable programs for ${location}: federal FMLA (unpaid, 12 weeks), state paid family leave if available (CA, NY, NJ, WA, MA, CT, OR, CO etc.), State Disability Insurance if available, Paid Medical Leave, Pregnancy Disability Leave, military caregiver leave. Be accurate about state-specific programs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Family leave error:", error);
      res.status(500).json({ error: "Failed to get family leave info" });
    }
  });

  // Medicaid Enrollment
  app.post("/api/civic/medicaid-enrollment", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `medicaid-enrollment:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a Medicaid and health coverage enrollment expert. Generate a JSON object with Medicaid and health coverage programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "medicaid|chip|marketplace|msp|dual-eligible|emergency|presumptive|waiver", "description": "...", "whoQualifies": "...", "incomeLimit": "Up to X% FPL (~$X/yr for individual)", "coverageIncludes": ["Doctor visits","Prescriptions","..."], "cost": "Free|Low cost", "enrollmentPeriod": "...", "howToApply": "...", "applyUrl": "...", "phone": "..." } ] }
Include: full Medicaid (with ${location} state name), CHIP for children, ACA Marketplace (with subsidy info), Medicare Savings Program, Emergency Medicaid, Presumptive Eligibility, and any state-specific waivers. Include state Medicaid website URL.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Medicaid enrollment error:", error);
      res.status(500).json({ error: "Failed to get Medicaid enrollment info" });
    }
  });

  // Gun Safety
  app.post("/api/civic/gun-safety", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `gun-safety:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a firearms law expert. Generate a JSON object with firearm laws and gun safety resources for ${location}.
Return: { "laws": [ { "title": "...", "category": "purchase|storage|carry|registration|background-check|waiting-period|red-flag|prohibited-persons", "description": "...", "penalty": "..." } ], "resources": [ { "name": "...", "type": "buyback|safe-storage|training|report-illegal|hotline|legal-info", "description": "...", "phone": "...", "url": "..." } ] }
Include 6-8 state-specific laws (background check requirements, waiting period, concealed carry laws, safe storage requirements, red flag ERPO law if applicable, prohibited persons list) and 4-5 safety resources (gun buyback program, safe storage program, certified training, how to report illegal firearms).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { laws: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Gun safety error:", error);
      res.status(500).json({ error: "Failed to get gun safety info" });
    }
  });

  // Senior Benefits
  app.post("/api/civic/senior-benefits", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `senior-benefits:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a senior benefits expert. Generate a JSON object with senior benefits and discounts for ${location}.
Return: { "benefits": [ { "name": "...", "type": "social-security|medicare|medicaid|property-tax-freeze|prescription-help|utility-discount|free-transit|meal-delivery|snap-senior|liheap|senior-center|legal-aid", "description": "...", "ageRequirement": "62+|65+|...", "incomeLimit": "...", "benefit": "...", "howToEnroll": "...", "phone": "...", "url": "..." } ] }
Include 10-12 benefits: SSI/SSDI, Medicare A/B/D, Medicaid, Extra Help, SNAP for seniors, LIHEAP, property tax freeze, transit pass discount, senior nutrition/Meals on Wheels, local senior center, dental/vision programs, prescription assistance.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { benefits: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { benefits: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Senior benefits error:", error);
      res.status(500).json({ error: "Failed to get senior benefits" });
    }
  });

  // Water Quality Report
  app.post("/api/civic/water-quality-report", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `water-quality-report:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a drinking water and EPA compliance expert. Generate a JSON object with water quality info for ${location}.
Return: { "ccrUrl": "...", "contaminants": [ { "name": "Lead|Arsenic|Nitrates|Chlorine|...", "source": "...", "epaLimit": "X ppb/ppm/MCL", "healthEffect": "...", "status": "within-limit|violation|monitoring|unknown" } ], "resources": [ { "name": "...", "type": "ccr-report|test-kit|filter-program|report-complaint|lead-testing|well-testing|utility", "description": "...", "cost": "Free|$X", "phone": "...", "url": "..." } ] }
Include 5-6 common contaminants monitored in this region and 4-5 resources: annual CCR report, free lead test kit, water filter assistance program, complaint reporting, utility contact.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { contaminants: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Water quality error:", error);
      res.status(500).json({ error: "Failed to get water quality info" });
    }
  });

  // Social Security
  app.post("/api/civic/social-security", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `social-security:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a Social Security and Medicare expert. Generate a JSON object with Social Security and Medicare benefit programs.
Return: { "programs": [ { "name": "...", "type": "retirement|disability-ssdi|ssi|survivors|medicare-part-a|medicare-part-b|medicare-advantage|extra-help", "description": "...", "whoQualifies": "...", "avgBenefit": "$X", "fullRetirementAge": "67 (born 1960+)", "howToApply": "...", "processingTime": "...", "phone": "...", "url": "...", "applyUrl": "..." } ] }
Include all 8 programs with accurate 2024-2025 benefit amounts and eligibility. Include local SSA office info for ${location}.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Social security error:", error);
      res.status(500).json({ error: "Failed to get Social Security info" });
    }
  });

  // Landlord Tenant
  app.post("/api/civic/landlord-tenant", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `landlord-tenant:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a tenant rights attorney. Generate a JSON object with landlord-tenant rights for ${location}.
Return: { "rights": [ { "category": "Security Deposit|Habitability|Privacy|Eviction|Rent Increase|...", "right": "...", "detail": "...", "ifViolated": "..." } ], "resources": [ { "name": "...", "type": "mediation|legal-aid|tenant-union|housing-court|ombudsman|hotline|state-agency", "description": "...", "cost": "Free|$X", "phone": "...", "url": "..." } ] }
Include 6-8 key tenant rights (security deposit limits, notice to enter, habitability standards, just-cause eviction, rent increase notice, retaliation protections) and 4-5 dispute resources.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rights: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Landlord tenant error:", error);
      res.status(500).json({ error: "Failed to get landlord-tenant info" });
    }
  });

  // Naloxone
  app.post("/api/civic/naloxone", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `naloxone:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a harm reduction and public health expert. Generate a JSON object with naloxone access info for ${location}.
Return: { "emergencyNote": "Good Samaritan law status in this state...", "sources": [ { "name": "...", "type": "pharmacy-otc|health-dept|harm-reduction|community-org|mobile-van|online-mail|syringe-program", "description": "...", "cost": "Free|$X", "requiresPrescription": false, "address": "...", "hours": "...", "phone": "...", "url": "..." } ], "overdoseFacts": [ { "fact": "Call 911", "detail": "..." }, { "fact": "Administer naloxone", "detail": "..." }, ... ] }
Include 5-6 sources (pharmacies with standing orders, health dept, local harm reduction org, NEXT Distro mail program, library/community center) and 5 overdose response steps. Note state Good Samaritan law protections.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { sources: [], overdoseFacts: [], emergencyNote: "" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Naloxone error:", error);
      res.status(500).json({ error: "Failed to get naloxone info" });
    }
  });

  // Housing Search
  app.post("/api/civic/housing-search", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `housing-search:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an affordable housing expert. Generate a JSON object with affordable housing programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "section-8|public-housing|low-income-tax-credit|rent-subsidy|affordable-unit|waiting-list|first-time-homebuyer|down-payment", "description": "...", "eligibility": "...", "waitlistStatus": "open|closed|lottery|unknown", "avgWait": "...", "rentRange": "$X-$Y/mo", "phone": "...", "url": "...", "applyUrl": "..." } ] }
Include 6-8 programs: Housing Choice Voucher (Section 8), local public housing authority, LIHTC units, state rent subsidy, affordable unit lottery, first-time homebuyer grant, down payment assistance. Be honest about waitlist status.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Housing search error:", error);
      res.status(500).json({ error: "Failed to get housing programs" });
    }
  });

  // Adult Education
  app.post("/api/civic/adult-education", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `adult-education:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an adult education expert. Generate a JSON object with adult education and GED programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "ged|adult-basic|esl|college-prep|vocational|online|library|workforce", "description": "...", "eligibility": "...", "schedule": "...", "cost": "Free|$X", "credentialEarned": "...", "phone": "...", "url": "...", "address": "..." } ] }
Include 7-8 programs: local school district adult ed, GED prep center, ESL classes, community college basic skills, library digital literacy, online GED prep (Khan Academy, Coursera), workforce training partnership.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Adult education error:", error);
      res.status(500).json({ error: "Failed to get adult education programs" });
    }
  });

  // Child Support
  app.post("/api/civic/child-support", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `child-support:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a family law and child support expert. Generate a JSON object with child support services for ${location}.
Return: { "portalUrl": "...", "keyFacts": [ { "fact": "...", "detail": "..." } ], "services": [ { "name": "...", "type": "establish-order|enforce-order|modify-order|locate-parent|medical-support|interstate|legal-aid|self-help", "description": "...", "whoItHelps": "...", "cost": "Free|$X", "phone": "...", "url": "...", "address": "..." } ] }
Include 5 key facts about how child support works (calculation method, income shares, guidelines, enforcement, modification) and 5-6 services: state child support agency, enforcement division, legal aid, self-help center, interstate case coordination.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { keyFacts: [], services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Child support error:", error);
      res.status(500).json({ error: "Failed to get child support info" });
    }
  });

  // Public Library
  app.post("/api/civic/public-library", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `public-library:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public library services expert. Generate a JSON object with public library info for ${location}.
Return: { "cardUrl": "...", "branches": [ { "name": "Main Branch|...", "hours": "Mon-Thu 9am-8pm, Fri-Sat 9am-5pm, Sun 1-5pm", "phone": "...", "address": "...", "url": "..." } ], "services": [ { "name": "...", "type": "digital-library|job-help|computer-access|ebooks|notary|test-prep|language-learning|3d-printing|homebound-delivery|museum-passes|research|children", "description": "...", "cost": "Free|$X", "requiresCard": true/false, "url": "..." } ] }
Include 2-3 branches and 10-12 services covering: Libby/OverDrive ebooks, Hoopla streaming, free computer/WiFi, notary service, GED/SAT test prep, language learning (Mango), 3D printing lab, museum pass checkout, job search help, children's programs, homebound delivery.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { branches: [], services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Public library error:", error);
      res.status(500).json({ error: "Failed to get library info" });
    }
  });

  // Vital Records
  app.post("/api/civic/vital-records", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `vital-records:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a vital records expert. Generate a JSON object with vital records ordering info for ${location}.
Return: { "records": [ { "recordType": "birth-certificate|death-certificate|marriage-license|divorce-record|name-change", "description": "...", "whoCanRequest": "...", "fee": "$X per copy", "processingTime": "X-X business days", "documentsNeeded": ["Government ID","..."], "orderOptions": ["Online","By mail","In person"], "onlineUrl": "...", "officePhone": "...", "officeAddress": "..." } ] }
Include all 5 record types with accurate state-specific fees and processing times.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { records: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { records: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Vital records error:", error);
      res.status(500).json({ error: "Failed to get vital records info" });
    }
  });

  // Broadband Access
  app.post("/api/civic/broadband-access", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `broadband-access:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a digital equity expert. Generate a JSON object with affordable internet programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "federal-subsidy|state-program|isp-discount|device-program|public-wifi|digital-skills|low-income-plan", "description": "...", "eligibility": "...", "benefit": "Up to $X/mo off", "monthlyCost": "$X/mo", "applicationProcess": "...", "phone": "...", "url": "...", "applyUrl": "..." } ] }
Include 6-8 programs: Affordable Connectivity Program (ACP), Lifeline, Comcast Internet Essentials, AT&T Access, state broadband office, local library WiFi, device lending program, digital literacy classes.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Broadband access error:", error);
      res.status(500).json({ error: "Failed to get broadband programs" });
    }
  });

  // Expungement
  app.post("/api/civic/expungement", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `expungement:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a criminal record expungement attorney. Generate a JSON object with expungement info for ${location}.
Return: { "info": { "eligibleOffenses": ["Misdemeanors","Non-violent felonies","Drug possession","..."], "ineligibleOffenses": ["Violent crimes","Sex offenses","DUI","..."], "waitingPeriod": "X years after conviction/sentence", "costToFile": "$X court fee", "freeClinicAvailable": true/false, "steps": [ { "step": 1, "title": "...", "description": "...", "url": "..." } ] }, "resources": [ { "name": "...", "type": "legal-aid|clinic|online-tool|court|reentry-org|clean-slate", "description": "...", "cost": "Free|$X", "phone": "...", "url": "..." } ] }
Include 5 numbered steps to file and 4-5 resources: legal aid society, expungement clinic, online filing tool, court self-help, reentry organization.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { info: { eligibleOffenses: [], ineligibleOffenses: [], steps: [] }, resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Expungement error:", error);
      res.status(500).json({ error: "Failed to get expungement info" });
    }
  });

  // Road Repair
  app.post("/api/civic/road-repair", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `road-repair:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a municipal public works expert. Generate a JSON object with road repair reporting info for ${location}.
Return: { "trackingUrl": "...", "channels": [ { "name": "...", "type": "311-phone|311-app|online-portal|email|in-person|social-media", "available24_7": true/false, "avgResponseTime": "X business days", "phone": "...", "url": "...", "appName": "...", "notes": "..." } ], "issues": [ { "issue": "Pothole|Cracked sidewalk|...", "priority": "emergency|high|standard|low", "description": "...", "whoToCall": "..." } ] }
Include 3-4 reporting channels (311 call, 311 app, online portal, email) and 8-10 reportable issues with priority levels.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { channels: [], issues: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Road repair error:", error);
      res.status(500).json({ error: "Failed to get road repair info" });
    }
  });

  // Jury Duty
  app.post("/api/civic/jury-duty", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `jury-duty:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a court system expert. Generate a JSON object with jury duty information for ${location}.
Return: { "summonCheckUrl": "...", "postponeUrl": "...", "phone": "...", "facts": [ { "label": "Daily Pay", "value": "$X/day", "note": "..." }, { "label": "Length of Service", "value": "..." }, { "label": "Who Is Selected From", "value": "..." }, { "label": "Check-in Procedure", "value": "..." }, { "label": "Parking / Transit", "value": "..." }, { "label": "What to Bring", "value": "..." } ], "exemptions": [ { "category": "...", "description": "...", "howToRequest": "..." } ] }
Include 6 key facts and 5-6 common exemption categories (age, medical, financial hardship, caregiver, military, felony conviction).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { facts: [], exemptions: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Jury duty error:", error);
      res.status(500).json({ error: "Failed to get jury duty info" });
    }
  });

  // Flood Info
  app.post("/api/civic/flood-info", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `flood-info:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a FEMA and stormwater management expert. Generate a JSON object with flood zone and stormwater info for ${location}.
Return: { "floodMapUrl": "https://msc.fema.gov/portal/home", "zones": [ { "zone": "AE|X|AO|...", "riskLevel": "minimal|moderate|high|very-high", "description": "...", "insuranceRequired": true/false, "avgInsuranceCost": "$X", "nfipUrl": "..." } ], "resources": [ { "name": "...", "type": "alert-system|flood-map|insurance|drainage-complaint|evacuation-route|assistance-program|sandbag", "description": "...", "phone": "...", "url": "..." } ] }
Include 3-4 zones common to the area and 4-5 resources: emergency alerts sign-up, flood map, drainage issue reporting, sandbag pickup locations, FEMA assistance.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { zones: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Flood info error:", error);
      res.status(500).json({ error: "Failed to get flood info" });
    }
  });

  // Immigrant Services
  app.post("/api/civic/immigrant-services", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `immigrant-services:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an immigrant services expert. Generate a JSON object with immigrant and new resident resources for ${location}.
Return: { "rights": [ { "right": "...", "detail": "..." } ], "resources": [ { "name": "...", "type": "legal-aid|daca|naturalization|workforce|health|education|emergency-fund|know-your-rights|community-org|translation", "description": "...", "servesLanguages": ["Spanish","Mandarin"], "cost": "Free|Sliding scale", "phone": "...", "url": "...", "address": "..." } ] }
Include 4 key rights (right to remain silent, right to an attorney, right to refuse entry without warrant, DACA protections) and 6-7 resources: immigration legal aid, DACA renewal help, naturalization prep, workforce center, community health center, immigrant emergency fund.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { rights: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Immigrant services error:", error);
      res.status(500).json({ error: "Failed to get immigrant services" });
    }
  });

  // Small Business Support
  app.post("/api/civic/small-biz-support", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `small-biz-support:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a small business development expert. Generate a JSON object with small business support resources for ${location}.
Return: { "startupSteps": [ { "step": 1, "title": "...", "description": "...", "url": "..." } ], "programs": [ { "name": "...", "type": "loan|grant|technical-assistance|permitting|incubator|certification|procurement|mentoring|microloan|storefront", "description": "...", "eligibility": "...", "amountRange": "$X–$Y", "deadline": "...", "phone": "...", "url": "...", "applyUrl": "..." } ] }
Include 5 startup steps (choose structure, register, get EIN, licenses/permits, open bank account) and 6-7 programs: SBA loan, local microloan, SBDC free consulting, small business grant, women/minority certification, city procurement program.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { startupSteps: [], programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Small biz support error:", error);
      res.status(500).json({ error: "Failed to get small business support" });
    }
  });

  // Mental Health Resources
  app.post("/api/civic/mental-health", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `mental-health:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a mental health services expert. Generate a JSON object with mental health resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "crisis|community-center|sliding-scale|peer-support|substance-use|youth-mental-health|telehealth|support-group|workplace", "description": "...", "eligibility": "...", "cost": "Free|Sliding scale|$X/session", "available24_7": true/false, "phone": "...", "textLine": "...", "chatUrl": "...", "url": "...", "languages": ["Spanish","..."] } ] }
Include 7-8 resources: 988 crisis line, local crisis center, community mental health center, sliding-scale therapy, substance use treatment, youth counseling, peer support groups, telehealth options.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Mental health error:", error);
      res.status(500).json({ error: "Failed to get mental health resources" });
    }
  });

  // Parking Guide
  app.post("/api/civic/parking-guide", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `parking-guide:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a municipal parking expert. Generate a JSON object with parking rules and services for ${location}.
Return: { "ticketPayUrl": "...", "towLookupUrl": "...", "rules": [ { "zone": "...", "type": "residential-permit|metered|time-limit|street-cleaning|snow-emergency|tow-zone|accessible|permit", "description": "...", "hours": "...", "cost": "$X/hr", "fineIfViolated": "$X", "permitUrl": "..." } ], "services": [ { "name": "...", "description": "...", "url": "...", "phone": "...", "appName": "..." } ] }
Include 5-6 parking rules (metered zones, residential permits, street cleaning rules, tow zones) and 2-3 services (parking app, permit portal, ticket payment).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rules: [], services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Parking guide error:", error);
      res.status(500).json({ error: "Failed to get parking info" });
    }
  });

  // Job Training
  app.post("/api/civic/job-training", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `job-training:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a workforce development expert. Generate a JSON object with job training programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "workforce-board|community-college|apprenticeship|vocational|reemployment|youth-job|reentry|stem|green-jobs|small-business", "description": "...", "eligibility": "...", "industries": ["Healthcare","IT","Construction","..."], "duration": "...", "cost": "Free|$X", "stipendAvailable": true/false, "certificationOffered": "...", "phone": "...", "url": "...", "applyUrl": "..." } ] }
Include 7-8 programs: American Job Center, community college workforce, registered apprenticeships, WIOA-funded training, youth employment, reentry programs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Job training error:", error);
      res.status(500).json({ error: "Failed to get job training programs" });
    }
  });

  // Consumer Protection
  app.post("/api/civic/consumer-protection", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `consumer-protection:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a consumer rights expert. Generate a JSON object with consumer protection info for ${location}.
Return: { "rights": [ { "title": "...", "description": "...", "appliesTo": ["retail","online","landlords"] } ], "agencies": [ { "name": "...", "jurisdiction": "federal|state|local|industry", "description": "...", "handlesComplaints": ["fraud","debt collection","auto"], "phone": "...", "url": "...", "complaintUrl": "..." } ], "scamAlerts": [ { "scamName": "...", "description": "...", "redFlags": ["..."], "howToReport": "..." } ] }
Include 4-5 consumer rights (right to return, truth in lending, fair debt collection, lemon law), 4-5 agencies (FTC, CFPB, state AG, BBB, local consumer affairs), and 3 current scam alerts.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { rights: [], agencies: [], scamAlerts: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Consumer protection error:", error);
      res.status(500).json({ error: "Failed to get consumer protection info" });
    }
  });

  // Noise Ordinance
  app.post("/api/civic/noise-ordinance", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `noise-ordinance:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a municipal code expert. Generate a JSON object with noise ordinance rules for ${location}.
Return: { "rules": [ { "category": "...", "type": "residential|construction|commercial|vehicle|entertainment|outdoor", "quietHours": "10pm–7am", "permittedHours": "7am–10pm", "decibelLimit": "65dB", "fineRange": "$50–$500", "permitRequired": true/false } ], "exceptions": ["Emergency vehicles","..."], "complaintOptions": [ { "method": "...", "available24_7": true/false, "phone": "...", "url": "...", "appName": "...", "notes": "..." } ] }
Include 5-6 noise rules (residential quiet hours, construction hours, vehicle noise, outdoor events, music venues) and 3 complaint options.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rules: [], complaintOptions: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Noise ordinance error:", error);
      res.status(500).json({ error: "Failed to get noise ordinance info" });
    }
  });

  // Elder Care
  app.post("/api/civic/elder-care", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `elder-care:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an elder care and aging services expert. Generate a JSON object with aging services for ${location}.
Return: { "programs": [ { "name": "...", "type": "in-home-care|adult-day|meals|caregiver-support|transportation|housing|benefits-counseling|memory-care|legal|ombudsman", "description": "...", "eligibility": "...", "cost": "Free|Sliding scale|$X/hr", "waitlist": true/false, "phone": "...", "url": "...", "address": "..." } ] }
Include 7-8 programs: Meals on Wheels, in-home aide program, adult day center, caregiver support group, senior transportation, SHIP benefits counseling, long-term care ombudsman, memory care support.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Elder care error:", error);
      res.status(500).json({ error: "Failed to get elder care resources" });
    }
  });

  // Crime Report Guide
  app.post("/api/civic/crime-report", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `crime-report:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a law enforcement and community safety expert. Generate a JSON object with crime reporting info for ${location}.
Return: { "policeNonEmergency": "...", "methods": [ { "name": "...", "type": "online|phone|in-person|app|anonymous|tip-line|crime-stoppers", "description": "...", "bestFor": ["theft","vandalism","..."], "anonymous": true/false, "available24_7": true/false, "phone": "...", "url": "...", "appName": "..." } ], "victimResources": [ { "name": "...", "description": "...", "phone": "...", "url": "..." } ] }
Include 5-6 reporting methods and 2-3 victim resources: victim compensation, victim advocacy program.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { methods: [], victimResources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Crime report error:", error);
      res.status(500).json({ error: "Failed to get crime reporting info" });
    }
  });

  // Digital Literacy
  app.post("/api/civic/digital-literacy", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `digital-literacy:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a digital equity expert. Generate a JSON object with digital access and literacy programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "internet-access|device|training|senior-tech|youth-coding|telehealth|online-safety|hotspot", "description": "...", "eligibility": "...", "cost": "Free|$X/month", "whatProvided": ["laptop","internet","training"], "phone": "...", "url": "...", "applyUrl": "...", "inPerson": true/false, "online": true/false } ] }
Include 6-7 programs: ACP subsidized internet, free device program, library computer training, senior tech help desk, hotspot lending, youth coding bootcamp, online safety workshop.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Digital literacy error:", error);
      res.status(500).json({ error: "Failed to get digital literacy programs" });
    }
  });

  // Environmental Justice
  app.post("/api/civic/environmental-justice", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `environmental-justice:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an environmental justice expert. Generate a JSON object with environmental issues and advocacy resources for ${location}.
Return: { "issues": [ { "name": "...", "type": "air-quality|water-quality|toxic-site|noise-pollution|lead-hazard|pesticide|industrial|urban-heat|flooding|green-space", "description": "...", "affectedAreas": ["neighborhood","zip code"], "severity": "low|medium|high", "howToReport": "...", "reportUrl": "...", "agencyPhone": "...", "monitoringUrl": "..." } ], "resources": [ { "name": "...", "description": "...", "phone": "...", "url": "..." } ] }
Include 4-5 real environmental issues common to the area and 2-3 advocacy organizations.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { issues: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Environmental justice error:", error);
      res.status(500).json({ error: "Failed to get environmental justice info" });
    }
  });

  // Housing Inspection
  app.post("/api/civic/housing-inspection", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `housing-inspection:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a housing code and tenant rights expert. Generate a JSON object with housing inspection info and tenant rights for ${location}.
Return: { "complaintUrl": "...", "tenantRights": [ { "right": "...", "detail": "..." } ], "inspections": [ { "name": "...", "type": "rental-inspection|building-permit|fire-inspection|elevator|restaurant-health|pool|electrical|plumbing|energy-audit", "description": "...", "whenRequired": "...", "cost": "Free|$X", "turnaroundTime": "...", "scheduleUrl": "...", "phone": "...", "url": "..." } ] }
Include 4-5 key tenant rights (habitability, notice before entry, security deposit rules, retaliation protection) and 4-5 inspection types common for the location.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { tenantRights: [], inspections: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Housing inspection error:", error);
      res.status(500).json({ error: "Failed to get housing inspection info" });
    }
  });

  // Fire Safety
  app.post("/api/civic/fire-safety", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `fire-safety:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a fire safety expert. Generate a JSON object with fire safety tips and local fire resources for ${location}.
Return: { "escapeRouteUrl": "...", "tips": [ { "category": "Smoke Alarms|Kitchen Safety|Escape Planning|...", "tips": ["..."] } ], "resources": [ { "name": "...", "type": "fire-station|smoke-detector-program|evacuation-plan|sprinkler-permit|arson-tip|burn-permit|community-program", "description": "...", "free": true/false, "phone": "...", "url": "...", "address": "..." } ] }
Include 4-5 tip categories and 3-4 resources: free smoke detector program, home fire safety inspection program, burn permit info.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { tips: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Fire safety error:", error);
      res.status(500).json({ error: "Failed to get fire safety info" });
    }
  });

  // Community Health
  app.post("/api/civic/community-health", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `community-health:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public health expert. Generate a JSON object with community health programs for ${location}.
Return: { "programs": [ { "name": "...", "type": "vaccination|screening|chronic-disease|nutrition|fitness|dental|vision|maternal|std-testing|mobile-clinic", "description": "...", "eligibility": "...", "cost": "Free|$X", "schedule": "...", "nextEvent": "...", "address": "...", "phone": "...", "url": "...", "appointmentUrl": "..." } ] }
Include 7-8 programs: flu shots, cancer screenings, diabetes management, WIC, free dental clinic, mobile health van, STD testing, maternal care.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Community health error:", error);
      res.status(500).json({ error: "Failed to get community health programs" });
    }
  });

  // Eviction Protection
  app.post("/api/civic/eviction-protection", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `eviction-protection:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a tenant rights and eviction law expert. Generate a JSON object with eviction protection info for ${location}.
Return: { "noticePeriod": "X days for non-payment", "steps": [ { "step": 1, "title": "...", "description": "...", "timeframe": "Within X days", "tenantAction": "..." } ], "resources": [ { "name": "...", "type": "legal-aid|mediation|emergency-rental|tenant-hotline|court-selfhelp|housing-authority|advocacy", "description": "...", "phone": "...", "url": "...", "freeService": true/false } ] }
Include 5-6 ordered steps (from receiving notice to court hearing) and 4-5 resources: tenant legal aid, emergency rental assistance, mediation, court self-help center.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { steps: [], resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Eviction protection error:", error);
      res.status(500).json({ error: "Failed to get eviction protection info" });
    }
  });

  // Tax Prep Resources
  app.post("/api/civic/tax-prep-resources", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `tax-prep-resources:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a free tax prep expert. Generate a JSON object with free tax filing resources for ${location}.
Return: { "filingDeadline": "April 15, 2026", "sites": [ { "name": "...", "type": "vita|tce|free-file|aarp|myfreetaxes|credit-counseling|irs-office|state-site", "description": "...", "eligibilityIncome": "Under $X", "services": ["Federal return","State return","ITIN"], "appointmentRequired": true/false, "walkIn": true/false, "schedule": "...", "address": "...", "phone": "...", "url": "..." } ], "credits": [ { "name": "EITC|Child Tax Credit|...", "maxValue": "$X", "eligibility": "...", "url": "..." } ] }
Include 4-5 sites: VITA, AARP Tax-Aide, MyFreeTaxes.com, IRS Free File. Include 3-4 key credits: EITC, Child Tax Credit, Child/Dependent Care, Saver's Credit.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { sites: [], credits: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Tax prep resources error:", error);
      res.status(500).json({ error: "Failed to get tax prep resources" });
    }
  });

  // Veteran Services
  app.post("/api/civic/veteran-services", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `veteran-services:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a VA benefits expert. Generate a JSON object with veteran benefits and local resources for ${location}.
Return: { "benefits": [ { "name": "...", "type": "healthcare|disability|education|housing|employment|mental-health|burial|dependent|crisis|legal", "description": "...", "eligibility": "...", "annualValue": "$X", "howToApply": "...", "phone": "...", "url": "...", "applyUrl": "..." } ], "localResources": [ { "name": "...", "address": "...", "phone": "...", "url": "...", "services": ["..."] } ] }
Include 6-7 benefits: VA healthcare, disability compensation, GI Bill, VA home loan, vocational rehab, pension. Include 2-3 local resources: VSO, vet center, county veterans office.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { benefits: [], localResources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Veteran services error:", error);
      res.status(500).json({ error: "Failed to get veteran services" });
    }
  });

  // Youth Activities
  app.post("/api/civic/youth-activities", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `youth-activities:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a youth programs expert. Generate a JSON object with youth programs and activities for ${location}.
Return: { "programs": [ { "name": "...", "type": "sports|arts|stem|leadership|mentoring|summer-camp|after-school|tutoring|civic-youth|job-training", "ageRange": "6-12|13-18|...", "description": "...", "cost": "Free|$X/month", "scholarshipAvailable": true/false, "schedule": "...", "registrationDeadline": "...", "address": "...", "phone": "...", "url": "...", "registrationUrl": "..." } ] }
Include 7-8 programs: parks & rec sports leagues, Boys & Girls Club, YMCA, library STEM programs, youth city council, summer jobs, after-school tutoring.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Youth activities error:", error);
      res.status(500).json({ error: "Failed to get youth activities" });
    }
  });

  // Waste & Recycling
  app.post("/api/civic/waste-recycling", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `waste-recycling:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a waste management expert. Generate a JSON object with recycling rules and waste disposal services for ${location}.
Return: { "recyclingPortalUrl": "...", "rules": [ { "material": "...", "accepted": true/false, "notes": "...", "prepInstructions": "..." } ], "services": [ { "name": "...", "type": "curbside|drop-off|hazmat|bulky-items|e-waste|composting|yard-waste|shredding-event|donation", "description": "...", "schedule": "...", "cost": "Free|$X", "address": "...", "phone": "...", "url": "...", "bookingUrl": "..." } ] }
Include 8-10 recycling rules (what's accepted and rejected) and 4-5 services: curbside pickup schedule, hazmat events, bulky item pickup, e-waste drop-off.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { rules: [], services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Waste recycling error:", error);
      res.status(500).json({ error: "Failed to get waste recycling info" });
    }
  });

  // Pet Licensing
  app.post("/api/civic/pet-licensing", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `pet-licensing:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a local government expert. Generate a JSON object about pet licensing and animal services for ${location}.
Return: { "licensePortalUrl": "...", "rules": [ { "species": "dog|cat|rabbit|...", "licenseRequired": true/false, "annualFee": "$X", "spayedNeuteredFee": "$Y", "renewalDate": "...", "requiredVaccinations": ["Rabies"], "onlineRenewalUrl": "...", "inPersonLocation": "...", "lateFeePenalty": "$X" } ], "services": [ { "name": "...", "type": "shelter|low-cost-vet|spay-neuter|lost-found|wildlife|dangerous-animal", "description": "...", "phone": "...", "url": "...", "address": "..." } ] }
Include rules for dogs and cats. Include 3-4 services: animal shelter, low-cost spay/neuter, lost & found microchip registry.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { rules: [], services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Pet licensing error:", error);
      res.status(500).json({ error: "Failed to get pet licensing info" });
    }
  });

  // Domestic Violence
  app.post("/api/civic/domestic-violence", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `domestic-violence:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a domestic violence services expert. Generate a JSON object with domestic violence resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "hotline|shelter|legal|counseling|court-services|economic-empowerment|children-services|immigrant-services", "description": "...", "services": ["..."], "available24_7": true/false, "phone": "...", "textLine": "...", "chatUrl": "...", "address": "...", "confidential": true/false, "url": "...", "safetyPlanUrl": "..." } ] }
Include 5-6 resources: national hotline reference, local DV shelter, legal advocacy, protective order help, economic empowerment. Always include national DV hotline 1-800-799-7233 as first resource.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Domestic violence error:", error);
      res.status(500).json({ error: "Failed to get domestic violence resources" });
    }
  });

  // Arts Directory
  app.post("/api/civic/arts-directory", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `arts-directory:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an arts and culture expert. Generate a JSON object with arts and culture venues for ${location}.
Return: { "artsCouncilUrl": "...", "venues": [ { "name": "...", "type": "museum|gallery|theater|concert-hall|community-arts|public-art|library-arts|outdoor-venue|arts-center|film", "description": "...", "admissionFee": "Free|$X", "freeAdmissionDays": "...", "upcomingEvents": ["..."], "address": "...", "phone": "...", "url": "...", "accessibilityInfo": "..." } ], "grants": [ { "name": "...", "amount": "$X", "deadline": "...", "url": "..." } ] }
Include 6-7 venues and 2-3 arts grants or funding opportunities.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { venues: [], grants: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Arts directory error:", error);
      res.status(500).json({ error: "Failed to get arts directory" });
    }
  });

  // Language Services
  app.post("/api/civic/language-services", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `language-services:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a language access and immigrant services expert. Generate a JSON object with language services for ${location}.
Return: { "services": [ { "name": "...", "type": "interpretation|translation|esl-class|citizenship-prep|document-help|language-line|community-org|library-program", "languages": ["Spanish","Mandarin","..."], "description": "...", "cost": "Free|$X", "inPerson": true/false, "phone": true/false, "virtual": true/false, "contactPhone": "...", "url": "...", "schedule": "..." } ] }
Include 6-7 services: government interpretation line, ESL classes, citizenship prep, document translation, community org interpreter referrals, library language programs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { services: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Language services error:", error);
      res.status(500).json({ error: "Failed to get language services" });
    }
  });

  // Accessibility Map
  app.post("/api/civic/accessibility-map", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `accessibility-map:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an ADA accessibility expert. Generate a JSON object about accessible civic locations and programs for ${location}.
Return: { "locations": [ { "name": "...", "type": "government|transit|park|medical|library|community-center|courthouse|voting-site", "address": "...", "features": ["..."], "wheelchairEntry": true/false, "accessibleParking": true/false, "accessibleRestroom": true/false, "hearingLoop": true/false, "phone": "...", "url": "..." } ], "programs": [ { "name": "...", "description": "...", "eligibility": "...", "phone": "...", "url": "..." } ] }
Include 4-5 locations and 3-4 programs: ADA paratransit, disability parking placards, assistive tech library, disability benefits counseling.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { locations: [], programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Accessibility map error:", error);
      res.status(500).json({ error: "Failed to get accessibility info" });
    }
  });

  // Open Meetings
  app.post("/api/civic/open-meetings", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `open-meetings:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a local government expert. Generate a JSON object with upcoming open public meetings for ${location}.
Return: { "meetings": [ { "body": "...", "type": "city-council|school-board|county-board|planning-commission|water-board|port-authority|transit-board|parks-board|library-board|health-board", "nextDate": "...", "time": "...", "location": "...", "virtualOption": true/false, "virtualUrl": "...", "agendaUrl": "...", "minutesUrl": "...", "publicCommentAllowed": true/false, "publicCommentFormat": "...", "livestreamUrl": "...", "contactEmail": "..." } ] }
Include 6-7 different governing bodies. Mix in-person and virtual options.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { meetings: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { meetings: [] }; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Open meetings error:", error);
      res.status(500).json({ error: "Failed to get open meeting schedule" });
    }
  });

  // Neighborhood Grants
  app.post("/api/civic/neighborhood-grants", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `neighborhood-grants:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a community grants expert. Generate a JSON object with neighborhood and community grants for ${location}.
Return: { "grants": [ { "name": "...", "funder": "...", "type": "beautification|safety|arts|environment|youth|seniors|business|housing|community-garden|equity", "amount": "$X-$Y", "description": "...", "eligibility": "...", "deadline": "...", "requirements": ["..."], "applicationUrl": "...", "contactEmail": "...", "matchRequired": "..." } ] }
Include 5-6 grants from city, county, state, foundations, and corporate funders. Mix small ($500-$5K) and larger ($5K-$50K) grants.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { grants: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { grants: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Neighborhood grants error:", error);
      res.status(500).json({ error: "Failed to get neighborhood grants" });
    }
  });

  // Civil Rights
  app.post("/api/civic/civil-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `civil-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civil rights expert. Generate a JSON object with civil rights resources for ${location}.
Return: { "resources": [ { "category": "...", "type": "know-your-rights|complaint|legal-aid|hotline|federal-agency|state-agency|advocacy", "description": "...", "rights": ["..."], "howToComplain": "...", "phone": "...", "url": "...", "onlineComplaintUrl": "..." } ] }
Cover 6-7 categories: employment discrimination (EEOC), housing discrimination (HUD/FHEO), police misconduct, voting rights, ADA rights, LGBTQ+ rights, immigration rights. Include federal complaint URLs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Civil rights error:", error);
      res.status(500).json({ error: "Failed to get civil rights resources" });
    }
  });

  // Library Resources
  app.post("/api/civic/library-resources", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `library-resources:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public library expert. Generate a JSON object about the public library system for ${location}.
Return: { "systemName": "...", "cardSignupUrl": "...", "digitalLibraryUrl": "...", "eventCalendarUrl": "...", "branches": [ { "name": "...", "address": "...", "phone": "...", "hours": "...", "url": "...", "digitalCardUrl": "...", "specialServices": ["..."] } ], "services": [ { "name": "...", "type": "digital|job-help|e-books|streaming|language|genealogy|3d-printing|notary|tax-prep|community-room", "description": "...", "free": true/false, "requiresCard": true/false, "url": "..." } ] }
Include 2-3 branches and 6-8 services: Libby/OverDrive, Kanopy streaming, Rosetta Stone, LinkedIn Learning, notary, 3D printing.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { branches: [], services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Library resources error:", error);
      res.status(500).json({ error: "Failed to get library resources" });
    }
  });

  // Transportation Guide
  app.post("/api/civic/transportation-guide", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `transportation-guide:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public transit expert. Generate a JSON object with transit options for ${location}.
Return: { "options": [ { "name": "...", "type": "bus|subway|light-rail|commuter-rail|ferry|bike-share|scooter|paratransit|rideshare|carpool", "description": "...", "fare": "...", "passPrices": "...", "discounts": ["Senior","Youth","Low-income"], "coverage": "...", "frequency": "...", "phone": "...", "app": "...", "url": "...", "tripPlannerUrl": "...", "accessible": true/false } ] }
Include 5-6 options: primary bus/rail system, bike share, paratransit, any ferries or specialty transit.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { options: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { options: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Transportation guide error:", error);
      res.status(500).json({ error: "Failed to get transportation guide" });
    }
  });

  // SBA Resources
  app.post("/api/civic/sba-resources", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `sba-resources:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an SBA expert. Generate a JSON object with small business resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "loan|grant|counseling|certification|contracting|training|incubator|microfinance", "description": "...", "maxAmount": "$X", "eligibility": "...", "applicationUrl": "...", "phone": "...", "localOffice": "...", "deadline": "...", "processingTime": "...", "targetAudience": ["women","veterans","minority","startup","existing business"] } ] }
Include 6-7 resources: SBA 7(a) loans, SCORE mentoring, SBDC, 8(a) certification, microloans, local grants, incubators.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("SBA resources error:", error);
      res.status(500).json({ error: "Failed to get SBA resources" });
    }
  });

  // Senior Services Hub
  app.post("/api/civic/senior-services-hub", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `senior-services-hub:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an elder care specialist. Generate a JSON object with senior services for ${location}.
Return: { "services": [ { "name": "...", "type": "meal-delivery|transportation|adult-daycare|caregiver-support|benefits-counseling|health-screening|social-activity|home-modification|legal|tax-help", "description": "...", "eligibility": "...", "cost": "...", "phone": "...", "url": "...", "address": "...", "hours": "..." } ] }
Include 6-7 services: Meals on Wheels, senior transportation, adult day care, caregiver respite, SHIP counseling, senior center.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { services: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Senior services hub error:", error);
      res.status(500).json({ error: "Failed to get senior services" });
    }
  });

  // School Resources
  app.post("/api/civic/school-resources", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `school-resources:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public education expert. Generate a JSON object with school and education resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "enrollment|special-ed|free-lunch|after-school|tutoring|school-supply|transportation|parent-advocacy|gifted|transfer", "description": "...", "eligibility": "...", "deadline": "...", "phone": "...", "url": "...", "cost": "..." } ] }
Include 6-7 resources: school enrollment info, free/reduced lunch, IEP/special ed, after-school programs, school supply drives, busing.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("School resources error:", error);
      res.status(500).json({ error: "Failed to get school resources" });
    }
  });

  // Substance Abuse Treatment
  app.post("/api/civic/substance-abuse", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `substance-abuse:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a substance use treatment expert. Generate a JSON object with recovery resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "detox|inpatient|outpatient|mat|peer-support|harm-reduction|naloxone|sober-living|family-support|hotline", "description": "...", "accepts": ["Medicaid","Medicare","Uninsured","Private insurance"], "waitTime": "...", "cost": "...", "phone": "...", "url": "...", "address": "...", "hours": "...", "crisis": true/false } ] }
Include 6-7 resources: detox center, outpatient program, MAT provider, NA/AA, naloxone distribution, family support group.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Substance abuse error:", error);
      res.status(500).json({ error: "Failed to get substance abuse resources" });
    }
  });

  // Community Development
  app.post("/api/civic/community-development", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `community-development:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an urban planning expert. Generate a JSON object with active community development projects for ${location}.
Return: { "projects": [ { "name": "...", "type": "housing|commercial|park|infrastructure|community-center|transit|school|revitalization", "status": "proposed|approved|under-construction|completed|on-hold", "description": "...", "investment": "$X million", "neighborhood": "...", "completionDate": "...", "jobs": "...", "publicMeetingUrl": "...", "projectUrl": "...", "communityBenefit": "..." } ] }
Include 5-6 realistic projects with varied types and statuses. Include both large and small investments.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { projects: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { projects: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Community development error:", error);
      res.status(500).json({ error: "Failed to get community development projects" });
    }
  });

  // Immigration Resources
  app.post("/api/civic/immigration-resources", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `immigration-resources:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an immigration rights expert. Generate a JSON object with immigration and citizenship resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "legal-aid|naturalization|daca|asylum|know-rights|interpreter|community-org|official", "description": "...", "languages": ["..."], "services": ["..."], "cost": "...", "phone": "...", "url": "...", "address": "...", "emergencyLine": "..." } ] }
Include 5-6 resources: immigration legal aid, naturalization assistance, DACA support, know your rights training, interpretation services.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Immigration resources error:", error);
      res.status(500).json({ error: "Failed to get immigration resources" });
    }
  });

  // Boards and Commissions
  app.post("/api/civic/boards-commissions", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `boards-commissions:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civic engagement expert. Generate a JSON object with citizen boards and commissions for ${location}.
Return: { "boards": [ { "name": "...", "type": "planning|zoning|health|education|environment|police|arts|civil-service|ethics|transit", "description": "...", "meetingSchedule": "...", "openSeats": N, "applicationDeadline": "...", "requirements": ["..."], "responsibilities": ["..."], "applicationUrl": "...", "meetingsUrl": "...", "stipend": "..." } ] }
Include 5-6 boards with varying seat availability. Include planning commission, police oversight, health board, arts commission, transit board.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { boards: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { boards: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Boards commissions error:", error);
      res.status(500).json({ error: "Failed to get boards and commissions" });
    }
  });

  // Public Comment
  app.post("/api/civic/public-comment", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `public-comment:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civic participation expert. Generate a JSON object with open public comment periods for ${location}.
Return: { "opportunities": [ { "title": "...", "agency": "...", "type": "environmental|zoning|federal-rule|budget|transit|development|state-rule|utility-rate", "summary": "...", "deadline": "...", "isUrgent": true/false, "commentUrl": "...", "hearingDate": "...", "hearingLocation": "...", "howToComment": "...", "docketNumber": "..." } ] }
Include 4-5 realistic open comment periods with varying topics and urgency levels.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { opportunities: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { opportunities: [] }; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Public comment error:", error);
      res.status(500).json({ error: "Failed to get public comment opportunities" });
    }
  });

  // Nonprofit Directory
  app.post("/api/civic/nonprofit-directory", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `nonprofit-directory:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a nonprofit sector expert. Generate a JSON object with local nonprofits in ${location}.
Return: { "nonprofits": [ { "name": "...", "focus": "housing|food|health|education|environment|youth|seniors|immigrants|arts|disability|veterans|advocacy", "mission": "...", "volunteerOpportunities": ["..."], "donationsAccepted": true/false, "phone": "...", "url": "...", "address": "...", "ein": "XX-XXXXXXX" } ] }
Include 8-10 nonprofits covering varied focus areas. Mix large well-known and smaller community organizations.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 1000 },
      });
      let result: any = { nonprofits: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { nonprofits: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Nonprofit directory error:", error);
      res.status(500).json({ error: "Failed to get nonprofit directory" });
    }
  });

  // Water Utility
  app.post("/api/civic/water-utility", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `water-utility:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a municipal water expert. Generate a JSON object about the water utility for ${location}.
Return: { "utilityName": "...", "serviceArea": "...", "phone": "...", "emergencyPhone": "...", "websiteUrl": "...", "reportLeakUrl": "...", "waterQualityReportUrl": "...", "billAssistanceUrl": "...", "avgMonthlyBill": "$X-$Y", "waterSource": "...", "qualityRating": "Excellent|Good|Fair|Needs Improvement", "currentAlerts": ["..."], "conservationTips": ["..."], "assistancePrograms": [{"name":"...","description":"...","url":"..."}] }
Include 3-4 conservation tips and 2 assistance programs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { currentAlerts: [], conservationTips: [], assistancePrograms: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Water utility error:", error);
      res.status(500).json({ error: "Failed to get water utility info" });
    }
  });

  // Voter Registration Guide
  app.post("/api/civic/voter-registration-guide", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `voter-reg-guide:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a voting rights expert. Generate a JSON object with voter registration info for ${location}.
Return: { "state": "...", "registrationDeadline": "...", "onlineRegistrationUrl": "...", "checkRegistrationUrl": "...", "pollingPlaceUrl": "...", "absenteeUrl": "...", "earlyVotingInfo": "...", "automaticRegistration": true/false, "sameDay": true/false, "preregistration": true/false, "preregistrationAge": N, "idRequired": true/false, "idTypes": ["..."], "steps": [{"step":1,"action":"...","detail":"..."}], "upcomingElections": [{"name":"...","date":"...","type":"..."}] }
Include 3-4 steps and 2-3 upcoming elections.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { steps: [], upcomingElections: [], idTypes: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Voter reg guide error:", error);
      res.status(500).json({ error: "Failed to get voter registration info" });
    }
  });

  // Local Legislation
  app.post("/api/civic/local-legislation", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `local-legislation:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a legislative affairs expert. Generate a JSON object with active local legislation for ${location}.
Return: { "bills": [ { "title": "...", "billNumber": "...", "status": "introduced|committee|passed-chamber|signed|vetoed|failed", "summary": "...", "topic": "housing|education|public-safety|environment|budget|health|infrastructure|labor|other", "introducedDate": "...", "nextAction": "...", "sponsor": "...", "impact": "...", "url": "..." } ] }
Include 5-6 realistic local bills covering various topics. Mix different statuses.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { bills: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { bills: [] }; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Local legislation error:", error);
      res.status(500).json({ error: "Failed to get local legislation" });
    }
  });

  // Rent Assistance
  app.post("/api/civic/rent-assistance", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `rent-assistance:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a housing assistance expert. Generate a JSON object with rent and eviction assistance for ${location}.
Return: { "programs": [ { "name": "...", "type": "emergency-rent|eviction-prevention|security-deposit|voucher|mediation|legal-aid|utility-shutoff", "description": "...", "maxAssistance": "...", "eligibility": "...", "processingTime": "...", "applicationStatus": "open|waitlist|closed|rolling", "phone": "...", "url": "...", "address": "..." } ] }
Include 5-6 programs: ERA funds, Section 8, eviction mediation, legal aid, utility shutoff prevention, security deposit assistance.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Rent assistance error:", error);
      res.status(500).json({ error: "Failed to get rent assistance" });
    }
  });

  // Parks Finder
  app.post("/api/civic/parks-finder", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `parks-finder:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a parks and recreation expert. Generate a JSON object with local parks and trails for ${location}.
Return: { "parks": [ { "name": "...", "type": "national|state|regional|city|neighborhood|dog-park|beach|trail", "address": "...", "highlights": ["..."], "hours": "...", "fee": "...", "url": "...", "mapUrl": "...", "amenities": ["..."] } ] }
Include 5-6 parks: mix of large and small, free and fee-based. Amenities may include restrooms, playground, picnic, sports fields, etc.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { parks: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { parks: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Parks finder error:", error);
      res.status(500).json({ error: "Failed to get parks info" });
    }
  });

  // Social Benefits
  app.post("/api/civic/social-benefits", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `social-benefits:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a social services expert. Generate a JSON object with government benefits available in ${location}.
Return: { "benefits": [ { "name": "...", "agency": "...", "type": "cash|food|housing|healthcare|childcare|disability|unemployment|utility", "description": "...", "maxBenefit": "...", "eligibility": "...", "applicationUrl": "...", "phone": "...", "localOffice": "...", "processingTime": "..." } ] }
Include 6-7 benefits: SNAP, Medicaid, TANF, housing vouchers, LIHEAP, childcare subsidy, unemployment insurance.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { benefits: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { benefits: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Social benefits error:", error);
      res.status(500).json({ error: "Failed to get social benefits" });
    }
  });

  // Phone Directory
  app.post("/api/civic/phone-directory", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `phone-directory:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a government directory expert. Generate a JSON object with important phone numbers for ${location}.
Return: { "entries": [ { "department": "...", "category": "emergency|city|county|state|federal|utility|transit|social-services", "phone": "...", "description": "...", "hours": "...", "url": "...", "tty": "..." } ] }
Include 15-20 numbers: 911, non-emergency police, fire, city hall, DMV, Social Security, Medicare, 211, utility companies, transit, mayor's office, city clerk, housing authority, public health.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 1000 },
      });
      let result: any = { entries: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { entries: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Phone directory error:", error);
      res.status(500).json({ error: "Failed to get phone directory" });
    }
  });

  // Air Quality
  app.post("/api/civic/air-quality", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `air-quality:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an environmental health expert. Generate a JSON object about air quality for ${location}.
Return: { "aqiRating": "Good|Moderate|Unhealthy for Sensitive Groups|Unhealthy|Very Unhealthy|Hazardous", "aqiValue": N, "primaryPollutant": "...", "seasonalPattern": "...", "healthTips": ["..."], "sensitiveGroups": ["..."], "localSources": ["..."], "improvementInitiatives": ["..."], "monitorUrl": "...", "reportUrl": "...", "airnowUrl": "https://www.airnow.gov/?city=...&state=...&country=USA" }
Base the AQI on typical conditions. Include 3-4 health tips, 3-4 sensitive groups, 3-4 pollution sources, and 2-3 improvement initiatives.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { healthTips: [], sensitiveGroups: [], localSources: [], improvementInitiatives: [], airnowUrl: "https://www.airnow.gov" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Air quality error:", error);
      res.status(500).json({ error: "Failed to get air quality info" });
    }
  });

  // Mutual Aid
  app.post("/api/civic/mutual-aid", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `mutual-aid:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a community organizing expert. Generate a JSON object with mutual aid networks for ${location}.
Return: { "networks": [ { "name": "...", "type": "mutual-aid|food-pantry|community-fridge|free-store|tool-share|skill-share|ride-share|childcare-coop", "description": "...", "needs": ["..."], "offers": ["..."], "howToJoin": "...", "phone": "...", "url": "...", "socialMedia": "...", "address": "...", "neighborhood": "..." } ] }
Include 4-5 networks. Include at least one mutual aid network and one food pantry. Be realistic about what exists in this area.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { networks: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { networks: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Mutual aid error:", error);
      res.status(500).json({ error: "Failed to get mutual aid networks" });
    }
  });

  // Government Job Boards
  app.post("/api/civic/government-job-boards", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `gov-job-boards:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public sector career expert. Generate a JSON object with government job boards for ${location}.
Return: { "boards": [ { "agency": "...", "level": "federal|state|county|city|transit|school-district|judicial", "description": "...", "openPositionsUrl": "...", "examUrl": "...", "benefits": ["..."], "hiringProcess": "...", "entryLevelSalary": "...", "phone": "..." } ] }
Include 5-6 boards: USAJOBS.gov for federal, state civil service site, city HR, school district, transit authority. Include realistic benefit lists (pension, health, etc.).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { boards: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { boards: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Gov job boards error:", error);
      res.status(500).json({ error: "Failed to get government job boards" });
    }
  });

  // Financial Literacy
  app.post("/api/civic/financial-literacy", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `financial-literacy:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a financial wellness expert. Generate a JSON object with financial literacy resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "counseling|credit-union|cdc|ira|matched-savings|debt-relief|banking|investing", "description": "...", "services": ["..."], "cost": "...", "eligibility": "...", "phone": "...", "url": "..." } ] }
Include 5-6 resources: NFCC member counseling agency, local credit union, CDFI, IDA matched savings, free credit counseling.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Financial literacy error:", error);
      res.status(500).json({ error: "Failed to get financial literacy resources" });
    }
  });

  // Parenting Resources
  app.post("/api/civic/parenting-resources", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `parenting-resources:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a family services expert. Generate a JSON object with parenting and early childhood resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "early-ed|childcare-subsidy|home-visiting|nutrition|healthcare|parenting-class|playgroup", "description": "...", "ageRange": "...", "cost": "...", "phone": "...", "url": "...", "eligibility": "..." } ] }
Include 5-6 resources: Head Start, WIC, home visiting programs, childcare subsidies, and parenting classes.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Parenting resources error:", error);
      res.status(500).json({ error: "Failed to get parenting resources" });
    }
  });

  // Health Insurance
  app.post("/api/civic/health-insurance", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `health-insurance:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a health coverage expert. Generate a JSON object with health insurance options for ${location}.
Return: { "options": [ { "name": "...", "type": "medicaid|chip|marketplace|community-health|free-clinic|ryan-white|sliding-scale", "description": "...", "eligibility": "...", "cost": "...", "enrollmentPeriod": "...", "phone": "...", "url": "...", "languages": ["..."] } ] }
Include 5-6 options: Medicaid, CHIP, ACA marketplace, FQHCs, free clinics, and any state-specific programs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { options: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { options: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Health insurance error:", error);
      res.status(500).json({ error: "Failed to get health insurance options" });
    }
  });

  // Language Programs
  app.post("/api/civic/language-programs", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `language-programs:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an adult education expert. Generate a JSON object with ESL and language services for ${location}.
Return: { "programs": [ { "name": "...", "type": "esl|adult-literacy|citizenship-prep|bilingual-ed|translation|interpreter|workforce-esl", "description": "...", "languages": ["..."], "schedule": "...", "cost": "...", "phone": "...", "url": "...", "eligibility": "..." } ] }
Include 5-6 programs: library ESL, community college, citizenship prep, free interpretation services, and workforce ESL.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Language programs error:", error);
      res.status(500).json({ error: "Failed to get language programs" });
    }
  });

  // Crime Prevention
  app.post("/api/civic/crime-prevention", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `crime-prevention:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a public safety expert. Generate a JSON object with crime prevention resources for ${location}.
Return: { "policeDistrict": "...", "nonEmergencyLine": "...", "onlineTipLine": "...", "programs": [ { "name": "...", "type": "neighborhood-watch|cpted|diversion|restorative|youth|domestic-violence|cyber", "description": "...", "phone": "...", "url": "..." } ], "localTips": ["..."], "reportingGuide": [{"situation":"...","contact":"...","number":"..."}] }
Include 4-5 programs, 3-4 safety tips, and 4-5 reporting scenarios (non-emergency, domestic violence, code violation, etc.).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { programs: [], localTips: [], reportingGuide: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Crime prevention error:", error);
      res.status(500).json({ error: "Failed to get crime prevention info" });
    }
  });

  // Budget Simulator
  app.post("/api/civic/budget-simulator", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `budget-simulator:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a city budget expert. Generate a JSON object for a city budget simulator for ${location}.
Return: { "totalBudget": "$X billion", "currency": "USD", "categories": [ { "name": "...", "defaultPercent": N, "minPercent": N, "maxPercent": N, "description": "...", "icon": "emoji" } ], "consequences": { "CategoryName": { "low": "Impact of cutting budget here...", "high": "Impact of increasing budget here..." } }, "funFact": "..." }
Include 6-7 budget categories (Public Safety, Education, Infrastructure, Parks & Recreation, Public Health, Housing, Administration). Percentages must total 100. Include consequences for each category. funFact is an interesting fact about the city's real budget.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { categories: [], consequences: {}, funFact: "" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Budget simulator error:", error);
      res.status(500).json({ error: "Failed to generate budget simulator" });
    }
  });

  // Green Initiatives
  app.post("/api/civic/green-initiatives", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `green-initiatives:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a sustainability expert. Generate a JSON object with local green programs for ${location}.
Return: { "initiatives": [ { "name": "...", "type": "rebate|program|grant|initiative|ordinance|event", "description": "...", "benefit": "...", "eligibility": "...", "deadline": "...", "url": "...", "phone": "...", "savingsEstimate": "..." } ] }
Include 5-6 initiatives: solar rebates, EV incentives, weatherization, green jobs, environmental cleanup, community sustainability programs. Include both local and federal programs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { initiatives: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { initiatives: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Green initiatives error:", error);
      res.status(500).json({ error: "Failed to get green initiatives" });
    }
  });

  // Flashcards
  app.post("/api/civic/flashcards", async (req, res) => {
    const { location, language = "en" } = req.body;
    const cacheKey = `flashcards:${location || "us"}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const locationCtx = location ? ` Include some questions specific to ${location}.` : "";
      const prompt = `You are a civics teacher. Generate a JSON object with 12 civics flashcard questions.
Return: { "cards": [ { "question": "...", "answer": "...", "category": "Federal|State|Local|Rights|History|Elections", "difficulty": "easy|medium|hard" } ] }
Mix federal, state, and local government questions. Include questions about voting rights, the Constitution, branches of government, and local civic processes.${locationCtx}${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { cards: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { cards: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Flashcards error:", error);
      res.status(500).json({ error: "Failed to generate flashcards" });
    }
  });

  // Housing Market
  app.post("/api/civic/housing-market", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `housing-market:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a real estate market analyst. Generate a JSON object with housing market data for ${location}.
Return: { "medianHomePrice": "...", "medianRent": "...", "priceChange12m": "...", "priceChangeTrend": "up|down|stable", "rentChange12m": "...", "rentChangeTrend": "up|down|stable", "daysOnMarket": "...", "inventoryLevel": "low|moderate|high", "affordabilityIndex": "...", "rentalVacancyRate": "...", "housingOutlook": "...", "keyStats": [{"label":"...","value":"..."}], "firstTimeBuyerPrograms": [{"name":"...","url":"...","benefit":"..."}] }
Include 4-5 key stats and 2-3 first-time buyer programs. Base values on publicly available housing market data.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { keyStats: [], firstTimeBuyerPrograms: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Housing market error:", error);
      res.status(500).json({ error: "Failed to get housing market data" });
    }
  });

  // Small Claims
  app.post("/api/civic/small-claims", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `small-claims:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a legal expert. Generate a JSON object with small claims court info for ${location}.
Return: { "court": "...", "maxLimit": "...", "filingFee": "...", "hearingTimeline": "...", "courtUrl": "...", "filingUrl": "...", "phone": "...", "eligibleClaims": ["..."], "steps": ["..."], "tips": ["..."], "collectingJudgment": "..." }
Include 5-6 eligible claim types, 5-6 filing steps, and 3-4 winning tips.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { eligibleClaims: [], steps: [], tips: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Small claims error:", error);
      res.status(500).json({ error: "Failed to get small claims info" });
    }
  });

  // Open Data
  app.post("/api/civic/open-data", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `open-data:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an open government data expert. Generate a JSON object with open data portals for ${location}.
Return: { "portals": [ { "name": "...", "organization": "...", "type": "city|county|state|federal|transit|health|environment", "description": "...", "url": "...", "popularDatasets": ["..."], "formats": ["..."], "apiAvailable": true, "updateFrequency": "..." } ] }
Include 4-5 portals. Always include data.gov and relevant state/city open data portals.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { portals: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { portals: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Open data error:", error);
      res.status(500).json({ error: "Failed to get open data portals" });
    }
  });

  // Community Resources
  app.post("/api/civic/community-resources", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `community-resources:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a community organizing expert. Generate a JSON object with community land and shared space resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "community-land-trust|community-garden|urban-farm|tool-library|food-forest|maker-space|cooperative", "description": "...", "eligibility": "...", "cost": "...", "phone": "...", "url": "...", "address": "..." } ] }
Include 4-5 resources. Include community gardens, tool libraries, and any CLTs or cooperatives.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Community resources error:", error);
      res.status(500).json({ error: "Failed to get community resources" });
    }
  });

  // Tax Credits
  app.post("/api/civic/tax-credits", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `tax-credits:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a tax credit expert. Generate a JSON object with tax credits available in ${location}.
Return: { "credits": [ { "name": "...", "type": "federal|state|local|refundable|energy|education|childcare", "description": "...", "maxAmount": "...", "eligibility": "...", "claimDeadline": "...", "url": "...", "incomeLimit": "..." } ] }
Include 5-6 credits. Always include EITC, Child Tax Credit, and relevant state/local credits. Include energy credits if applicable.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { credits: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { credits: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Tax credits error:", error);
      res.status(500).json({ error: "Failed to get tax credits" });
    }
  });

  // Public Records
  app.post("/api/civic/public-records", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `public-records:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a government transparency expert. Generate a JSON object about public records requests for ${location}.
Return: { "stateLaw": "...", "requestDeadline": "...", "responseTime": "...", "exemptions": ["..."], "howToRequest": ["..."], "onlinePortalUrl": "...", "emailContact": "...", "requiredInfo": ["..."], "appealProcess": "...", "feeInfo": "...", "proTips": ["..."] }
Include 4-5 common exemptions, 4-5 step-by-step request instructions, 3-4 required info items, and 3-4 pro tips.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = { exemptions: [], howToRequest: [], requiredInfo: [], proTips: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Public records error:", error);
      res.status(500).json({ error: "Failed to get public records info" });
    }
  });

  // Disability Services
  app.post("/api/civic/disability-services", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `disability-services:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a disability rights expert. Generate a JSON object with disability services for ${location}.
Return: { "services": [ { "name": "...", "type": "ada|transportation|employment|housing|benefits|assistive-tech|advocacy", "description": "...", "phone": "...", "tty": "...", "url": "...", "cost": "..." } ] }
Include 5-6 services covering ADA compliance, paratransit, vocational rehab, SSDI assistance, and advocacy orgs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { services: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { services: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Disability services error:", error);
      res.status(500).json({ error: "Failed to get disability services" });
    }
  });

  // Local Elections
  app.post("/api/civic/local-elections", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `local-elections:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an election information expert. Today is ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}. Generate a JSON object with upcoming local elections for ${location}.
Return: { "elections": [ { "name": "...", "date": "...", "type": "primary|general|runoff|special|municipal|school-board|ballot-measure", "offices": ["..."], "registrationDeadline": "...", "earlyVotingDates": "...", "mailBallotDeadline": "...", "pollsOpen": "...", "pollsClose": "...", "sampleBallotUrl": "...", "electionBoardUrl": "...", "pollFinderUrl": "..." } ] }
Include 2-4 upcoming elections. Be realistic about what types of elections occur in this jurisdiction.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { elections: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { elections: [] }; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Local elections error:", error);
      res.status(500).json({ error: "Failed to get election info" });
    }
  });

  // Neighborhood Profile
  app.post("/api/civic/neighborhood-profile", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `neighborhood-profile:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a local data expert. Generate a JSON object with neighborhood profile data for ${location}.
Return: { "neighborhood": "...", "city": "...", "stats": [{"label":"...","value":"...","trend":"up|down|stable","context":"..."}], "recentInvestments": ["..."], "concerns": ["..."], "amenities": ["..."], "civicOrgs": [{"name":"...","url":"..."}], "councilDistrict": "...", "councilMemberUrl": "..." }
Include 6-8 stats (population, median income, walkability, etc.), 3-4 investments, 3-4 concerns, 6-8 amenities, and 2-3 civic orgs.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { stats: [], recentInvestments: [], concerns: [], amenities: [], civicOrgs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Neighborhood profile error:", error);
      res.status(500).json({ error: "Failed to get neighborhood profile" });
    }
  });

  // Tenant Rights
  app.post("/api/civic/tenant-rights", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `tenant-rights:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a tenant rights expert. Generate a JSON object with tenant rights information for ${location}.
Return: { "state": "...", "noticeToVacate": "...", "securityDeposit": "...", "rentIncreaseNotice": "...", "habitabilityRights": ["..."], "evictionProtections": ["..."], "legalAid": [{"name":"...","phone":"...","url":"..."}], "housingCourt": "...", "housingCourtUrl": "...", "reportUrl": "...", "keyLaws": ["..."] }
Include 4-5 habitability rights, 3-4 eviction protections, 2-3 legal aid orgs, and 3-4 key state laws.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { habitabilityRights: [], evictionProtections: [], legalAid: [], keyLaws: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Tenant rights error:", error);
      res.status(500).json({ error: "Failed to get tenant rights info" });
    }
  });

  // Career Training
  app.post("/api/civic/career-training", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `career-training:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a workforce development expert. Generate a JSON object with career training programs for ${location}.
Return: { "programs": [ { "name": "...", "provider": "...", "type": "workforce|community-college|apprenticeship|online|retraining|adult-ed", "description": "...", "duration": "...", "cost": "...", "sectors": ["..."], "eligibility": "...", "phone": "...", "url": "..." } ] }
Include 5-6 programs. Include American Job Center, community college, and apprenticeship options.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { programs: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { programs: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Career training error:", error);
      res.status(500).json({ error: "Failed to get career training info" });
    }
  });

  // Mental Health
  app.post("/api/civic/mental-health", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `mental-health:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a mental health resources expert. Generate a JSON object with mental health resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "crisis|therapy|support-group|community-center|substance|youth|peer", "description": "...", "cost": "...", "phone": "...", "textLine": "...", "url": "...", "languages": ["..."] } ] }
Include 5-6 resources. Always include local crisis line and NAMI chapter. Note that 988 is national.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Mental health error:", error);
      res.status(500).json({ error: "Failed to get mental health resources" });
    }
  });

  // Access to Justice
  app.post("/api/civic/access-to-justice", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `access-to-justice:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a legal aid expert. Generate a JSON object with access-to-justice resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "legal-aid|self-help|mediation|pro-bono|courthouse|law-library|ombudsman", "practiceAreas": ["..."], "description": "...", "cost": "...", "phone": "...", "url": "...", "eligibility": "..." } ] }
Include 5-6 resources covering different legal needs (housing, family, immigration, consumer, etc.).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Access to justice error:", error);
      res.status(500).json({ error: "Failed to get legal resources" });
    }
  });

  // Permit Guide
  app.post("/api/civic/permit-guide", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `permit-guide:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a municipal government expert. Generate a JSON object listing common permit types for ${location}.
Return: { "permits": [ { "name": "...", "type": "building|business|event|zoning|sign|environmental|food", "description": "...", "avgCost": "...", "avgTimeline": "...", "requiredFor": ["..."], "applyUrl": "...", "phone": "...", "tips": "..." } ] }
Include 5-6 common permit types. Be specific to the city/county.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { permits: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { permits: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Permit guide error:", error);
      res.status(500).json({ error: "Failed to get permit info" });
    }
  });

  // Disaster Prep
  app.post("/api/civic/disaster-prep", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `disaster-prep:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an emergency management expert. Generate a JSON object with emergency preparedness information for ${location}.
Return: { "localHazards": ["..."], "emergencyContacts": [{"name":"...","phone":"...","url":"..."}], "evacuationZoneUrl": "...", "shelterUrl": "...", "alertSignupUrl": "...", "femaUrl": "https://www.fema.gov", "kitChecklist": ["..."], "localOem": "...", "localOemUrl": "...", "prepTips": ["..."] }
Include 4-6 local hazards realistic for the area, 3-5 emergency contacts (fire/police/OEM), and 8-10 kit items.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { localHazards: [], emergencyContacts: [], kitChecklist: [], prepTips: [], femaUrl: "https://www.fema.gov" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Disaster prep error:", error);
      res.status(500).json({ error: "Failed to get disaster prep info" });
    }
  });

  // Veteran Benefits
  app.post("/api/civic/veteran-benefits", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `veteran-benefits:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a veterans benefits expert. Generate a JSON object with veterans resources for ${location}.
Return: { "vaFacilities": [{"name":"...","type":"hospital|clinic|vet-center","address":"...","phone":"...","url":"..."}], "stateBenefits": [{"name":"...","description":"...","url":"..."}], "localVso": [{"name":"...","phone":"...","url":"..."}], "crisisLine": "988 (Press 1)", "benefitsUrl": "https://www.va.gov", "ebenefitsUrl": "https://www.ebenefits.va.gov", "filingTips": ["..."] }
Include 2-3 VA facilities, 3-4 state-specific benefits, and 2-3 local VSOs (VFW, American Legion, DAV).${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { vaFacilities: [], stateBenefits: [], localVso: [], crisisLine: "988 (Press 1)", benefitsUrl: "https://www.va.gov" };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Veteran benefits error:", error);
      res.status(500).json({ error: "Failed to get veteran benefits" });
    }
  });

  // Immigrant Resources
  app.post("/api/civic/immigrant-resources", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `immigrant-resources:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are an immigrant rights expert. Generate a JSON object with immigrant and newcomer resources for ${location}.
Return: { "legalAid": [{"name":"...","description":"...","phone":"...","url":"...","languages":["..."]}], "citizenshipResources": [{"name":"...","description":"...","url":"..."}], "uscisUrl": "https://www.uscis.gov", "knownRights": ["..."], "refugeeServices": [{"name":"...","phone":"...","url":"..."}], "languageAccess": "...", "emergencyNote": "..." }
Include 3-4 local legal aid orgs, 2-3 citizenship/naturalization resources, 3-4 known rights, and 2 refugee service agencies.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { legalAid: [], citizenshipResources: [], uscisUrl: "https://www.uscis.gov", knownRights: [], refugeeServices: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : result; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Immigrant resources error:", error);
      res.status(500).json({ error: "Failed to get immigrant resources" });
    }
  });

  // Council Meetings
  app.post("/api/civic/council-meetings", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `council-meetings:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civic information expert. Generate a JSON object listing upcoming public government meetings for ${location}.
Return: { "meetings": [ { "body": "...", "type": "city-council|planning|school-board|county|zoning|budget", "date": "...", "time": "...", "location": "...", "agendaHighlights": ["..."], "publicCommentAllowed": true, "watchUrl": "...", "agendaUrl": "...", "howToComment": "..." } ] }
Include 3-5 upcoming meetings across different governing bodies. Be realistic about meeting schedules.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 900 },
      });
      let result: any = { meetings: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { meetings: [] }; } catch {}
      cache.set(cacheKey, result, 21600);
      res.json(result);
    } catch (error) {
      console.error("Council meetings error:", error);
      res.status(500).json({ error: "Failed to get meeting info" });
    }
  });

  // Property Tax
  app.post("/api/civic/property-tax", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `property-tax:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civic information expert. Generate a JSON object with property tax information for ${location}.
Return: { "assessor": "...", "assessorUrl": "...", "assessorPhone": "...", "taxRateInfo": "...", "paymentDueDates": ["..."], "payOnlineUrl": "...", "exemptions": [{"name":"...","description":"...","url":"..."}], "appealProcess": "...", "appealDeadline": "...", "appealUrl": "...", "seniorFreeze": "...", "lookupUrl": "..." }
Include 2-3 common exemptions (homestead, senior, veteran). Be realistic and specific.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 700 },
      });
      let result: any = {};
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : {}; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Property tax error:", error);
      res.status(500).json({ error: "Failed to get property tax info" });
    }
  });

  // Utilities
  app.post("/api/civic/utilities", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `utilities:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civic information expert. Generate a JSON object listing local utility providers for ${location}.
Return: { "utilities": [ { "name": "...", "type": "electric|gas|water|sewer|trash|internet", "provider": "...", "avgMonthlyBill": "...", "billingCycle": "...", "startServiceUrl": "...", "payOnlineUrl": "...", "phone": "...", "assistanceProgram": "...", "assistanceUrl": "...", "outageUrl": "..." } ] }
Include 4-6 utilities. Include at least one low-income assistance program per utility.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { utilities: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { utilities: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Utilities error:", error);
      res.status(500).json({ error: "Failed to get utility info" });
    }
  });

  // Childcare
  app.post("/api/civic/childcare", async (req, res) => {
    const { location, language = "en" } = req.body;
    if (!location) return res.status(400).json({ error: "Location required" });
    const cacheKey = `childcare:${location}:${language}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);
    try {
      const prompt = `You are a civic information expert. Generate a JSON object with childcare and early education resources for ${location}.
Return: { "resources": [ { "name": "...", "type": "subsidy|head-start|preschool|after-school|home-visiting|ccap|childcare-center", "description": "...", "ageRange": "...", "eligibility": "...", "cost": "...", "phone": "...", "url": "..." } ] }
Include 4-6 programs. Include Head Start, state childcare subsidy (CCAP or equivalent), and pre-K if available.${language === "es" ? " Respond in Spanish." : ""}`;
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 800 },
      });
      let result: any = { resources: [] };
      try { const m = (response.text || "").match(/\{[\s\S]*\}/); result = m ? JSON.parse(m[0]) : { resources: [] }; } catch {}
      cache.set(cacheKey, result, 86400);
      res.json(result);
    } catch (error) {
      console.error("Childcare error:", error);
      res.status(500).json({ error: "Failed to get childcare resources" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
