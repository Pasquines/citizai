import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SeniorHousingOption {
  name: string
  type: "independent-living" | "assisted-living" | "memory-care" | "nursing-home" | "norc" | "aging-in-place" | "section-202" | "naturally-occurring" | "continuing-care"
  description: string
  costRange: string
  medicaidCovered: boolean
  waitlist?: string
  inspection?: string
  url?: string
  phone?: string
}

interface HousingRight {
  right: string
  detail: string
}

interface CivicSeniorHousingProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "independent-living": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "assisted-living": "border-[#B31942] text-[#B31942]",
  "memory-care": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "nursing-home": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  norc: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "aging-in-place": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "section-202": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "naturally-occurring": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "continuing-care": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicSeniorHousing({ location, language = "en" }: CivicSeniorHousingProps) {
  const [data, setData] = useState<{ options: SeniorHousingOption[], rights: HousingRight[], resources: { name: string, description: string, phone?: string, url?: string }[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/senior-housing", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load senior housing info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-foreground" />
            Senior housing options &amp; rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore options" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Nursing home &amp; resident rights</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">{r.right}</p>
                      <p className="text-muted-foreground">{r.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.options.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Housing options in {location}</p>
              <div className="space-y-1.5">
                {data.options.map((o, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{o.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[o.type]}`}>{o.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{o.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="text-muted-foreground flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{o.costRange}</span>
                      {o.medicaidCovered && <span className="text-green-600 dark:text-green-400 font-medium">Medicaid-eligible</span>}
                    </div>
                    {o.waitlist && <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />Waitlist: {o.waitlist}</p>}
                    {o.inspection && <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><a href={o.inspection} target="_blank" rel="noopener noreferrer" className="text-foreground dark:text-blue-400 hover:underline">View state inspection reports</a></p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {o.phone && <a href={`tel:${o.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{o.phone}</a>}
                      {o.url && <a href={o.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources && data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free housing counseling</p>
              <div className="space-y-1">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Find options</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Call the Eldercare Locator at 1-800-677-1116 or visit Medicare's Nursing Home Compare at medicare.gov to check inspection records.</p>
        </CardContent>
      )}
    </Card>
  )
}
