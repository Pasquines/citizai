import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Quote, ChevronRight } from "lucide-react"

const QUOTES = [
  { text: "We the People of the United States, in Order to form a more perfect Union...", source: "Preamble to the Constitution, 1787" },
  { text: "Congress shall make no law respecting an establishment of religion, or prohibiting the free exercise thereof; or abridging the freedom of speech, or of the press.", source: "First Amendment, 1791" },
  { text: "A well regulated Militia, being necessary to the security of a free State, the right of the people to keep and bear Arms, shall not be infringed.", source: "Second Amendment, 1791" },
  { text: "No person shall be held to answer for a capital, or otherwise infamous crime, unless on a presentment or indictment of a Grand Jury.", source: "Fifth Amendment, 1791" },
  { text: "In all criminal prosecutions, the accused shall enjoy the right to a speedy and public trial, by an impartial jury.", source: "Sixth Amendment, 1791" },
  { text: "Excessive bail shall not be required, nor excessive fines imposed, nor cruel and unusual punishments inflicted.", source: "Eighth Amendment, 1791" },
  { text: "The powers not delegated to the United States by the Constitution, nor prohibited by it to the States, are reserved to the States respectively, or to the people.", source: "Tenth Amendment, 1791" },
  { text: "All persons born or naturalized in the United States... are citizens of the United States and of the State wherein they reside.", source: "Fourteenth Amendment, Section 1, 1868" },
  { text: "The right of citizens of the United States to vote shall not be denied or abridged by the United States or by any State on account of race, color, or previous condition of servitude.", source: "Fifteenth Amendment, 1870" },
  { text: "The right of citizens of the United States to vote shall not be denied or abridged by the United States or by any State on account of sex.", source: "Nineteenth Amendment, 1920" },
  { text: "The right of citizens of the United States, who are eighteen years of age or older, to vote shall not be denied or abridged by the United States or by any State on account of age.", source: "Twenty-Sixth Amendment, 1971" },
  { text: "No law, varying the compensation for the services of the Senators and Representatives, shall take effect, until an election of Representatives shall have intervened.", source: "Twenty-Seventh Amendment, 1992" },
  { text: "Government of the people, by the people, for the people, shall not perish from the earth.", source: "Abraham Lincoln, Gettysburg Address, 1863" },
  { text: "The ballot is stronger than the bullet.", source: "Abraham Lincoln" },
  { text: "Ask not what your country can do for you — ask what you can do for your country.", source: "John F. Kennedy, Inaugural Address, 1961" },
]

export default function CivicConstitutionQuote() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * QUOTES.length))
  const q = QUOTES[idx]

  return (
    <Card className="border-foreground/20 bg-gradient-to-br from-foreground/5 to-[#B31942]/5 dark:from-foreground/10 dark:to-[#B31942]/10">
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start gap-3">
          <Quote className="h-5 w-5 text-[#B31942] shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm italic leading-relaxed mb-1">"{q.text}"</p>
            <p className="text-xs text-muted-foreground font-medium">— {q.source}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIdx(i => (i + 1) % QUOTES.length)}
            title="Next quote"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
