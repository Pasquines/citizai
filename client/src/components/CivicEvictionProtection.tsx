import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, ShieldAlert, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface EvictionStep {
  step: number
  title: string
  description: string
  timeframe?: string
  tenantAction: string
}

interface EvictionResource {
  name: string
  type: "legal-aid" | "mediation" | "emergency-rental" | "tenant-hotline" | "court-selfhelp" | "housing-authority" | "advocacy"
  description: string
  phone?: string
  url?: string
  freeService: boolean
}

interface CivicEvictionProtectionProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "legal-aid": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  mediation: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "emergency-rental": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "tenant-hotline": "border-[#B31942] text-[#B31942]",
  "court-selfhelp": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "housing-authority": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  advocacy: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicEvictionProtection({ location, language = "en" }: CivicEvictionProtectionProps) {
  const [data, setData] = useState<{ steps: EvictionStep[], resources: EvictionResource[], noticePeriod?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/eviction-protection", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load eviction protection info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-500" />
            Eviction protection guide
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
          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-md p-2 text-xs">
            <p className="font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5" />If you receive an eviction notice
            </p>
            <p className="text-muted-foreground mt-0.5">Do not ignore it. You typically have time to respond and resources to help. Act immediately.</p>
            {data.noticePeriod && <p className="font-medium text-amber-700 dark:text-amber-300 mt-0.5 flex items-center gap-1"><CalendarDays className="h-3 w-3" />Notice period in {location}: {data.noticePeriod}</p>}
          </div>

          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">What to do step by step</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title} {s.timeframe && <span className="text-muted-foreground font-normal">({s.timeframe})</span>}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      <p className="text-foreground dark:text-blue-400 flex items-start gap-0.5"><CheckCircle2 className="h-3 w-3 shrink-0 mt-0.5" />{s.tenantAction}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Where to get help</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <div className="flex items-center gap-1 shrink-0">
                        {r.freeService && <span className="text-xs text-green-600 dark:text-green-400 font-medium">Free</span>}
                        <Badge variant="outline" className={`text-xs ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. If facing eviction, contact a tenant legal aid organization immediately — many provide free help.</p>
        </CardContent>
      )}
    </Card>
  )
}
