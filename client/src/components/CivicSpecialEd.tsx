import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BookOpen, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SpecialEdRight {
  right: string
  type: "iep" | "504-plan" | "evaluation" | "placement" | "parent-rights" | "dispute-resolution" | "transition" | "extended-services" | "early-intervention"
  description: string
  ageRange?: string
  howToRequest: string
  timeframe?: string
  url?: string
  phone?: string
}

interface CivicSpecialEdProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  iep: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "504-plan": "border-[#B31942] text-[#B31942]",
  evaluation: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  placement: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "parent-rights": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "dispute-resolution": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  transition: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "extended-services": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "early-intervention": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicSpecialEd({ location, language = "en" }: CivicSpecialEdProps) {
  const [data, setData] = useState<{ rights: SpecialEdRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/special-ed", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load special education info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-foreground" />
            Special education rights — IEP, 504 &amp; IDEA
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Special education rights under IDEA &amp; Section 504</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.right}</p>
                      <div className="flex gap-1 flex-wrap">
                        <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                        {r.ageRange && <Badge variant="outline" className="text-xs border-muted-foreground text-muted-foreground">{r.ageRange}</Badge>}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to request:</span> {r.howToRequest}</span></p>
                    {r.timeframe && <p className="text-xs text-muted-foreground">School must respond within: {r.timeframe}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Free special ed advocacy: Wrightslaw.com. Parent Training &amp; Info Centers (PTI) in {location} provide free help — find yours at parentcenterhub.org. File IDEA complaints with {location}'s state education agency.</p>
        </CardContent>
      )}
    </Card>
  )
}
