import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, PieChart, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface BudgetLine {
  category: string
  amount: string
  percentOfTotal: number
  trend: "up" | "down" | "flat"
  note: string
}

interface CivicBudgetBreakdownProps {
  location: string
  language?: string
}

const TREND_ICONS: Record<string, string> = { up: "↑", down: "↓", flat: "→" }
const TREND_COLORS: Record<string, string> = {
  up: "text-green-600 dark:text-green-400",
  down: "text-[#B31942]",
  flat: "text-muted-foreground",
}

export default function CivicBudgetBreakdown({ location, language = "en" }: CivicBudgetBreakdownProps) {
  const [lines, setLines] = useState<BudgetLine[] | null>(null)
  const [meta, setMeta] = useState<{ totalBudget: string; fiscalYear: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/budget-breakdown", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setLines(data.lines || [])
      setMeta({ totalBudget: data.totalBudget, fiscalYear: data.fiscalYear })
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load budget", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-amber-500" />
            Local budget breakdown
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (lines) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!lines && !mutation.isPending ? "View budget" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && lines && (
        <CardContent>
          {meta && (
            <div className="flex flex-wrap gap-3 mb-3">
              <Badge variant="secondary" className="text-xs">Total: {meta.totalBudget}</Badge>
              <Badge variant="outline" className="text-xs">FY {meta.fiscalYear}</Badge>
            </div>
          )}
          <div className="space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium ${TREND_COLORS[l.trend]}`}>{TREND_ICONS[l.trend]}</span>
                    <span className="text-sm">{l.category}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-muted-foreground">{l.percentOfTotal}%</span>
                    <span className="text-sm font-medium">{l.amount}</span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-muted">
                  <div
                    className="h-1.5 rounded-full bg-secondary dark:bg-blue-400 transition-all"
                    style={{ width: `${Math.min(l.percentOfTotal, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{l.note}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3 pt-2 border-t">AI-estimated figures. Verify with your city/county budget office.</p>
        </CardContent>
      )}
    </Card>
  )
}
