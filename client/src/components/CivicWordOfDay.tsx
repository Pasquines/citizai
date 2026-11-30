import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { BookOpen, ChevronRight, ChevronLeft } from "lucide-react"
import { Button } from "@/components/ui/button"

const CIVIC_WORDS = [
  { term: "Filibuster", definition: "A tactic used in the U.S. Senate to delay or prevent a vote by prolonging debate, typically requiring 60 votes to overcome (cloture).", category: "Legislative" },
  { term: "Cloture", definition: "A procedure to end debate in the Senate and force a vote, requiring 60 of 100 senators to agree.", category: "Legislative" },
  { term: "Gerrymandering", definition: "The manipulation of electoral district boundaries to favor one political party or group over another.", category: "Elections" },
  { term: "Habeas corpus", definition: "A legal right requiring authorities to justify the detention of a person; a foundational protection against unlawful imprisonment.", category: "Rights" },
  { term: "Bicameral", definition: "A legislature with two separate chambers — in the U.S., the House of Representatives and the Senate.", category: "Government" },
  { term: "Quorum", definition: "The minimum number of members of an assembly or committee required to be present to conduct official business.", category: "Legislative" },
  { term: "Appropriations", definition: "The process by which Congress allocates funding for federal government programs and agencies.", category: "Budget" },
  { term: "Veto", definition: "The constitutional power of the President to reject legislation passed by Congress; Congress can override with a 2/3 majority.", category: "Executive" },
  { term: "Constituent", definition: "A citizen represented by an elected official in a specific geographic district or jurisdiction.", category: "Civics" },
  { term: "Referendum", definition: "A direct vote by the electorate on a specific question, proposal, or law — rather than through elected representatives.", category: "Elections" },
  { term: "Eminent domain", definition: "The government's right to seize private property for public use, with compensation paid to the owner.", category: "Rights" },
  { term: "Due process", definition: "The constitutional guarantee that legal proceedings will be fair and that citizens cannot be deprived of rights without fair procedures.", category: "Rights" },
  { term: "Recall election", definition: "A procedure allowing voters to remove an elected official from office before their term ends, typically triggered by a petition.", category: "Elections" },
  { term: "Lobbying", definition: "Organized efforts by individuals or groups to influence government decisions, legislation, or regulations.", category: "Civics" },
  { term: "Redistricting", definition: "The redrawing of electoral district boundaries, typically done every 10 years following the census.", category: "Elections" },
  { term: "Nullification", definition: "The controversial theory that states can invalidate federal laws they deem unconstitutional — historically rejected by the courts.", category: "Government" },
  { term: "Pocket veto", definition: "When the President refuses to sign a bill and Congress adjourns within 10 days — the bill dies without a formal veto.", category: "Executive" },
  { term: "Sunset clause", definition: "A provision in a law that sets an automatic expiration date unless renewed by the legislature.", category: "Legislative" },
  { term: "Ratification", definition: "The formal process of approving or confirming an agreement, amendment, or treaty — e.g., states ratifying constitutional amendments.", category: "Government" },
  { term: "Subpoena", definition: "A legal order requiring a person to appear before a court or legislative body, or to produce documents.", category: "Legal" },
  { term: "Franchise", definition: "The right to vote. Expanding the franchise has been a major theme of American political history.", category: "Elections" },
  { term: "Prorogation", definition: "The suspension of a legislative session without dissolving it, often by executive action.", category: "Legislative" },
  { term: "Line-item veto", definition: "The power to reject specific provisions of a bill while approving the rest. The U.S. Supreme Court struck down the federal version in 1998.", category: "Executive" },
  { term: "Amicus curiae", definition: "Latin for 'friend of the court' — a brief filed by a non-party to offer information or arguments to assist the court.", category: "Legal" },
  { term: "Civil liberties", definition: "Individual rights protected from government interference, such as freedom of speech, religion, and due process.", category: "Rights" },
  { term: "Civil rights", definition: "The rights of citizens to political and social equality, protecting against discrimination by government or private actors.", category: "Rights" },
  { term: "Pork barrel", definition: "Government spending that benefits a specific constituency as a reward for political support, often added to unrelated legislation.", category: "Legislative" },
  { term: "Mandate", definition: "Either the authority claimed by an elected government based on winning an election, or a requirement imposed by government on individuals or entities.", category: "Government" },
  { term: "Bicameralism", definition: "The practice of having a legislature divided into two separate houses or chambers, each with different powers and processes.", category: "Government" },
  { term: "Sequestration", definition: "Automatic spending cuts triggered when the government fails to meet budget targets, reducing spending across many programs.", category: "Budget" },
]

const CATEGORY_COLORS: Record<string, string> = {
  Legislative: "border-blue-500 text-blue-700 dark:border-blue-400 dark:text-blue-400",
  Elections: "border-[#B31942] text-[#B31942]",
  Rights: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  Government: "border-foreground text-foreground dark:border-blue-300 dark:text-blue-300",
  Budget: "border-amber-600 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  Executive: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  Civics: "border-slate-500 text-slate-700 dark:border-slate-400 dark:text-slate-400",
  Legal: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicWordOfDay() {
  const dayIndex = Math.floor(Date.now() / 86400000) % CIVIC_WORDS.length
  const [offset, setOffset] = useState(0)
  const idx = (dayIndex + offset + CIVIC_WORDS.length) % CIVIC_WORDS.length
  const word = CIVIC_WORDS[idx]

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start gap-3">
          <BookOpen className="h-5 w-5 text-foreground mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Civic word of the day
              </span>
              <Badge variant="outline" className={`text-xs ${CATEGORY_COLORS[word.category] || ""}`}>
                {word.category}
              </Badge>
            </div>
            <p className="font-semibold text-base mb-1">{word.term}</p>
            <p className="text-sm text-muted-foreground leading-snug">{word.definition}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOffset(o => o - 1)}
              title="Previous word"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOffset(o => o + 1)}
              title="Next word"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
