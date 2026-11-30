import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, MapPin, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface BorderRightsInfo {
  topic: string
  type: "port-of-entry" | "interior-checkpoint" | "phone-search" | "100-mile-zone" | "citizenship-question" | "customs-search" | "asylum-process" | "cbp-complaint" | "legal-representation" | "travel-documents"
  description: string
  stateRule?: string
  yourRight: string
  url?: string
  phone?: string
}

interface CivicBorderRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "port-of-entry": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "interior-checkpoint": "border-[#B31942] text-[#B31942]",
  "phone-search": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "100-mile-zone": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "citizenship-question": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "customs-search": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "asylum-process": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "cbp-complaint": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "legal-representation": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "travel-documents": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicBorderRights({ location, language = "en" }: CivicBorderRightsProps) {
  const [data, setData] = useState<{ info: BorderRightsInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/border-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load border rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-foreground" />
            Border &amp; checkpoint rights — CBP, searches &amp; immigration stops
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
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Border &amp; checkpoint rights near {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">Near {location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Your right:</span> {item.yourRight}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. The "100-mile border zone": CBP claims expanded authority within 100 miles of any US border or coast — this covers ~2/3 of the US population. US citizens at ports of entry must answer questions about citizenship but have limited rights to refuse; non-citizens have fewer protections. CBP complaints: cbp.gov/contact/chargebacks-and-complaints. ACLU border rights: aclu.org/know-your-rights/border-checkpoint.</p>
        </CardContent>
      )}
    </Card>
  )
}
