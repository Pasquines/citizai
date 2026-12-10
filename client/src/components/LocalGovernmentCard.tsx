import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { CalendarDays, ExternalLink, Mail, MapPin, Phone } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"

// Local government for Puerto Rico, Guam and USVI readers (via /api/local-government/mine).
// Everything shown comes from the source each section links to.

type LocalPerson = { name: string; role: string; email: string | null; phone: string | null; url: string | null }
type LocalMeeting = { title: string; date: string; time: string | null; where: string | null; url: string | null }
type LocalSource = { label: string; url: string }
type LocalSection = { id: string; heading: string; people: LocalPerson[]; note: string | null; source: LocalSource; unavailable: boolean }
type LocalMeetings = { id: string; heading: string; items: LocalMeeting[] | null; source: LocalSource }
export type LocalGovernmentResponse =
  | { status: "not-territory" }
  | { status: "needs-place"; territory: "pr" | "gu" | "vi" }
  | { status: "found"; territory: "pr" | "gu" | "vi"; place: string; basis: "town" | "zip"; sections: LocalSection[]; meetings: LocalMeetings[] }

const link = "text-[#0A3161] underline underline-offset-4 dark:text-blue-300"
const tapLink = `${link} inline-flex min-h-8 items-center gap-1.5`

/** "2026-12-14" → "Mon, Dec 14" (the date as the source gives it, in its own time zone). */
export function meetingDay(date: string) {
  const day = new Date(`${date}T12:00:00Z`)
  return Number.isNaN(day.getTime()) ? date : day.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" })
}

function Out({ href, children, className = link }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${className} inline-flex items-center gap-1`}>
      {children}
      <ExternalLink className="h-3 w-3" aria-label="opens in a new tab" />
    </a>
  )
}

const PLACE_WORD = { pr: "municipality", gu: "village", vi: "island" } as const

export default function LocalGovernmentCard({ enabled, placeKey = "", onAddLocation }: { enabled: boolean; placeKey?: string; onAddLocation?: () => void }) {
  const { data, isLoading, isError } = useQuery<LocalGovernmentResponse>({
    queryKey: ["/api/local-government/mine", placeKey],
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
          Your local government{data?.status === "found" && data.place ? <span className="font-normal text-muted-foreground"> · {data.place}</span> : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 text-sm">
        {isLoading && <Skeleton className="h-32 w-full rounded-md" />}
        {isError && <p className="text-muted-foreground">Local government sources are unavailable right now. Please try again later.</p>}

        {data?.status === "needs-place" && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p>Add your town to see your local officials and upcoming meetings.</p>
            {onAddLocation && (
              <Button variant="outline" size="sm" onClick={onAddLocation} data-testid="button-local-add-town">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Add your town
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
                      <li key={person.name + person.role} className="rounded-md bg-muted/30 p-3">
                        <p className="font-medium">{person.name}</p>
                        <p className="text-muted-foreground">{person.role}</p>
                        {(person.email || person.phone || person.url) && (
                          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                            {person.email && (
                              <a href={`mailto:${person.email}`} className={tapLink}>
                                <Mail className="h-3.5 w-3.5" aria-hidden="true" />{person.email}
                              </a>
                            )}
                            {person.phone && (
                              <a href={`tel:${person.phone.split("/")[0].replace(/[^\d+]/g, "")}`} className={tapLink}>
                                <Phone className="h-3.5 w-3.5" aria-hidden="true" />{person.phone}
                              </a>
                            )}
                            {person.url && <Out href={person.url} className={`${tapLink}`}>Profile</Out>}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {section.unavailable && section.people.length === 0 && (
                  <p className="text-muted-foreground">Couldn't load this right now.</p>
                )}
                {section.note && <p className="text-xs text-muted-foreground">{section.note}</p>}
                {section.people.length === 0 && !section.unavailable ? (
                  <p><Out href={section.source.url} className={tapLink}>{section.source.label}</Out></p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Source: <Out href={section.source.url}>{section.source.label}</Out>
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
                          {meetingDay(item.date)}{item.time ? `, ${item.time}` : ""}{item.where ? ` · ${item.where}` : ""}
                        </span>
                        {item.url ? <Out href={item.url}>{item.title}</Out> : <span>{item.title}</span>}
                      </li>
                    ))}
                  </ul>
                )}
                {group.items && group.items.length === 0 && <p className="text-muted-foreground">None listed right now.</p>}
                {group.items === null && <p className="text-muted-foreground">Couldn't load this calendar right now.</p>}
                <p className="text-xs text-muted-foreground">
                  Source: <Out href={group.source.url}>{group.source.label}</Out>
                </p>
              </section>
            ))}

            <p className="text-xs text-muted-foreground" data-testid="text-local-basis">
              Your {PLACE_WORD[data.territory]}{data.territory === "pr" ? " and districts come" : " comes"} from the center of your{" "}
              {data.basis === "zip" ? "ZIP code" : "town"}, using US Census Bureau maps.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
