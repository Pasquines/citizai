import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Mic, Sparkles, ExternalLink, CalendarDays, MapPin, Video } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface OpenMeeting {
  body: string
  type: "city-council" | "school-board" | "county-board" | "planning-commission" | "water-board" | "port-authority" | "transit-board" | "parks-board" | "library-board" | "health-board"
  nextDate: string
  time: string
  location: string
  virtualOption: boolean
  virtualUrl?: string
  agendaUrl?: string
  minutesUrl?: string
  publicCommentAllowed: boolean
  publicCommentFormat: string
  livestreamUrl?: string
  contactEmail?: string
}

interface CivicOpenMeetingsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "city-council": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "school-board": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "county-board": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "planning-commission": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "water-board": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "port-authority": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "transit-board": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "parks-board": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "library-board": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "health-board": "border-[#B31942] text-[#B31942]",
}

export default function CivicOpenMeetings({ location, language = "en" }: CivicOpenMeetingsProps) {
  const [meetings, setMeetings] = useState<OpenMeeting[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/open-meetings", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setMeetings(data.meetings || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load open meeting schedule", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Mic className="h-5 w-5 text-[#B31942]" />
            Open meetings &amp; public comment
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (meetings) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!meetings && !mutation.isPending ? "View schedule" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && meetings && (
        <CardContent>
          {meetings.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your city or county government website to find upcoming public meeting schedules.</p>
          ) : (
            <div className="space-y-3">
              {meetings.map((m, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{m.body}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[m.type]}`}>{m.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />{m.nextDate} at {m.time}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{m.location}</span>
                    {m.virtualOption && <span className="flex items-center gap-1 text-green-600 dark:text-green-400"><Video className="h-3 w-3" />Virtual option available</span>}
                  </div>
                  {m.publicCommentAllowed && (
                    <p className="text-xs text-foreground dark:text-blue-400 font-medium">Public comment: {m.publicCommentFormat}</p>
                  )}
                  <div className="flex flex-wrap gap-2 text-xs">
                    {m.agendaUrl && <a href={m.agendaUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Agenda</a>}
                    {m.minutesUrl && <a href={m.minutesUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Minutes</a>}
                    {m.livestreamUrl && <a href={m.livestreamUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline"><Video className="h-3 w-3" />Watch live</a>}
                    {m.virtualUrl && <a href={m.virtualUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline"><Video className="h-3 w-3" />Join virtual</a>}
                  </div>
                  {i < meetings.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify meeting dates and times on your government's official website.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
