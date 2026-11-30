import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Brain, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DivertionCourt {
  name: string
  type: "mental-health-court" | "drug-court" | "veterans-court" | "community-court" | "crisis-intervention" | "competency-restoration" | "jail-diversion" | "restorative-justice"
  description: string
  eligibility: string
  outcome: string
  howToApply: string
  phone?: string
  url?: string
}

interface CrisisResource {
  name: string
  description: string
  available: string
  cost: string
  phone?: string
  url?: string
}

interface CivicMentalHealthCourtProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "mental-health-court": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "drug-court": "border-[#B31942] text-[#B31942]",
  "veterans-court": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "community-court": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "crisis-intervention": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "competency-restoration": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "jail-diversion": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "restorative-justice": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicMentalHealthCourt({ location, language = "en" }: CivicMentalHealthCourtProps) {
  const [data, setData] = useState<{ courts: DivertionCourt[], crisisResources: CrisisResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/mental-health-court", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load mental health court info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            Mental health courts &amp; diversion programs
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find alternatives" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-purple-50 dark:bg-purple-950/30 rounded-md p-2 text-xs">
            <p className="text-purple-700 dark:text-purple-400 font-medium">Treatment courts offer alternatives to incarceration for people with mental health or substance use conditions. Successful completion typically results in charges reduced or dismissed.</p>
          </div>

          {data.courts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Diversion &amp; treatment courts in {location}</p>
              <div className="space-y-1.5">
                {data.courts.map((c, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{c.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[c.type]}`}>{c.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{c.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Who qualifies:</span> {c.eligibility}</p>
                    <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3" />Outcome: {c.outcome}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {c.howToApply}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{c.phone}</a>}
                      {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.crisisResources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Crisis &amp; mental health resources</p>
              <div className="space-y-1">
                {data.crisisResources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span>{r.available}</span>
                      <span className={r.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : ""}>{r.cost}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. In a mental health crisis call 988 (Suicide & Crisis Lifeline) or text HOME to 741741. For court diversion, ask your public defender about eligibility.</p>
        </CardContent>
      )}
    </Card>
  )
}
