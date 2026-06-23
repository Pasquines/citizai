import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, registerAuthRoutes } from "./replit_integrations/auth";
import { insertUserSchema, updateUserPreferencesSchema } from "@shared/schema";
import bcrypt from "bcrypt";
import { z } from "zod";
import { parse } from "csv-parse/sync";
import Parser from "rss-parser";
import { GoogleGenAI } from "@google/genai";
import { cache } from "./cache";

const rssParser = new Parser();
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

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

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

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
  
  // Legacy authentication routes (kept for backwards compatibility)
  // Real auth is now handled by Replit Auth via /api/login and /api/logout
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { email, password, name } = insertUserSchema.parse(req.body);
      
      if (!email || !password || !name) {
        return res.status(400).json({ error: "Email, password, and name are required" });
      }
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "User already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Create user
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        name,
      });

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Signup error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      // Find user
      const user = await storage.getUserByEmail(email);
      if (!user || !user.password) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Verify password
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Login error:", error);
      res.status(400).json({ error: "Invalid input" });
    }
  });

  // User preferences routes
  app.get("/api/user/preferences/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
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

  app.put("/api/user/preferences/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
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

  app.post("/api/user/:userId/complete-onboarding", async (req, res) => {
    try {
      const { userId } = req.params;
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
  app.get("/api/user/:userId/saved-articles", async (req, res) => {
    try {
      const { userId } = req.params;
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
      res.json(articles);
    } catch (error) {
      console.error("Get saved articles error:", error);
      res.status(500).json({ error: "Failed to get saved articles" });
    }
  });

  app.put("/api/user/:userId/read-later", async (req, res) => {
    try {
      const { userId } = req.params;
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

  app.post("/api/user/:userId/follow", async (req, res) => {
    try {
      const { userId } = req.params;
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

  app.delete("/api/user/:userId/follow/:issueId", async (req, res) => {
    try {
      const { userId, issueId } = req.params;
      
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
  app.get("/api/user/:userId/notifications", async (req, res) => {
    try {
      const { userId } = req.params;
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Get notifications error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/user/:userId/notifications/:notificationId/read", async (req, res) => {
    try {
      const { userId, notificationId } = req.params;
      const updatedNotification = await storage.markNotificationRead(notificationId);
      
      if (!updatedNotification) {
        return res.status(404).json({ error: "Notification not found" });
      }

      res.json(updatedNotification);
    } catch (error) {
      console.error("Mark notification as read error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/user/:userId/notifications/read-all", async (req, res) => {
    try {
      const { userId } = req.params;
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
      await storage.deleteCivicEvent(req.params.id);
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
      const seedEvents = [
        {
          title: "Tax Filing Deadline",
          description: "Federal income tax returns due for the previous tax year.",
          date: new Date(now.getFullYear(), 3, 15),
          time: "11:59 PM",
          type: "Deadline",
          url: "https://www.irs.gov",
          isNational: true,
        },
        {
          title: "National Voter Registration Day",
          description: "Nationwide effort to register eligible voters. Check your registration status.",
          date: new Date(now.getFullYear(), 8, 16),
          time: "All Day",
          type: "Civic Awareness",
          url: "https://nationalvoterregistrationday.org",
          isNational: true,
        },
        {
          title: "Constitution Day",
          description: "Commemorates the signing of the U.S. Constitution on September 17, 1787.",
          date: new Date(now.getFullYear(), 8, 17),
          type: "National Holiday",
          url: "https://www.congress.gov/about-library-of-congress/constitutional-convention",
          isNational: true,
        },
        {
          title: "General Election Day",
          description: "Federal, state, and local elections. Check your polling location and ballot.",
          date: new Date(now.getFullYear(), 10, 4),
          time: "Varies by state",
          type: "Election",
          url: "https://www.vote.gov",
          isNational: true,
        },
        {
          title: "Veterans Day",
          description: "Federal holiday honoring military veterans. Government offices closed.",
          date: new Date(now.getFullYear(), 10, 11),
          type: "National Holiday",
          isNational: true,
        },
        {
          title: "Census Day (Decennial)",
          description: "April 1 of each decade year. The U.S. Census counts every person living in the U.S.",
          date: new Date(2030, 3, 1),
          time: "All Day",
          type: "Civic Awareness",
          url: "https://www.census.gov",
          isNational: true,
        },
      ];

      let created = 0;
      for (const event of seedEvents) {
        if (event.date >= now || event.type === "Civic Awareness") {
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

      // Create personalized prompt based on user data
      const userContext = `User Profile:
- Location: ${user.location || 'Not specified'}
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

      let suggestions: string[] = [];
      try {
        const responseText = result.text || '';
        const jsonMatch = responseText.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          suggestions = JSON.parse(jsonMatch[0]);
        }
      } catch {
        suggestions = [
          "Contact your local representative about this issue",
          "Attend upcoming town hall or public meetings",
          "Join local advocacy groups focused on this topic",
          "Share your perspective at community forums",
          "Write to your elected officials expressing your views"
        ];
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

      const locationContext = userLocation ? `${userLocation.city}, ${userLocation.state}` : 'Puerto Rico';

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

For Puerto Rico, use real government resources like:
- Puerto Rico 311 (non-emergency)
- DTOP for roads/transportation
- AEE/LUMA for electricity
- AAA for water
- Municipal government offices

Provide accurate, helpful information based on the issue type.`;

      const result = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      let guidance;
      try {
        const responseText = result.text || '';
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          guidance = JSON.parse(jsonMatch[0]);
        }
      } catch {
        guidance = {
          priority: issueType.includes("Safety") ? "High" : "Medium",
          contacts: [
            {
              name: "Puerto Rico 311",
              phone: "311",
              website: "https://www.pr.gov",
              description: "Report non-emergency government services issues"
            }
          ],
          onlineReporting: {
            available: true,
            url: "https://www.pr.gov/Pages/Servicios.aspx",
            description: "Submit reports online through Puerto Rico government services"
          },
          expectedTimeframe: "3-5 business days for initial response",
          tips: [
            "Take photos if possible to document the issue",
            "Include specific location details and landmarks",
            "Keep your reference number for follow-up",
            "Be as specific as possible in your description"
          ]
        };
      }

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

      // Get user data for localization if userId provided
      let userContext = '';
      if (userId) {
        const user = await storage.getUser(userId);
        if (user) {
          userContext = `User is located in: ${user.location || 'Not specified'}`;
        }
      }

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

  const httpServer = createServer(app);

  return httpServer;
}
