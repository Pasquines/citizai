import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Receipt, Sparkles, ExternalLink, PhoneCall, CalendarDays, DollarSign, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TaxSite {
  name: string
  type: "vita" | "tce" | "free-file" | "aarp" | "myfreetaxes" | "credit-counseling" | "irs-office" | "state-site"
  description: string
  eligibilityIncome?: string
  services: string[]
  appointmentRequired: boolean
  walkIn: boolean
  schedule?: string
  address?: string
  phone?: string
  url?: string
  deadline?: string
}

interface TaxCredit {
  name: string
  maxValue: string
  eligibility: string
  url?: string
}

interface CivicTaxPrepResourcesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  vita: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  tce: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "free-file": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  aarp: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  myfreetaxes: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "credit-counseling": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "irs-office": "border-[#B31942] text-[#B31942]",
  "state-site": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicTaxPrepResources({ location, language = "en" }: CivicTaxPrepResourcesProps) {
  const [data, setData] = useState<{ sites: TaxSite[], credits: TaxCredit[], filingDeadline?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/tax-prep-resources", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load tax prep resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-green-600" />
            Free tax prep resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find free filing" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.filingDeadline && (
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />Filing deadline: {data.filingDeadline}
            </p>
          )}

          {data.sites.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free filing sites</p>
              <div className="space-y-2">
                {data.sites.map((s, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{s.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[s.type]}`}>{s.type}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.description}</p>
                    {s.eligibilityIncome && (
                      <p className="text-xs font-medium text-green-600 dark:text-green-400 flex items-center gap-0.5">
                        <DollarSign className="h-3 w-3" />Income limit: {s.eligibilityIncome}
                      </p>
                    )}
                    {s.services.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {s.services.map((svc, si) => (
                          <span key={si} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <CheckCircle2 className="h-2.5 w-2.5 text-green-500" />{svc}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {s.walkIn && <span className="text-green-600 dark:text-green-400">Walk-in welcome</span>}
                      {s.appointmentRequired && <span>Appointment required</span>}
                      {s.schedule && <span>{s.schedule}</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File free</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.credits.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Key tax credits you may qualify for</p>
              <div className="space-y-1">
                {data.credits.map((c, i) => (
                  <div key={i} className="flex items-start gap-2 flex-wrap text-xs">
                    <div className="flex-1">
                      <span className="font-medium">{c.name}</span>
                      <span className="text-muted-foreground ml-1">— {c.eligibility}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-green-600 dark:text-green-400 font-medium">Up to {c.maxValue}</span>
                      {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-foreground dark:text-blue-400 hover:underline flex items-center gap-0.5"><ExternalLink className="h-3 w-3" />Info</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit irs.gov/freefile or call 1-800-906-9887 to find VITA sites near you.</p>
        </CardContent>
      )}
    </Card>
  )
}
