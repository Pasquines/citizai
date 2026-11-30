import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { upcomingDeadlinesResponseSchema } from "@/lib/aiResponse"
import { Loader2, AlarmClock, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CivicDeadline {
  name: string
  date: string
  category: "voting" | "tax" | "benefits" | "filing" | "permits"
  description: string
  actionUrl?: string
}

interface CivicUpcomingDeadlinesProps {
  location: string
  language?: string
}

const CATEGORY_COLORS: Record<string, string> = {
  voting: "border-[#B31942] text-[#B31942]",
  tax: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  benefits: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  filing: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  permits: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicUpcomingDeadlines({ location, language = "en" }: CivicUpcomingDeadlinesProps) {
  const [deadlines, setDeadlines] = useState<CivicDeadline[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/upcoming-deadlines", { location, language })
      const parsed = upcomingDeadlinesResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete deadlines response")
      return parsed.data
    },
    onMutate: () => { setDeadlines(null); setExpanded(false) },
    onSuccess: (data) => {
      setDeadlines(data.deadlines || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load deadlines", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <AlarmClock className="h-5 w-5 text-amber-500" />
            Upcoming civic deadlines
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (deadlines) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!deadlines && !mutation.isPending ? "Check deadlines" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && deadlines && (
        <CardContent>
          {deadlines.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming deadlines found.</p>
          ) : (
            <div className="space-y-3">
              {deadlines.map((d, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{d.name}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${CATEGORY_COLORS[d.category] ?? ""}`}>{d.category}</Badge>
                      <Badge variant="secondary" className="text-xs">{d.date}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{d.description}</p>
                  {d.actionUrl && (
                    <a href={d.actionUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-foreground dark:text-blue-400 underline">
                      Take action →
                    </a>
                  )}
                  {i < deadlines.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">Dates are approximate. Verify official sources before acting.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
