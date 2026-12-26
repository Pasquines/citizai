import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { CalendarDays, ExternalLink, MapPin } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import OfficialPerson, { type Party } from "@/components/OfficialPerson"
import { useInterfaceCopy, useInterfaceLanguage } from "@/lib/interface-language"

// Local government for territory readers (via /api/local-government/mine).
// Everything shown comes from the source each section links to.

type LocalPerson = { name: string; role: string; email: string | null; phone: string | null; url: string | null; party?: Party | null }
type LocalMeeting = { title: string; date: string; time: string | null; where: string | null; url: string | null }
type LocalSource = { label: string; url: string }
type LocalSection = { id: string; heading: string; people: LocalPerson[]; note: string | null; source: LocalSource; also?: LocalSource | null; unavailable: boolean }
type LocalMeetings = { id: string; heading: string; items: LocalMeeting[] | null; source: LocalSource }
type Territory = "pr" | "gu" | "vi" | "mp" | "as"
export type LocalGovernmentResponse =
  | { status: "not-territory" }
  | { status: "needs-place"; territory: Territory }
  | { status: "found"; territory: Territory; place: string; basis: "town" | "zip"; sections: LocalSection[]; meetings: LocalMeetings[] }

const link = "text-[#0A3161] underline underline-offset-4 dark:text-blue-300"
const tapLink = `${link} inline-flex min-h-8 items-center gap-1.5`

/** "2026-12-14" → "Mon, Dec 14" (or "lun, 14 dic"): the date as the source gives it, in its own time zone. */
export function meetingDay(date: string, language: "en" | "es" = "en") {
  const day = new Date(`${date}T12:00:00Z`)
  return Number.isNaN(day.getTime()) ? date : day.toLocaleDateString(language === "es" ? "es-PR" : "en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" })
}

function Out({ href, children, className = link }: { href: string; children: React.ReactNode; className?: string }) {
  const ui = useInterfaceCopy()
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${className} inline-flex items-center gap-1`}>
      {children}
      <ExternalLink className="h-3 w-3" aria-label={ui("opens in a new tab", "se abre en una pestaña nueva")} />
    </a>
  )
}

const PLACE_WORD = { pr: "municipality", gu: "village", vi: "island", mp: "village", as: "village" } as const
const PLACE_WORD_ES = { pr: "municipio", gu: "aldea", vi: "isla", mp: "aldea", as: "aldea" } as const
const WITH_DISTRICTS: Territory[] = ["pr", "mp", "as"]

export default function LocalGovernmentCard({ enabled, placeKey = "", onAddLocation }: { enabled: boolean; placeKey?: string; onAddLocation?: () => void }) {
  const ui = useInterfaceCopy()
  const language = useInterfaceLanguage()
  const { data, isLoading, isError } = useQuery<LocalGovernmentResponse>({
    // Language is in the key: the sections' headings and notes come from the server in the reader's language.
    queryKey: ["/api/local-government/mine", placeKey, language],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/local-government/mine")
      if (!res.ok) throw new Error(`Local government lookup failed: ${res.status}`)
      return res.json()
    },
    enabled,
    staleTime: 60 * 60 * 1000,
    retry: 1,
  })

  if (!enabled || data?.status === "not-territory") return null

  return (
    <Card data-testid="card-local-government">
      <CardHeader>
        <CardTitle className="text-lg">
          {ui("Your local government", "Tu gobierno local")}{data?.status === "found" && data.place ? <span className="font-normal text-muted-foreground"> · {data.place}</span> : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 text-sm">
        {isLoading && <Skeleton className="h-32 w-full rounded-md" />}
        {isError && <p className="text-muted-foreground">{ui("Local government sources are unavailable right now. Please try again later.", "Las fuentes del gobierno local no están disponibles ahora. Inténtalo más tarde.")}</p>}

        {data?.status === "needs-place" && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p>{ui("Add your town to see your local officials and upcoming meetings.", "Añade tu pueblo para ver a tus funcionarios locales y las próximas reuniones.")}</p>
            {onAddLocation && (
              <Button variant="outline" size="sm" onClick={onAddLocation} data-testid="button-local-add-town">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {ui("Add your town", "Añadir tu pueblo")}
              </Button>
            )}
          </div>
        )}

        {data?.status === "found" && (
          <>
            {data.sections.map(section => (
              <section key={section.id} className="space-y-2" data-testid={`local-section-${section.id}`}>
                <h3 className="font-medium">{section.heading}</h3>
                {section.people.length > 0 && (
                  <ul className="space-y-2">
                    {section.people.map(person => (
                      <li key={person.name + person.role}>
                        <OfficialPerson {...person} />
                      </li>
                    ))}
                  </ul>
                )}
                {section.unavailable && section.people.length === 0 && (
                  <p className="text-muted-foreground">{ui("Couldn't load this right now.", "No se pudo cargar ahora.")}</p>
                )}
                {section.note && <p className="text-xs text-muted-foreground">{section.note}</p>}
                {section.people.length === 0 && !section.unavailable ? (
                  <p><Out href={section.source.url} className={tapLink}>{section.source.label}</Out></p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {ui("Source", "Fuente")}: <Out href={section.source.url}>{section.source.label}</Out>
                    {section.also && <>{" "}{ui("and", "y")} <Out href={section.also.url}>{section.also.label}</Out></>}
                  </p>
                )}
              </section>
            ))}

            {data.meetings.map(group => (
              <section key={group.id} className="space-y-2" data-testid={`local-meetings-${group.id}`}>
                <h3 className="flex items-center gap-2 font-medium">
                  <CalendarDays className="h-4 w-4 text-[#0A3161] dark:text-blue-300" aria-hidden="true" />
                  {group.heading}
                </h3>
                {group.items && group.items.length > 0 && (
                  <ul className="space-y-2">
                    {group.items.map(item => (
                      <li key={item.title + item.date + (item.time ?? "")}>
                        <span className="block text-muted-foreground">
                          {meetingDay(item.date, language)}{item.time ? `, ${item.time}` : ""}{item.where ? ` · ${item.where}` : ""}
                        </span>
                        {item.url ? <Out href={item.url}>{item.title}</Out> : <span>{item.title}</span>}
                      </li>
                    ))}
                  </ul>
                )}
                {group.items && group.items.length === 0 && <p className="text-muted-foreground">{ui("None listed right now.", "No hay ninguna en la lista ahora.")}</p>}
                {group.items === null && <p className="text-muted-foreground">{ui("Couldn't load this calendar right now.", "No se pudo cargar este calendario ahora.")}</p>}
                <p className="text-xs text-muted-foreground">
                  {ui("Source", "Fuente")}: <Out href={group.source.url}>{group.source.label}</Out>
                </p>
              </section>
            ))}

            <p className="text-xs text-muted-foreground" data-testid="text-local-basis">
              {ui(
                `Your ${PLACE_WORD[data.territory]}${WITH_DISTRICTS.includes(data.territory) ? " and districts come" : " comes"} from the center of your ${data.basis === "zip" ? "ZIP code" : "town"}, using US Census Bureau maps.`,
                `Tu ${PLACE_WORD_ES[data.territory]}${WITH_DISTRICTS.includes(data.territory) ? " y tus distritos salen" : " sale"} del centro de tu ${data.basis === "zip" ? "código postal" : "pueblo"}, según los mapas de la Oficina del Censo de EE. UU.`,
              )}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
