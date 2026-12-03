import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "wouter"
import { CloudLightning, ExternalLink, CalendarClock, Zap, Phone } from "lucide-react"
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

export default function WeatherAlerts({ location, language }: { location?: string | null; language?: string | null }) {
  const ui = useInterfaceCopy(language)
  const area = locationJurisdiction(location)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const { data } = useQuery<{ alerts: WeatherAlert[] }>({
    queryKey: [`/api/weather/alerts/${area}`],
    enabled: !!area,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  })
  const { data: civicDates = [] } = useQuery<CivicDate[]>({ queryKey: ["/api/civic-events"], enabled: !!data?.alerts?.length })

  const alerts = data?.alerts ?? []
  if (!area || alerts.length === 0) return null

  const until = (iso: string | null) => iso
    ? new Date(iso).toLocaleString(language === "es" ? "es-PR" : "en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" })
    : null
  const officeUrl = NWS_OFFICE[area] ?? "https://www.weather.gov/alerts"

  return (
    <section aria-labelledby="weather-alerts-title" className="mb-4 rounded-md border border-[#0A3161]/30 bg-[#0A3161]/5 p-3 dark:bg-[#0A3161]/20" data-testid="weather-alerts">
      <h2 id="weather-alerts-title" className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <CloudLightning className="h-4 w-4 text-[#0A3161] dark:text-blue-300" aria-hidden="true" />
        {ui("Weather alerts for your area", "Alertas del tiempo para tu área")}
      </h2>
      <ul className="space-y-3">
        {alerts.slice(0, 3).map(alert => {
          const during = civicDatesDuring(alert, civicDates.filter(d => !d.fromReader), area)
          const open = expanded[alert.id]
          const severe = alert.severity === "Extreme" || alert.severity === "Severe"
          return (
            <li key={alert.id} className="space-y-1.5 text-sm" data-testid="weather-alert">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <strong lang="en" className={severe ? "text-[#B31942] dark:text-red-300" : undefined}>{alert.event}</strong>
                {until(alert.expires) && <span className="text-muted-foreground">{ui("until", "hasta")} {until(alert.expires)}</span>}
              </p>
              <p lang="en" className="text-xs text-muted-foreground">{alert.areaDesc}</p>
              {alert.instruction && (
                <p lang="en" className={open ? undefined : "line-clamp-2"}>
                  {alert.instruction}
                </p>
              )}
              {alert.instruction && alert.instruction.length > 140 && (
                <button type="button" className="text-xs underline underline-offset-4" aria-expanded={!!open}
                  onClick={() => setExpanded(e => ({ ...e, [alert.id]: !open }))}>
                  {open ? ui("Show less", "Ver menos") : ui("Read the full instructions", "Lee las instrucciones completas")}
                </button>
              )}
              {during.length > 0 && (
                <p className="flex items-start gap-1.5">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#0A3161] dark:text-blue-300" aria-hidden="true" />
                  <span>
                    {ui("Civic dates during this alert: ", "Fechas cívicas durante esta alerta: ")}
                    {during.map(d => d.title).join(", ")}.{" "}
                    {ui("Check with the organizer for changes.", "Verifica con quien organiza si hay cambios.")}
                  </span>
                </p>
              )}
              {STORM.test(alert.event) && (
                <p className="flex flex-wrap gap-x-4 gap-y-1">
                  {TERRITORIES.has(area) && (
                    <Link href="/resources?tab=community&tool=PowerOutageGuide" className="inline-flex min-h-11 items-center gap-1.5 text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
                      <Zap className="h-4 w-4" aria-hidden="true" />{ui("If the power goes out", "Si se va la luz")}
                    </Link>
                  )}
                  <Link href="/resources?tab=help&tool=GovernmentHelplines" className="inline-flex min-h-11 items-center gap-1.5 text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
                    <Phone className="h-4 w-4" aria-hidden="true" />{ui("Helplines, including FEMA", "Líneas de ayuda, incluida FEMA")}
                  </Link>
                </p>
              )}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        {alerts.length > 3 && <>{ui(`${alerts.length - 3} more alerts. `, `${alerts.length - 3} alertas más. `)}</>}
        {ui("From the National Weather Service", "Del Servicio Nacional de Meteorología")} (
        <a href={officeUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          {alerts[0].sender}<ExternalLink className="ml-0.5 inline h-3 w-3" aria-label={ui("opens in a new tab", "se abre en una pestaña nueva")} />
        </a>).
      </p>
    </section>
  )
}
