import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Building, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PlanningTool {
  topic: string
  type: "general-plan" | "zoning-appeal" | "variance" | "conditional-use" | "environmental-review" | "public-comment" | "historic-preservation" | "density-bonus" | "annexation" | "planning-commission"
  description: string
  localProcess?: string
  howToParticipate: string
  cost: string
  url?: string
  phone?: string
}

interface CivicUrbanPlanningProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "general-plan": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "zoning-appeal": "border-[#B31942] text-[#B31942]",
  variance: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "conditional-use": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "environmental-review": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "public-comment": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "historic-preservation": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "density-bonus": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  annexation: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "planning-commission": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicUrbanPlanning({ location, language = "en" }: CivicUrbanPlanningProps) {
  const [data, setData] = useState<{ tools: PlanningTool[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/urban-planning", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load urban planning info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Building className="h-5 w-5 text-foreground" />
            Urban planning &amp; zoning — shape your neighborhood
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Shape your city" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.tools.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Urban planning participation in {location}</p>
              <div className="space-y-1.5">
                {data.tools.map((t, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{t.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[t.type]}`}>{t.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{t.description}</p>
                    {t.localProcess && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {t.localProcess}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Participate:</span> {t.howToParticipate}</span></p>
                    <p className={`text-xs font-medium ${t.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{t.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {t.phone && <a href={`tel:${t.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{t.phone}</a>}
                      {t.url && <a href={t.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn / comment</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Planning Commission meetings are open to the public — anyone can speak during public comment. Your city's General Plan is the master blueprint for development. Search your city's name + "planning department" or "zoning map" to find your local zoning. Neighbors have legal standing to appeal land use decisions that impact them.</p>
        </CardContent>
      )}
    </Card>
  )
}
