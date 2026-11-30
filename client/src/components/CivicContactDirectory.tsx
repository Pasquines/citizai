import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { PhoneCall, ExternalLink, Search, Building } from "lucide-react"

interface GovContact {
  name: string
  role: string
  phone: string
  website: string
  category: "federal" | "courts" | "benefits" | "emergency" | "voting"
}

const CONTACTS: GovContact[] = [
  { name: "White House Comment Line", role: "Executive Branch", phone: "202-456-1111", website: "https://www.whitehouse.gov/contact/", category: "federal" },
  { name: "U.S. Senate Switchboard", role: "Legislative Branch", phone: "202-224-3121", website: "https://www.senate.gov/senators/", category: "federal" },
  { name: "U.S. House Switchboard", role: "Legislative Branch", phone: "202-225-3121", website: "https://www.house.gov/representatives/", category: "federal" },
  { name: "Social Security Administration", role: "Benefits", phone: "1-800-772-1213", website: "https://www.ssa.gov", category: "benefits" },
  { name: "Medicare Helpline", role: "Benefits", phone: "1-800-633-4227", website: "https://www.medicare.gov", category: "benefits" },
  { name: "IRS Taxpayer Assistance", role: "Taxes", phone: "1-800-829-1040", website: "https://www.irs.gov", category: "benefits" },
  { name: "FEMA Disaster Helpline", role: "Emergency", phone: "1-800-621-3362", website: "https://www.fema.gov", category: "emergency" },
  { name: "VA Benefits Hotline", role: "Veterans", phone: "1-800-827-1000", website: "https://www.va.gov", category: "benefits" },
  { name: "CFPB Consumer Helpline", role: "Consumer Protection", phone: "1-855-411-2372", website: "https://www.consumerfinance.gov", category: "federal" },
  { name: "USCIS Contact Center", role: "Immigration", phone: "1-800-375-5283", website: "https://www.uscis.gov", category: "federal" },
  { name: "Vote.gov", role: "Voter Registration", phone: "", website: "https://vote.gov", category: "voting" },
  { name: "Election Assistance Commission", role: "Election Info", phone: "1-866-747-1471", website: "https://www.eac.gov", category: "voting" },
  { name: "Supreme Court Public Info", role: "Judicial Branch", phone: "202-479-3211", website: "https://www.supremecourt.gov", category: "courts" },
  { name: "National Human Trafficking Hotline", role: "Emergency", phone: "1-888-373-7888", website: "https://humantraffickinghotline.org", category: "emergency" },
  { name: "National Suicide Prev. Lifeline", role: "Crisis", phone: "988", website: "https://988lifeline.org", category: "emergency" },
]

const CAT_COLORS: Record<string, string> = {
  federal: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  courts: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  benefits: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  emergency: "border-[#B31942] text-[#B31942]",
  voting: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicContactDirectory() {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<string>("all")

  const filtered = CONTACTS.filter(c => {
    const matchQ = !query || c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.role.toLowerCase().includes(query.toLowerCase())
    const matchF = filter === "all" || c.category === filter
    return matchQ && matchF
  })

  const categories = ["all", "federal", "benefits", "voting", "courts", "emergency"]

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <PhoneCall className="h-5 w-5 text-green-600 dark:text-green-400" />
          Government contact directory
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search contacts..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="pl-8 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {categories.map(cat => (
            <Button
              key={cat}
              variant={filter === cat ? "default" : "outline"}
              size="sm"
              className="text-xs h-7"
              onClick={() => setFilter(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {filtered.map((c, i) => (
            <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-md border">
              <Building className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                  <span className="text-sm font-medium">{c.name}</span>
                  <Badge variant="outline" className={`text-xs ${CAT_COLORS[c.category]}`}>{c.category}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{c.role}</p>
                <div className="flex flex-wrap gap-3 mt-1 text-xs">
                  {c.phone && (
                    <a href={`tel:${c.phone}`} className="text-foreground dark:text-blue-400 flex items-center gap-1 hover:underline">
                      <PhoneCall className="h-3 w-3" />{c.phone}
                    </a>
                  )}
                  {c.website && (
                    <a href={c.website} target="_blank" rel="noopener noreferrer"
                      className="text-foreground dark:text-blue-400 flex items-center gap-1 hover:underline">
                      <ExternalLink className="h-3 w-3" />Website
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-3">No contacts match your search.</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
