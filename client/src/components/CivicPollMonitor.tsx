import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BarChart2, Sparkles, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PollItem {
  topic: string
  question: string
  results: Array<{ label: string; percent: number }>
  source: string
  date: string
  sampleSize: string
  trend: "up" | "down" | "stable"
  interpretation: string
}

interface CivicPollMonitorProps {
  location: string
  language?: string
}

const TREND_ICON: Record<string, any> = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
}

const TREND_COLORS: Record<string, string> = {
  up: "text-green-600 dark:text-green-400",
  down: "text-[#B31942]",
  stable: "text-muted-foreground",
}

export default function CivicPollMonitor({ location, language = "en" }: CivicPollMonitorProps) {
  const [polls, setPolls] = useState<PollItem[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/polls", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPolls(data.polls || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load polling data", variant: "destructive" }),
  })

  const getBarColor = (idx: number) => {
    const colors = ["bg-secondary dark:bg-blue-500", "bg-[#B31942]", "bg-amber-400", "bg-green-500", "bg-purple-500"]
    return colors[idx % colors.length]
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-foreground" />
            Public opinion polls
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (polls) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!polls && !mutation.isPending ? "View polls" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && polls && (
        <CardContent>
          <div className="space-y-4">
            {polls.map((p, i) => {
              const TrendIcon = TREND_ICON[p.trend]
              return (
                <div key={i} className="space-y-2">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.question}</p>
                    <TrendIcon className={`h-4 w-4 shrink-0 mt-0.5 ${TREND_COLORS[p.trend]}`} />
                  </div>
                  <div className="space-y-1.5">
                    {p.results.map((r, ri) => (
                      <div key={ri} className="space-y-0.5">
                        <div className="flex justify-between text-xs">
                          <span>{r.label}</span>
                          <span className="font-medium">{r.percent}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted">
                          <div
                            className={`h-1.5 rounded-full transition-all ${getBarColor(ri)}`}
                            style={{ width: `${r.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">{p.interpretation}</p>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline" className="text-xs">{p.source}</Badge>
                    <span>{p.date}</span>
                    <span>n={p.sampleSize}</span>
                  </div>
                  {i < polls.length - 1 && <div className="border-b pt-1" />}
                </div>
              )
            })}
            <p className="text-xs text-muted-foreground pt-1">AI-reconstructed polling data. For verified current polls, visit FiveThirtyEight or RealClearPolitics.</p>
          </div>
        </CardContent>
      )}
    </Card>
  )
}
