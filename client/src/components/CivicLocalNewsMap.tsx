import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Newspaper, ExternalLink } from "lucide-react"

interface NewsSource {
  name: string
  url: string
  scope: "national" | "regional" | "local" | "bilingual"
  desc: string
}

const NEWS_SOURCES: NewsSource[] = [
  { name: "AP News", url: "https://apnews.com", scope: "national", desc: "Nonpartisan wire service reporting" },
  { name: "Reuters", url: "https://www.reuters.com", scope: "national", desc: "International and national wire service" },
  { name: "NPR News", url: "https://www.npr.org/sections/news/", scope: "national", desc: "Public radio news and analysis" },
  { name: "PBS NewsHour", url: "https://www.pbs.org/newshour/", scope: "national", desc: "In-depth public broadcast journalism" },
  { name: "El País (US)", url: "https://elpais.com/us/", scope: "bilingual", desc: "Spanish-language international news" },
  { name: "Univision Noticias", url: "https://www.univision.com/noticias", scope: "bilingual", desc: "Spanish-language US news coverage" },
  { name: "Telemundo", url: "https://www.telemundo.com/noticias", scope: "bilingual", desc: "Spanish-language TV network news" },
  { name: "Local TV News (find yours)", url: "https://www.usnpl.com/tvnews.php", scope: "local", desc: "Directory of local TV stations by state" },
  { name: "Local newspapers (NLA)", url: "https://www.newsmediadirectory.com", scope: "local", desc: "Find your local newspaper online" },
  { name: "ProPublica", url: "https://www.propublica.org", scope: "national", desc: "Award-winning investigative journalism" },
  { name: "The Marshall Project", url: "https://www.themarshallproject.org", scope: "national", desc: "Criminal justice reporting" },
  { name: "Stateline (Pew)", url: "https://stateline.org", scope: "regional", desc: "State-level policy and politics" },
]

const SCOPE_COLORS: Record<string, string> = {
  national: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  regional: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  local: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  bilingual: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicLocalNewsMap() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Newspaper className="h-5 w-5 text-foreground" />
          Trusted news sources
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {NEWS_SOURCES.map(s => (
            <button
              key={s.url}
              onClick={() => window.open(s.url, "_blank", "noopener,noreferrer")}
              className="flex items-start gap-2 p-2.5 rounded-md border hover-elevate text-left group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                  <span className="text-sm font-medium">{s.name}</span>
                  <Badge variant="outline" className={`text-xs ${SCOPE_COLORS[s.scope]}`}>{s.scope}</Badge>
                </div>
                <p className="text-xs text-muted-foreground truncate">{s.desc}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
