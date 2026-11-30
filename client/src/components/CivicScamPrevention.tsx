import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, ShieldAlert, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ScamAlert {
  scam: string
  type: "phone" | "email-phishing" | "romance" | "government-impersonation" | "lottery" | "crypto" | "job" | "charity" | "grandparent" | "report"
  description: string
  redFlags: string[]
  howToReport: string
  recovery?: string
  url?: string
  phone?: string
}

interface CivicScamPreventionProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  phone: "border-[#B31942] text-[#B31942]",
  "email-phishing": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  romance: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "government-impersonation": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  lottery: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  crypto: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  job: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  charity: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  grandparent: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  report: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicScamPrevention({ location, language = "en" }: CivicScamPreventionProps) {
  const [data, setData] = useState<{ alerts: ScamAlert[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/scam-prevention", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load scam prevention info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#B31942]" />
            Scam prevention — fraud alerts &amp; how to report
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Learn to spot scams" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.alerts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Common scams targeting {location} residents</p>
              <div className="space-y-1.5">
                {data.alerts.map((a, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{a.scam}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[a.type]}`}>{a.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                    {a.redFlags.length > 0 && (
                      <div className="space-y-0.5">
                        {a.redFlags.map((flag, j) => (
                          <p key={j} className="text-xs flex items-start gap-1"><AlertTriangle className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{flag}</span></p>
                        ))}
                      </div>
                    )}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Report:</span> {a.howToReport}</span></p>
                    {a.recovery && <p className="text-xs text-muted-foreground"><span className="font-medium">If victimized:</span> {a.recovery}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {a.phone && <a href={`tel:${a.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{a.phone}</a>}
                      {a.url && <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Report here</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Government agencies never demand gift cards or wire transfers. Report fraud: FTC at ReportFraud.ftc.gov, FBI IC3 at ic3.gov, {location} state AG consumer protection office. Call AARP Fraud Helpline: 1-877-908-3360.</p>
        </CardContent>
      )}
    </Card>
  )
}
