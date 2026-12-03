import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"

interface CalendarEvent {
  id: string
  title: string
  date: string
  type: string
  jurisdiction: string | null
  url: string | null
  fromReader?: boolean
}

function daysUntil(d: Date): number {
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((d.getTime() - today) / 86400000)
}

const TYPE_COLORS: Record<string, string> = {
  federal: "border-[#B31942] text-[#B31942]",
  state: "border-[#0A3161] text-[#0A3161] dark:border-blue-400 dark:text-blue-400",
  local: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

function Countdown({ days }: { days: number }) {
  if (days < 0) return <span className="text-xs text-muted-foreground italic">Passed</span>
  if (days === 0) return <span className="text-sm font-bold text-[#B31942]">Today!</span>
  return (
    <div className="text-center">
      <span className="text-2xl font-black tabular-nums">{days}</span>
      <span className="text-xs text-muted-foreground ml-1">days</span>
    </div>
  )
}

export default function CivicElectionCountdown() {
  const [, forceUpdate] = useState(0)
  // Elections come from the sourced civic calendar, not AI or a hard-coded list.
  const { data: events = [] } = useQuery<CalendarEvent[]>({ queryKey: ["/api/civic-events"] })

  useEffect(() => {
    const id = setInterval(() => forceUpdate(n => n + 1), 60000)
    return () => clearInterval(id)
  }, [])

  const upcoming = events
    // Events other readers shared aren't official, so they don't count down here.
    .filter(e => e.type === "Election" && !e.fromReader)
    .map(e => ({ name: e.title, date: new Date(e.date), type: e.jurisdiction && e.jurisdiction !== "us" ? "state" : "federal", url: e.url }))
    .filter(e => daysUntil(e.date) >= 0)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, 4)

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center gap-2 mb-3">
          <CalendarDays className="h-5 w-5 text-[#B31942]" />
          <p className="text-sm font-semibold">Election countdowns</p>
        </div>
        <div className="space-y-3">
          {upcoming.length === 0 && <p className="text-xs text-muted-foreground">No upcoming elections on the calendar yet.</p>}
          {upcoming.map((e, i) => {
            const days = daysUntil(e.date)
            return (
              <div key={i} className="flex items-start gap-3">
                <div className="w-14 shrink-0 flex flex-col items-center pt-0.5">
                  <Countdown days={days} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-1.5 flex-wrap mb-0.5">
                    <p className="text-sm font-medium leading-snug">{e.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[e.type]}`}>{e.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {e.date.toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}
                  </p>
                  {e.url && (
                    <a href={e.url} target="_blank" rel="noopener noreferrer" className="citizai-wipe-link text-xs text-muted-foreground">Official source</a>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-3 pt-2 border-t">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7 px-2"
            onClick={() => window.open("https://vote.gov", "_blank", "noopener,noreferrer")}
          >
            Register or check status at vote.gov →
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
