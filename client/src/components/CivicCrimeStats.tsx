import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Shield, Sparkles, TrendingUp, TrendingDown, Minus, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CrimeStat {
  category: string
  rate: string
  trend: "up" | "down" | "stable"
  comparison: string
  note: string
}

interface CivicCrimeStatsProps {
  location: string
  language?: string
}

const TREND_ICONS: Record<string, any> = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
}

const TREND_COLORS: Record<string, string> = {
  up: "text-[#B31942]",
  down: "text-green-600 dark:text-green-400",
  stable: "text-muted-foreground",
}

export default function CivicCrimeStats({ location, language = "en" }: CivicCrimeStatsProps) {
  const [data, setData] = useState<{ stats: CrimeStat[]; safetyRating: string; year: string; source: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/crime-stats", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load crime statistics", variant: "destructive" }),
  })

  const SAFETY_COLORS: Record<string, string> = {
    "very safe": "text-green-600 dark:text-green-400",
    "safe": "text-green-500 dark:text-green-400",
    "average": "text-amber-500",
    "below average": "text-orange-500",
    "high crime": "text-[#B31942]",
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-foreground" />
            Public safety statistics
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
            {!data && !mutation.isPending ? "View stats" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <p className="text-xs text-muted-foreground">Overall safety rating</p>
              <p className={`text-base font-bold capitalize ${SAFETY_COLORS[data.safetyRating.toLowerCase()] ?? "text-foreground"}`}>
                {data.safetyRating}
              </p>
            </div>
            <Badge variant="secondary" className="text-xs">{data.year} data</Badge>
            <Badge variant="outline" className="text-xs">{data.source}</Badge>
          </div>

          <div className="space-y-2">
            {data.stats.map((s, i) => {
              const TrendIcon = TREND_ICONS[s.trend]
              return (
                <div key={i} className="flex items-start gap-2">
                  <TrendIcon className={`h-4 w-4 shrink-0 mt-0.5 ${TREND_COLORS[s.trend]}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{s.category}</span>
                      <span className="text-xs text-muted-foreground">{s.rate}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.comparison}</p>
                    {s.note && <p className="text-xs text-muted-foreground italic">{s.note}</p>}
                  </div>
                </div>
              )
            })}
          </div>

          <a href={`https://ucr.fbi.gov/crime-in-the-u.s`} target="_blank" rel="noopener noreferrer"
            className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
            <ExternalLink className="h-3 w-3" />FBI Uniform Crime Report
          </a>
          <p className="text-xs text-muted-foreground">AI-estimated statistics. Verify with local law enforcement or FBI UCR data.</p>
        </CardContent>
      )}
    </Card>
  )
}
