import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, TreePine, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, Thermometer } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ClimateRisk {
  hazard: string
  riskLevel: "high" | "medium" | "low"
  description: string
  trend: string
}

interface ResilienceResource {
  name: string
  type: "rebate" | "grant" | "free-program" | "cooling-center" | "weatherization" | "tree-program" | "flood-protection" | "resilience-hub"
  description: string
  benefit?: string
  eligibility?: string
  phone?: string
  url?: string
}

interface CivicClimateResilienceProps {
  location: string
  language?: string
}

const RISK_COLORS: Record<string, string> = {
  high: "border-[#B31942] text-[#B31942]",
  medium: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  low: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

const RES_COLORS: Record<string, string> = {
  rebate: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  grant: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "free-program": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "cooling-center": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  weatherization: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "tree-program": "border-green-700 text-green-700 dark:border-green-400 dark:text-green-400",
  "flood-protection": "border-[#B31942] text-[#B31942]",
  "resilience-hub": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicClimateResilience({ location, language = "en" }: CivicClimateResilienceProps) {
  const [data, setData] = useState<{ risks: ClimateRisk[], resources: ResilienceResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/climate-resilience", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load climate resilience info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <TreePine className="h-5 w-5 text-green-600" />
            Climate resilience &amp; green programs
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.risks.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Climate risks in {location}</p>
              <div className="space-y-1">
                {data.risks.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <Badge variant="outline" className={`text-xs shrink-0 mt-0.5 ${RISK_COLORS[r.riskLevel]}`}>{r.riskLevel}</Badge>
                    <div>
                      <p className="font-medium">{r.hazard}</p>
                      <p className="text-muted-foreground">{r.description}</p>
                      <p className="text-muted-foreground flex items-center gap-0.5"><Thermometer className="h-3 w-3" />Trend: {r.trend}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Programs &amp; rebates</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${RES_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.benefit && <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{r.benefit}</p>}
                    {r.eligibility && <p className="text-xs text-muted-foreground">{r.eligibility}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit energystar.gov/rebate-finder for official federal rebates on energy-efficient home upgrades.</p>
        </CardContent>
      )}
    </Card>
  )
}
