import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Baby, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface FosterService {
  name: string
  type: "become-foster-parent" | "adopt" | "kinship-care" | "foster-support" | "reunification" | "youth-aging-out" | "training" | "subsidy"
  description: string
  whoItHelps: string
  benefit?: string
  monthlySubsidy?: string
  phone?: string
  url?: string
}

interface KeyFact {
  fact: string
  detail: string
}

interface CivicFosterCareProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "become-foster-parent": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  adopt: "border-[#B31942] text-[#B31942]",
  "kinship-care": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "foster-support": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  reunification: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "youth-aging-out": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  training: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  subsidy: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicFosterCare({ location, language = "en" }: CivicFosterCareProps) {
  const [data, setData] = useState<{ services: FosterService[], keyFacts: KeyFact[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/foster-care", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load foster care info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Baby className="h-5 w-5 text-foreground" />
            Foster care &amp; adoption services
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Learn more" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.keyFacts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Foster care in {location}</p>
              <div className="space-y-1">
                {data.keyFacts.map((f, i) => (
                  <div key={i} className="text-xs">
                    <p className="flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="font-medium">{f.fact}</span></p>
                    <p className="text-muted-foreground ml-4">{f.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Available services</p>
              <div className="space-y-1.5">
                {data.services.map((s, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{s.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[s.type]}`}>{s.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">For:</span> {s.whoItHelps}</p>
                    {s.monthlySubsidy && <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Monthly support: {s.monthlySubsidy}</p>}
                    {s.benefit && <p className="text-xs text-muted-foreground">{s.benefit}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get info</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Contact your state child welfare agency or visit childwelfare.gov for official foster care and adoption information.</p>
        </CardContent>
      )}
    </Card>
  )
}
