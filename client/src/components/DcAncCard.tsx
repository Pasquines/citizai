import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { CalendarDays, ExternalLink, MapPin } from "lucide-react"
import OfficialPerson from "@/components/OfficialPerson"
import { apiRequest } from "@/lib/queryClient"

// A DC reader's ANC, single-member district, commissioner and next ANC meetings.
// Sources: DC's address database and GIS (via /api/anc/mine) and the Office of ANCs' calendar.

type AncMeeting = { title: string; start: string; url: string }
export type AncResponse =
  | { status: "not-dc" }
  | { status: "needs-address" | "not-found" | "ambiguous"; locatorUrl: string }
  | {
      status: "found"
      smd: string
      anc: string
      commissioner: string | null
      vacant: boolean
      email: string | null
      website: string | null
      updated: string | null
      matchedAddress: string
      meetings: AncMeeting[] | null
      calendarUrl: string
      locatorUrl: string
    }

const LOCATOR = "https://dcgis.maps.arcgis.com/apps/instant/lookup/index.html?appid=12bb36e8b77a4a8780125e77e990b146"
const link = "inline-flex min-h-8 items-center gap-1.5 text-[#0A3161] underline underline-offset-4 dark:text-blue-300"

/** OANC lists start times in DC local time with no offset; show them as written. */
export function meetingTime(start: string) {
  const date = new Date(`${start}Z`)
  if (Number.isNaN(date.getTime())) return start
  return date.toLocaleString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
}

const updatedOn = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric" })

const inlineLink = "text-[#0A3161] underline underline-offset-4 dark:text-blue-300"

/** In a sentence by default; `block` gives it a full-size tap target on its own line. */
function Locator({ url = LOCATOR, children = "DC's ANC Locator Tool", block = false }: { url?: string; children?: string; block?: boolean }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={block ? link : `${inlineLink} inline-flex items-center gap-1`}>
      {children}
      <ExternalLink className="h-3 w-3" aria-label="opens in a new tab" />
    </a>
  )
}

export default function DcAncCard({ enabled, addressKey = "", onEditAddress }: { enabled: boolean; addressKey?: string; onEditAddress?: () => void }) {
  const { data, isLoading, isError } = useQuery<AncResponse>({
    queryKey: ["/api/anc/mine", addressKey],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/anc/mine")
      if (!res.ok) throw new Error(`ANC lookup failed: ${res.status}`)
      return res.json()
    },
    enabled,
    staleTime: 60 * 60 * 1000,
    retry: 1,
  })

  if (!enabled || data?.status === "not-dc") return null

  const editButton = (label: string) => onEditAddress && (
    <Button variant="outline" size="sm" onClick={onEditAddress} data-testid="button-anc-edit-address">
      <MapPin className="h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  )

  return (
    <Card data-testid="card-dc-anc">
      <CardHeader>
        <CardTitle className="text-lg">Your Advisory Neighborhood Commission</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {isLoading && <Skeleton className="h-24 w-full rounded-md" />}

        {isError && (
          <p className="text-muted-foreground">
            DC's ANC data is unavailable right now. Find your ANC with <Locator />.
          </p>
        )}

        {data?.status === "needs-address" && (
          <>
            <p>Add your street address to see your ANC, your commissioner and upcoming ANC meetings.</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {editButton("Add street address")}
              <span className="text-muted-foreground">Or use <Locator url={data.locatorUrl} />.</span>
            </div>
          </>
        )}

        {data?.status === "ambiguous" && (
          <>
            <p>Your street address matches more than one DC address. Add the quadrant (NW, NE, SE or SW).</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {editButton("Edit street address")}
              <span className="text-muted-foreground">Or use <Locator url={data.locatorUrl} />.</span>
            </div>
          </>
        )}

        {data?.status === "not-found" && (
          <>
            <p>We couldn't find your street address in DC's address database.</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {editButton("Edit street address")}
              <span className="text-muted-foreground">Or use <Locator url={data.locatorUrl} />.</span>
            </div>
          </>
        )}

        {data?.status === "found" && (
          <>
            <div className="space-y-2">
              <h3 className="font-medium" data-testid="text-anc">ANC {data.anc} · Single Member District {data.smd}</h3>
              <div data-testid="text-anc-commissioner">
                <OfficialPerson
                  name={data.vacant ? "Vacant" : data.commissioner ?? ""}
                  avatarText={data.vacant ? "–" : undefined}
                  role={data.vacant ? "This seat is vacant." : "Commissioner"}
                  email={data.email}
                  website={data.website ? { href: data.website, label: `ANC ${data.anc} website` } : null}
                />
              </div>
            </div>

            <div>
              <h4 className="flex items-center gap-2 font-medium">
                <CalendarDays className="h-4 w-4 text-[#0A3161] dark:text-blue-300" aria-hidden="true" />
                Upcoming ANC {data.anc} meetings
              </h4>
              {data.meetings && data.meetings.length > 0 && (
                <ul className="mt-2 space-y-2" data-testid="list-anc-meetings">
                  {data.meetings.map(meeting => (
                    <li key={meeting.url + meeting.start}>
                      <span className="block text-muted-foreground">{meetingTime(meeting.start)}</span>
                      <a href={meeting.url} target="_blank" rel="noopener noreferrer" className={link}>
                        {meeting.title}
                        <ExternalLink className="h-3 w-3" aria-label="opens in a new tab" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {data.meetings && data.meetings.length === 0 && (
                <p className="mt-1 text-muted-foreground">The Office of ANCs' calendar lists no upcoming meetings for ANC {data.anc}.</p>
              )}
              <p className="mt-2">
                <Locator url={data.calendarUrl} block>{`ANC ${data.anc} meeting calendar (Office of ANCs)`}</Locator>
              </p>
            </div>

            <p className="text-xs text-muted-foreground" data-testid="text-anc-sources">
              From your street address, matched in DC's address database as {data.matchedAddress}. ANC and commissioner: DC GIS
              {data.updated ? `, record updated ${updatedOn(data.updated)}` : ""}. Meetings: the Office of ANCs (OANC). Check with{" "}
              <Locator url={data.locatorUrl} />.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
