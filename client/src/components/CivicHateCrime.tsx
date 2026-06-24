import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, AlertOctagon, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Shield } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HateCrimeResource {
  topic: string
  type: "definition" | "report-police" | "report-fbi" | "victim-services" | "legal-remedies" | "civil-rights" | "bias-incident" | "state-law" | "anti-hate-org" | "prevention"
  description: string
  stateProtection?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicHateCrimeProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  definition: "border-[#0A3161] text-[#0A3161] dark:border-blue-400 dark:text-blue-400",
  "report-police": "border-[#B31942] text-[#B31942]",
  "report-fbi": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "victim-services": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "legal-remedies": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "civil-rights": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "bias-incident": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "state-law": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "anti-hate-org": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  prevention: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicHateCrime({ location, language = "en" }: CivicHateCrimeProps) {
  const [data, setData] = useState<{ resources: HateCrimeResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/hate-crime", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load hate crime resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertOctagon className="h-5 w-5 text-[#B31942]" />
            Hate crimes — reporting, laws &amp; victim support
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Get info &amp; report" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-red-50 dark:bg-red-950/30 rounded-md p-2 text-xs">
            <p className="text-[#B31942]">If you are in immediate danger, call 911. Hate crimes are prosecuted more severely than similar crimes — report to both local police AND the FBI.</p>
          </div>
          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Hate crime laws &amp; resources in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateProtection && <p className="text-xs text-muted-foreground"><span className="font-medium">{location} law:</span> {r.stateProtection}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToAccess}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-[#0A3161] dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Report / learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. FBI hate crime reporting: tips.fbi.gov. DOJ Civil Rights Division: 1-800-552-6843. ADL: adl.org. ACLU: aclu.org. Stop AAPI Hate: stopaapihate.org. You can report anonymously in many jurisdictions.</p>
        </CardContent>
      )}
    </Card>
  )
}
