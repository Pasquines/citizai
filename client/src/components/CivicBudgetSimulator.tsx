import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, PieChart, Sparkles, RotateCcw, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface BudgetCategory {
  name: string
  defaultPercent: number
  minPercent: number
  maxPercent: number
  description: string
  icon: string
}

interface BudgetSimData {
  totalBudget: string
  currency: string
  categories: BudgetCategory[]
  consequences: Record<string, { low: string; high: string }>
  funFact: string
}

interface CivicBudgetSimulatorProps {
  location: string
  language?: string
}

export default function CivicBudgetSimulator({ location, language = "en" }: CivicBudgetSimulatorProps) {
  const [simData, setSimData] = useState<BudgetSimData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [allocations, setAllocations] = useState<Record<string, number>>({})
  const [submitted, setSubmitted] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/budget-simulator", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setSimData(data)
      const init: Record<string, number> = {}
      data.categories.forEach((c: BudgetCategory) => { init[c.name] = c.defaultPercent })
      setAllocations(init)
      setExpanded(true)
      setSubmitted(false)
    },
    onError: () => toast({ title: "Could not load budget simulator", variant: "destructive" }),
  })

  const total = Object.values(allocations).reduce((a, b) => a + b, 0)
  const remaining = 100 - total
  const isBalanced = Math.abs(remaining) <= 1

  const reset = () => {
    if (!simData) return
    const init: Record<string, number> = {}
    simData.categories.forEach((c) => { init[c.name] = c.defaultPercent })
    setAllocations(init)
    setSubmitted(false)
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-purple-500" />
            City budget simulator
          </div>
          <div className="flex gap-1">
            {simData && <Button variant="ghost" size="icon" onClick={reset} title="Reset"><RotateCcw className="h-4 w-4" /></Button>}
            <Button variant="ghost" size="sm" disabled={mutation.isPending}
              onClick={() => { if (simData) { setExpanded(v => !v); return }; mutation.mutate() }}>
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
              {!simData && !mutation.isPending ? "Try it" : expanded ? "Hide" : "Show"}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      {expanded && simData && (
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Total city budget: <span className="font-semibold text-foreground">{simData.totalBudget}</span></span>
            <span className={`font-semibold ${isBalanced ? "text-green-600 dark:text-green-400" : remaining < 0 ? "text-[#B31942]" : "text-amber-500"}`}>
              {remaining > 0 ? `${remaining}% unallocated` : remaining < 0 ? `${Math.abs(remaining)}% over budget!` : "Balanced!"}
            </span>
          </div>

          <div className="space-y-3">
            {simData.categories.map((cat) => {
              const val = allocations[cat.name] ?? cat.defaultPercent
              const consequence = simData.consequences?.[cat.name]
              const isLow = val < cat.defaultPercent - 3
              const isHigh = val > cat.defaultPercent + 3
              return (
                <div key={cat.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium">{cat.icon} {cat.name}</span>
                    <span className="text-xs font-bold text-foreground dark:text-blue-400 w-8 text-right">{val}%</span>
                  </div>
                  <Slider
                    min={cat.minPercent} max={cat.maxPercent} step={1}
                    value={[val]}
                    onValueChange={([v]) => {
                      setAllocations(prev => ({ ...prev, [cat.name]: v }))
                      setSubmitted(false)
                    }}
                  />
                  {consequence && (isLow || isHigh) && (
                    <p className="text-xs mt-0.5 text-amber-600 dark:text-amber-400">
                      {isLow ? consequence.low : consequence.high}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          <Button className="w-full" size="sm" disabled={!isBalanced} onClick={() => setSubmitted(true)}>
            {isBalanced ? "Submit my budget" : `Balance budget first (${remaining > 0 ? `-${remaining}%` : `+${Math.abs(remaining)}%`})`}
          </Button>

          {submitted && (
            <div className="bg-green-50 dark:bg-green-900/20 rounded-md p-2">
              <p className="text-xs font-semibold text-green-700 dark:text-green-400 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />Budget submitted! Civic engagement +1
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{simData.funFact}</p>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated budget categories. Real budget decisions require public hearings and council votes.</p>
        </CardContent>
      )}
    </Card>
  )
}
