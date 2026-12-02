// How For You is ordered. The reader picks; nothing is tailored without their say-so.
export const feedOrderIds = ["tailored", "latest"] as const
export type FeedOrder = typeof feedOrderIds[number]

export const feedOrderChoices: Record<FeedOrder, { en: string; es: string; enHint: string; esHint: string }> = {
  tailored: {
    en: "Tailored to me", es: "A mi medida",
    enHint: "Newest first, favoring newsrooms near you and what you told us. Other places' newsrooms stay in Discover.",
    esHint: "Lo más reciente primero, con prioridad a medios de tu zona y a lo que nos contaste. Los medios de otros lugares quedan en Descubrir.",
  },
  latest: {
    en: "Just the latest", es: "Solo lo más reciente",
    enHint: "Every story, newest first. Nothing filtered or boosted.",
    esHint: "Todas las noticias, de la más reciente a la más antigua. Nada filtrado ni destacado.",
  },
}

export const asFeedOrder = (value: unknown): FeedOrder => value === "latest" ? "latest" : "tailored"
