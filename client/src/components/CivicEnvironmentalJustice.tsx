import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Leaf, Sparkles, ExternalLink, PhoneCall, AlertTriangle, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface EnvIssue {
  name: string
  type: "air-quality" | "water-quality" | "toxic-site" | "noise-pollution" | "lead-hazard" | "pesticide" | "industrial" | "urban-heat" | "flooding" | "green-space"
  description: string
  affectedAreas: string[]
  severity: "low" | "medium" | "high"
  howToReport: string
  reportUrl?: string
  agencyPhone?: string
  monitoringUrl?: string
}

interface EJResource {
  name: string
  description: string
  phone?: string
  url?: string
}

interface CivicEnvironmentalJusticeProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "air-quality": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "water-quality": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "toxic-site": "border-[#B31942] text-[#B31942]",
  "noise-pollution": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "lead-hazard": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  pesticide: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  industrial: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "urban-heat": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  flooding: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "green-space": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

const SEVERITY_COLORS: Record<string, string> = {
  low: "text-green-600 dark:text-green-400",
  medium: "text-amber-600 dark:text-amber-400",
  high: "text-[#B31942]",
}

export default function CivicEnvironmentalJustice({ location, language = "en" }: CivicEnvironmentalJusticeProps) {
  const [data, setData] = useState<{ issues: EnvIssue[], resources: EJResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/environmental-justice", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load environmental info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-green-600" />
            Environmental justice issues
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View issues" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.issues.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Environmental concerns in {location}</p>
              <div className="space-y-2">
                {data.issues.map((issue, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <div className="flex-1">
                        <p className="text-xs font-medium">{issue.name}</p>
                        <span className={`text-xs font-medium capitalize ${SEVERITY_COLORS[issue.severity]}`}>
                          {issue.severity} concern
                        </span>
                      </div>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[issue.type]}`}>{issue.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{issue.description}</p>
                    {issue.affectedAreas.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {issue.affectedAreas.map((area, ai) => <span key={ai} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{area}</span>)}
                      </div>
                    )}
                    <p className="text-xs flex items-start gap-1">
                      <CheckCircle2 className="h-3 w-3 text-foreground dark:text-blue-400 shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{issue.howToReport}</span>
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {issue.agencyPhone && <a href={`tel:${issue.agencyPhone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{issue.agencyPhone}</a>}
                      {issue.reportUrl && <a href={issue.reportUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><AlertTriangle className="h-3 w-3" />Report</a>}
                      {issue.monitoringUrl && <a href={issue.monitoringUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Monitor</a>}
                    </div>
                    {i < data.issues.length - 1 && <div className="border-b pt-1" />}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Environmental justice organizations</p>
              <div className="space-y-1">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{r.name}</p>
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
          <p className="text-xs text-muted-foreground">AI-generated. Check EPA's EJScreen at ejscreen.epa.gov for environmental data in your area.</p>
        </CardContent>
      )}
    </Card>
  )
}
