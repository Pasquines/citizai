import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Lightbulb, ChevronRight } from "lucide-react"

const TIPS = [
  { tip: "Attend a city council or school board meeting — public comment periods give you a direct voice in local decisions.", action: "Find a meeting" },
  { tip: "Sign up for your city's email alerts to get notified about public hearings, road closures, and emergency notices.", action: "Find local email alerts" },
  { tip: "Write a letter to the editor of your local newspaper — they carry significant weight with local officials.", action: "Find your local paper" },
  { tip: "Contact your representatives during committee hearings — that's when your input has the most influence on legislation.", action: "Check congress.gov" },
  { tip: "Join your local neighborhood association or HOA board — they directly influence zoning, parks, and safety decisions.", action: "Find a neighborhood association" },
  { tip: "Request a copy of your city's annual budget — most are public record and reveal local priorities.", action: "Visit your city website" },
  { tip: "Register as a volunteer poll worker — it pays, helps your community, and gives you deep civic insight.", action: "Visit eac.gov" },
  { tip: "Run for a local board or commission — library boards, planning commissions, and park boards are excellent entry points.", action: "Ask your city clerk" },
  { tip: "File a FOIA request for government records you're curious about — it's your legal right as a citizen.", action: "Visit foia.gov" },
  { tip: "Support a local candidate by canvassing or phone banking — direct voter contact is the most effective form of civic engagement.", action: "Visit USA.gov/campaigns" },
  { tip: "Form or join a civic group focused on a specific local issue — sustained organized advocacy moves city hall.", action: "Check Meetup or Facebook Groups" },
  { tip: "Track how your representative votes on legislation you care about using congress.gov or your state legislature's website.", action: "Visit congress.gov/members" },
]

export default function CivicEngagementTips({ location }: { location?: string }) {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * TIPS.length))
  const tip = TIPS[idx]

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start gap-3">
          <Lightbulb className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
              Civic engagement tip
            </p>
            <p className="text-sm leading-snug mb-2">{tip.tip}</p>
            <p className="text-xs font-medium text-foreground dark:text-blue-400">
              Try it: {idx === 1 && location?.trim() ? `Search "${location.trim()} notify me"` : tip.action}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIdx(i => (i + 1) % TIPS.length)}
            title="Next tip"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
