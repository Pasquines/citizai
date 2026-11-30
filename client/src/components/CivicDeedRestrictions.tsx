import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, FileText, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DeedRestrictionInfo {
  topic: string
  type: "covenants-ccrs" | "racially-restrictive-covenants" | "challenging-restrictions" | "hoa-enforcement" | "variance-process" | "solar-access-rights" | "fence-restrictions" | "short-term-rental-bans" | "commercial-use-limits" | "expiration-rules"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicDeedRestrictionsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "covenants-ccrs": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "racially-restrictive-covenants": "border-[#B31942] text-[#B31942]",
  "challenging-restrictions": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "hoa-enforcement": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "variance-process": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "solar-access-rights": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "fence-restrictions": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "short-term-rental-bans": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "commercial-use-limits": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "expiration-rules": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicDeedRestrictions({ location, language = "en" }: CivicDeedRestrictionsProps) {
  const [data, setData] = useState<{ info: DeedRestrictionInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/deed-restrictions", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load deed restriction info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-foreground" />
            Deed restrictions — CC&amp;Rs, covenants &amp; your property rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check restrictions" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Deed restriction rights in {location}</p>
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
          <p className="text-xs text-muted-foreground">AI-generated. Deed restrictions run with the land — they bind future owners. Always get a title commitment before buying: it reveals all deed restrictions and easements. Racially restrictive covenants (race-based restrictions pre-1968): they are legally void (Shelley v. Kraemer, Fair Housing Act) but may still appear in your deed — many states allow you to record a document removing them. Solar rights: many states prohibit deed restrictions that ban solar panels. Short-term rental bans in CC&Rs are generally enforceable. Challenge overly broad or abandoned restrictions through court action or HOA amendment vote.</p>
        </CardContent>
      )}
    </Card>
  )
}
