import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, ShieldAlert, Sparkles, ExternalLink, PhoneCall, AlertTriangle, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CrimePrevData {
  policeDistrict: string
  nonEmergencyLine?: string
  onlineTipLine?: string
  codeEnforcement?: string
  programs: Array<{
    name: string
    type: "neighborhood-watch" | "cpted" | "diversion" | "restorative" | "youth" | "domestic-violence" | "cyber"
    description: string
    phone?: string
    url?: string
  }>
  localTips: string[]
  reportingGuide: Array<{ situation: string; contact: string; number: string }>
}

interface CivicCrimePreventionProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "neighborhood-watch": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  cpted: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  diversion: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  restorative: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  youth: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "domestic-violence": "border-[#B31942] text-[#B31942]",
  cyber: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicCrimePrevention({ location, language = "en" }: CivicCrimePreventionProps) {
  const [data, setData] = useState<CrimePrevData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/crime-prevention", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load crime prevention info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-500" />
            Crime prevention &amp; safety
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-muted rounded-md p-2 text-xs">
            <p className="font-semibold mb-0.5">{data.policeDistrict}</p>
            <div className="flex flex-wrap gap-3">
              {data.nonEmergencyLine && <a href={`tel:${data.nonEmergencyLine}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />Non-emergency: {data.nonEmergencyLine}</a>}
              {data.onlineTipLine && <a href={data.onlineTipLine} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Submit tip online</a>}
            </div>
          </div>

          {data.reportingGuide.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5 text-amber-500" />Who to call</p>
              <div className="space-y-0.5">
                {data.reportingGuide.map((r, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{r.situation}</span>
                    <a href={`tel:${r.number}`} className="text-foreground dark:text-blue-400 hover:underline font-medium">{r.contact}: {r.number}</a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Prevention programs</p>
              <div className="space-y-2">
                {data.programs.map((prog, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{prog.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[prog.type]}`}>{prog.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{prog.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {prog.phone && <a href={`tel:${prog.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{prog.phone}</a>}
                      {prog.url && <a href={prog.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.localTips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5 flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" />Safety tips for this area</p>
              <ul className="space-y-0.5">
                {data.localTips.map((tip, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-green-500 shrink-0 mt-0.5">•</span>{tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Always call 911 for emergencies.</p>
        </CardContent>
      )}
    </Card>
  )
}
