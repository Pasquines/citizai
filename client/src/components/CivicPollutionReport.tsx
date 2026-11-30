import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Wind, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PollutionResource {
  name: string
  type: "report-pollution" | "air-quality" | "toxic-sites" | "superfund" | "industrial-permits" | "right-to-know" | "environmental-justice" | "health-impact" | "legal-help"
  description: string
  whatYouCanDo: string
  phone?: string
  url?: string
}

interface PollutionFact {
  fact: string
  detail: string
  risk: "high" | "medium" | "low"
}

interface CivicPollutionReportProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "report-pollution": "border-[#B31942] text-[#B31942]",
  "air-quality": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "toxic-sites": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  superfund: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "industrial-permits": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "right-to-know": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "environmental-justice": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "health-impact": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "legal-help": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

const RISK_COLORS: Record<string, string> = {
  high: "border-[#B31942] text-[#B31942]",
  medium: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  low: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicPollutionReport({ location, language = "en" }: CivicPollutionReportProps) {
  const [data, setData] = useState<{ resources: PollutionResource[], localFacts: PollutionFact[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/pollution-report", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load pollution info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Wind className="h-5 w-5 text-sky-500" />
            Pollution reporting &amp; environmental health
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check my area" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.localFacts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Environmental health context for {location}</p>
              <div className="space-y-1">
                {data.localFacts.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <Badge variant="outline" className={`text-xs shrink-0 mt-0.5 ${RISK_COLORS[f.risk]}`}>{f.risk}</Badge>
                    <div>
                      <p className="font-medium">{f.fact}</p>
                      <p className="text-muted-foreground">{f.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Report &amp; investigate pollution</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">What you can do:</span> {r.whatYouCanDo}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Go</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Report urgent pollution emergencies to the EPA's 24-hour hotline at 1-800-424-8802. Use EPA's EJScreen at ejscreen.epa.gov for environmental justice data.</p>
        </CardContent>
      )}
    </Card>
  )
}
