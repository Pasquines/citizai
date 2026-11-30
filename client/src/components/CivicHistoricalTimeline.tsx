import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { History, ChevronDown, ChevronUp } from "lucide-react"

interface HistoryEvent {
  year: number
  event: string
  significance: string
  category: "legislation" | "court" | "election" | "rights" | "founding"
}

const EVENTS: HistoryEvent[] = [
  { year: 1776, event: "Declaration of Independence adopted", significance: "The 13 colonies declared independence from Britain, establishing the principles of liberty and self-governance.", category: "founding" },
  { year: 1787, event: "Constitutional Convention drafts U.S. Constitution", significance: "Delegates in Philadelphia created the world's oldest surviving written national constitution.", category: "founding" },
  { year: 1791, event: "Bill of Rights ratified", significance: "First 10 amendments codified individual rights including free speech, religion, and due process.", category: "rights" },
  { year: 1803, event: "Marbury v. Madison — judicial review established", significance: "Supreme Court claimed the power to invalidate laws conflicting with the Constitution.", category: "court" },
  { year: 1865, event: "13th Amendment abolishes slavery", significance: "Formally ended the institution of slavery throughout the United States following the Civil War.", category: "rights" },
  { year: 1868, event: "14th Amendment — equal protection", significance: "Granted citizenship to all born in the U.S. and guaranteed equal protection under the law.", category: "rights" },
  { year: 1870, event: "15th Amendment — voting rights for Black men", significance: "Prohibited denying the vote based on race or color, though enforcement was often blocked by state laws.", category: "rights" },
  { year: 1913, event: "17th Amendment — direct election of senators", significance: "Shifted U.S. Senate elections from state legislatures to direct popular vote.", category: "legislation" },
  { year: 1920, event: "19th Amendment — women's suffrage", significance: "Granted women the constitutional right to vote after decades of organized advocacy.", category: "rights" },
  { year: 1944, event: "Korematsu v. United States", significance: "Supreme Court upheld Japanese American internment — later widely recognized as a grave constitutional error.", category: "court" },
  { year: 1954, event: "Brown v. Board of Education", significance: "Supreme Court unanimously ruled racial segregation in public schools unconstitutional.", category: "court" },
  { year: 1964, event: "Civil Rights Act signed into law", significance: "Outlawed discrimination based on race, color, religion, sex, or national origin in employment and public places.", category: "legislation" },
  { year: 1965, event: "Voting Rights Act", significance: "Banned discriminatory voting practices used to disenfranchise Black voters in the South.", category: "legislation" },
  { year: 1971, event: "26th Amendment lowers voting age to 18", significance: "Ratified amid Vietnam War protests; extended voting rights to those old enough to serve in the military.", category: "rights" },
  { year: 2010, event: "Citizens United v. FEC", significance: "Supreme Court ruled political spending is protected speech, opening unlimited corporate campaign spending.", category: "court" },
  { year: 2015, event: "Obergefell v. Hodges", significance: "Supreme Court ruled same-sex couples have a constitutional right to marry nationwide.", category: "court" },
]

const CAT_COLORS: Record<string, string> = {
  founding: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  legislation: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  court: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  rights: "border-[#B31942] text-[#B31942]",
  election: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicHistoricalTimeline() {
  const [expanded, setExpanded] = useState<number | null>(null)
  const [showAll, setShowAll] = useState(false)

  const displayed = showAll ? EVENTS : EVENTS.slice(0, 6)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <History className="h-5 w-5 text-[#B31942]" />
          U.S. civic history timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />
          <div className="space-y-3">
            {displayed.map((e, i) => (
              <div key={i} className="flex gap-4 pl-0 relative">
                <div className="flex-shrink-0 w-10 flex flex-col items-center">
                  <div className="h-2.5 w-2.5 rounded-full bg-secondary dark:bg-blue-400 mt-1.5 z-10 relative" />
                </div>
                <div className="flex-1 min-w-0 pb-1">
                  <button
                    onClick={() => setExpanded(expanded === i ? null : i)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start gap-2 flex-wrap mb-0.5">
                      <span className="text-xs font-bold text-[#B31942] shrink-0">{e.year}</span>
                      <span className="text-sm font-medium leading-snug flex-1">{e.event}</span>
                      <Badge variant="outline" className={`text-xs shrink-0 ${CAT_COLORS[e.category]}`}>{e.category}</Badge>
                    </div>
                  </button>
                  {expanded === i && (
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{e.significance}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-3 w-full text-xs"
          onClick={() => setShowAll(v => !v)}
        >
          {showAll ? <><ChevronUp className="h-3.5 w-3.5 mr-1" />Show less</> : <><ChevronDown className="h-3.5 w-3.5 mr-1" />Show all {EVENTS.length} events</>}
        </Button>
      </CardContent>
    </Card>
  )
}
