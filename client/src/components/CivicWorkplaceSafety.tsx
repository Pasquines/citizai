import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HardHat, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SafetyRight {
  right: string
  type: "osha-right" | "hazard-report" | "ppe" | "heat-safety" | "retaliation" | "inspection" | "training" | "workers-comp" | "whistleblower" | "state-plan"
  description: string
  howToExercise: string
  cost: string
  url?: string
  phone?: string
}

interface CivicWorkplaceSafetyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "osha-right": "border-[#B31942] text-[#B31942]",
  "hazard-report": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  ppe: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "heat-safety": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  retaliation: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  inspection: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  training: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "workers-comp": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  whistleblower: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "state-plan": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicWorkplaceSafety({ location, language = "en" }: CivicWorkplaceSafetyProps) {
  const [data, setData] = useState<{ rights: SafetyRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/workplace-safety", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load workplace safety info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HardHat className="h-5 w-5 text-amber-600" />
            Workplace safety rights — OSHA, hazards &amp; heat
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your safety rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">OSHA &amp; workplace safety rights in {location}</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.right}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to use:</span> {r.howToExercise}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File complaint</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. OSHA confidential complaint: osha.gov/workers/file-complaint or 1-800-321-OSHA. You cannot be fired for reporting safety violations — retaliation must be reported within 30 days. {location} may have a state OSHA plan with stronger protections.</p>
        </CardContent>
      )}
    </Card>
  )
}
