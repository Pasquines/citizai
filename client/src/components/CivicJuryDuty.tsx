import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Gavel, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface JuryFact {
  label: string
  value: string
  note?: string
}

interface Exemption {
  category: string
  description: string
  howToRequest: string
}

interface CivicJuryDutyProps {
  location: string
  language?: string
}

export default function CivicJuryDuty({ location, language = "en" }: CivicJuryDutyProps) {
  const [data, setData] = useState<{ facts: JuryFact[], exemptions: Exemption[], postponeUrl?: string, summonCheckUrl?: string, phone?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/jury-duty", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load jury duty information", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Gavel className="h-5 w-5 text-foreground" />
            Jury duty guide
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
          <div className="flex flex-wrap gap-3 text-xs">
            {data.summonCheckUrl && (
              <a href={data.summonCheckUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-foreground dark:text-blue-400 hover:underline">
                <ExternalLink className="h-3.5 w-3.5" />Check if reporting required
              </a>
            )}
            {data.postponeUrl && (
              <a href={data.postponeUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#B31942] hover:underline">
                <ExternalLink className="h-3.5 w-3.5" />Request postponement
              </a>
            )}
            {data.phone && (
              <a href={`tel:${data.phone}`} className="inline-flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                <PhoneCall className="h-3.5 w-3.5" />{data.phone}
              </a>
            )}
          </div>

          {data.facts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Key facts for {location}</p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {data.facts.map((f, i) => (
                  <div key={i} className="text-xs">
                    <p className="font-medium">{f.label}</p>
                    <p className={`text-muted-foreground ${f.label.toLowerCase().includes("pay") ? "text-green-600 dark:text-green-400 font-medium" : ""}`}>{f.value}</p>
                    {f.note && <p className="text-muted-foreground text-xs italic">{f.note}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.exemptions.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Who may be excused or deferred</p>
              <div className="space-y-1.5">
                {data.exemptions.map((e, i) => (
                  <div key={i} className="text-xs space-y-0.5">
                    <p className="font-medium flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-green-500" />{e.category}</p>
                    <p className="text-muted-foreground ml-4">{e.description}</p>
                    <p className="text-muted-foreground ml-4"><span className="font-medium">How to request:</span> {e.howToRequest}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 text-xs">
            <p className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />Important</p>
            <p className="text-muted-foreground mt-0.5">Ignoring a jury summons can result in fines or contempt of court. Always respond to your summons — even to postpone or request an exemption.</p>
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Contact your local court clerk for official information about your specific summons.</p>
        </CardContent>
      )}
    </Card>
  )
}
