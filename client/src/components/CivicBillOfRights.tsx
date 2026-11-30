import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Scale, ChevronDown, ChevronUp } from "lucide-react"

const AMENDMENTS = [
  { num: 1, label: "Speech, Religion, Press, Assembly, Petition", summary: "Congress shall make no law respecting an establishment of religion, or prohibiting the free exercise thereof; or abridging the freedom of speech, or of the press; or the right of the people peaceably to assemble, and to petition the Government for a redress of grievances." },
  { num: 2, label: "Right to Bear Arms", summary: "A well regulated Militia, being necessary to the security of a free State, the right of the people to keep and bear Arms, shall not be infringed." },
  { num: 3, label: "Quartering of Soldiers", summary: "No Soldier shall, in time of peace be quartered in any house, without the consent of the Owner, nor in time of war, but in a manner to be prescribed by law." },
  { num: 4, label: "Search and Seizure", summary: "Protects against unreasonable searches and seizures. Warrants must be judicially sanctioned and supported by probable cause." },
  { num: 5, label: "Rights of Accused — Grand Jury, Double Jeopardy, Self-Incrimination, Due Process", summary: "No person shall be held to answer for a capital crime unless on a presentment of a Grand Jury; nor be put twice in jeopardy for the same offense; nor be compelled to be a witness against himself; nor be deprived of life, liberty, or property, without due process of law." },
  { num: 6, label: "Right to a Fair Trial", summary: "Guarantees the right to a speedy and public trial by an impartial jury, to be informed of charges, to confront witnesses, and to have counsel for defense." },
  { num: 7, label: "Jury Trial in Civil Cases", summary: "In suits at common law where the value in controversy exceeds twenty dollars, the right of trial by jury shall be preserved." },
  { num: 8, label: "Bail, Fines, Cruel Punishment", summary: "Excessive bail shall not be required, nor excessive fines imposed, nor cruel and unusual punishments inflicted." },
  { num: 9, label: "Rights Retained by the People", summary: "The enumeration in the Constitution of certain rights shall not be construed to deny or disparage others retained by the people." },
  { num: 10, label: "States' Rights", summary: "Powers not delegated to the United States by the Constitution, nor prohibited by it to the States, are reserved to the States respectively, or to the people." },
]

export default function CivicBillOfRights() {
  const [expanded, setExpanded] = useState(false)
  const [openNum, setOpenNum] = useState<number | null>(null)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-foreground" />
            Bill of Rights — quick reference
          </div>
          <Button variant="ghost" size="sm" onClick={() => setExpanded(v => !v)}>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {expanded ? "Collapse" : "Expand"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && (
        <CardContent className="space-y-2">
          {AMENDMENTS.map((a) => (
            <div key={a.num}>
              <button
                className="w-full flex items-start gap-3 text-left py-2 hover-elevate rounded-md px-1"
                onClick={() => setOpenNum(openNum === a.num ? null : a.num)}
              >
                <Badge variant="outline" className="shrink-0 text-xs font-bold border-foreground text-foreground w-7 justify-center">
                  {a.num}
                </Badge>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-snug">{a.label}</p>
                  {openNum === a.num && (
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{a.summary}</p>
                  )}
                </div>
                {openNum === a.num ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                )}
              </button>
            </div>
          ))}
        </CardContent>
      )}
    </Card>
  )
}
