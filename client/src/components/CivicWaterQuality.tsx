import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { waterQualityResponseSchema } from "@/lib/aiResponse"
import { Loader2, Droplets, Sparkles, ExternalLink, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WaterQualityData {
  overallRating: "excellent" | "good" | "acceptable" | "poor" | "unknown"
  source: string
  lastTested: string
  contaminants: Array<{ name: string; level: string; safe: boolean; notes: string }>
  violations: Array<{ violation: string; date: string; resolved: boolean }>
  reportUrl?: string
  provider: string
  tips: string[]
}

interface CivicWaterQualityProps {
  location: string
  language?: string
}

const RATING_STYLES: Record<string, string> = {
  excellent: "border-green-500 bg-green-50/50 dark:bg-green-950/20 text-green-700 dark:text-green-400",
  good: "border-foreground bg-foreground/5 text-foreground dark:text-blue-400",
  acceptable: "border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400",
  poor: "border-[#B31942] bg-[#B31942]/5 text-[#B31942]",
  unknown: "border-muted-foreground bg-muted/20 text-muted-foreground",
}

export default function CivicWaterQuality({ location, language = "en" }: CivicWaterQualityProps) {
  const [data, setData] = useState<WaterQualityData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/water-quality", { location, language })
      const parsed = waterQualityResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete water quality response")
      return parsed.data
    },
    onMutate: () => { setData(null); setExpanded(false) },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load water quality data", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-foreground" />
            Tap water quality report
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (data) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check water" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && data && (
        <CardContent className="space-y-3">
          <div className={`rounded-md border p-3 ${RATING_STYLES[data.overallRating]}`}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <p className="text-sm font-semibold">{data.provider}</p>
                <p className="text-xs">{data.source} · Last tested: {data.lastTested}</p>
              </div>
              <Badge variant="outline" className={`text-sm font-semibold ${RATING_STYLES[data.overallRating].split(" ")[0]} ${RATING_STYLES[data.overallRating].split(" ")[2]}`}>
                {data.overallRating.toUpperCase()}
              </Badge>
            </div>
          </div>

          {data.contaminants.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1.5">Monitored contaminants</p>
              <div className="space-y-1">
                {data.contaminants.map((c, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <span className={`shrink-0 mt-0.5 ${c.safe ? "text-green-500" : "text-[#B31942]"}`}>
                      {c.safe ? "✓" : "!"}
                    </span>
                    <span className="font-medium">{c.name}</span>
                    <span className="text-muted-foreground">{c.level}</span>
                    {!c.safe && <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" />}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.violations.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1.5 text-amber-600 dark:text-amber-400">Violations ({data.violations.length})</p>
              <div className="space-y-1">
                {data.violations.map((v, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <Badge variant={v.resolved ? "secondary" : "outline"} className="text-xs shrink-0">
                      {v.resolved ? "Resolved" : "Active"}
                    </Badge>
                    <span className="text-muted-foreground">{v.violation} · {v.date}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.tips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Tips</p>
              <ul className="space-y-0.5">
                {data.tips.map((t, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <span className="shrink-0 text-foreground dark:text-blue-400 mt-0.5">·</span>{t}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.reportUrl && (
            <a href={data.reportUrl} target="_blank" rel="noopener noreferrer"
              className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
              <ExternalLink className="h-3 w-3" />View full water quality report
            </a>
          )}
          <p className="text-xs text-muted-foreground">AI-estimated data. Visit EPA's EnviroMapper or your water utility for official reports.</p>
        </CardContent>
      )}
    </Card>
  )
}
