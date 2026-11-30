import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileText, ChevronDown, ChevronUp } from "lucide-react"

interface Amendment {
  number: string
  name: string
  year: number
  summary: string
  fullText: string
  category: "civil-rights" | "government-structure" | "bill-of-rights" | "expansion"
}

const AMENDMENTS: Amendment[] = [
  { number: "1", name: "Freedom of Speech, Press, Religion, Assembly, Petition", year: 1791, summary: "Prohibits Congress from abridging freedom of speech, press, religion, peaceful assembly, or the right to petition government.", fullText: "Congress shall make no law respecting an establishment of religion, or prohibiting the free exercise thereof; or abridging the freedom of speech, or of the press; or the right of the people peaceably to assemble, and to petition the Government for a redress of grievances.", category: "bill-of-rights" },
  { number: "2", name: "Right to Bear Arms", year: 1791, summary: "Protects the right of the people to keep and bear arms.", fullText: "A well regulated Militia, being necessary to the security of a free State, the right of the people to keep and bear Arms, shall not be infringed.", category: "bill-of-rights" },
  { number: "4", name: "Search and Seizure", year: 1791, summary: "Protects against unreasonable searches and seizures; requires probable cause for warrants.", fullText: "The right of the people to be secure in their persons, houses, papers, and effects, against unreasonable searches and seizures, shall not be violated, and no Warrants shall issue, but upon probable cause, supported by Oath or affirmation, and particularly describing the place to be searched, and the persons or things to be seized.", category: "bill-of-rights" },
  { number: "5", name: "Due Process, Double Jeopardy, Self-Incrimination", year: 1791, summary: "Protects against self-incrimination, double jeopardy, and guarantees due process of law.", fullText: "No person shall be held to answer for a capital, or otherwise infamous crime, unless on a presentment or indictment of a Grand Jury... nor shall any person be subject for the same offence to be twice put in jeopardy of life or limb; nor shall be compelled in any criminal case to be a witness against himself; nor be deprived of life, liberty, or property, without due process of law...", category: "bill-of-rights" },
  { number: "13", name: "Abolition of Slavery", year: 1865, summary: "Abolished slavery and involuntary servitude, except as punishment for a crime.", fullText: "Neither slavery nor involuntary servitude, except as a punishment for crime whereof the party shall have been duly convicted, shall exist within the United States, or any place subject to their jurisdiction.", category: "civil-rights" },
  { number: "14", name: "Equal Protection and Due Process", year: 1868, summary: "Defines citizenship, guarantees equal protection under the law, and due process to all persons.", fullText: "All persons born or naturalized in the United States, and subject to the jurisdiction thereof, are citizens of the United States and of the State wherein they reside. No State shall make or enforce any law which shall abridge the privileges or immunities of citizens of the United States; nor shall any State deprive any person of life, liberty, or property, without due process of law; nor deny to any person within its jurisdiction the equal protection of the laws.", category: "civil-rights" },
  { number: "15", name: "Voting Rights — Race", year: 1870, summary: "Prohibits denying the right to vote based on race, color, or previous condition of servitude.", fullText: "The right of citizens of the United States to vote shall not be denied or abridged by the United States or by any State on account of race, color, or previous condition of servitude.", category: "civil-rights" },
  { number: "19", name: "Voting Rights — Sex", year: 1920, summary: "Guarantees women the right to vote.", fullText: "The right of citizens of the United States to vote shall not be denied or abridged by the United States or by any State on account of sex.", category: "civil-rights" },
  { number: "22", name: "Presidential Term Limits", year: 1951, summary: "Limits the president to two terms in office.", fullText: "No person shall be elected to the office of the President more than twice, and no person who has held the office of President, or acted as President, for more than two years of a term to which some other person was elected President shall be elected to the office of the President more than once.", category: "government-structure" },
  { number: "26", name: "Voting Age — 18", year: 1971, summary: "Lowers the voting age to 18 years old.", fullText: "The right of citizens of the United States, who are eighteen years of age or older, to vote shall not be denied or abridged by the United States or by any State on account of age.", category: "expansion" },
]

const CAT_COLORS: Record<string, string> = {
  "bill-of-rights": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "civil-rights": "border-[#B31942] text-[#B31942]",
  "government-structure": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "expansion": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicAmendmentTracker() {
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <FileText className="h-5 w-5 text-foreground" />
          Key constitutional amendments
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
          {AMENDMENTS.map(a => (
            <div key={a.number} className="border rounded-md">
              <button
                onClick={() => setExpanded(expanded === a.number ? null : a.number)}
                className="w-full flex items-start gap-2.5 p-2.5 text-left hover-elevate rounded-md"
              >
                <div className="flex-shrink-0 h-7 w-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">
                  {a.number}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 flex-wrap mb-0.5">
                    <span className="text-sm font-medium leading-snug">{a.name}</span>
                    <Badge variant="outline" className={`text-xs shrink-0 ${CAT_COLORS[a.category]}`}>{a.year}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{a.summary}</p>
                </div>
                {expanded === a.number ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                )}
              </button>
              {expanded === a.number && (
                <div className="px-3 pb-3 pt-1 border-t bg-muted/20 rounded-b-md">
                  <p className="text-xs leading-relaxed italic text-muted-foreground">"{a.fullText}"</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
