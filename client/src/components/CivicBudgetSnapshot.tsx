import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, PieChart, Sparkles, ExternalLink, TrendingUp, TrendingDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface BudgetItem {
  category: string
  amount: string
  percentOfBudget: number
  changeFromPrior?: "increase" | "decrease" | "same"
  changePercent?: string
  description: string
}

interface BudgetData {
  fiscalYear: string
  totalBudget: string
  topCategories: BudgetItem[]
  surplus?: string
  deficit?: string
  budgetUrl?: string
  hearingUrl?: string
  summary: string
}

interface CivicBudgetSnapshotProps {
  location: string
  language?: string
}

export default function CivicBudgetSnapshot({ location, language = "en" }: CivicBudgetSnapshotProps) {
  const [data, setData] = useState<BudgetData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/budget-snapshot", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load budget info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-foreground" />
            City budget snapshot
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View budget" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Fiscal year</p>
              <p className="font-semibold">{data.fiscalYear}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total budget</p>
              <p className="font-semibold text-foreground">{data.totalBudget}</p>
            </div>
            {data.surplus && <div>
              <p className="text-xs text-muted-foreground">Surplus</p>
              <p className="font-semibold text-green-600 dark:text-green-400">{data.surplus}</p>
            </div>}
            {data.deficit && <div>
              <p className="text-xs text-muted-foreground">Deficit</p>
              <p className="font-semibold text-[#B31942]">{data.deficit}</p>
            </div>}
          </div>

          <p className="text-xs text-muted-foreground">{data.summary}</p>

          <div>
            <p className="text-xs font-semibold mb-2">Where your tax dollars go</p>
            <div className="space-y-2">
              {data.topCategories.map((item, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-xs font-medium">{item.category}</span>
                    <div className="flex items-center gap-2">
                      {item.changeFromPrior && item.changeFromPrior !== "same" && (
                        <span className={`text-xs flex items-center gap-0.5 ${item.changeFromPrior === "increase" ? "text-[#B31942]" : "text-green-600 dark:text-green-400"}`}>
                          {item.changeFromPrior === "increase" ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          {item.changePercent}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">{item.amount}</span>
                    </div>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5">
                    <div className="h-1.5 rounded-full bg-secondary" style={{ width: `${Math.min(item.percentOfBudget, 100)}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs pt-1 border-t">
            {data.budgetUrl && <a href={data.budgetUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Full budget</a>}
            {data.hearingUrl && <a href={data.hearingUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Budget hearings</a>}
          </div>
          <p className="text-xs text-muted-foreground">AI-estimated. Verify with your city's official budget documents.</p>
        </CardContent>
      )}
    </Card>
  )
}
