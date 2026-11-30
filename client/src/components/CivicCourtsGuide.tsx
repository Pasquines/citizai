import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Scale, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CourtType {
  name: string
  type: "small-claims" | "civil" | "family" | "probate" | "traffic" | "criminal" | "appeals" | "federal" | "administrative"
  jurisdiction: string
  filingFee: string
  dollarLimit?: string
  howToFile: string
  selfRepAllowed: boolean
  url?: string
  phone?: string
}

interface CourtResource {
  name: string
  description: string
  cost: string
  phone?: string
  url?: string
}

interface CivicCourtsGuideProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "small-claims": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  civil: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  family: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  probate: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  traffic: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  criminal: "border-[#B31942] text-[#B31942]",
  appeals: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  federal: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  administrative: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicCourtsGuide({ location, language = "en" }: CivicCourtsGuideProps) {
  const [data, setData] = useState<{ courts: CourtType[], resources: CourtResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/courts-guide", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load courts guide info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-foreground" />
            Courts guide &amp; how to file a case
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Navigate the courts" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.courts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Court types in {location}</p>
              <div className="space-y-1.5">
                {data.courts.map((c, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{c.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[c.type]}`}>{c.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Handles:</span> {c.jurisdiction}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Filing fee: {c.filingFee}</span>
                      {c.dollarLimit && <span>Dollar limit: {c.dollarLimit}</span>}
                      <span className={c.selfRepAllowed ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}>{c.selfRepAllowed ? "Self-representation OK" : "Attorney recommended"}</span>
                    </div>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to file:</span> {c.howToFile}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{c.phone}</a>}
                      {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File here</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free legal help</p>
              <div className="space-y-1">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Many courts have self-help centers with free assistance. Find your local court and forms at your state judicial branch website.</p>
        </CardContent>
      )}
    </Card>
  )
}
