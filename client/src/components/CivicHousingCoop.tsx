import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Building, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HousingCoopInfo {
  topic: string
  type: "limited-equity-coop" | "market-rate-coop" | "coop-board-rights" | "sublet-rules" | "flip-tax" | "coop-vs-condo" | "buying-into-coop" | "coop-governance" | "coop-financing" | "conversion-to-coop"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicHousingCoopProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "limited-equity-coop": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "market-rate-coop": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "coop-board-rights": "border-[#B31942] text-[#B31942]",
  "sublet-rules": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "flip-tax": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "coop-vs-condo": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "buying-into-coop": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "coop-governance": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "coop-financing": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "conversion-to-coop": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicHousingCoop({ location, language = "en" }: CivicHousingCoopProps) {
  const [data, setData] = useState<{ info: HousingCoopInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/housing-coop", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load housing cooperative info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Building className="h-5 w-5 text-foreground" />
            Housing cooperatives — co-op boards, limited equity &amp; resident rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore co-ops" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Housing cooperative rights in {location}</p>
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
          <p className="text-xs text-muted-foreground">AI-generated. Housing cooperatives: residents own shares in a corporation that owns the building — not the unit itself. Largest concentration: NYC has 75,000+ co-op units. Co-op boards can reject buyers without giving a reason (Fair Housing Act still applies — cannot discriminate based on protected class). Limited-equity co-ops (LECs): price-restricted to maintain affordability across generations — common in DC, NYC, SF. Subletting: co-op boards can restrict subletting more severely than condos. Financing: cooperative share loans are different from mortgages — fewer lenders offer them. NASCO (North American Students of Cooperation): nasco.coop. UHAB: uhab.org for NYC co-op development.</p>
        </CardContent>
      )}
    </Card>
  )
}
