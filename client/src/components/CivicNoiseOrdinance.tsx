import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Volume2, Sparkles, ExternalLink, PhoneCall, Clock, AlertTriangle, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface NoiseRule {
  category: string
  type: "residential" | "construction" | "commercial" | "vehicle" | "entertainment" | "outdoor"
  quietHours: string
  permittedHours: string
  decibelLimit?: string
  fineRange?: string
  permitRequired?: boolean
}

interface NoiseComplaintOption {
  method: string
  available24_7: boolean
  phone?: string
  url?: string
  appName?: string
  notes?: string
}

interface CivicNoiseOrdinanceProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  residential: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  construction: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  commercial: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  vehicle: "border-[#B31942] text-[#B31942]",
  entertainment: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  outdoor: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicNoiseOrdinance({ location, language = "en" }: CivicNoiseOrdinanceProps) {
  const [data, setData] = useState<{ rules: NoiseRule[], complaintOptions: NoiseComplaintOption[], exceptions?: string[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/noise-ordinance", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load noise ordinance info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-amber-500" />
            Noise ordinance guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View rules" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rules.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Noise limits in {location}</p>
              <div className="space-y-2">
                {data.rules.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.category}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="flex items-center gap-0.5 text-[#B31942] font-medium"><Clock className="h-3 w-3" />Quiet: {r.quietHours}</span>
                      <span className="text-muted-foreground">Allowed: {r.permittedHours}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {r.decibelLimit && <span>Limit: {r.decibelLimit}</span>}
                      {r.fineRange && <span className="text-amber-600 dark:text-amber-400 font-medium">Fine: {r.fineRange}</span>}
                      {r.permitRequired && <span className="text-foreground dark:text-blue-400 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />Permit may be required</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.exceptions && data.exceptions.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Common exceptions</p>
              {data.exceptions.map((exc, i) => (
                <p key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                  <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />{exc}
                </p>
              ))}
            </div>
          )}

          {data.complaintOptions.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to report a noise violation</p>
              <div className="space-y-1">
                {data.complaintOptions.map((opt, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs flex-wrap">
                      <span className="font-medium flex-1">{opt.method}</span>
                      {opt.available24_7 && <span className="text-foreground dark:text-blue-400 font-medium">24/7</span>}
                    </div>
                    {opt.notes && <p className="text-xs text-muted-foreground">{opt.notes}</p>}
                    {opt.appName && <p className="text-xs text-muted-foreground">App: {opt.appName}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {opt.phone && <a href={`tel:${opt.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{opt.phone}</a>}
                      {opt.url && <a href={opt.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Report online</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Verify exact hours with your city's municipal code for legally accurate information.</p>
        </CardContent>
      )}
    </Card>
  )
}
