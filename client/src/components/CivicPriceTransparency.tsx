import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, CircleDollarSign, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PriceResource {
  name: string
  type: "hospital-prices" | "drug-prices" | "insurance-appeal" | "charity-care" | "medical-debt" | "surprise-billing" | "cost-estimator" | "community-health-center"
  description: string
  potentialSavings?: string
  howToUse: string
  url?: string
  phone?: string
}

interface PatientRight {
  right: string
  detail: string
  federal: boolean
}

interface CivicPriceTransparencyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "hospital-prices": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "drug-prices": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "insurance-appeal": "border-[#B31942] text-[#B31942]",
  "charity-care": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "medical-debt": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "surprise-billing": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "cost-estimator": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "community-health-center": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicPriceTransparency({ location, language = "en" }: CivicPriceTransparencyProps) {
  const [data, setData] = useState<{ resources: PriceResource[], rights: PatientRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/price-transparency", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load healthcare pricing info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <CircleDollarSign className="h-5 w-5 text-green-600" />
            Healthcare prices &amp; patient rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Lower my bills" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Your rights as a patient</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">{r.right} {r.federal && <Badge variant="outline" className="text-xs border-foreground text-foreground dark:border-blue-400 dark:text-blue-400 ml-1">Federal law</Badge>}</p>
                      <p className="text-muted-foreground">{r.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Save on healthcare costs</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.potentialSavings && <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Potential savings: {r.potentialSavings}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToUse}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Compare prices</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Hospitals are required by federal law to publish their prices. File surprise billing complaints at cms.gov or call 1-800-985-3059.</p>
        </CardContent>
      )}
    </Card>
  )
}
