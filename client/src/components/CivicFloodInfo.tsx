import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Waves, Sparkles, ExternalLink, PhoneCall, AlertTriangle, CheckCircle2, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface FloodZone {
  zone: string
  riskLevel: "minimal" | "moderate" | "high" | "very-high"
  description: string
  insuranceRequired: boolean
  avgInsuranceCost?: string
  nfipUrl?: string
}

interface FloodResource {
  name: string
  type: "alert-system" | "flood-map" | "insurance" | "drainage-complaint" | "evacuation-route" | "assistance-program" | "sandbag"
  description: string
  phone?: string
  url?: string
}

interface CivicFloodInfoProps {
  location: string
  language?: string
}

const RISK_COLORS: Record<string, string> = {
  minimal: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  moderate: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  high: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "very-high": "border-[#B31942] text-[#B31942]",
}

const TYPE_COLORS: Record<string, string> = {
  "alert-system": "border-[#B31942] text-[#B31942]",
  "flood-map": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  insurance: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "drainage-complaint": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "evacuation-route": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "assistance-program": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  sandbag: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicFloodInfo({ location, language = "en" }: CivicFloodInfoProps) {
  const [data, setData] = useState<{ zones: FloodZone[], resources: FloodResource[], floodMapUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/flood-info", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load flood information", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Waves className="h-5 w-5 text-sky-500" />
            Flood zones &amp; stormwater info
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check flood risk" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.floodMapUrl && (
            <a href={data.floodMapUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline">
              <MapPin className="h-3.5 w-3.5" />Look up your address on FEMA flood map
            </a>
          )}

          {data.zones.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Flood zones in {location}</p>
              <div className="space-y-2">
                {data.zones.map((z, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">Zone {z.zone}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${RISK_COLORS[z.riskLevel]}`}>{z.riskLevel.replace(/-/g, " ")} risk</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{z.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {z.insuranceRequired
                        ? <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />Flood insurance required</span>
                        : <span className="text-green-600 dark:text-green-400 flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3" />Insurance not federally required</span>}
                      {z.avgInsuranceCost && <span className="text-muted-foreground">Avg. premium: {z.avgInsuranceCost}/yr</span>}
                    </div>
                    {z.nfipUrl && <a href={z.nfipUrl} target="_blank" rel="noopener noreferrer" className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Get NFIP insurance</a>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Flood &amp; stormwater resources</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Check FEMA's official flood map at msc.fema.gov for legally accurate zone information.</p>
        </CardContent>
      )}
    </Card>
  )
}
