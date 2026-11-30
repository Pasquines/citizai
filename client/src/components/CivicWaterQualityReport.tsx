import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Droplets, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, FileText } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WaterContaminant {
  name: string
  source: string
  epaLimit: string
  healthEffect: string
  status: "within-limit" | "violation" | "monitoring" | "unknown"
}

interface WaterResource {
  name: string
  type: "ccr-report" | "test-kit" | "filter-program" | "report-complaint" | "lead-testing" | "well-testing" | "utility"
  description: string
  cost?: string
  phone?: string
  url?: string
}

interface CivicWaterQualityReportProps {
  location: string
  language?: string
}

const STATUS_COLORS: Record<string, string> = {
  "within-limit": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  violation: "border-[#B31942] text-[#B31942]",
  monitoring: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  unknown: "border-muted-foreground text-muted-foreground",
}

const RES_COLORS: Record<string, string> = {
  "ccr-report": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "test-kit": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "filter-program": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "report-complaint": "border-[#B31942] text-[#B31942]",
  "lead-testing": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "well-testing": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  utility: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicWaterQualityReport({ location, language = "en" }: CivicWaterQualityReportProps) {
  const [data, setData] = useState<{ contaminants: WaterContaminant[], resources: WaterResource[], ccrUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/water-quality-report", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load water quality info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-sky-500" />
            Drinking water quality report
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check water quality" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.ccrUrl && (
            <a href={data.ccrUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground dark:text-blue-400 hover:underline">
              <FileText className="h-3.5 w-3.5" />View Consumer Confidence Report (CCR)
            </a>
          )}

          {data.contaminants.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Monitored contaminants in {location}</p>
              <div className="space-y-1.5">
                {data.contaminants.map((c, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{c.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${STATUS_COLORS[c.status]}`}>{c.status.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Source:</span> {c.source}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">EPA limit:</span> {c.epaLimit}</p>
                    <p className="text-xs text-muted-foreground">{c.healthEffect}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Water safety resources</p>
              <div className="space-y-1">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${RES_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.cost && <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Request your official CCR from your water utility or visit EPA's water quality portal at epa.gov/ccr.</p>
        </CardContent>
      )}
    </Card>
  )
}
