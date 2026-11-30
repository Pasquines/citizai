import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Leaf, Sparkles, ExternalLink, DollarSign, CheckCircle2, TrendingDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ClimateInitiative {
  name: string
  type: "rebate" | "solar" | "ev" | "weatherization" | "tree-planting" | "composting" | "bike-share" | "clean-energy" | "emission-reduction" | "adaptation"
  description: string
  benefit: string
  eligibility?: string
  deadline?: string
  url?: string
  savingsPerYear?: string
  co2Reduction?: string
}

interface CivicClimateActionProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  rebate: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  solar: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  ev: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  weatherization: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "tree-planting": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  composting: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "bike-share": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "clean-energy": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "emission-reduction": "border-[#B31942] text-[#B31942]",
  adaptation: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicClimateAction({ location, language = "en" }: CivicClimateActionProps) {
  const [initiatives, setInitiatives] = useState<ClimateInitiative[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/climate-action", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setInitiatives(data.initiatives || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load climate initiatives", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-lime-600" />
            Local climate action
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (initiatives) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!initiatives && !mutation.isPending ? "View programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && initiatives && (
        <CardContent>
          {initiatives.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit energystar.gov, dsireusa.org, or your utility's website for energy rebates and climate programs.</p>
          ) : (
            <div className="space-y-3">
              {initiatives.map((init, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{init.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[init.type]}`}>{init.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{init.description}</p>
                  <p className="text-xs flex items-center gap-1 font-medium text-green-600 dark:text-green-400">
                    <CheckCircle2 className="h-3 w-3" />Benefit: {init.benefit}
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {init.savingsPerYear && (
                      <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                        <DollarSign className="h-3 w-3" />Saves ~{init.savingsPerYear}/yr
                      </span>
                    )}
                    {init.co2Reduction && (
                      <span className="flex items-center gap-1 text-lime-600 dark:text-lime-400">
                        <TrendingDown className="h-3 w-3" />{init.co2Reduction} CO₂
                      </span>
                    )}
                  </div>
                  {init.eligibility && <p className="text-xs text-muted-foreground"><span className="font-medium">Who qualifies:</span> {init.eligibility}</p>}
                  {init.deadline && <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">Deadline: {init.deadline}</p>}
                  {init.url && <a href={init.url} target="_blank" rel="noopener noreferrer" className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Apply / learn more</a>}
                  {i < initiatives.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Visit dsireusa.org for a comprehensive database of local energy incentives.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
