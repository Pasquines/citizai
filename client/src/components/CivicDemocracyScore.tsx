import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Award, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface DemocracyMetric {
  metric: string
  score: number
  benchmark: string
  grade: "A" | "B" | "C" | "D" | "F"
}

interface CivicDemocracyScoreProps {
  location: string
  language?: string
}

const GRADE_COLORS: Record<string, string> = {
  A: "text-green-600 dark:text-green-400",
  B: "text-foreground dark:text-blue-400",
  C: "text-amber-600 dark:text-amber-400",
  D: "text-orange-600 dark:text-orange-400",
  F: "text-[#B31942]",
}

export default function CivicDemocracyScore({ location, language = "en" }: CivicDemocracyScoreProps) {
  const [metrics, setMetrics] = useState<DemocracyMetric[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/democracy-score", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setMetrics(data.metrics || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load democracy scores", variant: "destructive" }),
  })

  const avgGrade = metrics ? (() => {
    const gradeMap = { A: 4, B: 3, C: 2, D: 1, F: 0 }
    const reverseMap = ["F", "D", "C", "B", "A"]
    const avg = metrics.reduce((s, m) => s + (gradeMap[m.grade] ?? 2), 0) / metrics.length
    return reverseMap[Math.round(avg)] ?? "C"
  })() : null

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            Democracy health score
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (metrics) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!metrics && !mutation.isPending ? "Check score" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && metrics && (
        <CardContent>
          {avgGrade && (
            <div className="flex items-center gap-3 mb-4 p-3 rounded-md bg-muted/40">
              <span className={`text-4xl font-black ${GRADE_COLORS[avgGrade]}`}>{avgGrade}</span>
              <div>
                <p className="text-sm font-medium">Overall civic health</p>
                <p className="text-xs text-muted-foreground">{location}</p>
              </div>
            </div>
          )}
          <div className="space-y-2">
            {metrics.map((m, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className={`text-sm font-bold w-6 text-center shrink-0 ${GRADE_COLORS[m.grade]}`}>{m.grade}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{m.metric}</p>
                  <p className="text-xs text-muted-foreground">{m.benchmark}</p>
                </div>
                <span className="text-sm font-semibold text-muted-foreground shrink-0">{m.score}/100</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3 pt-2 border-t">
            Scores are AI estimates based on publicly available civic data. Not official rankings.
          </p>
        </CardContent>
      )}
    </Card>
  )
}
