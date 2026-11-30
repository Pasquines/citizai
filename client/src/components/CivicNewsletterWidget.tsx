import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Mail, ExternalLink } from "lucide-react"

interface NewsletterRec {
  name: string
  url: string
  desc: string
  scope: "national" | "local" | "state" | "nonpartisan"
  frequency: string
}

const NEWSLETTERS: NewsletterRec[] = [
  { name: "The Morning (NYT)", url: "https://www.nytimes.com/newsletters/the-morning", desc: "National news briefing with civic focus", scope: "national", frequency: "Daily" },
  { name: "ProPublica Dispatches", url: "https://www.propublica.org/newsletters", desc: "Investigative reporting on government and power", scope: "national", frequency: "Weekly" },
  { name: "Stateline Weekly (Pew)", url: "https://stateline.org", desc: "State-level policy and government news", scope: "state", frequency: "Weekly" },
  { name: "The 19th News", url: "https://19thnews.org/newsletter/", desc: "Gender & democracy journalism", scope: "nonpartisan", frequency: "Daily" },
  { name: "The Marshall Project", url: "https://www.themarshallproject.org/subscribe", desc: "Criminal justice and policy reporting", scope: "nonpartisan", frequency: "Weekly" },
  { name: "Local newsletter (Patch)", url: "https://patch.com", desc: "Find your local Patch community newsletter", scope: "local", frequency: "Daily" },
  { name: "Axios Local", url: "https://www.axios.com/local", desc: "City-specific news briefings in select metros", scope: "local", frequency: "Daily" },
  { name: "Next City", url: "https://nextcity.org/newsletter", desc: "Urban policy and city government reporting", scope: "national", frequency: "Weekly" },
]

const SCOPE_COLORS: Record<string, string> = {
  national: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  local: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  state: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  nonpartisan: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicNewsletterWidget() {
  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center gap-2 mb-3">
          <Mail className="h-5 w-5 text-foreground" />
          <p className="text-sm font-semibold">Recommended civic newsletters</p>
        </div>
        <div className="space-y-1.5">
          {NEWSLETTERS.map(n => (
            <button
              key={n.url}
              onClick={() => window.open(n.url, "_blank", "noopener,noreferrer")}
              className="w-full flex items-start gap-2 p-2 rounded-md hover-elevate text-left group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                  <span className="text-sm font-medium">{n.name}</span>
                  <Badge variant="outline" className={`text-xs ${SCOPE_COLORS[n.scope]}`}>{n.scope}</Badge>
                  <span className="text-xs text-muted-foreground">{n.frequency}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate">{n.desc}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
