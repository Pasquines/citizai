import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, CalendarDays, Sparkles, MapPin, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ElectionEvent {
  name: string
  type: "primary" | "general" | "special" | "runoff" | "local"
  date: string
  registrationDeadline: string
  earlyVotingStart?: string
  offices: string[]
  location: string
  infoUrl?: string
}

interface CivicElectionCalendarProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  primary: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  general: "border-[#0A3161] text-[#0A3161] dark:border-blue-400 dark:text-blue-400",
  special: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  runoff: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  local: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicElectionCalendar({ location, language = "en" }: CivicElectionCalendarProps) {
  const [events, setEvents] = useState<ElectionEvent[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/elections", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setEvents(data.elections || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load election calendar", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-[#B31942]" />
            Upcoming elections
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (events) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!events && !mutation.isPending ? "View elections" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && events && (
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-3">No upcoming elections found. Check vote.gov for your state's schedule.</p>
          ) : (
            <div className="space-y-3">
              {events.map((e, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{e.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[e.type]}`}>{e.type}</Badge>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="h-3 w-3 shrink-0" />Election day: <span className="font-medium text-foreground">{e.date}</span>
                  </div>
                  {e.earlyVotingStart && (
                    <p className="text-xs text-muted-foreground">Early voting starts: {e.earlyVotingStart}</p>
                  )}
                  {e.registrationDeadline && <p className="text-xs"><span className="font-medium text-[#B31942]">Registration deadline:</span> <span className="text-muted-foreground">{e.registrationDeadline}</span></p>}
                  <div className="flex items-start gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0 mt-0.5" />
                    <span>{e.offices.join(" · ")}</span>
                  </div>
                  {e.infoUrl && (
                    <a href={e.infoUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-[#0A3161] dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Election info
                    </a>
                  )}
                  {i < events.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">From official calendars and election offices. Each date links to its source.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
