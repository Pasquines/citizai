import { decodeHTML } from "entities";

/** Plain text only: RSS markup/entities and syndication footers aren't excerpts. */
export function cleanArticleText(value: string): string {
  let text = value;
  // Some publishers double-encode their summaries.
  for (let pass = 0; pass < 3; pass++) {
    const decoded = decodeHTML(text);
    if (decoded === text) break;
    text = decoded;
  }
  return text
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s*(?:The post|La entrada|El artículo)\s+[\s\S]*?\s+(?:appeared first on|apareció primero en|se publicó primero en)\s+[\s\S]*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function articleSnippet(value: string, maxLength = 260): string {
  const text = cleanArticleText(value);
  if (text.length <= maxLength) return text;
  const prefix = text.slice(0, Math.max(0, maxLength - 1));
  const boundary = /\s/.test(text[maxLength - 1] ?? "") ? prefix.length : prefix.lastIndexOf(" ");
  return `${prefix.slice(0, Math.max(0, boundary)).trim().replace(/[,;:\s-]+$/u, "")}…`;
}

// Deliberately specific, whole-word evidence. Generic stems such as "comput"
// and stored tags from older classifiers must not drive visible topic labels.
const TOPIC_SIGNALS: Record<string, string[]> = {
  Education: ["educat(?:ion|ional)", "educaci[oó]n", "schools?|escuelas?", "universit(?:y|ies)|universidad(?:es)?", "students?|estudiantes?", "teachers?|maestr[oa]s?"],
  Healthcare: ["healthcare|health care|salud", "hospitals?|hospitales?", "medical|m[eé]dic[oa]s?", "clinics?|cl[ií]nicas?", "patients?|pacientes?", "medicin[ae]"],
  Transportation: ["transportation|transporte", "public transit|transporte p[uú]blico", "highways?|carreteras?", "traffic|tr[aá]fico", "railways?|ferrocarril", "buses|autobuses"],
  Environment: ["climate|clim[aá]tic[oa]|clima", "environmental|medio ambiente", "pollution|contaminaci[oó]n", "renewable energy|energ[ií]a renovable", "conservation|conservaci[oó]n", "ecolog(?:y|[ií]a)"],
  Housing: ["housing|viviendas?", "rent(?:al|als)?|alquiler(?:es)?", "mortgages?|hipotecas?", "apartments?|apartamentos?", "tenants?|inquilin[oa]s?", "evictions?|desalojos?"],
  Economy: ["econom(?:y|ic)|econ[oó]mic[oa]|econom[ií]a", "employment|empleo", "tax(?:es)?|impuestos?", "budgets?|presupuestos?", "inflation|inflaci[oó]n", "business(?:es)?|negocios?"],
  "Public Safety": ["public safety|seguridad p[uú]blica", "police|polic[ií]a", "crime|crimes|crimen", "emergenc(?:y|ies)|emergencias?", "firefighters?|bomberos?"],
  Elections: ["elections?|elecciones|electoral(?:es)?", "voters?|votantes?|electores?", "voting|votaci[oó]n", "ballots?|papeletas?", "polling places?|colegios electorales"],
  Infrastructure: ["infrastructure|infraestructura", "bridges?|puentes?", "construction|construcci[oó]n", "public works|obras p[uú]blicas"],
  Technology: ["technolog(?:y|ies)|tecnolog[ií]as?", "artificial intelligence|inteligencia artificial", "cybersecurity|ciberseguridad", "software", "semiconductors?|semiconductores?", "internet"],
  "Community Development": ["community development|desarrollo comunitario", "neighborhood revitalization|revitalizaci[oó]n", "urban planning|planificaci[oó]n urbana"],
  "Arts & Culture": ["arts?|artes?", "culture|cultural|cultura", "museums?|museos?", "theat(?:er|re)|teatro", "music|m[uú]sica", "cinema|cine"],
  "Sports & Recreation": ["world baseball classic|cl[aá]sico mundial", "baseball|b[eé]isbol", "basketball|baloncesto", "football|f[uú]tbol", "olympics?|ol[ií]mpic[oa]s?", "sports?|deportes?"],
};

export function inferArticleTopics(title: string, summary: string): string[] {
  const cleanTitle = cleanArticleText(title);
  const cleanSummary = cleanArticleText(summary);
  return Object.entries(TOPIC_SIGNALS).filter(([, signals]) => {
    const patterns = signals.map(signal =>
      new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${signal})(?=$|[^\\p{L}\\p{N}])`, "iu"));
    return patterns.some(pattern => pattern.test(cleanTitle)) ||
      patterns.filter(pattern => pattern.test(cleanSummary)).length >= 2;
  }).map(([topic]) => topic).slice(0, 3);
}

export function articleTimestamp(article: { publishedAt: Date | string }): number {
  const timestamp = new Date(article.publishedAt).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export function sortNewestFirst<T extends { publishedAt: Date | string }>(articles: T[]): T[] {
  return [...articles].sort((a, b) => articleTimestamp(b) - articleTimestamp(a));
}
