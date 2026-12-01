import { createContext, useContext, useEffect, type ReactNode } from "react"
import type { Language } from "@/lib/translations"
import { rememberAuthLanguage, rememberReadingLanguage } from "@/components/auth/auth-language"

const InterfaceLanguageContext = createContext<Language>("en")

export function InterfaceLanguageProvider({
  language,
  children,
}: {
  language?: string | null
  children: ReactNode
}) {
  const selectedLanguage: Language = language === "es" ? "es" : "en"
  useEffect(() => {
    if (language) rememberReadingLanguage(language)
    else rememberAuthLanguage(language)
  }, [language])
  return (
    <InterfaceLanguageContext.Provider value={selectedLanguage}>
      {children}
    </InterfaceLanguageContext.Provider>
  )
}

export function useInterfaceLanguage(): Language {
  return useContext(InterfaceLanguageContext)
}

export function useInterfaceCopy(selectedLanguage?: string | null) {
  // Standalone pages can use their loaded profile; dialogs inherit the home context.
  const language = useInterfaceLanguage()
  return (english: string, spanish: string) => (selectedLanguage ?? language) === "es" ? spanish : english
}

const copy = {
  en: {
    greetingMorning: "Good morning",
    greetingAfternoon: "Good afternoon",
    greetingEvening: "Good evening",
    there: "there",
    location: "Location",
    addLocationForLocalResources: "Add your location to see local resources",
    addLocation: "Add location",
    occupation: "Occupation",
    civicTools: "Civic tools",
    sidebarCollapse: "Collapse sidebar",
    sidebarExpand: "Expand sidebar",
    legislativeStatus: "Legislative status",
    unitedStatesAbbrev: "US",
    impactHeading: "How This Impacts You",
    impactDescription: "How this article may affect you and your community.",
    readFullArticle: "Read full article",
    analyzingImpact: "Analyzing impact…",
    noImpactAnalysis: "No impact analysis available",
    copy: "Copy",
    close: "Close",
    feeds: "Feeds",
    savedArticles: "Saved articles",
    myActions: "My actions",
    civicCalendar: "Civic calendar",
    helpCenter: "Help center",
    civicResources: "Civic resources",
    civicProfile: "Civic profile",
    searchBills: "Laws & cases",
    civicChat: "Ask your AI",
    searchArticles: "Search articles… (press / to focus)",
    forYou: "For You",
    discover: "Discover",
    representatives: "Representatives",
    civicGroups: "Civic groups",
    localNews: "Local news",
    government: "Government",
    meetings: "Meetings",
    environment: "Environment",
    economic: "Economic",
    advocacy: "Advocacy",
    more: "More",
    noArticlesMatchingFeed: "No articles match your current feed preferences. Try Discover or adjust your feed settings.",
    noArticlesMatchingSearch: "No articles matching this search in your feed.",
    noArticlesAvailable: "No articles available at the moment.",
    saveForLater: "Save to read later",
    removeSaved: "Remove from read later",
    followForUpdates: "Follow for updates",
    following: "Following",
    addToCalendar: "Add to calendar",
    shareArticle: "Share article",
    howImpact: "How does this impact me?",
    copyLink: "Copy link",
    copied: "Copied!",
    email: "Email",
    shareTwitter: "Share on Twitter",
    shareBluesky: "Share on Bluesky",
    shareFacebook: "Share on Facebook",
    shareLinkedIn: "Share on LinkedIn",
    linkCopied: "Link copied",
    articleLinkCopied: "Article link copied to clipboard",
    copyFailed: "Failed to copy",
    couldNotCopy: "Could not copy link to clipboard",
    articleIn: "Article in",
    willOpenTranslated: "will open translated",
    translate: "Translate",
    english: "English",
    spanish: "Spanish",
    federal: "Federal",
    state: "State",
    local: "Local",
    publicSafety: "Public safety",
    education: "Education",
    housing: "Housing",
    transportation: "Transportation",
    environmentTopic: "Environment",
    health: "Health",
    economy: "Economy",
    elections: "Elections",
    governmentTopic: "Government",
    community: "Community",
    infrastructure: "Infrastructure",
    technology: "Technology",
    artsCulture: "Arts & culture",
    sportsRecreation: "Sports & recreation",
  },
  es: {
    greetingMorning: "Buenos días",
    greetingAfternoon: "Buenas tardes",
    greetingEvening: "Buenas noches",
    there: "allí",
    location: "Ubicación",
    addLocationForLocalResources: "Añade tu ubicación para ver recursos locales",
    addLocation: "Añadir ubicación",
    occupation: "Ocupación",
    civicTools: "Herramientas cívicas",
    sidebarCollapse: "Contraer barra lateral",
    sidebarExpand: "Expandir barra lateral",
    legislativeStatus: "Actividad legislativa",
    unitedStatesAbbrev: "EE. UU.",
    impactHeading: "Cómo te afecta",
    impactDescription: "Cómo puede afectar este artículo a ti y a tu comunidad.",
    readFullArticle: "Leer el artículo completo",
    analyzingImpact: "Analizando el impacto…",
    noImpactAnalysis: "No hay análisis de impacto disponible",
    copy: "Copiar",
    close: "Cerrar",
    feeds: "Fuentes",
    savedArticles: "Artículos guardados",
    myActions: "Mis acciones",
    civicCalendar: "Calendario cívico",
    helpCenter: "Centro de ayuda",
    civicResources: "Recursos cívicos",
    civicProfile: "Perfil cívico",
    searchBills: "Leyes y casos",
    civicChat: "Pregunta a tu IA",
    searchArticles: "Buscar artículos… (pulsa / para buscar)",
    forYou: "Para ti",
    discover: "Descubrir",
    representatives: "Representantes",
    civicGroups: "Grupos cívicos",
    localNews: "Noticias locales",
    government: "Gobierno",
    meetings: "Reuniones",
    environment: "Medioambiente",
    economic: "Economía",
    advocacy: "Defensa",
    more: "Más",
    noArticlesMatchingFeed: "Ningún artículo coincide con tus preferencias. Prueba Descubrir o ajusta tus fuentes.",
    noArticlesMatchingSearch: "No hay artículos que coincidan con esta búsqueda en tu fuente.",
    noArticlesAvailable: "No hay artículos disponibles por el momento.",
    saveForLater: "Guardar para después",
    removeSaved: "Quitar de guardados",
    followForUpdates: "Seguir para recibir novedades",
    following: "Siguiendo",
    addToCalendar: "Añadir al calendario",
    shareArticle: "Compartir artículo",
    howImpact: "¿Cómo me afecta?",
    copyLink: "Copiar enlace",
    copied: "¡Copiado!",
    email: "Correo electrónico",
    shareTwitter: "Compartir en Twitter",
    shareBluesky: "Compartir en Bluesky",
    shareFacebook: "Compartir en Facebook",
    shareLinkedIn: "Compartir en LinkedIn",
    linkCopied: "Enlace copiado",
    articleLinkCopied: "Enlace del artículo copiado",
    copyFailed: "No se pudo copiar",
    couldNotCopy: "No se pudo copiar el enlace",
    articleIn: "Artículo en",
    willOpenTranslated: "se abrirá traducido",
    translate: "Traducir",
    english: "inglés",
    spanish: "español",
    federal: "Federal",
    state: "Estatal",
    local: "Local",
    publicSafety: "Seguridad pública",
    education: "Educación",
    housing: "Vivienda",
    transportation: "Transporte",
    environmentTopic: "Medioambiente",
    health: "Salud",
    economy: "Economía",
    elections: "Elecciones",
    governmentTopic: "Gobierno",
    community: "Comunidad",
    infrastructure: "Infraestructura",
    technology: "Tecnología",
    artsCulture: "Arte y cultura",
    sportsRecreation: "Deportes y recreación",
  },
} as const

export type HomeCopyKey = keyof typeof copy.en

export function homeText(key: HomeCopyKey, language: Language): string {
  return copy[language][key]
}

const topicLabels: Record<string, HomeCopyKey> = {
  federal: "federal",
  state: "state",
  local: "local",
  safety: "publicSafety",
  "public safety": "publicSafety",
  education: "education",
  housing: "housing",
  transportation: "transportation",
  environment: "environmentTopic",
  health: "health",
  economy: "economy",
  elections: "elections",
  government: "governmentTopic",
  community: "community",
  healthcare: "health",
  infrastructure: "infrastructure",
  technology: "technology",
  "arts & culture": "artsCulture",
  "sports & recreation": "sportsRecreation",
  "community development": "community",
}

export function translateHomeTopic(topic: string, language: Language): string {
  const key = topicLabels[topic.trim().toLowerCase()]
  return key ? homeText(key, language) : topic
}
