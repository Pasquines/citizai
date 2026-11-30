import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Leaf, Sparkles, ExternalLink, AlertTriangle, CheckCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface EnvData {
  airQualityInfo: string
  aqiMonitorUrl?: string
  waterQualityInfo: string
  waterReportUrl?: string
  superfundSites: string
  climateRisks: string[]
  greenPrograms: Array<{ name: string; description: string; url?: string }>
  reportPollutionUrl?: string
  reportPollutionPhone?: string
}

interface CivicEnvironmentProps {
  location: string
  language?: string
}

export default function CivicEnvironment({ location, language = "en" }: CivicEnvironmentProps) {
  const [data, setData] = useState<EnvData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/environment", { location, language })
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
            <Leaf className="h-5 w-5 text-green-500" />
            Environment & air quality
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View data" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="p-2 rounded-md border bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
              <p className="text-xs font-semibold text-green-700 dark:text-green-400 mb-0.5">Air quality</p>
              <p className="text-xs text-muted-foreground">{data.airQualityInfo}</p>
              {data.aqiMonitorUrl && (
                <a href={data.aqiMonitorUrl} target="_blank" rel="noopener noreferrer"
                  className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline mt-1">
                  <ExternalLink className="h-3 w-3" />Real-time AQI map
                </a>
              )}
            </div>
            <div className="p-2 rounded-md border bg-foreground/5 border-foreground/20">
              <p className="text-xs font-semibold text-foreground dark:text-blue-400 mb-0.5">Drinking water</p>
              <p className="text-xs text-muted-foreground">{data.waterQualityInfo}</p>
              {data.waterReportUrl && (
                <a href={data.waterReportUrl} target="_blank" rel="noopener noreferrer"
                  className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline mt-1">
                  <ExternalLink className="h-3 w-3" />Water quality report
                </a>
              )}
            </div>
          </div>

          {data.climateRisks.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />Climate risks in this area
              </p>
              <div className="flex flex-wrap gap-1">
                {data.climateRisks.map((r, i) => (
                  <Badge key={i} variant="outline" className="text-xs border-amber-400 text-amber-700 dark:border-amber-500 dark:text-amber-400">{r}</Badge>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold mb-1 flex items-center gap-1">
              <CheckCircle className="h-3.5 w-3.5 text-green-500" />Local green programs
            </p>
            <div className="space-y-1.5">
              {data.greenPrograms.map((p, i) => (
                <div key={i}>
                  <p className="text-xs font-medium">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Learn more
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs pt-1 border-t">
            <span className="text-muted-foreground font-medium">Report pollution:</span>
            {data.reportPollutionPhone && (
              <a href={`tel:${data.reportPollutionPhone}`} className="text-foreground dark:text-blue-400 hover:underline">{data.reportPollutionPhone}</a>
            )}
            {data.reportPollutionUrl && (
              <a href={data.reportPollutionUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                <ExternalLink className="h-3 w-3" />Online report
              </a>
            )}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Check airnow.gov for live AQI and EPA.gov for water data.</p>
        </CardContent>
      )}
    </Card>
  )
}
