import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Landmark, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface NonprofitStep {
  step: number
  title: string
  description: string
  fee?: string
  timeframe?: string
  url?: string
}

interface NonprofitResource {
  name: string
  type: "incorporation" | "501c3-exemption" | "state-charity-registration" | "board-governance" | "fiscal-sponsorship" | "free-legal" | "accounting" | "fundraising" | "grant-writing"
  description: string
  cost: string
  url?: string
  phone?: string
}

interface CivicNonprofitProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  incorporation: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "501c3-exemption": "border-[#B31942] text-[#B31942]",
  "state-charity-registration": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "board-governance": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "fiscal-sponsorship": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "free-legal": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  accounting: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  fundraising: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "grant-writing": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicNonprofit({ location, language = "en" }: CivicNonprofitProps) {
  const [data, setData] = useState<{ steps: NonprofitStep[], resources: NonprofitResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/nonprofit", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load nonprofit info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-[#B31942]" />
            Start a nonprofit — 501(c)(3) &amp; free resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Start a nonprofit" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Steps to form a 501(c)(3) in {location}</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#B31942] text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      <div className="flex flex-wrap gap-3 text-xs mt-0.5 text-muted-foreground">
                        {s.fee && <span className="flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{s.fee}</span>}
                        {s.timeframe && <span>{s.timeframe}</span>}
                      </div>
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline font-medium mt-0.5"><ExternalLink className="h-3 w-3" />Go here</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free nonprofit support in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. File Form 1023-EZ online at pay.gov ($275 fee). IRS processing: irs.gov/charities. Alternative: fiscal sponsorship avoids the IRS process — use an existing 501(c)(3) as your fiscal sponsor while you build capacity.</p>
        </CardContent>
      )}
    </Card>
  )
}
