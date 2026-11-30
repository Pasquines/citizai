import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Map, Sparkles, ExternalLink, PhoneCall, CheckCircle2, BarChart2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface RedistrictingInfo {
  topic: string
  type: "what-is-it" | "who-draws-maps" | "independent-commission" | "racial-gerrymandering" | "legal-challenge" | "public-comment" | "census-connection" | "state-process" | "federal-standard" | "advocacy"
  description: string
  stateContext?: string
  howToEngage: string
  url?: string
  phone?: string
}

interface CivicGerrymanderingProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "what-is-it": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "who-draws-maps": "border-[#B31942] text-[#B31942]",
  "independent-commission": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "racial-gerrymandering": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "legal-challenge": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "public-comment": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "census-connection": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "state-process": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "federal-standard": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  advocacy: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicGerrymandering({ location, language = "en" }: CivicGerrymanderingProps) {
  const [data, setData] = useState<{ info: RedistrictingInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/gerrymandering", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load redistricting info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Map className="h-5 w-5 text-foreground" />
            Gerrymandering &amp; redistricting — how maps shape your vote
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Understand redistricting" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Redistricting &amp; gerrymandering in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateContext && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateContext}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to engage:</span> {item.howToEngage}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn / act</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Redistricting Data Hub: redistrictingdatahub.org. All About Redistricting: redistricting.lls.edu. ACLU Redistricting Project: aclu.org/redistricting. Racial gerrymandering that dilutes minority votes is illegal under the Voting Rights Act (Section 2). Next major redistricting cycle follows the 2030 Census.</p>
        </CardContent>
      )}
    </Card>
  )
}
