import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Landmark, Sparkles, ExternalLink, CalendarDays, Clock, Mic } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CouncilMeeting {
  body: string
  type: "city-council" | "planning" | "school-board" | "county" | "zoning" | "budget"
  date: string
  time: string
  location: string
  agendaHighlights: string[]
  publicCommentAllowed: boolean
  watchUrl?: string
  agendaUrl?: string
  howToComment: string
}

interface CivicCouncilMeetingsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "city-council": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  planning: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "school-board": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  county: "border-[#B31942] text-[#B31942]",
  zoning: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  budget: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicCouncilMeetings({ location, language = "en" }: CivicCouncilMeetingsProps) {
  const [meetings, setMeetings] = useState<CouncilMeeting[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/council-meetings", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setMeetings(data.meetings || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load meeting info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-foreground" />
            Upcoming public meetings
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (meetings) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!meetings && !mutation.isPending ? "View meetings" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && meetings && (
        <CardContent>
          {meetings.length === 0 ? (
            <p className="text-sm text-muted-foreground">Check your city's website for upcoming council meeting schedules and agendas.</p>
          ) : (
            <div className="space-y-4">
              {meetings.map((m, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{m.body}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[m.type]}`}>{m.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-medium text-foreground"><CalendarDays className="h-3 w-3 text-[#B31942]" />{m.date}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3 shrink-0" />{m.time}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{m.location}</p>
                  {m.agendaHighlights.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-0.5">On the agenda:</p>
                      <ul className="space-y-0.5">
                        {m.agendaHighlights.map((h, hi) => (
                          <li key={hi} className="text-xs text-muted-foreground flex items-start gap-1">
                            <span className="text-foreground shrink-0 mt-0.5">•</span>{h}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {m.publicCommentAllowed && (
                    <p className="text-xs flex items-center gap-1 text-green-600 dark:text-green-400">
                      <Mic className="h-3 w-3" />{m.howToComment}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {m.agendaUrl && <a href={m.agendaUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />View agenda</a>}
                    {m.watchUrl && <a href={m.watchUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Watch live</a>}
                  </div>
                  {i < meetings.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Check your city's official calendar for confirmed meeting dates and agendas.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
