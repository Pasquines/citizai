import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface MortgageProgram {
  name: string
  type: "first-time-buyer" | "down-payment-assistance" | "fha-loan" | "va-loan" | "usda-loan" | "refinance" | "foreclosure-prevention" | "hud-counseling" | "reverse-mortgage"
  description: string
  eligibility: string
  benefit: string
  downPayment?: string
  creditScoreMin?: string
  url?: string
  phone?: string
}

interface CivicMortgageProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "first-time-buyer": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "down-payment-assistance": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "fha-loan": "border-[#B31942] text-[#B31942]",
  "va-loan": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "usda-loan": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  refinance: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "foreclosure-prevention": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "hud-counseling": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "reverse-mortgage": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicMortgage({ location, language = "en" }: CivicMortgageProps) {
  const [data, setData] = useState<{ programs: MortgageProgram[], tip?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/mortgage", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load mortgage programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-foreground" />
            Mortgage programs &amp; homebuyer assistance
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.tip && (
            <p className="text-xs text-muted-foreground bg-muted/40 rounded-md p-2">{data.tip}</p>
          )}
          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Mortgage &amp; homebuyer programs in {location}</p>
              <div className="space-y-1.5">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Eligible:</span> {p.eligibility}</p>
                    <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{p.benefit}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {p.downPayment && <span>Down payment: {p.downPayment}</span>}
                      {p.creditScoreMin && <span>Min credit score: {p.creditScoreMin}</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                      {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Get free HUD-approved housing counseling at 1-800-569-4287 or hud.gov/counseling. Compare lenders at consumerfinance.gov. Ask about Fannie/Freddie HomeReady and Home Possible loans.</p>
        </CardContent>
      )}
    </Card>
  )
}
