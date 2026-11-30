import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, ShieldX, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface RecoveryStep {
  step: number
  title: string
  description: string
  urgency: "immediate" | "within-days" | "within-weeks"
  url?: string
  phone?: string
}

interface IDTheftResource {
  name: string
  type: "credit-freeze" | "fraud-alert" | "ftc-report" | "irs-pin" | "government-id" | "credit-monitoring" | "legal-aid" | "medical-id-theft" | "child-id-theft"
  description: string
  cost: string
  deadline?: string
  phone?: string
  url?: string
}

interface CivicIdentityTheftProps {
  location: string
  language?: string
}

const URGENCY_COLORS: Record<string, string> = {
  immediate: "border-[#B31942] text-[#B31942]",
  "within-days": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "within-weeks": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

const TYPE_COLORS: Record<string, string> = {
  "credit-freeze": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "fraud-alert": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "ftc-report": "border-[#B31942] text-[#B31942]",
  "irs-pin": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "government-id": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "credit-monitoring": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "legal-aid": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "medical-id-theft": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "child-id-theft": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicIdentityTheft({ location, language = "en" }: CivicIdentityTheftProps) {
  const [data, setData] = useState<{ steps: RecoveryStep[], resources: IDTheftResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/identity-theft", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load identity theft recovery info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldX className="h-5 w-5 text-[#B31942]" />
            Identity theft recovery guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Recovery steps" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Identity theft recovery steps</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <div className="flex-shrink-0 flex flex-col items-center gap-1">
                      <span className="w-5 h-5 rounded-full bg-[#B31942] text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1 flex-wrap">
                        <p className="font-medium">{s.title}</p>
                        <Badge variant="outline" className={`text-xs ${URGENCY_COLORS[s.urgency]}`}>{s.urgency.replace(/-/g, " ")}</Badge>
                      </div>
                      <p className="text-muted-foreground">{s.description}</p>
                      <div className="flex flex-wrap gap-3">
                        {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-0.5 text-[#B31942] hover:underline font-medium"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                        {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Do it now</a>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Protection tools</p>
              <div className="space-y-1">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Act now</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Start your identity theft recovery at identitytheft.gov (FTC) or call 1-877-438-4338. Free credit freezes are your most powerful protection.</p>
        </CardContent>
      )}
    </Card>
  )
}
