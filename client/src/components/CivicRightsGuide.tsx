import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Shield, ChevronDown, ChevronUp } from "lucide-react"

const RIGHTS = [
  {
    title: "Your right to vote",
    category: "voting",
    summary: "Every U.S. citizen 18+ has the right to vote in federal elections. States manage registration. You cannot be denied the vote based on race, color, national origin, sex, or age (if 18+). The Voting Rights Act (1965) and its amendments protect against discriminatory voting practices.",
    links: [{ label: "Check registration", url: "https://vote.gov" }],
  },
  {
    title: "Your right to free speech",
    category: "speech",
    summary: "The First Amendment protects speech from government censorship. This covers political speech, protests, and petitioning officials. It does NOT cover speech that incites imminent lawless action, defamation, or certain narrow categories. Private companies (including social media) are not bound by the First Amendment.",
    links: [{ label: "ACLU free speech guide", url: "https://www.aclu.org/know-your-rights/what-are-my-first-amendment-rights" }],
  },
  {
    title: "Your right to peaceful protest",
    category: "speech",
    summary: "You may assemble peacefully and protest in public spaces (sidewalks, parks, plazas). Police can impose 'time, place, and manner' restrictions but cannot ban protests based on content. You do not need a permit for spontaneous protests. Protest on private property requires the owner's permission.",
    links: [{ label: "Know Your Rights: Protests", url: "https://www.aclu.org/know-your-rights/protesters-rights" }],
  },
  {
    title: "Your rights when stopped by police",
    category: "legal",
    summary: "You have the right to remain silent (state your name if required by state law). You can refuse a search without a warrant. If arrested, request a lawyer immediately. You may film police in public. Never physically resist even if you believe an arrest is unlawful — challenge it in court.",
    links: [{ label: "Know Your Rights: Police", url: "https://www.aclu.org/know-your-rights/what-to-do-if-you-re-stopped-by-police" }],
  },
  {
    title: "Your right to public records (FOIA)",
    category: "government",
    summary: "The Freedom of Information Act gives you the right to request federal agency records. All 50 states have similar 'sunshine laws' for state and local records. Agencies must respond within 20 business days. Some records are exempt (national security, personal privacy). You can appeal denials.",
    links: [{ label: "Make a FOIA request", url: "https://www.foia.gov" }],
  },
  {
    title: "Your right to due process",
    category: "legal",
    summary: "The 5th and 14th Amendments guarantee due process — the government must follow fair procedures before depriving you of life, liberty, or property. This includes the right to notice, a hearing, and an opportunity to respond before significant government action affects you.",
    links: [],
  },
  {
    title: "Your rights as a tenant",
    category: "housing",
    summary: "Fair Housing Act prohibits discrimination in renting/selling based on race, color, national origin, religion, sex, familial status, or disability. Landlords must provide habitable housing. Most states require 24-48 hours notice before entry. Evictions require a legal court process.",
    links: [{ label: "HUD Fair Housing", url: "https://www.hud.gov/program_offices/fair_housing_equal_opp" }],
  },
  {
    title: "Your rights as a worker",
    category: "employment",
    summary: "The Fair Labor Standards Act sets minimum wage and overtime rules. You have the right to a safe workplace (OSHA). You may organize and join a union (NLRA). Anti-discrimination laws prohibit workplace discrimination based on protected characteristics.",
    links: [{ label: "Worker rights (DOL)", url: "https://www.dol.gov/general/topic/wages" }],
  },
]

const CATEGORY_COLORS: Record<string, string> = {
  voting: "border-[#B31942] text-[#B31942]",
  speech: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  legal: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  government: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  housing: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  employment: "border-teal-600 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

export default function CivicRightsGuide() {
  const [expanded, setExpanded] = useState(false)
  const [openIdx, setOpenIdx] = useState<number | null>(null)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-foreground" />
            Know your rights
          </div>
          <Button variant="ghost" size="sm" onClick={() => setExpanded(v => !v)}>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {expanded ? "Collapse" : "Expand"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-2">
          {RIGHTS.map((r, i) => (
            <div key={i}>
              <button
                className="w-full flex items-start gap-3 text-left py-2 hover-elevate rounded-md px-1"
                onClick={() => setOpenIdx(openIdx === i ? null : i)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <p className="text-sm font-medium">{r.title}</p>
                    <Badge variant="outline" className={`text-xs ${CATEGORY_COLORS[r.category] ?? ""}`}>{r.category}</Badge>
                  </div>
                  {openIdx === i && (
                    <div className="mt-1 space-y-2">
                      <p className="text-xs text-muted-foreground leading-relaxed">{r.summary}</p>
                      {r.links.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {r.links.map(link => (
                            <a
                              key={link.url}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-foreground dark:text-blue-400 underline"
                              onClick={e => e.stopPropagation()}
                            >
                              {link.label} →
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {openIdx === i ? (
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
