import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Cpu, Sparkles, ExternalLink, Star, Users, Globe } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CivicTool {
  name: string
  type: "transparency" | "participation" | "petition" | "budget-tracking" | "legislation" | "contact-reps" | "open-data" | "meeting-alerts" | "mapping" | "accountability"
  description: string
  bestFor: string
  platform: "web" | "mobile" | "both"
  cost: string
  url: string
  openSource?: boolean
}

interface CivicTechCategory {
  category: string
  tools: string[]
}

interface CivicCivicTechProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  transparency: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  participation: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  petition: "border-[#B31942] text-[#B31942]",
  "budget-tracking": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  legislation: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "contact-reps": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "open-data": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "meeting-alerts": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  mapping: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  accountability: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicCivicTech({ location, language = "en" }: CivicCivicTechProps) {
  const [data, setData] = useState<{ tools: CivicTool[], tip?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/civic-tech", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load civic tech tools", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-foreground" />
            Civic tech tools for participation
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore tools" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.tip && (
            <p className="text-xs text-muted-foreground bg-muted/40 rounded-md p-2">{data.tip}</p>
          )}

          {data.tools.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Best civic tools for {location} residents</p>
              <div className="space-y-1.5">
                {data.tools.map((t, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{t.name}</p>
                      <div className="flex gap-1 flex-wrap">
                        <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[t.type]}`}>{t.type.replace(/-/g, " ")}</Badge>
                        {t.openSource && <Badge variant="outline" className="text-xs border-green-600 text-green-700 dark:border-green-400 dark:text-green-400">Open source</Badge>}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{t.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span><span className="font-medium">Best for:</span> {t.bestFor}</span>
                      <span className={t.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : ""}>{t.cost}</span>
                      <span className="flex items-center gap-0.5">{t.platform === "both" ? <><Globe className="h-3 w-3" />Web + mobile</> : t.platform === "mobile" ? "Mobile" : <><Globe className="h-3 w-3" />Web</>}</span>
                    </div>
                    <a href={t.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline text-xs font-medium"><ExternalLink className="h-3 w-3" />Try it now</a>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. These tools help you track legislation, contact representatives, monitor government spending, and participate in local governance more effectively.</p>
        </CardContent>
      )}
    </Card>
  )
}
