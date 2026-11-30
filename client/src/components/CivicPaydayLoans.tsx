import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, AlertTriangle, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PaydayLoanInfo {
  topic: string
  type: "state-law" | "rate-cap" | "cfpb-protections" | "military-protections" | "alternatives" | "debt-trap-cycle" | "collection-limits" | "predatory-lending" | "credit-union-options" | "complaint-process"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicPaydayLoansProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "state-law": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "rate-cap": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "cfpb-protections": "border-[#B31942] text-[#B31942]",
  "military-protections": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "alternatives": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "debt-trap-cycle": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "collection-limits": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "predatory-lending": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "credit-union-options": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "complaint-process": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicPaydayLoans({ location, language = "en" }: CivicPaydayLoansProps) {
  const [data, setData] = useState<{ info: PaydayLoanInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/payday-loans", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load payday loan info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Payday loans &amp; predatory lending — your protections
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check protections" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-red-50 dark:bg-red-950/30 rounded-md p-2 text-xs">
            <p className="text-red-700 dark:text-red-400">Payday loans can carry APRs of 300–700%+. The debt trap cycle: many borrowers must reborrow to pay off prior loans. Before taking out a payday loan, explore alternatives — credit unions, earned wage access, nonprofit emergency funds, and community assistance programs.</p>
          </div>
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Payday loan laws in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.action}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. File complaints: CFPB consumerfinance.gov/complaint or 1-855-411-2372. Military borrowers: covered by Military Lending Act (36% APR cap). NCUA Payday Alternative Loans (PALs): up to $2,000, max 28% APR from federal credit unions. Call 211 for local emergency financial assistance.</p>
        </CardContent>
      )}
    </Card>
  )
}
