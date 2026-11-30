import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Thermometer, Sparkles, ExternalLink, PhoneCall, CheckCircle2, MapPin, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HeatResource {
  name: string
  type: "cooling-center" | "utility-shutoff-protection" | "ac-assistance" | "emergency-alert" | "check-on-neighbor" | "heat-illness" | "low-income-utility" | "senior-outreach"
  description: string
  eligibility?: string
  hours?: string
  cost: string
  howToAccess: string
  phone?: string
  url?: string
}

interface HeatSafetyTip {
  tip: string
  detail: string
  forGroup?: string
}

interface CivicHeatReliefProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "cooling-center": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "utility-shutoff-protection": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "ac-assistance": "border-[#B31942] text-[#B31942]",
  "emergency-alert": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "check-on-neighbor": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "heat-illness": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "low-income-utility": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "senior-outreach": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicHeatRelief({ location, language = "en" }: CivicHeatReliefProps) {
  const [data, setData] = useState<{ resources: HeatResource[], safetyTips: HeatSafetyTip[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/heat-relief", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load heat relief info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Thermometer className="h-5 w-5 text-amber-600" />
            Heat relief — cooling centers &amp; AC help
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Beat the heat" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.safetyTips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Heat safety tips</p>
              <div className="space-y-1">
                {data.safetyTips.map((t, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <CheckCircle2 className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">{t.tip}{t.forGroup && <Badge variant="outline" className="text-xs border-muted-foreground text-muted-foreground ml-1">{t.forGroup}</Badge>}</p>
                      <p className="text-muted-foreground">{t.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Heat relief in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.eligibility && <p className="text-xs text-muted-foreground"><span className="font-medium">Who:</span> {r.eligibility}</p>}
                    {r.hours && <p className="text-xs text-muted-foreground flex items-center gap-0.5"><Clock className="h-3 w-3" />{r.hours}</p>}
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Access:</span> {r.howToAccess}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Find cooling center</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. During heat emergencies call 311 for the nearest cooling center. LIHEAP's summer cooling assistance helps with AC and utility costs — apply at benefits.gov.</p>
        </CardContent>
      )}
    </Card>
  )
}
