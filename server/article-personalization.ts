import type { Article, User } from "@shared/schema";
import { articleTimestamp, inferArticleTopics } from "@shared/feed-quality";
import { locationJurisdiction, type Jurisdiction } from "@shared/legislation";

const interestKeywords: Record<string, string[]> = {
  Education: ["educat", "school", "universit", "student", "teacher", "classroom", "learning", "college", "escuela", "maestro", "aprendizaje"],
  Healthcare: ["health", "hospital", "medical", "doctor", "patient", "medicin", "clinic", "salud", "médico", "paciente", "clínica"],
  Transportation: ["transport", "traffic", "road", "highway", "transit", "metro", "tráfico", "carretera", "autobús", "tren"],
  Environment: ["environment", "climat", "pollut", "energy", "energía", "agua", "reciclaje", "sostenibilidad", "ecolog"],
  Housing: ["housing", "rent", "mortgage", "apartment", "vivienda", "alquiler", "hipoteca", "apartamento"],
  Economy: ["econom", "employ", "tax", "budget", "financ", "trabajo", "empleo", "negocio", "impuesto", "presupuesto"],
  "Public Safety": ["safety", "police", "crime", "fire", "emergency", "seguridad", "policía", "crimen", "bombero", "emergencia"],
  Infrastructure: ["infrastructur", "construction", "bridge", "building", "repair", "construcción", "puente", "edificio", "reparación"],
  Technology: ["technolog", "internet", "digital", "computer", "software", "tecnología", "computadora"],
  "Community Development": ["communit", "development", "neighborhood", "local", "civic", "desarrollo", "comunidad", "vecindario", "ciudadan"],
  "Arts & Culture": ["culture", "museum", "theater", "music", "festival", "cultura", "museo", "teatro", "música"],
  "Sports & Recreation": ["sport", "park", "recreation", "fitness", "athletic", "deporte", "parque", "recreación", "ejercicio", "atlético"],
};

// Shared by RSS ingestion and ranking so older/untagged articles still qualify.
export function matchArticleInterests(title: string, summary: string): string[] {
  const content = `${title} ${summary}`.toLowerCase();
  return Object.entries(interestKeywords)
    .filter(([, keywords]) => keywords.some(keyword => content.includes(keyword)))
    .map(([interest]) => interest);
}

type FeedProfile = Pick<User, "interests" | "location">;

const TERRITORIES = new Set<Jurisdiction>(["pr", "vi", "gu", "mp", "as"]);
const DMV = new Set<Jurisdiction>(["dc", "md", "va"]);
const HOUR = 60 * 60 * 1000;

type SourceReach = "local" | "regional" | "national" | "elsewhere" | "unknown";

/** How a newsroom's home relates to where the reader lives. */
export function sourceReach(sourceJurisdiction: string | undefined, reader: Jurisdiction | null): SourceReach {
  if (!sourceJurisdiction || !reader) return "unknown";
  const label = sourceJurisdiction.trim().toLowerCase();
  if (label === "us federal") return "national";
  if (label === "us territories") return TERRITORIES.has(reader) ? "regional" : "elsewhere";
  const home = locationJurisdiction(sourceJurisdiction);
  if (!home) return "unknown";
  if (home === reader) return "local";
  // Washington, Maryland and Virginia share one metro and one news market.
  if (DMV.has(home) && DMV.has(reader)) return "regional";
  return "elsewhere";
}

/**
 * For You: newest first, from newsrooms that cover where the reader lives.
 * Other places' newsrooms stay in Discover unless the reader chose them or the
 * story names their town. Local newsrooms get a small head start (12 hours),
 * never enough to lift old stories over fresh ones.
 */
export function rankPersonalizedArticles(
  articles: Article[],
  profile?: FeedProfile,
  sourceNames: string[] = [],
  sourceJurisdictions: Map<string, string> = new Map(),
): Article[] {
  const interests = new Set(profile?.interests?.map(value => value.trim().toLowerCase()));
  const sources = sourceNames.map(value => value.trim().toLowerCase()).filter(Boolean);
  const locations = profile?.location?.toLowerCase().split(",")
    .map(value => value.trim()).filter(value => value.length > 2) ?? [];
  const reader = locationJurisdiction(profile?.location ?? null);
  const chosen = (source: string) => sources.some(name => source.includes(name) || name.includes(source));
  const mentionsHome = (article: Article) => {
    const content = `${article.title} ${article.summary}`.toLowerCase();
    return locations.some(location => content.includes(location));
  };
  const reachOf = (article: Article) => sourceReach(sourceJurisdictions.get(article.source.trim().toLowerCase()), reader);

  const relevant = articles.filter(article => {
    const source = article.source.trim().toLowerCase();
    return reachOf(article) !== "elsewhere" || chosen(source) || mentionsHome(article);
  });
  // Never leave For You empty because no local newsroom has posted yet.
  const pool = relevant.length ? relevant : articles;

  return pool.map(article => {
    const tags = new Set(inferArticleTopics(article.title, article.summary)
      .map(value => value.toLowerCase()));
    const interestScore = [...tags].filter(tag => interests.has(tag)).length * 4;
    const source = article.source.trim().toLowerCase();
    const sourceScore = source && sources.some(name => source.includes(name) || name.includes(source)) ? 3 : 0;
    const content = `${article.title} ${article.summary}`.toLowerCase();
    const localScore = locations.some(location => content.includes(location)) ? 2 : 0;
    const headStart = reachOf(article) === "local" ? 12 * HOUR : 0;
    return { article, time: articleTimestamp(article) + headStart, score: interestScore + sourceScore + localScore };
  }).sort((a, b) => b.time - a.time || b.score - a.score)
    .map(({ article }) => article);
}