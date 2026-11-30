import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, PieChart, Sparkles, ExternalLink, TrendingUp, TrendingDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface BudgetLine {
  department: string
  amount: string
  percentOfTotal: number
  trend: "up" | "down" | "stable"
  changeFromPrior: string
  note: string
}

interface CivicBudgetTrackerProps {
  location: string
  language?: string
}

const DEPT_COLORS = [
  "bg-secondary", "bg-[#B31942]", "bg-amber-500", "bg-green-500",
  "bg-purple-500", "bg-orange-400", "bg-teal-500", "bg-pink-500",
]

export default function CivicBudgetTracker({ location, language = "en" }: CivicBudgetTrackerProps) {
  const [data, setData] = useState<{ totalBudget: string; fiscalYear: string; lines: BudgetLine[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/budget", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load budget data", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-foreground" />
            City budget breakdown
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
            {!data && !mutation.isPending ? "View budget" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <p className="text-xs text-muted-foreground">Total city budget</p>
              <p className="text-lg font-bold">{data.totalBudget}</p>
            </div>
            <Badge variant="secondary" className="text-xs">FY {data.fiscalYear}</Badge>
          </div>

          <div className="space-y-2">
            {data.lines.map((line, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center gap-2 justify-between flex-wrap">
                  <div className="flex items-center gap-2">
                    <div className={`h-2.5 w-2.5 rounded-full shrink-0 ${DEPT_COLORS[i % DEPT_COLORS.length]}`} />
                    <span className="text-sm font-medium">{line.department}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-medium">{line.amount}</span>
                    <span className="text-muted-foreground">({line.percentOfTotal}%)</span>
                    {line.trend === "up"
                      ? <TrendingUp className="h-3 w-3 text-[#B31942]" />
                      : line.trend === "down"
                        ? <TrendingDown className="h-3 w-3 text-green-500" />
                        : null}
                    <span className={`text-xs ${line.trend === "up" ? "text-[#B31942]" : "text-green-600 dark:text-green-400"}`}>
                      {line.changeFromPrior}
                    </span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-muted">
                  <div
                    className={`h-1.5 rounded-full transition-all ${DEPT_COLORS[i % DEPT_COLORS.length]}`}
                    style={{ width: `${Math.min(line.percentOfTotal, 100)}%` }}
                  />
                </div>
                {line.note && <p className="text-xs text-muted-foreground pl-4">{line.note}</p>}
              </div>
            ))}
          </div>

          <a href={`https://www.google.com/search?q=${encodeURIComponent(location + " city budget " + data.fiscalYear)}`}
            target="_blank" rel="noopener noreferrer"
            className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
            <ExternalLink className="h-3 w-3" />Find official budget documents
          </a>
          <p className="text-xs text-muted-foreground">AI-estimated. Visit your city's official website for the adopted budget.</p>
        </CardContent>
      )}
    </Card>
  )
}
