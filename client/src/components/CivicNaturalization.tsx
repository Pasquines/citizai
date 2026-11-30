import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Star, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface NaturalizationStep {
  step: number
  title: string
  description: string
  fee?: string
  timeframe?: string
  tip?: string
  url?: string
}

interface CitizenshipResource {
  name: string
  type: "eligibility-check" | "n400-form" | "civics-prep" | "free-classes" | "fee-waiver" | "legal-aid" | "language-help" | "fingerprinting" | "interview-prep"
  description: string
  cost: string
  phone?: string
  url?: string
}

interface CivicNaturalizationProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "eligibility-check": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "n400-form": "border-[#B31942] text-[#B31942]",
  "civics-prep": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "free-classes": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "fee-waiver": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "legal-aid": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "language-help": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  fingerprinting: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "interview-prep": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicNaturalization({ location, language = "en" }: CivicNaturalizationProps) {
  const [data, setData] = useState<{ steps: NaturalizationStep[], resources: CitizenshipResource[], processingTime?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/naturalization", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load naturalization info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-[#B31942]" />
            Path to citizenship &amp; naturalization
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Become a citizen" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.processingTime && (
            <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 text-xs flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <p className="text-amber-700 dark:text-amber-400 font-medium">Current USCIS processing time for N-400: {data.processingTime}</p>
            </div>
          )}

          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Naturalization steps (N-400 process)</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#B31942] text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      <div className="flex flex-wrap gap-3 text-xs mt-0.5">
                        {s.fee && <span className="text-muted-foreground flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{s.fee}</span>}
                        {s.timeframe && <span className="text-muted-foreground flex items-center gap-0.5"><Clock className="h-3 w-3" />{s.timeframe}</span>}
                      </div>
                      {s.tip && <p className="text-foreground dark:text-blue-400 mt-0.5 flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3" />Tip: {s.tip}</p>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline mt-0.5 font-medium"><ExternalLink className="h-3 w-3" />Go here</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free help in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. File N-400 at uscis.gov. Fee waivers (Form I-912) are available if you receive Medicaid, SNAP, or SSI. Practice civics test at uscis.gov/citizenship/find-study-materials-and-resources.</p>
        </CardContent>
      )}
    </Card>
  )
}
