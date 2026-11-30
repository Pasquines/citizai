import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, CreditCard, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CreditRight {
  right: string
  type: "free-report" | "dispute-error" | "debt-collection" | "credit-freeze" | "adverse-action" | "medical-debt" | "student-loan-credit" | "eviction-record" | "credit-repair-scam" | "state-law"
  description: string
  stateRule?: string
  howToExercise: string
  cost: string
  url?: string
  phone?: string
}

interface CivicCreditRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "free-report": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "dispute-error": "border-[#B31942] text-[#B31942]",
  "debt-collection": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "credit-freeze": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "adverse-action": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "medical-debt": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "student-loan-credit": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "eviction-record": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "credit-repair-scam": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "state-law": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicCreditRights({ location, language = "en" }: CivicCreditRightsProps) {
  const [data, setData] = useState<{ rights: CreditRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/credit-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load credit rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-foreground" />
            Credit &amp; debt rights — disputes, freezes &amp; FDCPA
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your credit rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Credit &amp; debt rights in {location}</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.right}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToExercise}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Dispute / learn</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Free annual credit reports: AnnualCreditReport.com (Equifax, Experian, TransUnion — now free weekly). Freeze your credit free at all 3 bureaus. CFPB: consumerfinance.gov/complaint. FDCPA: collectors cannot call before 8am, after 9pm, or at work if you say not to. Medical debt under $500 no longer appears on most credit reports (2025 CFPB rule).</p>
        </CardContent>
      )}
    </Card>
  )
}
