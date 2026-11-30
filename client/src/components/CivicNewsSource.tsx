import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Newspaper, ExternalLink } from "lucide-react"

interface NewsSource {
  name: string
  url: string
  bias: "left" | "left-center" | "center" | "right-center" | "right" | "nonpartisan"
  type: "newspaper" | "tv" | "radio" | "online" | "wire"
  desc: string
}

const SOURCES: NewsSource[] = [
  { name: "Associated Press", url: "https://apnews.com", bias: "center", type: "wire", desc: "Nonprofit wire service covering domestic and international news" },
  { name: "Reuters", url: "https://reuters.com", bias: "center", type: "wire", desc: "International wire service with broad government and policy coverage" },
  { name: "NPR News", url: "https://npr.org/news", bias: "center", type: "radio", desc: "Public radio network with strong civic and policy reporting" },
  { name: "C-SPAN", url: "https://www.c-span.org", bias: "nonpartisan", type: "tv", desc: "Live gavel-to-gavel congressional coverage with no editorial commentary" },
  { name: "ProPublica", url: "https://propublica.org", bias: "left-center", type: "online", desc: "Award-winning investigative journalism focused on government accountability" },
  { name: "The Hill", url: "https://thehill.com", bias: "center", type: "online", desc: "Capitol Hill news focused on legislation, politics, and policy" },
  { name: "Politico", url: "https://politico.com", bias: "center", type: "online", desc: "In-depth political reporting covering Congress, executive branch, and campaigns" },
  { name: "Roll Call", url: "https://rollcall.com", bias: "center", type: "online", desc: "Independent nonpartisan congressional journalism since 1955" },
  { name: "Stateline (Pew)", url: "https://stateline.org", bias: "nonpartisan", type: "online", desc: "State government and policy news from the Pew Charitable Trusts" },
  { name: "GovExec", url: "https://govexec.com", bias: "center", type: "online", desc: "Federal government management and workforce news" },
  { name: "The 19th", url: "https://19thnews.org", bias: "left-center", type: "online", desc: "Nonpartisan reporting on gender, politics, and policy" },
  { name: "Courthouse News", url: "https://courthousenews.com", bias: "center", type: "online", desc: "Real-time civil litigation and court news nationwide" },
]

const BIAS_COLORS: Record<string, string> = {
  left: "bg-blue-700 text-white",
  "left-center": "bg-blue-400 text-white",
  center: "bg-gray-500 text-white",
  "right-center": "bg-red-400 text-white",
  right: "bg-red-700 text-white",
  nonpartisan: "bg-green-600 text-white",
}

const TYPE_COLORS: Record<string, string> = {
  newspaper: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  tv: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  radio: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  online: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  wire: "border-muted-foreground text-muted-foreground",
}

export default function CivicNewsSource() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Newspaper className="h-5 w-5 text-foreground" />
          Trusted civic news sources
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground mb-3">
          Stay informed with reliable, nonpartisan civic reporting. Bias ratings from AllSides / Ad Fontes Media.
        </p>
        <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
          {SOURCES.map(s => (
            <button
              key={s.url}
              onClick={() => window.open(s.url, "_blank", "noopener,noreferrer")}
              className="w-full flex items-start gap-2.5 p-2.5 rounded-md border hover-elevate text-left group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-0.5">
                  <span className="text-sm font-medium">{s.name}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${BIAS_COLORS[s.bias]}`}>
                    {s.bias}
                  </span>
                  <Badge variant="outline" className={`text-xs ${TYPE_COLORS[s.type]}`}>{s.type}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{s.desc}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
