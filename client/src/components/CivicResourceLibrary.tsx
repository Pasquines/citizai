import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { BookOpen, Search, ExternalLink } from "lucide-react"

interface Resource {
  title: string
  url: string
  desc: string
  category: "voting" | "legal" | "housing" | "benefits" | "education" | "immigration" | "business" | "health"
}

const RESOURCES: Resource[] = [
  { title: "USA.gov", url: "https://www.usa.gov", desc: "Official portal for federal government information", category: "voting" },
  { title: "Voter registration (vote.gov)", url: "https://vote.gov", desc: "Check and update your voter registration status", category: "voting" },
  { title: "Congress.gov", url: "https://congress.gov", desc: "Track federal bills, votes, and your legislators", category: "voting" },
  { title: "AskCFPB", url: "https://www.consumerfinance.gov/ask-cfpb/", desc: "Answers to consumer financial questions from CFPB", category: "legal" },
  { title: "HUD housing resources", url: "https://www.hud.gov/topics/rental_assistance", desc: "Federal rental assistance and housing programs", category: "housing" },
  { title: "Benefits.gov", url: "https://www.benefits.gov", desc: "Find government benefits you may be eligible for", category: "benefits" },
  { title: "StudentAid.gov", url: "https://studentaid.gov", desc: "Federal student aid information and applications", category: "education" },
  { title: "USCIS — Immigration forms", url: "https://www.uscis.gov/forms", desc: "Official immigration forms and instructions", category: "immigration" },
  { title: "SBA — Small Business", url: "https://www.sba.gov", desc: "Loans, grants, and guidance for small business owners", category: "business" },
  { title: "HealthCare.gov", url: "https://www.healthcare.gov", desc: "Health insurance marketplace and enrollment", category: "health" },
  { title: "Medicaid / Medicare", url: "https://www.medicare.gov", desc: "Federal health coverage programs", category: "health" },
  { title: "Legal Aid services", url: "https://www.lawhelp.org", desc: "Free and low-cost legal help by state", category: "legal" },
  { title: "SSA — Social Security", url: "https://www.ssa.gov", desc: "Social Security benefits, accounts, and services", category: "benefits" },
  { title: "FAFSA", url: "https://studentaid.gov/h/apply-for-aid/fafsa", desc: "Free Application for Federal Student Aid", category: "education" },
  { title: "IRS Free File", url: "https://www.irs.gov/filing/free-file-do-your-federal-taxes-for-free", desc: "Free federal tax filing for eligible taxpayers", category: "benefits" },
  { title: "SBA Disaster loans", url: "https://www.sba.gov/funding-programs/disaster-assistance", desc: "Federal disaster assistance for individuals and businesses", category: "business" },
]

const CATEGORY_COLORS: Record<string, string> = {
  voting: "border-[#B31942] text-[#B31942]",
  legal: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  housing: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  benefits: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  education: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  immigration: "border-teal-600 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  business: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  health: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

const ALL_CATEGORIES = ["all", "voting", "legal", "housing", "benefits", "education", "immigration", "business", "health"] as const

export default function CivicResourceLibrary() {
  const [query, setQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState<typeof ALL_CATEGORIES[number]>("all")

  const filtered = RESOURCES.filter(r => {
    const matchCat = activeCategory === "all" || r.category === activeCategory
    const matchQ = !query || r.title.toLowerCase().includes(query.toLowerCase()) || r.desc.toLowerCase().includes(query.toLowerCase())
    return matchCat && matchQ
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <BookOpen className="h-5 w-5 text-foreground" />
          Civic resource library
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search resources..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="pl-8 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-2 py-0.5 rounded-full text-xs font-medium border transition-colors ${
                activeCategory === cat
                  ? "bg-secondary text-white border-foreground"
                  : "border-muted-foreground/30 text-muted-foreground hover-elevate"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No resources match your search.</p>
          ) : filtered.map(r => (
            <button
              key={r.url}
              onClick={() => window.open(r.url, "_blank", "noopener,noreferrer")}
              className="w-full flex items-start gap-2 p-2.5 rounded-md border hover-elevate text-left group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="text-sm font-medium">{r.title}</span>
                  <Badge variant="outline" className={`text-xs ${CATEGORY_COLORS[r.category]}`}>{r.category}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{r.desc}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
