import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, ExternalLink } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"

interface PartyInfo {
  name: string
  shortName: string
  color: string
  website: string
  founded: string
  ideology: string
  description: string
}

const PARTIES: PartyInfo[] = [
  {
    name: "Democratic Party",
    shortName: "D",
    color: "bg-secondary text-white",
    website: "https://www.democrats.org",
    founded: "1828",
    ideology: "Center-left, liberal",
    description: "One of two major parties; generally supports social programs, environmental regulation, and civil rights expansion.",
  },
  {
    name: "Republican Party",
    shortName: "R",
    color: "bg-[#B31942] text-white",
    website: "https://www.gop.com",
    founded: "1854",
    ideology: "Center-right, conservative",
    description: "One of two major parties; generally supports lower taxes, limited government, and traditional values.",
  },
  {
    name: "Libertarian Party",
    shortName: "L",
    color: "bg-amber-500 text-white",
    website: "https://www.lp.org",
    founded: "1971",
    ideology: "Libertarian",
    description: "Third largest party; supports minimal government, individual liberty, and free markets.",
  },
  {
    name: "Green Party",
    shortName: "G",
    color: "bg-green-600 text-white",
    website: "https://www.gp.org",
    founded: "1991",
    ideology: "Left-wing, eco-socialist",
    description: "Focuses on environmental issues, social justice, and grassroots democracy.",
  },
  {
    name: "Constitution Party",
    shortName: "C",
    color: "bg-purple-600 text-white",
    website: "https://www.constitutionparty.com",
    founded: "1992",
    ideology: "Far-right, paleoconservative",
    description: "Advocates for strict constitutional interpretation and limited federal government.",
  },
  {
    name: "Forward Party",
    shortName: "F",
    color: "bg-indigo-500 text-white",
    website: "https://www.forwardparty.com",
    founded: "2021",
    ideology: "Centrist, reform-focused",
    description: "Newer party focused on electoral reform, ranked-choice voting, and pragmatic solutions.",
  },
]

export default function CivicPartyFinder() {
  const ui = useInterfaceCopy()
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
          {ui("U.S. political parties", "Partidos políticos de EE. UU.")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {PARTIES.map(p => (
            <button
              key={p.shortName}
              onClick={() => window.open(p.website, "_blank", "noopener,noreferrer")}
              className="w-full flex items-start gap-3 p-2.5 rounded-md border hover-elevate text-left group"
            >
              <div className={`flex-shrink-0 h-7 w-7 rounded flex items-center justify-center text-xs font-bold ${p.color}`}>
                {p.shortName}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="text-sm font-medium">{p.name}</span>
                  <Badge variant="outline" className="text-xs">{ui("Est.", "Fundado en")} {p.founded}</Badge>
                </div>
                <p className="text-xs text-muted-foreground italic mb-0.5">{p.ideology}</p>
                <p className="text-xs text-muted-foreground">{p.description}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
