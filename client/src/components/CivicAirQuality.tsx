import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Wind, Sparkles, ExternalLink, AlertTriangle, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface AirQualityData {
  aqiRating: "Good" | "Moderate" | "Unhealthy for Sensitive Groups" | "Unhealthy" | "Very Unhealthy" | "Hazardous"
  aqiValue: number
  primaryPollutant: string
  seasonalPattern: string
  healthTips: string[]
  sensitiveGroups: string[]
  localSources: string[]
  improvementInitiatives: string[]
  monitorUrl?: string
  reportUrl?: string
  airnowUrl: string
}

interface CivicAirQualityProps {
  location: string
  language?: string
}

const AQI_COLORS: Record<string, string> = {
  "Good": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "Moderate": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "Unhealthy for Sensitive Groups": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "Unhealthy": "border-[#B31942] text-[#B31942]",
  "Very Unhealthy": "border-purple-600 text-purple-700 dark:border-purple-500 dark:text-purple-400",
  "Hazardous": "border-red-900 text-red-900 dark:border-red-700 dark:text-red-400",
}

export default function CivicAirQuality({ location, language = "en" }: CivicAirQualityProps) {
  const [data, setData] = useState<AirQualityData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/air-quality", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load air quality info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Wind className="h-5 w-5 text-teal-500" />
            Local air quality
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check air" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="text-center">
              <p className="text-3xl font-bold text-foreground">{data.aqiValue}</p>
              <p className="text-xs text-muted-foreground">AQI</p>
            </div>
            <div className="flex-1">
              <Badge variant="outline" className={`text-sm mb-1 ${AQI_COLORS[data.aqiRating]}`}>{data.aqiRating}</Badge>
              <p className="text-xs text-muted-foreground">Primary pollutant: <span className="font-medium text-foreground">{data.primaryPollutant}</span></p>
              <p className="text-xs text-muted-foreground">{data.seasonalPattern}</p>
            </div>
          </div>

          {data.sensitiveGroups.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5 flex items-center gap-1 text-amber-500">
                <AlertTriangle className="h-3.5 w-3.5" />Sensitive groups: take extra care
              </p>
              <div className="flex flex-wrap gap-1">
                {data.sensitiveGroups.map((g, i) => (
                  <span key={i} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{g}</span>
                ))}
              </div>
            </div>
          )}

          {data.healthTips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />Health tips
              </p>
              <ul className="space-y-0.5">
                {data.healthTips.map((tip, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-green-500 shrink-0 mt-0.5">•</span>{tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.localSources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5">Local pollution sources</p>
              <div className="flex flex-wrap gap-1">
                {data.localSources.map((s, i) => (
                  <span key={i} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{s}</span>
                ))}
              </div>
            </div>
          )}

          {data.improvementInitiatives.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5">Local clean air efforts</p>
              <ul className="space-y-0.5">
                {data.improvementInitiatives.map((init, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-teal-500 shrink-0 mt-0.5">•</span>{init}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3 text-xs pt-1 border-t">
            <a href={data.airnowUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />AirNow.gov live data</a>
            {data.monitorUrl && <a href={data.monitorUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Local monitor</a>}
            {data.reportUrl && <a href={data.reportUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Report pollution</a>}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated typical patterns. Visit airnow.gov for real-time AQI data.</p>
        </CardContent>
      )}
    </Card>
  )
}
