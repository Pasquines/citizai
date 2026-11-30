import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { waterUtilityResponseSchema } from "@/lib/aiResponse"
import { Loader2, Droplets, Sparkles, ExternalLink, PhoneCall, AlertTriangle, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WaterUtilityData {
  utilityName: string
  serviceArea: string
  phone: string
  emergencyPhone?: string
  websiteUrl: string
  reportLeakUrl?: string
  waterQualityReportUrl?: string
  billAssistanceUrl?: string
  avgMonthlyBill: string
  waterSource: string
  qualityRating: "Excellent" | "Good" | "Fair" | "Needs Improvement"
  currentAlerts: string[]
  conservationTips: string[]
  assistancePrograms: Array<{ name: string; description: string; url?: string }>
}

interface CivicWaterUtilityProps {
  location: string
  language?: string
}

const QUALITY_COLORS: Record<string, string> = {
  Excellent: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  Good: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  Fair: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "Needs Improvement": "border-[#B31942] text-[#B31942]",
}

export default function CivicWaterUtility({ location, language = "en" }: CivicWaterUtilityProps) {
  const [data, setData] = useState<WaterUtilityData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/water-utility", { location, language })
      const parsed = waterUtilityResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete water utility response")
      return parsed.data
    },
    onMutate: () => { setData(null); setExpanded(false) },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load water utility info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-sky-500" />
            Water utility &amp; quality
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View utility" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3 flex-wrap">
            <div className="flex-1">
              <p className="text-sm font-medium">{data.utilityName}</p>
              <p className="text-xs text-muted-foreground">{data.serviceArea}</p>
              <p className="text-xs text-muted-foreground">Source: {data.waterSource}</p>
            </div>
            <div className="text-right">
              <Badge variant="outline" className={`text-xs mb-1 ${QUALITY_COLORS[data.qualityRating]}`}>{data.qualityRating}</Badge>
              <p className="text-xs text-muted-foreground">Avg bill: {data.avgMonthlyBill}/mo</p>
            </div>
          </div>

          {data.currentAlerts.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-md p-2">
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 mb-0.5">
                <AlertTriangle className="h-3.5 w-3.5" />Current alerts
              </p>
              {data.currentAlerts.map((alert, i) => (
                <p key={i} className="text-xs text-amber-700 dark:text-amber-300">{alert}</p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-xs">
            <a href={`tel:${data.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
              <PhoneCall className="h-3 w-3" />Main: {data.phone}
            </a>
            {data.emergencyPhone && (
              <a href={`tel:${data.emergencyPhone}`} className="flex items-center gap-1 text-[#B31942] hover:underline">
                <PhoneCall className="h-3 w-3" />Emergency: {data.emergencyPhone}
              </a>
            )}
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <a href={data.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>
            {data.reportLeakUrl && <a href={data.reportLeakUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Report leak</a>}
            {data.waterQualityReportUrl && <a href={data.waterQualityReportUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Quality report</a>}
            {data.billAssistanceUrl && <a href={data.billAssistanceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-green-600 dark:text-green-400 hover:underline"><ExternalLink className="h-3 w-3" />Bill assistance</a>}
          </div>

          {data.conservationTips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5 flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-sky-500" />Conservation tips</p>
              <ul className="space-y-0.5">
                {data.conservationTips.map((tip, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-sky-500 shrink-0 mt-0.5">•</span>{tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.assistancePrograms.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5">Bill assistance programs</p>
              {data.assistancePrograms.map((prog, i) => (
                <div key={i} className="text-xs">
                  <span className="font-medium">{prog.name}:</span>{" "}
                  <span className="text-muted-foreground">{prog.description}</span>
                  {prog.url && <a href={prog.url} target="_blank" rel="noopener noreferrer" className="ml-1 text-foreground dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"><ExternalLink className="h-2.5 w-2.5" />Apply</a>}
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Contact your utility directly for current rates and alerts.</p>
        </CardContent>
      )}
    </Card>
  )
}
