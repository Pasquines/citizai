import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { MapPin, ExternalLink, RefreshCw, Info } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { districtInfoResponseSchema } from "@shared/nonCivicAiSchemas"

interface DistrictInfo {
  congressionalDistrict: string
  stateLegislativeDistrict: string
  stateSenatorialDistrict: string
  countyOrBorough: string
  municipality: string
  voterRegistrationUrl: string
  pollingLocatorUrl: string
  notes: string
}

interface DistrictInfoWidgetProps {
  location: string
}

export default function DistrictInfoWidget({ location }: DistrictInfoWidgetProps) {
  const [info, setInfo] = useState<DistrictInfo | null>(null)
  const [loaded, setLoaded] = useState(false)

  const loadMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/district-info", { location })
      const data = await res.json()
      const parsed = districtInfoResponseSchema.safeParse(data)
      if (!parsed.success) throw new Error("The district information was incomplete. Please try again.")
      return parsed.data
    },
    onSuccess: (data) => {
      setInfo(data)
      setLoaded(true)
    },
    onMutate: () => {
      setInfo(null)
      setLoaded(false)
    },
  })

  if (!loaded) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-foreground" />
              My district info
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadMutation.mutate()}
              disabled={loadMutation.isPending}
              className="gap-2"
            >
              <MapPin className="h-4 w-4" />
              {loadMutation.isPending ? "Looking up…" : "Look up my districts"}
            </Button>
          </CardTitle>
        </CardHeader>
        {loadMutation.isPending && (
          <CardContent className="space-y-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        )}
        {loadMutation.isError && (
          <CardContent className="space-y-2">
            <p className="text-sm text-destructive" role="alert">
              Couldn't generate a reliable answer. Please try again.
            </p>
            <Button size="sm" variant="outline" onClick={() => loadMutation.mutate()}>
              Try again
            </Button>
          </CardContent>
        )}
      </Card>
    )
  }

  if (!info) return null

  const rows = [
    { label: "Congressional district", value: info.congressionalDistrict },
    { label: "State house district", value: info.stateLegislativeDistrict },
    { label: "State senate district", value: info.stateSenatorialDistrict },
    { label: "County / borough", value: info.countyOrBorough },
    { label: "Municipality", value: info.municipality },
  ].filter(r => r.value && r.value !== "N/A" && r.value !== "Unknown")

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-foreground" />
            My district info
            <Badge variant="outline" className="text-xs">{location.split(",")[0]}</Badge>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => loadMutation.mutate()}
            disabled={loadMutation.isPending}
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loadMutation.isPending ? "animate-spin" : ""}`} />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {rows.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {rows.map(({ label, value }) => (
              <div key={label} className="p-3 rounded-md bg-muted/40">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-0.5">{label}</p>
                <p className="text-sm font-semibold">{value}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">District information not available for this location.</p>
        )}
        {info.notes && (
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <p>{info.notes}</p>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {info.voterRegistrationUrl && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => window.open(info.voterRegistrationUrl, "_blank")}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Register to vote
            </Button>
          )}
          {info.pollingLocatorUrl && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => window.open(info.pollingLocatorUrl, "_blank")}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Find polling place
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
