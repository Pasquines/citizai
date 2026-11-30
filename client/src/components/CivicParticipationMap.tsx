import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Map, ExternalLink } from "lucide-react"

interface MapLink {
  label: string
  url: string
  desc: string
  category: "voting" | "meetings" | "data" | "contact"
}

const MAP_LINKS: MapLink[] = [
  {
    label: "Find my polling place",
    url: "https://www.vote.gov/polling-place",
    desc: "Official polling location finder",
    category: "voting",
  },
  {
    label: "District finder",
    url: "https://www.house.gov/representatives/find-your-representative",
    desc: "Find your U.S. House representative",
    category: "contact",
  },
  {
    label: "Senate district map",
    url: "https://www.senate.gov/senators/senators-contact.htm",
    desc: "Locate and contact your senators",
    category: "contact",
  },
  {
    label: "Public meetings near me",
    url: "https://www.municode.com",
    desc: "Local government codes and meetings",
    category: "meetings",
  },
  {
    label: "Census data explorer",
    url: "https://data.census.gov",
    desc: "Demographics and community data",
    category: "data",
  },
  {
    label: "USASpending.gov",
    url: "https://www.usaspending.gov",
    desc: "See how federal money is spent near you",
    category: "data",
  },
]

const CATEGORY_BADGES: Record<string, string> = {
  voting: "border-[#B31942] text-[#B31942]",
  meetings: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  data: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  contact: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicParticipationMap() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Map className="h-5 w-5 text-foreground" />
          Civic participation tools
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-2 sm:grid-cols-2">
          {MAP_LINKS.map((link) => (
            <button
              key={link.url}
              onClick={() => window.open(link.url, "_blank", "noopener,noreferrer")}
              className="flex items-start gap-2 p-2.5 rounded-md border hover-elevate text-left group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="text-sm font-medium leading-snug">{link.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-xs ${CATEGORY_BADGES[link.category]}`}>
                    {link.category}
                  </Badge>
                  <span className="text-xs text-muted-foreground truncate">{link.desc}</span>
                </div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
