import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ForeclosureResource {
  topic: string
  type: "loss-mitigation" | "forbearance" | "loan-modification" | "hud-counselor" | "mediation" | "redemption" | "bankruptcy" | "scam-warning" | "state-program" | "legal-aid"
  description: string
  timeline?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicForeclosurePreventionProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "loss-mitigation": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  forbearance: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "loan-modification": "border-[#B31942] text-[#B31942]",
  "hud-counselor": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  mediation: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  redemption: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  bankruptcy: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "scam-warning": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "state-program": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "legal-aid": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicForeclosurePrevention({ location, language = "en" }: CivicForeclosurePreventionProps) {
  const [data, setData] = useState<{ resources: ForeclosureResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/foreclosure-prevention", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load foreclosure prevention info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-foreground" />
            Foreclosure prevention — options, mediation &amp; legal aid
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Get foreclosure help" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 text-xs">
            <p className="text-amber-700 dark:text-amber-400">Act immediately — most foreclosure options require you to be only 1–3 payments behind. Contact your servicer before missing a payment if possible. A HUD-approved housing counselor is free and can negotiate on your behalf.</p>
          </div>
          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Foreclosure prevention resources in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.timeline && <p className="text-xs text-muted-foreground"><span className="font-medium">Timeline:</span> {r.timeline}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToAccess}</span></p>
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
          <p className="text-xs text-muted-foreground">AI-generated. Free HUD-approved counseling: 1-800-569-4287 or hud.gov/findacounselor. Never pay an upfront fee for foreclosure help — it's likely a scam. CFPB mortgage complaints: consumerfinance.gov or 1-855-411-2372. Beware of "foreclosure rescue" deed transfer scams.</p>
        </CardContent>
      )}
    </Card>
  )
}
