import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Receipt, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, CalendarDays, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TaxSite {
  name: string
  type: "vita" | "tce" | "myfreetaxes" | "free-file" | "state-prep" | "library" | "community-org"
  description: string
  incomeLimit?: string
  cost: string
  ageRestriction?: string
  address?: string
  phone?: string
  url?: string
  appointmentRequired?: boolean
}

interface TaxCredit {
  name: string
  maxAmount: string
  whoQualifies: string
  url: string
}

interface CivicTaxPrepHelpProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  vita: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  tce: "border-[#B31942] text-[#B31942]",
  myfreetaxes: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "free-file": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "state-prep": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  library: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "community-org": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicTaxPrepHelp({ location, language = "en" }: CivicTaxPrepHelpProps) {
  const [data, setData] = useState<{ sites: TaxSite[], credits: TaxCredit[], filingDeadline: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/tax-prep-help", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load tax prep information", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-green-600" />
            Free tax preparation help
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
            <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 text-xs">
              <p className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />Tax filing deadline: {data.filingDeadline}</p>
            </div>
          )}

          {data.sites.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free tax prep near {location}</p>
              <div className="space-y-1.5">
                {data.sites.map((s, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{s.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[s.type]}`}>{s.type.toUpperCase()}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="text-green-600 dark:text-green-400 font-medium">{s.cost}</span>
                      {s.incomeLimit && <span className="text-muted-foreground">Income: {s.incomeLimit}</span>}
                      {s.ageRestriction && <span className="text-muted-foreground">Age: {s.ageRestriction}</span>}
                      {s.appointmentRequired && <span className="text-amber-600 dark:text-amber-400">Appt required</span>}
                    </div>
                    {s.address && <p className="text-xs text-muted-foreground flex items-center gap-0.5"><MapPin className="h-3 w-3" />{s.address}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get started</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.credits.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Refundable tax credits to claim</p>
              <div className="space-y-1">
                {data.credits.map((c, i) => (
                  <div key={i} className="text-xs">
                    <p className="font-medium flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-green-500" />{c.name} — <span className="text-green-600 dark:text-green-400">up to {c.maxAmount}</span></p>
                    <p className="text-muted-foreground ml-4">{c.whoQualifies}</p>
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="ml-4 flex items-center gap-0.5 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />IRS info</a>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit irs.gov/vita or call 1-800-906-9887 to find certified free tax prep help near you.</p>
        </CardContent>
      )}
    </Card>
  )
}
