import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Eye, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Clock, FileText } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface FOIAStep {
  step: number
  title: string
  description: string
  deadline?: string
  url?: string
}

interface TransparencyResource {
  name: string
  type: "foia-portal" | "state-open-records" | "spending-database" | "lobbying-disclosure" | "campaign-finance" | "court-records" | "property-records" | "meeting-minutes" | "whistleblower"
  description: string
  whatYouCanAccess: string
  cost: string
  responseTime?: string
  url?: string
  phone?: string
}

interface CivicGovTransparencyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "foia-portal": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "state-open-records": "border-[#B31942] text-[#B31942]",
  "spending-database": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "lobbying-disclosure": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "campaign-finance": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "court-records": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "property-records": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "meeting-minutes": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  whistleblower: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicGovTransparency({ location, language = "en" }: CivicGovTransparencyProps) {
  const [data, setData] = useState<{ steps: FOIAStep[], resources: TransparencyResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/gov-transparency", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load government transparency info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-foreground" />
            Government transparency &amp; open records
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Access public records" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to file a FOIA / public records request</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      {s.deadline && <p className="text-muted-foreground flex items-center gap-0.5"><Clock className="h-3 w-3" />Agency must respond in: {s.deadline}</p>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline mt-0.5 font-medium"><ExternalLink className="h-3 w-3" />Submit request</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Public records databases</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs flex items-start gap-1"><FileText className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Access:</span> {r.whatYouCanAccess}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className={`font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</span>
                      {r.responseTime && <span className="text-muted-foreground flex items-center gap-0.5"><Clock className="h-3 w-3" />{r.responseTime}</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Open</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Federal agencies must respond to FOIA requests within 20 business days. Visit foia.gov or muckrock.com for FOIA filing assistance.</p>
        </CardContent>
      )}
    </Card>
  )
}
