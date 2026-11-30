import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Landmark, ExternalLink, Search } from "lucide-react"

interface Agency {
  name: string
  acronym: string
  url: string
  desc: string
  category: "executive" | "independent" | "legislative" | "judicial"
}

const AGENCIES: Agency[] = [
  { name: "Environmental Protection Agency", acronym: "EPA", url: "https://www.epa.gov", desc: "Environmental protection and regulations", category: "executive" },
  { name: "Federal Bureau of Investigation", acronym: "FBI", url: "https://www.fbi.gov", desc: "Federal law enforcement and national security", category: "executive" },
  { name: "Social Security Administration", acronym: "SSA", url: "https://www.ssa.gov", desc: "Social Security benefits and accounts", category: "independent" },
  { name: "Internal Revenue Service", acronym: "IRS", url: "https://www.irs.gov", desc: "Federal tax collection and enforcement", category: "executive" },
  { name: "Dept. of Housing and Urban Development", acronym: "HUD", url: "https://www.hud.gov", desc: "Housing assistance and urban development", category: "executive" },
  { name: "Dept. of Education", acronym: "DOE", url: "https://www.ed.gov", desc: "Federal education policy and student aid", category: "executive" },
  { name: "Dept. of Veterans Affairs", acronym: "VA", url: "https://www.va.gov", desc: "Benefits and services for veterans", category: "executive" },
  { name: "Dept. of Labor", acronym: "DOL", url: "https://www.dol.gov", desc: "Worker rights, wages, and workplace safety", category: "executive" },
  { name: "Consumer Financial Protection Bureau", acronym: "CFPB", url: "https://www.consumerfinance.gov", desc: "Consumer financial protection and complaints", category: "independent" },
  { name: "Federal Trade Commission", acronym: "FTC", url: "https://www.ftc.gov", desc: "Consumer protection and antitrust enforcement", category: "independent" },
  { name: "Centers for Medicare & Medicaid Services", acronym: "CMS", url: "https://www.cms.gov", desc: "Medicare, Medicaid, and ACA programs", category: "executive" },
  { name: "U.S. Citizenship and Immigration Services", acronym: "USCIS", url: "https://www.uscis.gov", desc: "Immigration applications and citizenship", category: "executive" },
  { name: "Small Business Administration", acronym: "SBA", url: "https://www.sba.gov", desc: "Small business loans, grants, and resources", category: "executive" },
  { name: "Office of Personnel Management", acronym: "OPM", url: "https://www.opm.gov", desc: "Federal employment and civil service", category: "executive" },
  { name: "Government Accountability Office", acronym: "GAO", url: "https://www.gao.gov", desc: "Congressional watchdog and auditing agency", category: "legislative" },
  { name: "Congressional Budget Office", acronym: "CBO", url: "https://www.cbo.gov", desc: "Nonpartisan federal budget analysis", category: "legislative" },
  { name: "Federal Emergency Management Agency", acronym: "FEMA", url: "https://www.fema.gov", desc: "Disaster response and emergency management", category: "executive" },
  { name: "Centers for Disease Control", acronym: "CDC", url: "https://www.cdc.gov", desc: "Public health research and guidance", category: "executive" },
]

const CAT_COLORS: Record<string, string> = {
  executive: "border-[#B31942] text-[#B31942]",
  independent: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  legislative: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  judicial: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicGovAgencyGuide() {
  const [query, setQuery] = useState("")
  const filtered = AGENCIES.filter(a =>
    !query || a.name.toLowerCase().includes(query.toLowerCase()) ||
    a.acronym.toLowerCase().includes(query.toLowerCase()) ||
    a.desc.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Landmark className="h-5 w-5 text-foreground" />
          Federal agency directory
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search agencies..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="pl-8 text-sm"
          />
        </div>
        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {filtered.map(a => (
            <button
              key={a.url}
              onClick={() => window.open(a.url, "_blank", "noopener,noreferrer")}
              className="w-full flex items-start gap-2.5 p-2.5 rounded-md border hover-elevate text-left group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="text-sm font-bold text-foreground dark:text-blue-400">{a.acronym}</span>
                  <span className="text-sm">{a.name}</span>
                  <Badge variant="outline" className={`text-xs ${CAT_COLORS[a.category]}`}>{a.category}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{a.desc}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
