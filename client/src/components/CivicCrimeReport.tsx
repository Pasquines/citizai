import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, ShieldCheck, Sparkles, ExternalLink, PhoneCall, AlertTriangle, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ReportMethod {
  name: string
  type: "online" | "phone" | "in-person" | "app" | "anonymous" | "tip-line" | "crime-stoppers"
  description: string
  bestFor: string[]
  anonymous: boolean
  available24_7: boolean
  phone?: string
  url?: string
  appName?: string
}

interface VictimResource {
  name: string
  description: string
  phone?: string
  url?: string
}

interface CivicCrimeReportProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  online: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  phone: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "in-person": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  app: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  anonymous: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "tip-line": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "crime-stoppers": "border-[#B31942] text-[#B31942]",
}

export default function CivicCrimeReport({ location, language = "en" }: CivicCrimeReportProps) {
  const [data, setData] = useState<{ methods: ReportMethod[], victimResources: VictimResource[], policeNonEmergency?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/crime-report", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load crime reporting info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-foreground" />
            How to report a crime
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View guide" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-[#B31942]/10 dark:bg-[#B31942]/20 rounded-md p-2 text-xs">
            <p className="font-semibold text-[#B31942] flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />In an emergency: Call 911</p>
            {data.policeNonEmergency && (
              <p className="mt-0.5 text-muted-foreground">Non-emergency: <a href={`tel:${data.policeNonEmergency}`} className="text-foreground dark:text-blue-400 hover:underline font-medium">{data.policeNonEmergency}</a></p>
            )}
          </div>

          {data.methods.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to report</p>
              <div className="space-y-2">
                {data.methods.map((m, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{m.name}</p>
                      <div className="flex items-center gap-1 shrink-0">
                        {m.anonymous && <span className="text-xs text-green-600 dark:text-green-400 font-medium">Anonymous</span>}
                        {m.available24_7 && <span className="text-xs text-foreground dark:text-blue-400">24/7</span>}
                        <Badge variant="outline" className={`text-xs ${TYPE_COLORS[m.type]}`}>{m.type.replace(/-/g, " ")}</Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{m.description}</p>
                    {m.bestFor.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {m.bestFor.map((b, bi) => (
                          <span key={bi} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <CheckCircle2 className="h-2.5 w-2.5 text-green-500" />{b}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {m.phone && <a href={`tel:${m.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{m.phone}</a>}
                      {m.url && <a href={m.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Report online</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.victimResources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Victim support resources</p>
              <div className="space-y-1.5">
                {data.victimResources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit your local police department's website for official reporting options.</p>
        </CardContent>
      )}
    </Card>
  )
}
