import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, DollarSign, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TaxAppealInfo {
  topic: string
  type: "assessment-appeal" | "homestead-exemption" | "senior-exemption" | "veteran-exemption" | "informal-review" | "formal-hearing" | "state-tax-appeal" | "irs-audit" | "offer-in-compromise" | "installment-plan"
  description: string
  stateDetail?: string
  howToFile: string
  deadline?: string
  url?: string
  phone?: string
}

interface CivicTaxAppealProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "assessment-appeal": "border-[#B31942] text-[#B31942]",
  "homestead-exemption": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "senior-exemption": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "veteran-exemption": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "informal-review": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "formal-hearing": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "state-tax-appeal": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "irs-audit": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "offer-in-compromise": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "installment-plan": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicTaxAppeal({ location, language = "en" }: CivicTaxAppealProps) {
  const [data, setData] = useState<{ info: TaxAppealInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/tax-appeal", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load tax appeal info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600" />
            Tax appeals &amp; exemptions — fight your assessment, save money
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check exemptions" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Tax appeals &amp; exemptions in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateDetail && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateDetail}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to file:</span> {item.howToFile}</span></p>
                    {item.deadline && <p className="text-xs font-medium text-[#B31942]">Deadline: {item.deadline}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File appeal</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Property tax appeal success rates: ~30–40% of appeals result in a reduction. Always gather comparable sales data (comps) for your appeal. IRS hardship programs: irs.gov/payments. Offer in Compromise lets you settle tax debt for less than owed if you qualify. Tax Advocate Service (TAS): free help with IRS problems — 1-877-777-4778.</p>
        </CardContent>
      )}
    </Card>
  )
}
