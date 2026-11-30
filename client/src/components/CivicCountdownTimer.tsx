import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Clock } from "lucide-react"

interface CivicEvent {
  label: string
  date: Date
  type: "election" | "deadline" | "filing"
}

// Key civic dates (2026 midterm election year)
const CIVIC_EVENTS: CivicEvent[] = [
  { label: "2026 midterm elections", date: new Date("2026-11-03T00:00:00"), type: "election" },
  { label: "Tax filing deadline", date: new Date("2027-04-15T00:00:00"), type: "deadline" },
  { label: "FAFSA priority deadline", date: new Date("2027-02-01T00:00:00"), type: "filing" },
]

function getNextEvent(): CivicEvent | null {
  const now = new Date()
  return CIVIC_EVENTS.filter(e => e.date > now).sort((a, b) => a.date.getTime() - b.date.getTime())[0] ?? null
}

function formatCountdown(ms: number): { days: number; hours: number; minutes: number } {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  return { days, hours, minutes }
}

const TYPE_COLORS: Record<string, string> = {
  election: "text-[#B31942]",
  deadline: "text-amber-600 dark:text-amber-400",
  filing: "text-purple-600 dark:text-purple-400",
}

export default function CivicCountdownTimer() {
  const [now, setNow] = useState(new Date())
  const event = getNextEvent()

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(interval)
  }, [])

  if (!event) return null

  const ms = event.date.getTime() - now.getTime()
  const { days, hours, minutes } = formatCountdown(ms)
  const color = TYPE_COLORS[event.type] ?? "text-foreground"

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center gap-3">
          <Clock className={`h-5 w-5 shrink-0 ${color}`} />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Countdown: {event.label}
            </p>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className={`text-2xl font-bold ${color}`}>{days}</span>
              <span className="text-sm text-muted-foreground">days</span>
              <span className={`text-lg font-semibold ${color}`}>{hours}h</span>
              <span className={`text-lg font-semibold ${color}`}>{minutes}m</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground text-right shrink-0">
            {event.date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
