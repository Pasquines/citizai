import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, DollarSign, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface BudgetCategory {
  category: string
  amount: string
  pctOfTotal: string
  trend: "up" | "down" | "stable"
  note: string
}

interface CivicBudgetExplorerProps {
  location: string
  language?: string
}

const TREND_ICONS: Record<string, string> = {
  up: "↑",
  down: "↓",
  stable: "→",
}

const TREND_COLORS: Record<string, string> = {
  up: "text-[#B31942]",
  down: "text-green-600 dark:text-green-400",
  stable: "text-muted-foreground",
}

export default function CivicBudgetExplorer({ location, language = "en" }: CivicBudgetExplorerProps) {
  const [budget, setBudget] = useState<BudgetCategory[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/budget-snapshot", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setBudget(data.categories || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load budget data", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
            Local budget snapshot
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (budget) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!budget && !mutation.isPending ? "Explore budget" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && budget && (
        <CardContent>
          {budget.length === 0 ? (
            <p className="text-sm text-muted-foreground">No budget data available for this location.</p>
          ) : (
            <div className="space-y-2">
              {budget.map((b, i) => (
                <div key={i} className="flex items-start gap-3 py-1">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium">{b.category}</p>
                      <span className={`text-xs font-medium ${TREND_COLORS[b.trend]}`}>
                        {TREND_ICONS[b.trend]}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{b.note}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold">{b.amount}</p>
                    <p className="text-xs text-muted-foreground">{b.pctOfTotal}</p>
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted-foreground mt-2 pt-2 border-t">
                Figures are approximate. Visit your city or county website for official budget documents.
              </p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
