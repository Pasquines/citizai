import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HeartPulse, Sparkles, ExternalLink, PhoneCall, Clock, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TreatmentResource {
  name: string
  type: "detox" | "inpatient" | "outpatient" | "mat" | "peer-support" | "harm-reduction" | "naloxone" | "sober-living" | "family-support" | "hotline"
  description: string
  accepts: string[]
  waitTime?: string
  cost: string
  phone: string
  url?: string
  address?: string
  hours?: string
  crisis: boolean
}

interface CivicSubstanceAbuseProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  detox: "border-[#B31942] text-[#B31942]",
  inpatient: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  outpatient: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  mat: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "peer-support": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "harm-reduction": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  naloxone: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "sober-living": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "family-support": "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  hotline: "border-red-600 text-red-700 dark:border-red-400 dark:text-red-400",
}

export default function CivicSubstanceAbuse({ location, language = "en" }: CivicSubstanceAbuseProps) {
  const [resources, setResources] = useState<TreatmentResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/substance-abuse", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load treatment resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-purple-500" />
            Substance use &amp; recovery
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find help" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          <div className="bg-[#B31942]/10 dark:bg-[#B31942]/20 rounded-md p-2 mb-3 text-xs">
            <p className="font-semibold text-[#B31942] flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />National helpline (free, 24/7)</p>
            <a href="tel:18006624357" className="font-bold text-[#B31942] hover:underline">1-800-662-4357</a>
            <span className="text-muted-foreground"> — SAMHSA treatment referral line</span>
          </div>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call SAMHSA at 1-800-662-4357 or visit findtreatment.gov to locate local treatment programs.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{r.name}</p>
                      {r.crisis && <p className="text-xs text-[#B31942] font-medium flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />24/7 crisis line</p>}
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.accepts.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.accepts.map((a, ai) => <span key={ai} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{a}</span>)}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={r.cost === "Free" || r.cost.includes("sliding") ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>{r.cost}</span>
                    {r.waitTime && <span className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Wait: {r.waitTime}</span>}
                    {r.hours && <span className="text-muted-foreground">{r.hours}</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. For emergencies call 911. SAMHSA: 1-800-662-4357.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
