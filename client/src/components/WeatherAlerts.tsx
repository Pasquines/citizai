import { lazy, Suspense, useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "wouter"
import { CloudLightning, ExternalLink, CalendarClock, Zap, Phone, ChevronDown, X, Map as MapIcon } from "lucide-react"
import type { AlertArea } from "@/components/AlertsMap"
import { locationJurisdiction } from "@shared/legislation"
import { useInterfaceCopy } from "@/lib/interface-language"

type WeatherAlert = {
  id: string
  event: string
  headline: string
  severity: string
  areaDesc: string
  effective: string | null
  expires: string | null
  instruction: string | null
  sender: string
}

type CivicDate = { id: string; title: string; date: string; jurisdiction: string | null; fromReader?: boolean }

const AlertsMap = lazy(() => import("@/components/AlertsMap"))

// The NWS office pages for the territories (linked from weather.gov, checked Dec. 2, 2026).
const NWS_OFFICE: Record<string, string> = {
  pr: "https://www.weather.gov/sju/",
  vi: "https://www.weather.gov/sju/",
  gu: "https://www.weather.gov/gum/",
  mp: "https://www.weather.gov/gum/",
  as: "https://www.weather.gov/ppg/",
}
const TERRITORIES = new Set(["pr", "vi", "gu", "mp", "as"])
// Events where power and disaster help are most likely needed. Only links to sourced Citizai tools.
const STORM = /hurricane|tropical|typhoon|storm|wind|flood|tsunami|surge/i

/** Civic dates (sourced calendar) that fall on a day the alert covers. */
export function civicDatesDuring(alert: Pick<WeatherAlert, "effective" | "expires">, dates: CivicDate[], area: string): CivicDate[] {
  if (!alert.effective || !alert.expires) return []
  const from = alert.effective.slice(0, 10)
  const to = alert.expires.slice(0, 10)
  return dates.filter(d => {
    const day = d.date.slice(0, 10)
    return day >= from && day <= to && (!d.jurisdiction || d.jurisdiction === "us" || d.jurisdiction === area)
  })
}

// The same event over several zones (e.g. a Rip Current Statement for three
// coasts) shows once, with its areas together.
export type AlertGroup = { key: string; event: string; severe: boolean; expires: string | null; areas: string[]; alerts: WeatherAlert[] }

export function groupAlerts(alerts: WeatherAlert[]): AlertGroup[] {
  const groups = new Map<string, AlertGroup>()
  for (const alert of alerts) {
    const key = `${alert.event}|${alert.expires ?? ""}`
    const group = groups.get(key) ?? { key, event: alert.event, severe: false, expires: alert.expires, areas: [], alerts: [] }
    group.alerts.push(alert)
    group.severe ||= alert.severity === "Extreme" || alert.severity === "Severe"
    for (const area of alert.areaDesc.split(/;\s*/)) if (area && !group.areas.includes(area)) group.areas.push(area)
    groups.set(key, group)
  }
  return [...groups.values()]
}

// Dismissed alerts stay in this browser only. An alert comes back if NWS changes its end time.
const DISMISSED_KEY = "citizai-dismissed-weather-alerts"
function readDismissed(): Record<string, string | null> {
  try { return JSON.parse(localStorage.getItem(DISMISSED_KEY) || "{}") } catch { return {} }
}
function writeDismissed(value: Record<string, string | null>) {
  // Forget dismissals for alerts that have ended.
  const now = Date.now()
  const kept = Object.fromEntries(Object.entries(value).filter(([, expires]) => !expires || new Date(expires).getTime() > now))
  try { localStorage.setItem(DISMISSED_KEY, JSON.stringify(kept)) } catch { /* storage unavailable */ }
  return kept
}

export default function WeatherAlerts({ location, language }: { location?: string | null; language?: string | null }) {
  const ui = useInterfaceCopy(language)
  const area = locationJurisdiction(location)
  const [open, setOpen] = useState(false)
  const [instructions, setInstructions] = useState<Record<string, boolean>>({})
  const [dismissed, setDismissed] = useState<Record<string, string | null>>({})
  useEffect(() => { setDismissed(readDismissed()) }, [])
  const { data } = useQuery<{ alerts: WeatherAlert[] }>({
    queryKey: [`/api/weather/alerts/${area}`],
    enabled: !!area,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  })
  const groups = groupAlerts(data?.alerts ?? []).filter(group => !(group.key in dismissed))
  const { data: civicDates = [] } = useQuery<CivicDate[]>({ queryKey: ["/api/civic-events"], enabled: open && groups.length > 0 })
  const [showMap, setShowMap] = useState(false)
  const { data: mapData } = useQuery<{ areas: AlertArea[] }>({ queryKey: [`/api/weather/alerts/${area}/map`], enabled: open && groups.length > 0, staleTime: 5 * 60 * 1000 })

  if (!area || groups.length === 0) return null

  const dismiss = (list: AlertGroup[]) => setDismissed(writeDismissed({ ...readDismissed(), ...Object.fromEntries(list.map(g => [g.key, g.expires])) }))
  const until = (iso: string | null) => iso
    ? new Date(iso).toLocaleString(language === "es" ? "es-PR" : "en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" })
    : null
  const officeUrl = NWS_OFFICE[area] ?? "https://www.weather.gov/alerts"
  const anySevere = groups.some(g => g.severe)
  const sender = groups[0].alerts[0].sender

  return (
    <section aria-labelledby="weather-alerts-title" className="mb-4 rounded-md border border-[#0A3161]/30 bg-[#0A3161]/5 text-sm dark:bg-[#0A3161]/20 [&_.text-muted-foreground]:text-[#4b5563] dark:[&_.text-muted-foreground]:text-[#c7cdd6]" data-testid="weather-alerts">
      <div className="flex items-center gap-1 pl-3 pr-1">
        <button
          type="button"
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
          aria-expanded={open}
          aria-controls="weather-alerts-list"
          onClick={() => setOpen(o => !o)}
          data-testid="weather-alerts-toggle"
        >
          <CloudLightning className={`h-4 w-4 shrink-0 ${anySevere ? "text-[#B31942] dark:text-red-300" : "text-[#0A3161] dark:text-blue-300"}`} aria-hidden="true" />
          <span id="weather-alerts-title" className="shrink-0 font-semibold">{ui("Weather alerts", "Alertas del tiempo")}</span>
          <span lang="en" className="truncate text-muted-foreground">
            {groups.map((g, i) => (
              <span key={g.key} className={g.severe ? "font-medium text-[#B31942] dark:text-red-300" : undefined}>{i > 0 && ", "}{g.event}</span>
            ))}
          </span>
          <ChevronDown className={`ml-auto h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden="true" />
          <span className="sr-only">{open ? ui("Hide details", "Ocultar detalles") : ui("Show details", "Ver detalles")}</span>
        </button>
        <button
          type="button"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-[#0A3161]/10 hover:text-foreground"
          aria-label={ui("Dismiss these weather alerts", "Descartar estas alertas del tiempo")}
          title={ui("Dismiss", "Descartar")}
          onClick={() => dismiss(groups)}
          data-testid="weather-alerts-dismiss"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div id="weather-alerts-list" className="border-t border-[#0A3161]/20 px-3 pb-3 pt-2">
          <ul className="divide-y divide-[#0A3161]/15">
            {groups.map(group => {
              const first = group.alerts[0]
              const during = civicDatesDuring(first, civicDates.filter(d => !d.fromReader), area)
              const showing = instructions[group.key]
              return (
                <li key={group.key} className="space-y-1 py-2" data-testid="weather-alert">
                  <div className="flex items-start gap-2">
                    <p className="min-w-0 flex-1">
                      <strong lang="en" className={group.severe ? "text-[#B31942] dark:text-red-300" : undefined}>{group.event}</strong>
                      {until(group.expires) && <span className="text-muted-foreground"> · {ui("until", "hasta")} {until(group.expires)}</span>}
                    </p>
                    <button
                      type="button"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-[#0A3161]/10 hover:text-foreground"
                      aria-label={ui(`Dismiss ${group.event}`, `Descartar ${group.event}`)}
                      title={ui("Dismiss", "Descartar")}
                      onClick={() => dismiss([group])}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p lang="en" className="text-xs text-muted-foreground">{group.areas.join("; ")}</p>
                  {first.instruction && (
                    <>
                      <button type="button" className="text-xs underline underline-offset-4" aria-expanded={!!showing}
                        onClick={() => setInstructions(s => ({ ...s, [group.key]: !showing }))}>
                        {showing ? ui("Hide what to do", "Ocultar qué hacer") : ui("What to do", "Qué hacer")}
                      </button>
                      {showing && <p lang="en" className="text-sm">{first.instruction}</p>}
                    </>
                  )}
                  {during.length > 0 && (
                    <p className="flex items-start gap-1.5 text-xs">
                      <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A3161] dark:text-blue-300" aria-hidden="true" />
                      <span>
                        {ui("Civic dates during this alert: ", "Fechas cívicas durante esta alerta: ")}
                        {during.map(d => d.title).join(", ")}.{" "}
                        {ui("Check with the organizer for changes.", "Verifica con quien organiza si hay cambios.")}
                      </span>
                    </p>
                  )}
                  {STORM.test(group.event) && (
                    <p className="flex flex-wrap gap-x-4">
                      {TERRITORIES.has(area) && (
                        <Link href="/resources?tab=community&tool=PowerOutageGuide" className="inline-flex min-h-9 items-center gap-1.5 text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
                          <Zap className="h-4 w-4" aria-hidden="true" />{ui("If the power goes out", "Si se va la luz")}
                        </Link>
                      )}
                      <Link href="/resources?tab=help&tool=GovernmentHelplines" className="inline-flex min-h-9 items-center gap-1.5 text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
                        <Phone className="h-4 w-4" aria-hidden="true" />{ui("Helplines, including FEMA", "Líneas de ayuda, incluida FEMA")}
                      </Link>
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
          {(() => {
            // Only areas for alerts still shown (not dismissed).
            const shownIds = new Set(groups.flatMap(g => g.alerts.map(a => a.id)))
            const areas = (mapData?.areas ?? []).filter(a => shownIds.has(a.id))
            if (areas.length === 0) return null
            return (
              <div className="mt-2 space-y-2">
                <button type="button" aria-expanded={showMap} onClick={() => setShowMap(v => !v)}
                  className="inline-flex min-h-9 items-center gap-1.5 text-xs text-[#0A3161] underline underline-offset-4 dark:text-blue-300" data-testid="weather-alerts-map-toggle">
                  <MapIcon className="h-4 w-4" aria-hidden="true" />
                  {showMap ? ui("Hide the map", "Ocultar el mapa") : ui("Show warning areas on a map", "Ver las zonas de aviso en un mapa")}
                </button>
                {showMap && (
                  <Suspense fallback={<div className="h-64 w-full rounded-md bg-muted sm:h-80" />}>
                    <AlertsMap areas={areas} label={ui("Map of the areas these warnings cover", "Mapa de las zonas que cubren estos avisos")} />
                    <p className="text-xs text-muted-foreground">
                      {ui("Shaded: areas the National Weather Service mapped for these warnings (red for severe or extreme). Some warnings cover whole zones and aren't shaded; the list above names every area.",
                          "Sombreado: zonas que el Servicio Nacional de Meteorología trazó para estos avisos (rojo si son graves o extremos). Algunos avisos cubren zonas enteras y no aparecen sombreados; la lista de arriba nombra todas las zonas.")}
                    </p>
                  </Suspense>
                )}
              </div>
            )
          })()}
          <p className="mt-1 text-xs text-muted-foreground">
            {ui("From the National Weather Service", "Del Servicio Nacional de Meteorología")} (
            <a href={officeUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
              {sender}<ExternalLink className="ml-0.5 inline h-3 w-3" aria-label={ui("opens in a new tab", "se abre en una pestaña nueva")} />
            </a>).
          </p>
        </div>
      )}
    </section>
  )
}
