import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Shield, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WhistleblowerInfo {
  topic: string
  type: "federal-protection" | "state-protection" | "osha-retaliation" | "false-claims-act" | "sec-reporting" | "irs-whistleblower" | "epa-reporting" | "healthcare-fraud" | "anonymous-tips" | "legal-help"
  description: string
  stateRule?: string
  howToReport: string
  potentialReward?: string
  url?: string
  phone?: string
}

interface CivicWhistleblowerProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "federal-protection": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "state-protection": "border-[#B31942] text-[#B31942]",
  "osha-retaliation": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "false-claims-act": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "sec-reporting": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "irs-whistleblower": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "epa-reporting": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "healthcare-fraud": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "anonymous-tips": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "legal-help": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicWhistleblower({ location, language = "en" }: CivicWhistleblowerProps) {
  const [data, setData] = useState<{ info: WhistleblowerInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/whistleblower", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load whistleblower info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-foreground" />
            Whistleblower protections — report fraud &amp; stay protected
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your protections" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Whistleblower protections &amp; reporting in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to report:</span> {item.howToReport}</span></p>
                    {item.potentialReward && <p className="text-xs font-medium text-green-600 dark:text-green-400">Potential reward: {item.potentialReward}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Report / learn</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Government Accountability Project: whistleblower.org. National Whistleblower Center: whistleblowers.org. OSHA retaliation complaint: osha.gov/whistleblower. Consult an attorney before reporting — they can help you preserve documents legally and maximize protection. False Claims Act rewards can be 15–30% of government recovery.</p>
        </CardContent>
      )}
    </Card>
  )
}
