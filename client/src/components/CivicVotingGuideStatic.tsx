import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Vote, ExternalLink, CheckCircle } from "lucide-react"

const STEPS = [
  {
    step: "1",
    title: "Register to vote",
    desc: "Check your registration status or register online at vote.gov. Deadlines vary by state — many require 15–30 days before an election.",
    link: "https://vote.gov",
    linkText: "Register at vote.gov",
    tip: "You can update your registration after moving to a new address.",
  },
  {
    step: "2",
    title: "Find your polling place",
    desc: "Your polling place may change depending on your current address. Look it up before Election Day to avoid confusion.",
    link: "https://www.vote.gov/find-my-state/",
    linkText: "Find your polling place",
    tip: "Polling places can change between elections — always verify.",
  },
  {
    step: "3",
    title: "Get your ballot",
    desc: "You can vote in person on Election Day, during early voting periods, or by mail (where available). Check your state's options.",
    link: "https://www.ncsl.org/elections-and-campaigns/absentee-and-early-voting",
    linkText: "Early & mail voting options",
    tip: "Apply for a mail ballot early — deadlines are weeks before Election Day.",
  },
  {
    step: "4",
    title: "Research candidates & issues",
    desc: "Look up candidates on official ballot guides. Review your full ballot — many offices and measures are easy to overlook.",
    link: "https://ballotpedia.org",
    linkText: "Research on Ballotpedia",
    tip: "Down-ballot races (school board, judges) often have more local impact.",
  },
  {
    step: "5",
    title: "What to bring",
    desc: "ID requirements vary by state. Many states require a photo ID; others accept a utility bill or signature. Check your state's rules.",
    link: "https://www.ncsl.org/elections-and-campaigns/voter-id",
    linkText: "Check your state's ID law",
    tip: "Bring any required ID even in states that don't mandate it — it speeds things up.",
  },
  {
    step: "6",
    title: "After you vote",
    desc: "Track your mail ballot, check if your vote was counted, and share your experience to encourage others.",
    link: "https://www.usa.gov/absentee-voting",
    linkText: "Track your ballot",
    tip: "Post on social media to inspire others — 'I voted' posts have been shown to increase turnout.",
  },
]

export default function CivicVotingGuideStatic() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Vote className="h-5 w-5 text-[#B31942]" />
          Voting step-by-step guide
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {STEPS.map((s, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex-shrink-0">
                <div className="h-7 w-7 rounded-full bg-[#B31942] text-white flex items-center justify-center text-xs font-bold">
                  {s.step}
                </div>
              </div>
              <div className="flex-1 min-w-0 pb-3 border-b last:border-0 last:pb-0">
                <p className="text-sm font-semibold mb-0.5">{s.title}</p>
                <p className="text-xs text-muted-foreground mb-1.5">{s.desc}</p>
                <div className="flex items-start gap-2 flex-wrap">
                  <a href={s.link} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-foreground dark:text-blue-400 hover:underline">
                    <ExternalLink className="h-3 w-3" />{s.linkText}
                  </a>
                </div>
                <div className="flex items-start gap-1.5 mt-1.5">
                  <CheckCircle className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground italic">{s.tip}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
