import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Info, ChevronRight } from "lucide-react"

const FACTS = [
  "The U.S. Constitution has 27 amendments — the first 10, ratified in 1791, are the Bill of Rights.",
  "Voter turnout in the 2020 U.S. presidential election was 66.8% — the highest since 1900.",
  "The Senate has 100 members (2 per state); the House of Representatives has 435.",
  "A U.S. President can serve a maximum of two four-year terms, established by the 22nd Amendment in 1951.",
  "The Supreme Court has 9 justices — a number set by Congress, not the Constitution.",
  "Women did not gain the right to vote nationwide until the 19th Amendment was ratified in 1920.",
  "The Electoral College has 538 electors; a candidate needs 270 to win the presidency.",
  "Puerto Rico, Guam, the U.S. Virgin Islands, American Samoa, and the Northern Mariana Islands are U.S. territories whose residents are citizens but cannot vote in federal elections.",
  "The first U.S. census was conducted in 1790 — it is now required every 10 years by the Constitution.",
  "Congress passes an average of about 300 laws per two-year session, while receiving over 10,000 introduced bills.",
  "Local elections, which most directly affect daily life, typically see turnout rates below 20%.",
  "The 26th Amendment (1971) lowered the national voting age from 21 to 18.",
  "All U.S. House seats are up for election every two years; Senate seats are staggered in thirds every two years.",
  "The Freedom of Information Act (FOIA), passed in 1966, gives citizens the right to request federal records.",
  "Initiative, referendum, and recall powers exist in 24 states, allowing citizens to directly enact or repeal laws.",
]

export default function CivicFunFactBanner() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * FACTS.length))

  return (
    <Card className="border-foreground/20 bg-foreground/5 dark:bg-foreground/10">
      <CardContent className="pt-3 pb-3">
        <div className="flex items-start gap-3">
          <Info className="h-4 w-4 text-foreground dark:text-blue-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <span className="text-xs font-semibold text-foreground dark:text-blue-400 uppercase tracking-wide mr-2">Did you know?</span>
            <span className="text-sm text-foreground">{FACTS[idx]}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIdx(i => (i + 1) % FACTS.length)} title="Next fact">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
