import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ExternalLink } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import OfficialPerson from "@/components/OfficialPerson"

// Tribal nations for DC, Maryland and Virginia readers (via /api/tribal-nations/mine).
// Areas come from US Census Bureau maps, tribal governments from the BIA Tribal Leaders Directory,
// and state-recognized tribes from each state's own list. Nothing is asked about the reader's membership.

type DirectoryTribe = {
  name: string; shortName: string | null; state: string | null
  leader: string | null; title: string | null
  email: string | null; phone: string | null; website: string | null
}
type TribalArea = { name: string; kind: string; tribe: string | null }
export type TribalNationsResponse =
  | { status: "not-covered" }
  | {
    status: "found"; place: "dc" | "md" | "va"; state: string
    located: boolean; basis: "town" | "zip" | null; areas: TribalArea[]
    tribes: DirectoryTribe[] | null
    stateOnly: { names: string[]; source: { label: string; url: string } } | null
  }

const BIA_DIRECTORY = "https://www.bia.gov/service/tribal-leaders-directory"
const FEDERAL_LIST = "https://www.govinfo.gov/content/pkg/FR-2026-01-30/html/2026-01899.htm"
const link = "text-[#0A3161] underline underline-offset-4 dark:text-blue-300"

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex items-center gap-1`}>
      {children}
      <ExternalLink className="h-3 w-3" aria-label="opens in a new tab" />
    </a>
  )
}

const where = (state: string) => (state === "District of Columbia" ? "in DC" : `in ${state}`)

export function TribalNationsView({ data }: { data: Extract<TribalNationsResponse, { status: "found" }> }) {
  return (
    <>
      {data.located && (
        <section className="space-y-2" data-testid="tribal-areas">
          <h3 className="font-medium">Tribal areas where you are</h3>
          {data.areas.length > 0 ? (
            <ul className="space-y-1">
              {data.areas.map(area => (
                <li key={area.name}>
                  <span className="font-medium">{area.name}</span>
                  <span className="text-muted-foreground"> · {area.kind}{area.tribe ? ` · ${area.tribe}` : ""}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">The center of your {data.basis === "zip" ? "ZIP code" : "town"} isn't in a tribal area on US Census Bureau maps.</p>
          )}
          <p className="text-xs text-muted-foreground">
            From US Census Bureau maps, at the center of your {data.basis === "zip" ? "ZIP code" : "town"}.
          </p>
        </section>
      )}

      <section className="space-y-2" data-testid="tribal-governments">
        <h3 className="font-medium">Tribal governments with offices {where(data.state)}</h3>
        {data.tribes === null && <p className="text-muted-foreground">Couldn't load the BIA directory right now.</p>}
        {data.tribes?.length === 0 && <p className="text-muted-foreground">No tribe in the BIA directory lists an office {where(data.state)}.</p>}
        {data.tribes && data.tribes.length > 0 && (
          <ul className="space-y-2">
            {data.tribes.map(tribe => (
              <li key={tribe.name}>
                <OfficialPerson
                  name={tribe.name}
                  role={[tribe.title, tribe.leader].filter(Boolean).join(" ") || "Tribal government"}
                  email={tribe.email}
                  phone={tribe.phone}
                  website={tribe.website ? { href: tribe.website, label: `${tribe.name} website` } : null}
                />
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">
          Source: <Out href={BIA_DIRECTORY}>BIA Tribal Leaders Directory</Out>. BIA updates it weekly and says it can't track
          leadership changes in real time; check each tribe's own site. The official list of federally recognized tribes is
          the <Out href={FEDERAL_LIST}>Federal Register notice</Out>.
        </p>
      </section>

      {data.stateOnly && (
        <section className="space-y-2" data-testid="tribal-state-only">
          <h3 className="font-medium">Recognized by {data.state} only</h3>
          <ul className="list-disc space-y-1 pl-5">
            {data.stateOnly.names.map(name => <li key={name}>{name}</li>)}
          </ul>
          <p className="text-xs text-muted-foreground">
            Source: <Out href={data.stateOnly.source.url}>{data.stateOnly.source.label}</Out>
          </p>
        </section>
      )}
    </>
  )
}

export default function TribalNationsCard({ enabled, placeKey = "" }: { enabled: boolean; placeKey?: string }) {
  const { data, isLoading, isError } = useQuery<TribalNationsResponse>({
    queryKey: ["/api/tribal-nations/mine", placeKey],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/tribal-nations/mine")
      if (!res.ok) throw new Error(`Tribal nations lookup failed: ${res.status}`)
      return res.json()
    },
    enabled,
    staleTime: 60 * 60 * 1000,
    retry: 1,
  })

  if (!enabled || data?.status === "not-covered") return null

  return (
    <Card data-testid="card-tribal-nations">
      <CardHeader>
        <CardTitle className="text-lg">Tribal nations</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 text-sm">
        {isLoading && <Skeleton className="h-24 w-full rounded-md" />}
        {isError && <p className="text-muted-foreground">Tribal nations sources are unavailable right now. Please try again later.</p>}
        {data?.status === "found" && <TribalNationsView data={data} />}
      </CardContent>
    </Card>
  )
}
