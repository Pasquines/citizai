import { useEffect, useState } from "react"
import { LayoutList, LayoutGrid, ListChecks } from "lucide-react"

export const homeViews = ["feed", "dashboard", "checklist"] as const
export type HomeView = typeof homeViews[number]

const storageKey = (userId?: string) => `citizai-home-view:${userId ?? "guest"}`

/** The chosen home view, remembered in this browser for this account. */
export function useHomeView(userId?: string): [HomeView, (view: HomeView) => void] {
  const read = (): HomeView => {
    try {
      const saved = window.localStorage.getItem(storageKey(userId))
      return homeViews.includes(saved as HomeView) ? saved as HomeView : "feed"
    } catch { return "feed" }
  }
  const [view, setView] = useState<HomeView>(read)
  useEffect(() => { setView(read()) }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (next: HomeView) => {
    setView(next)
    try { window.localStorage.setItem(storageKey(userId), next) } catch { /* Storage unavailable: keep for this visit. */ }
  }
  return [view, choose]
}

export function HomeViewTabs({ value, onChange, language = "en" }: {
  value: HomeView
  onChange: (view: HomeView) => void
  language?: "en" | "es"
}) {
  const t = (en: string, es: string) => language === "es" ? es : en
  const options = [
    { id: "feed" as const, label: t("Feed", "Noticias"), Icon: LayoutList },
    { id: "dashboard" as const, label: t("Dashboard", "Panel"), Icon: LayoutGrid },
    { id: "checklist" as const, label: t("Checklist", "Lista"), Icon: ListChecks },
  ]
  return (
    <div className="citizai-segmented citizai-home-views mb-4" role="group" aria-label={t("Choose a view", "Elige una vista")}>
      {options.map(({ id, label, Icon }) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} data-testid={`home-view-${id}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />{label}
        </button>
      ))}
    </div>
  )
}
