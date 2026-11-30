import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HardHat, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WcRight {
  right: string
  detail: string
}

interface WcStep {
  step: number
  title: string
  description: string
  deadline?: string
  url?: string
}

interface WcResource {
  name: string
  type: "state-agency" | "legal-aid" | "ombudsman" | "union" | "medical-provider" | "appeals"
  description: string
  cost: string
  phone?: string
  url?: string
}

interface CivicWorkersCompProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "state-agency": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "legal-aid": "border-[#B31942] text-[#B31942]",
  ombudsman: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  union: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "medical-provider": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  appeals: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

export default function CivicWorkersComp({ location, language = "en" }: CivicWorkersCompProps) {
  const [data, setData] = useState<{ rights: WcRight[], steps: WcStep[], resources: WcResource[], weeklyBenefitRate: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/workers-comp", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load workers' compensation info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HardHat className="h-5 w-5 text-amber-500" />
            Workers' compensation guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.weeklyBenefitRate && (
            <div className="bg-muted/50 rounded-md p-2 text-xs">
              <p className="font-semibold">Benefits in {location}</p>
              <p className="text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5 mt-0.5"><DollarSign className="h-3 w-3" />Weekly benefit rate: {data.weeklyBenefitRate}</p>
            </div>
          )}

          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Your rights if injured at work</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="text-xs">
                    <p className="flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="font-medium">{r.right}</span></p>
                    <p className="text-muted-foreground ml-4">{r.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to file a claim</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      {s.deadline && <p className="text-[#B31942] flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />Deadline: {s.deadline}</p>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-foreground dark:text-blue-400 hover:underline mt-0.5"><ExternalLink className="h-3 w-3" />File claim form</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Help &amp; appeals</p>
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
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. It is illegal for an employer to retaliate against you for filing a workers' comp claim. Contact your state workers' comp board for official guidance.</p>
        </CardContent>
      )}
    </Card>
  )
}
