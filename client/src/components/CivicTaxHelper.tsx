import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Receipt, Sparkles, ExternalLink, CalendarDays, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TaxResource {
  name: string
  type: "filing-help" | "exemption" | "payment-plan" | "credit" | "deadline" | "property-tax"
  description: string
  eligibility: string
  benefit?: string
  deadline?: string
  phone?: string
  url?: string
}

interface CivicTaxHelperProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "filing-help": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  exemption: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "payment-plan": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  credit: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  deadline: "border-[#B31942] text-[#B31942]",
  "property-tax": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicTaxHelper({ location, language = "en" }: CivicTaxHelperProps) {
  const [resources, setResources] = useState<TaxResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/tax-help", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load tax resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-green-600 dark:text-green-400" />
            Tax help & exemptions
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (resources) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find tax help" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && resources && (
        <CardContent>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit irs.gov or call 1-800-829-1040 for federal tax help.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.benefit && (
                    <p className="text-xs"><span className="font-medium text-green-600 dark:text-green-400">Benefit:</span> <span className="text-muted-foreground">{r.benefit}</span></p>
                  )}
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{r.eligibility}</span></p>
                  {r.deadline && (
                    <p className="text-xs flex items-center gap-1">
                      <CalendarDays className="h-3 w-3 text-[#B31942]" />
                      <span className="font-medium text-[#B31942]">Deadline:</span> <span className="text-muted-foreground">{r.deadline}</span>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && (
                      <a href={`tel:${r.phone.replace(/\D/g, "")}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <DollarSign className="h-3 w-3" />{r.phone}
                      </a>
                    )}
                    {r.url && (
                      <a href={r.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Apply / Learn more
                      </a>
                    )}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Consult a tax professional or IRS.gov for official guidance.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
