import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HeartPulse, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface NaloxoneSource {
  name: string
  type: "pharmacy-otc" | "health-dept" | "harm-reduction" | "community-org" | "mobile-van" | "online-mail" | "syringe-program"
  description: string
  cost: string
  requiresPrescription: boolean
  address?: string
  hours?: string
  phone?: string
  url?: string
}

interface OpioidFact {
  fact: string
  detail: string
}

interface CivicNaloxoneProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "pharmacy-otc": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "health-dept": "border-[#B31942] text-[#B31942]",
  "harm-reduction": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "community-org": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "mobile-van": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "online-mail": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "syringe-program": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicNaloxone({ location, language = "en" }: CivicNaloxoneProps) {
  const [data, setData] = useState<{ sources: NaloxoneSource[], overdoseFacts: OpioidFact[], emergencyNote: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/naloxone", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load naloxone access info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-[#B31942]" />
            Naloxone &amp; overdose prevention
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find naloxone" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-[#B31942]/10 dark:bg-[#B31942]/20 rounded-md p-2 text-xs">
            <p className="font-semibold text-[#B31942] flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />Overdose emergency — call 911 immediately</p>
            {data.emergencyNote && <p className="text-muted-foreground mt-0.5">{data.emergencyNote}</p>}
          </div>

          {data.sources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Where to get naloxone in {location}</p>
              <div className="space-y-1.5">
                {data.sources.map((s, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{s.name}</p>
                      <div className="flex gap-1 flex-wrap">
                        <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[s.type]}`}>{s.type.replace(/-/g, " ")}</Badge>
                        {!s.requiresPrescription && <Badge variant="outline" className="text-xs border-green-600 text-green-700 dark:border-green-400 dark:text-green-400">No Rx needed</Badge>}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.description}</p>
                    <p className={`text-xs font-medium ${s.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{s.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {s.address && <span className="flex items-center gap-0.5"><MapPin className="h-3 w-3" />{s.address}</span>}
                      {s.hours && <span>{s.hours}</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get naloxone</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.overdoseFacts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Overdose response steps</p>
              {data.overdoseFacts.map((f, i) => (
                <div key={i} className="flex gap-2 text-xs mb-1">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#B31942] text-white flex items-center justify-center font-bold text-xs">{i + 1}</span>
                  <div>
                    <p className="font-medium">{f.fact}</p>
                    <p className="text-muted-foreground">{f.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit nextdistro.org or NEXT Harm Reduction for mailed naloxone. Many states have Good Samaritan laws protecting those who call 911 for overdoses.</p>
        </CardContent>
      )}
    </Card>
  )
}
