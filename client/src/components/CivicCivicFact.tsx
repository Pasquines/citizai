import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Lightbulb, ChevronRight } from "lucide-react"

const FACTS = [
  "The U.S. Constitution has been amended 27 times. The first 10 amendments are known as the Bill of Rights (1791).",
  "There are 535 members of Congress: 100 senators and 435 representatives.",
  "The Supreme Court has 9 justices, who serve lifetime appointments.",
  "Only 43 of the 46 U.S. presidents were born as U.S. citizens — the first 8 were born as British subjects.",
  "Voter turnout in the 2020 presidential election was 66.8%, the highest since 1900.",
  "The United States has the world's oldest written national constitution still in use, ratified in 1788.",
  "The Electoral College was established in 1787. A candidate needs 270 of 538 electoral votes to win.",
  "The U.S. Capitol building took 34 years to build (1793–1826), and has been expanded several times since.",
  "Citizens can petition the White House online; responses are issued when a petition reaches 100,000 signatures.",
  "Title VII of the Civil Rights Act of 1964 prohibits employment discrimination based on race, color, religion, sex, or national origin.",
  "The Freedom of Information Act (FOIA) allows citizens to request federal agency records.",
  "All bills raising revenue must originate in the House of Representatives, per Article I of the Constitution.",
  "The president can veto legislation, but Congress can override a veto with a two-thirds majority in both chambers.",
  "Grand juries at the federal level have 23 members; a majority (12) must vote to indict.",
  "The U.S. has more than 90,000 units of local government — more than any other nation.",
  "Federal judges are nominated by the president and confirmed by the Senate.",
  "A constitutional amendment requires ratification by three-fourths (38 of 50) of state legislatures.",
  "The Voting Rights Act of 1965 outlawed discriminatory voting practices that had disenfranchised Black Americans.",
  "The U.S. Census is conducted every 10 years and determines congressional district boundaries.",
  "Citizens aged 18+ can register to vote in all 50 states. Automatic registration exists in 20+ states.",
  "The president serves a maximum of two 4-year terms, per the 22nd Amendment (1951).",
  "Executive Orders have the force of law but can be reversed by the next president or struck down by courts.",
  "Federal law requires all citizens 18–25 to register with the Selective Service System.",
  "The U.S. has 50 state governments, each with its own governor, legislature, and court system.",
  "The National Archives preserves over 15 billion pages of government documents and records.",
]

export default function CivicCivicFact() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * FACTS.length))

  return (
    <Card className="border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20">
      <CardContent className="pt-3 pb-3">
        <div className="flex items-start gap-3">
          <Lightbulb className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-1">Civic fact</p>
            <p className="text-sm leading-relaxed">{FACTS[idx]}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIdx(i => (i + 1) % FACTS.length)}
            title="Next fact"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
