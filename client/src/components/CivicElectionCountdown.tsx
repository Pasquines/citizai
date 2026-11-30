import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Election {
  name: string
  date: Date
  type: "federal" | "state" | "local"
  registrationDeadline?: Date
  voteByMailDeadline?: Date
}

function daysUntil(d: Date): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const target = new Date(d)
  target.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - now.getTime()) / 86400000)
}

const ELECTIONS: Election[] = [
  {
    name: "2026 U.S. Midterm Elections",
    date: new Date("2026-11-03"),
    type: "federal",
    registrationDeadline: new Date("2026-10-04"),
    voteByMailDeadline: new Date("2026-10-24"),
  },
  {
    name: "2026 Primary Election season",
    date: new Date("2026-06-02"),
    type: "federal",
    registrationDeadline: new Date("2026-05-04"),
  },
  {
    name: "2028 Presidential Election",
    date: new Date("2028-11-07"),
    type: "federal",
    registrationDeadline: new Date("2028-10-09"),
  },
]

const TYPE_COLORS: Record<string, string> = {
  federal: "border-[#B31942] text-[#B31942]",
  state: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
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

  useEffect(() => {
    const id = setInterval(() => forceUpdate(n => n + 1), 60000)
    return () => clearInterval(id)
  }, [])

  const upcoming = ELECTIONS.filter(e => daysUntil(e.date) >= 0).sort((a, b) => daysUntil(a.date) - daysUntil(b.date))

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center gap-2 mb-3">
          <CalendarDays className="h-5 w-5 text-[#B31942]" />
          <p className="text-sm font-semibold">Election countdowns</p>
        </div>
        <div className="space-y-3">
          {upcoming.map((e, i) => {
            const days = daysUntil(e.date)
            const regDays = e.registrationDeadline ? daysUntil(e.registrationDeadline) : null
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
                    {e.date.toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric", year: "numeric" })}
                  </p>
                  {regDays !== null && regDays >= 0 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                      Registration deadline: {regDays} days ({e.registrationDeadline!.toLocaleDateString("en-US", { month: "short", day: "numeric" })})
                    </p>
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
