import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Newspaper, Sparkles, ExternalLink, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CivicJournalismTool {
  name: string
  type: "foia" | "public-records" | "data-portal" | "watchdog" | "community-news" | "fact-check" | "transparency" | "local-journalism"
  description: string
  bestFor: string[]
  url: string
  free: boolean
  difficulty: "easy" | "moderate" | "advanced"
}

interface CivicCitizenJournalismProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  foia: "border-[#B31942] text-[#B31942]",
  "public-records": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "data-portal": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  watchdog: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "community-news": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "fact-check": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  transparency: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "local-journalism": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "text-green-600 dark:text-green-400",
  moderate: "text-amber-600 dark:text-amber-400",
  advanced: "text-[#B31942]",
}

export default function CivicCitizenJournalism({ location, language = "en" }: CivicCitizenJournalismProps) {
  const [tools, setTools] = useState<CivicJournalismTool[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/citizen-journalism", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setTools(data.tools || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load journalism tools", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-amber-500" />
            Citizen journalism tools
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (tools) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!tools && !mutation.isPending ? "View tools" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && tools && (
        <CardContent>
          {tools.length === 0 ? (
            <p className="text-sm text-muted-foreground">Use FOIA Machine (muckrock.com) to file public records requests and hold government accountable.</p>
          ) : (
            <div className="space-y-3">
              {tools.map((t, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{t.name}</p>
                    <div className="flex gap-1 shrink-0 flex-wrap items-center">
                      {t.free && <span className="text-xs text-green-600 dark:text-green-400 font-medium">Free</span>}
                      <span className={`text-xs font-medium ${DIFFICULTY_COLORS[t.difficulty]}`}>{t.difficulty}</span>
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[t.type]}`}>{t.type.replace(/-/g, " ")}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                  {t.bestFor.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-0.5">Best for:</p>
                      <div className="flex flex-wrap gap-1">
                        {t.bestFor.map((b, bi) => (
                          <span key={bi} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <CheckCircle2 className="h-2.5 w-2.5 text-green-500" />{b}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <a href={t.url} target="_blank" rel="noopener noreferrer" className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Visit {t.name}</a>
                  {i < tools.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. All government records requests require proper FOIA/public records procedures.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
