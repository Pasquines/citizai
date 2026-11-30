import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, DollarSign, Sparkles, ExternalLink, PhoneCall, CheckCircle2, TrendingUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WageInfo {
  topic: string
  type: "state-minimum" | "local-minimum" | "tipped-workers" | "overtime" | "sick-leave" | "pay-stub" | "stolen-wages" | "schedule-notice" | "tip-pooling" | "complaint"
  description: string
  currentRate?: string
  effectiveDate?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicMinimumWageProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "state-minimum": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "local-minimum": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "tipped-workers": "border-[#B31942] text-[#B31942]",
  overtime: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "sick-leave": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "pay-stub": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "stolen-wages": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "schedule-notice": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "tip-pooling": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  complaint: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicMinimumWage({ location, language = "en" }: CivicMinimumWageProps) {
  const [data, setData] = useState<{ wages: WageInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/minimum-wage", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load minimum wage info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600" />
            Minimum wage, overtime &amp; wage theft laws
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your pay rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.wages.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Wage laws &amp; protections in {location}</p>
              <div className="space-y-1.5">
                {data.wages.map((w, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{w.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[w.type]}`}>{w.type.replace(/-/g, " ")}</Badge>
                    </div>
                    {w.currentRate && <p className="text-xs text-green-600 dark:text-green-400 font-bold flex items-center gap-0.5"><TrendingUp className="h-3 w-3" />{w.currentRate}{w.effectiveDate ? ` (as of ${w.effectiveDate})` : ""}</p>}
                    <p className="text-xs text-muted-foreground">{w.description}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{w.howToAccess}</span></p>
                    <p className={`text-xs font-medium ${w.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{w.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {w.phone && <a href={`tel:${w.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{w.phone}</a>}
                      {w.url && <a href={w.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File complaint</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Stolen wages? File with {location} state Labor Department AND the US Department of Labor Wage &amp; Hour Division: dol.gov/agencies/whd or 1-866-487-9243. You can collect back pay + equal amount as penalties. Statute of limitations is 2–3 years.</p>
        </CardContent>
      )}
    </Card>
  )
}
