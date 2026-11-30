import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Users, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VisitationRight {
  right: string
  authority: string
  detail: string
}

interface VisitationResource {
  name: string
  type: "visit-scheduling" | "video-visit" | "phone-call" | "mail-rules" | "money-transfer" | "family-support" | "reentry-planning" | "legal-call" | "grievance"
  description: string
  howToUse: string
  cost: string
  phone?: string
  url?: string
}

interface CivicPrisonVisitationProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "visit-scheduling": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "video-visit": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "phone-call": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "mail-rules": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "money-transfer": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "family-support": "border-[#B31942] text-[#B31942]",
  "reentry-planning": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "legal-call": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  grievance: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicPrisonVisitation({ location, language = "en" }: CivicPrisonVisitationProps) {
  const [data, setData] = useState<{ rights: VisitationRight[], resources: VisitationResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/prison-visitation", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load prison visitation info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-foreground" />
            Incarcerated family — visits, calls &amp; rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Stay connected" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Incarcerated person rights</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">{r.right} <Badge variant="outline" className="text-xs border-foreground text-foreground dark:border-blue-400 dark:text-blue-400 ml-1">{r.authority}</Badge></p>
                      <p className="text-muted-foreground">{r.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to stay connected in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToUse}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Family members have legal rights to contact incarcerated loved ones. File complaints about excessive call rates with the FCC. Prison Policy Initiative at prisonpolicy.org provides advocacy resources.</p>
        </CardContent>
      )}
    </Card>
  )
}
