import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Flame, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface FireSafetyTip {
  category: string
  tips: string[]
}

interface FireResource {
  name: string
  type: "fire-station" | "smoke-detector-program" | "evacuation-plan" | "sprinkler-permit" | "arson-tip" | "burn-permit" | "community-program"
  description: string
  free: boolean
  phone?: string
  url?: string
  address?: string
}

interface CivicFireSafetyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "fire-station": "border-[#B31942] text-[#B31942]",
  "smoke-detector-program": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "evacuation-plan": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "sprinkler-permit": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "arson-tip": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "burn-permit": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "community-program": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

export default function CivicFireSafety({ location, language = "en" }: CivicFireSafetyProps) {
  const [data, setData] = useState<{ tips: FireSafetyTip[], resources: FireResource[], escapeRouteUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/fire-safety", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load fire safety info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-[#B31942]" />
            Fire safety &amp; prevention
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View safety guide" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-[#B31942]/10 dark:bg-[#B31942]/20 rounded-md p-2 text-xs">
            <p className="font-semibold text-[#B31942] flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />Fire emergency: Call 911</p>
            <p className="text-muted-foreground mt-0.5">Get out first, then call. Never go back in for belongings.</p>
          </div>

          {data.tips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Home fire safety checklist</p>
              <div className="space-y-1.5">
                {data.tips.map((cat, i) => (
                  <div key={i}>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{cat.category}</p>
                    {cat.tips.map((tip, ti) => (
                      <p key={ti} className="text-xs flex items-start gap-1 mt-0.5">
                        <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                        <span className="text-muted-foreground">{tip}</span>
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Local fire department resources</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.free && <p className="text-xs text-green-600 dark:text-green-400 font-medium">Free service</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Contact your local fire department for free home fire safety inspections.</p>
        </CardContent>
      )}
    </Card>
  )
}
