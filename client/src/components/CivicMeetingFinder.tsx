import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, ExternalLink, Calendar } from "lucide-react"

interface MeetingResource {
  name: string
  url: string
  desc: string
  type: "city" | "county" | "school" | "state" | "federal"
}

const MEETING_RESOURCES: MeetingResource[] = [
  { name: "MuniCode (city codes & agendas)", url: "https://library.municode.com", desc: "Search city council agendas and meeting minutes", type: "city" },
  { name: "PACER (federal court)", url: "https://www.pacer.gov", desc: "Federal court case filings and hearings", type: "federal" },
  { name: "School board meeting finder", url: "https://www.nsba.org/find-your-local-school-board", desc: "Find your local school board contact and schedule", type: "school" },
  { name: "Open States (state legislature)", url: "https://openstates.org", desc: "State legislature bills, committee hearings, votes", type: "state" },
  { name: "National Association of Counties", url: "https://www.naco.org/find-your-county", desc: "Find your county government and board of supervisors", type: "county" },
  { name: "Congress committee hearings", url: "https://www.congress.gov/committee-activity/hearings", desc: "Watch or read transcripts of federal committee hearings", type: "federal" },
]

const TYPE_COLORS: Record<string, string> = {
  city: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  county: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  school: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  state: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  federal: "border-[#B31942] text-[#B31942]",
}

export default function CivicMeetingFinder() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Calendar className="h-5 w-5 text-foreground" />
          Find public meetings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {MEETING_RESOURCES.map(r => (
          <button
            key={r.url}
            onClick={() => window.open(r.url, "_blank", "noopener,noreferrer")}
            className="w-full flex items-start gap-2 p-2.5 rounded-md border hover-elevate text-left group"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                <span className="text-sm font-medium">{r.name}</span>
                <Badge variant="outline" className={`text-xs ${TYPE_COLORS[r.type]}`}>{r.type}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{r.desc}</p>
            </div>
            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        ))}
      </CardContent>
    </Card>
  )
}
