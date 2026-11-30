import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Scale, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ConsumerRight {
  title: string
  description: string
  appliesTo: string[]
}

interface ComplaintAgency {
  name: string
  jurisdiction: "federal" | "state" | "local" | "industry"
  description: string
  handlesComplaints: string[]
  phone?: string
  url?: string
  complaintUrl?: string
}

interface ScamAlert {
  scamName: string
  description: string
  redFlags: string[]
  howToReport?: string
}

interface CivicConsumerProtectionProps {
  location: string
  language?: string
}

const JUR_COLORS: Record<string, string> = {
  federal: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  state: "border-[#B31942] text-[#B31942]",
  local: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  industry: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicConsumerProtection({ location, language = "en" }: CivicConsumerProtectionProps) {
  const [data, setData] = useState<{ rights: ConsumerRight[], agencies: ComplaintAgency[], scamAlerts: ScamAlert[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/consumer-protection", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load consumer protection info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-foreground" />
            Consumer rights &amp; protection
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
              <p className="text-xs font-semibold mb-1">Your consumer rights</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="text-xs">
                    <p className="flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="font-medium">{r.title}</span></p>
                    <p className="text-muted-foreground ml-4">{r.description}</p>
                    {r.appliesTo.length > 0 && (
                      <div className="flex flex-wrap gap-1 ml-4 mt-0.5">
                        {r.appliesTo.map((a, ai) => <span key={ai} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{a}</span>)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.agencies.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Where to file a complaint</p>
              <div className="space-y-1.5">
                {data.agencies.map((a, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{a.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${JUR_COLORS[a.jurisdiction]}`}>{a.jurisdiction}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                    {a.handlesComplaints.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {a.handlesComplaints.map((c, ci) => <span key={ci} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{c}</span>)}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {a.phone && <a href={`tel:${a.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{a.phone}</a>}
                      {a.complaintUrl && <a href={a.complaintUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><AlertTriangle className="h-3 w-3" />File complaint</a>}
                      {a.url && <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.scamAlerts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Common scams to watch for</p>
              <div className="space-y-1.5">
                {data.scamAlerts.map((s, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1"><AlertTriangle className="h-3 w-3" />{s.scamName}</p>
                    <p className="text-xs text-muted-foreground">{s.description}</p>
                    {s.redFlags.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        <span className="font-medium">Red flags: </span>
                        {s.redFlags.join(" · ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit ftc.gov/complaint or your state AG's website to file official consumer complaints.</p>
        </CardContent>
      )}
    </Card>
  )
}
