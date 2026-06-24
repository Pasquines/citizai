import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Lightbulb } from "lucide-react"

const CIVIC_TIPS = [
  {
    tip: "Contact your representative",
    detail: "Calls are more effective than emails. A single constituent phone call counts as representing ~1,000 voter opinions to most offices.",
    tag: "Advocacy",
  },
  {
    tip: "Check your voter registration",
    detail: "Voter rolls are regularly purged. Visit vote.gov to confirm you're still registered — especially after moving.",
    tag: "Voting",
  },
  {
    tip: "Attend a public meeting",
    detail: "City councils, school boards, and zoning commissions all hold public hearings. Your 3-minute comment is on the public record.",
    tag: "Engagement",
  },
  {
    tip: "Sign up for government alerts",
    detail: "Most cities and counties offer free email or text alerts for emergency notices, road closures, and public hearings.",
    tag: "Awareness",
  },
  {
    tip: "Follow the money",
    detail: "OpenSecrets.org shows who funds your representatives. Campaign finance data is public — knowing it makes you a more informed voter.",
    tag: "Transparency",
  },
  {
    tip: "Read the full bill, not just the name",
    detail: "Bill titles can be misleading. Use GovTrack or Congress.gov to read summaries of legislation that affects you.",
    tag: "Legislation",
  },
  {
    tip: "Track local elections too",
    detail: "School board, city council, and water district seats often decide more about your daily life than federal races.",
    tag: "Elections",
  },
  {
    tip: "File a FOIA request",
    detail: "The Freedom of Information Act lets any citizen request government documents. Many states have their own open-records laws too.",
    tag: "Transparency",
  },
  {
    tip: "Join a neighborhood association",
    detail: "Block clubs and neighborhood associations often have direct channels to city departments and local officials.",
    tag: "Community",
  },
  {
    tip: "Know your rights",
    detail: "You have the right to record police in public, observe public meetings, and access most government records. Know your state's specifics.",
    tag: "Rights",
  },
  {
    tip: "Mail your ballot early",
    detail: "If your state allows it, mailing your ballot at least a week before Election Day avoids delays and ensures it's counted.",
    tag: "Voting",
  },
  {
    tip: "Research judges before you vote",
    detail: "Judicial elections are low-turnout but high-impact. Ballotpedia has nonpartisan judicial candidate profiles for most states.",
    tag: "Elections",
  },
  {
    tip: "Write a public comment",
    detail: "Federal agencies are required by law to read public comments on proposed rules. Visit Regulations.gov to weigh in.",
    tag: "Advocacy",
  },
  {
    tip: "Meet your local officials",
    detail: "Many city council members and county commissioners hold regular office hours or town halls. Attendance is almost always free and open.",
    tag: "Engagement",
  },
]

function getTodaysTip() {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  )
  return CIVIC_TIPS[dayOfYear % CIVIC_TIPS.length]
}

export default function CivicTipCard() {
  const tip = getTodaysTip()

  return (
    <Card className="mb-4 border-primary/20 bg-primary/5" data-testid="civic-tip-card">
      <CardContent className="pt-4 pb-3">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
            <Lightbulb className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <p className="text-xs font-semibold text-primary uppercase tracking-wide">Civic tip of the day</p>
              <Badge variant="outline" className="text-xs">{tip.tag}</Badge>
            </div>
            <p className="font-medium text-sm">{tip.tip}</p>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{tip.detail}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
