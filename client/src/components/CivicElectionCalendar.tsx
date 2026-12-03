import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { apiRequest } from "@/lib/queryClient"
import { CalendarDays, MapPin, ExternalLink } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"

interface ElectionEvent {
  name: string
  type: "primary" | "general" | "special" | "runoff" | "local"
  date: string
  location: string
  infoUrl?: string
}

interface CivicElectionCalendarProps {
  location: string
  language?: string
}

// Dates come from Citizai's sourced civic calendar (server/civic-dates.ts), never AI,
// so they load on their own; each one links to its official source.
export default function CivicElectionCalendar({ location, language = "en" }: CivicElectionCalendarProps) {
  const ui = useInterfaceCopy(language)
  const { data, isLoading, isError } = useQuery<{ elections: ElectionEvent[] }>({
    queryKey: ["/api/civic/elections", location, language],
    queryFn: async () => (await apiRequest("POST", "/api/civic/elections", { location, language })).json(),
    staleTime: 60 * 60 * 1000,
  })
  const events = data?.elections ?? []

  return (
    <Card data-testid="election-calendar">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-[#B31942]" aria-hidden="true" />
          {ui("Upcoming elections", "Próximas elecciones")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground" role="status">{ui("Loading dates…", "Cargando fechas…")}</p>
        ) : isError ? (
          <p className="text-sm text-muted-foreground">{ui("Dates couldn't load. Try again later.", "No se pudieron cargar las fechas. Intenta más tarde.")}</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {ui("No upcoming elections in Citizai's calendar for your area yet. Check ", "Aún no hay próximas elecciones en el calendario de Citizai para tu área. Consulta ")}
            <a href="https://vote.gov" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">vote.gov</a>.
          </p>
        ) : (
          <ul className="space-y-3">
            {events.map((e, i) => (
              <li key={`${e.name}-${e.date}`} className={i < events.length - 1 ? "space-y-1 border-b pb-3" : "space-y-1"}>
                <p className="text-sm font-medium">{e.name}</p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" aria-hidden="true" /><span className="font-medium text-foreground">{e.date}</span></span>
                  {e.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" aria-hidden="true" />{e.location}</span>}
                </p>
                {e.infoUrl && (
                  <a href={e.infoUrl} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
                    {ui("Official source", "Fuente oficial")}
                    <ExternalLink className="h-3 w-3" aria-label={ui("opens in a new tab", "se abre en una pestaña nueva")} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
