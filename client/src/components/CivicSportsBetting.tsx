import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Trophy, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SportsBettingInfo {
  topic: string
  type: "state-legal-status" | "online-sportsbooks" | "problem-gambling" | "dfs-rules" | "tax-obligations" | "age-verification" | "consumer-protections" | "tribal-gaming" | "betting-integrity" | "sports-betting-fraud"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicSportsBettingProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "state-legal-status": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "online-sportsbooks": "border-[#B31942] text-[#B31942]",
  "problem-gambling": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "dfs-rules": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "tax-obligations": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "age-verification": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "consumer-protections": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "tribal-gaming": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "betting-integrity": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "sports-betting-fraud": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicSportsBetting({ location, language = "en" }: CivicSportsBettingProps) {
  const [data, setData] = useState<{ info: SportsBettingInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/sports-betting", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load sports betting info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-600" />
            Sports betting &amp; gambling — {location} laws, taxes &amp; consumer rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check local laws" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Sports betting rules in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.action}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. PASPA repeal (2018): Murphy v. NCAA — Supreme Court struck down the federal ban, leaving sports betting regulation to states. As of 2024: 38 states + DC have legalized some form of sports betting. Taxes: all gambling winnings are federally taxable income; sportsbooks must issue a W-2G for wins of $600+ (at 300:1 odds or more) or $5,000+; you can deduct gambling losses up to your winnings if you itemize. DFS (Daily Fantasy Sports): legal in ~40 states as a game of skill — not gambling. Problem gambling help: National Council on Problem Gambling hotline 1-800-522-4700 (24/7). Tribal gaming: IGRA (Indian Gaming Regulatory Act) governs tribal casinos — subject to tribal-state compacts. Consumer protection: licensed sportsbooks must pay out legitimate wins — file complaint with state gaming authority if they refuse.</p>
        </CardContent>
      )}
    </Card>
  )
}
