import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, CalendarHeart, Sparkles, ExternalLink, MapPin, Clock, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CommunityEvent {
  name: string
  type: "festival" | "town-hall" | "farmers-market" | "cleanup" | "cultural" | "sports" | "civic-meeting"
  date: string
  time?: string
  location: string
  description: string
  cost: string
  organizer: string
  url?: string
}

interface CivicCommunityEventsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  festival: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  "town-hall": "border-[#0A3161] text-[#0A3161] dark:border-blue-400 dark:text-blue-400",
  "farmers-market": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  cleanup: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  cultural: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  sports: "border-[#B31942] text-[#B31942]",
  "civic-meeting": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicCommunityEvents({ location, language = "en" }: CivicCommunityEventsProps) {
  const [events, setEvents] = useState<CommunityEvent[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/community-events", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setEvents(data.events || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load community events", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <CalendarHeart className="h-5 w-5 text-pink-500" />
            Community events
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (events) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!events && !mutation.isPending ? "Find events" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && events && (
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">Check Eventbrite, Nextdoor, or your city's website for local events.</p>
          ) : (
            <div className="space-y-3">
              {events.map((e, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{e.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[e.type]}`}>{e.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{e.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <Clock className="h-3 w-3 text-[#B31942]" />{e.date}{e.time ? ` · ${e.time}` : ""}
                    </span>
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" />{e.location}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {e.organizer && <span className="flex items-center gap-1"><Users className="h-3 w-3 shrink-0" />{e.organizer}</span>}
                    {e.cost && <span className={e.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : ""}>{e.cost}</span>}
                  </div>
                  {e.url && (
                    <a href={e.url} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-[#0A3161] dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Event details
                    </a>
                  )}
                  {i < events.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">Civic holidays and community days from law and their organizers. Import a local calendar for more.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
