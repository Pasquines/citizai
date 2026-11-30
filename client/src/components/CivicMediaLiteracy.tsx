import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Eye, ChevronDown, ChevronUp } from "lucide-react"

const TIPS = [
  {
    title: "Check the source",
    body: "Look at the outlet's About page. Is there a named editor or newsroom? Established local papers and national outlets with editorial standards are more reliable than anonymous blogs or sites with no contact info.",
    tag: "credibility",
  },
  {
    title: "Read past the headline",
    body: "Headlines are written for clicks. Read the full article before forming an opinion — the body often contains crucial context, caveats, or conflicting data that the headline omits.",
    tag: "critical reading",
  },
  {
    title: "Find the primary source",
    body: "If an article references a study, law, or report, find and read the original document. Summaries frequently omit methodological limits, sample sizes, or policy scope.",
    tag: "verification",
  },
  {
    title: "Check the date",
    body: "Old articles are frequently reshared as if they're current. Always confirm the publication date before drawing conclusions or sharing.",
    tag: "context",
  },
  {
    title: "Cross-reference with another outlet",
    body: "If only one outlet is reporting a claim, be cautious. Significant events are covered by multiple independent newsrooms. Single-source stories warrant extra scrutiny.",
    tag: "verification",
  },
  {
    title: "Distinguish news from opinion",
    body: "Opinion columns, op-eds, and editorials express viewpoints — not neutral reporting. Look for these labels. Many sites blur the line intentionally.",
    tag: "critical reading",
  },
  {
    title: "Use reverse image search",
    body: "Photos shared with viral political claims are often out of context or from unrelated events. Right-click any image and search Google to see where it originally appeared.",
    tag: "fact-checking",
  },
  {
    title: "Check fact-checking sites",
    body: "Sites like PolitiFact, FactCheck.org, Snopes, and AP Fact Check review specific political claims. Use them when a claim sounds extraordinary.",
    tag: "fact-checking",
  },
]

const TAG_COLORS: Record<string, string> = {
  credibility: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "critical reading": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  verification: "border-[#B31942] text-[#B31942]",
  context: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "fact-checking": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicMediaLiteracy() {
  const [expanded, setExpanded] = useState(false)
  const [openIdx, setOpenIdx] = useState<number | null>(null)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            Media literacy guide
          </div>
          <Button variant="ghost" size="sm" onClick={() => setExpanded(v => !v)}>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {expanded ? "Collapse" : "Expand"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && (
        <CardContent className="space-y-2">
          {TIPS.map((tip, i) => (
            <div key={i}>
              <button
                className="w-full flex items-start gap-3 text-left py-2 hover-elevate rounded-md px-1"
                onClick={() => setOpenIdx(openIdx === i ? null : i)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <p className="text-sm font-medium">{tip.title}</p>
                    <Badge variant="outline" className={`text-xs ${TAG_COLORS[tip.tag] ?? ""}`}>{tip.tag}</Badge>
                  </div>
                  {openIdx === i && (
                    <p className="text-xs text-muted-foreground leading-relaxed mt-1">{tip.body}</p>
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
