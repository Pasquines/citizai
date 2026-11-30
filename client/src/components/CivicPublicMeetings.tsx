import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, CalendarCheck, Sparkles, MapPin, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PublicMeeting {
  title: string
  body: string
  date: string
  time: string
  location: string
  virtual: boolean
  agendaUrl?: string
  type: "city-council" | "school-board" | "planning" | "zoning" | "committee" | "town-hall"
}

interface CivicPublicMeetingsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "city-council": "border-[#0A3161] text-[#0A3161] dark:border-blue-400 dark:text-blue-400",
  "school-board": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "planning": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "zoning": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "committee": "border-muted-foreground text-muted-foreground",
  "town-hall": "border-[#B31942] text-[#B31942]",
}

export default function CivicPublicMeetings({ location, language = "en" }: CivicPublicMeetingsProps) {
  const [meetings, setMeetings] = useState<PublicMeeting[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/public-meetings", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setMeetings(data.meetings || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load meeting schedule", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-[#0A3161]" />
            Upcoming public meetings
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (meetings) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!meetings && !mutation.isPending ? "Find meetings" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && meetings && (
        <CardContent>
          {meetings.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-3">No upcoming meetings found. Check your city's official website for schedules.</p>
          ) : (
            <div className="space-y-3">
              {meetings.map((m, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{m.title}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[m.type]}`}>{m.type.replace(/-/g, " ")}</Badge>
                      {m.virtual && <Badge variant="secondary" className="text-xs">Virtual</Badge>}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{m.body}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>{m.date} {m.time && `· ${m.time}`}</span>
                    {m.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0" />{m.location}
                      </span>
                    )}
                  </div>
                  {m.agendaUrl && (
                    <a href={m.agendaUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-[#0A3161] dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />View agenda
                    </a>
                  )}
                  {i < meetings.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">Legislative sessions set by law or official calendars. Add local meetings by importing their calendar.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
