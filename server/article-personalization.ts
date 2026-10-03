import type { Article, User } from "@shared/schema";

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

/** Interests, newsrooms and location are preferences, not an AND-only gate. */
export function rankPersonalizedArticles(
  articles: Article[],
  profile?: FeedProfile,
  sourceNames: string[] = [],
): Article[] {
  const interests = new Set(profile?.interests?.map(value => value.trim().toLowerCase()));
  const sources = sourceNames.map(value => value.trim().toLowerCase()).filter(Boolean);
  const locations = profile?.location?.toLowerCase().split(",")
    .map(value => value.trim()).filter(value => value.length > 2) ?? [];

  return articles.map(article => {
    const tags = new Set([
      ...(article.matchedInterests ?? []),
      ...matchArticleInterests(article.title, article.summary),
    ].map(value => value.trim().toLowerCase()));
    const interestScore = [...tags].filter(tag => interests.has(tag)).length * 4;
    const source = article.source.trim().toLowerCase();
    const sourceScore = source && sources.some(name => source.includes(name) || name.includes(source)) ? 3 : 0;
    const content = `${article.title} ${article.summary}`.toLowerCase();
    const localScore = locations.some(location => content.includes(location)) ? 2 : 0;
    return { article, score: interestScore + sourceScore + localScore };
  }).sort((a, b) => b.score - a.score ||
    new Date(b.article.publishedAt).getTime() - new Date(a.article.publishedAt).getTime())
    .map(({ article }) => article);
}