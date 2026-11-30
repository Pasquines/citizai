import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, UtensilsCrossed, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface InspectionResource {
  name: string
  type: "lookup-tool" | "grade-system" | "report-complaint" | "foodborne-illness" | "permit-check" | "farm-inspection" | "water-safety" | "recall-alerts"
  description: string
  whatYouCanFind: string
  url?: string
  phone?: string
}

interface FoodSafetyTip {
  tip: string
  detail: string
  warning?: boolean
}

interface CivicFoodInspectionProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "lookup-tool": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "grade-system": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "report-complaint": "border-[#B31942] text-[#B31942]",
  "foodborne-illness": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "permit-check": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "farm-inspection": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "water-safety": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "recall-alerts": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicFoodInspection({ location, language = "en" }: CivicFoodInspectionProps) {
  const [data, setData] = useState<{ resources: InspectionResource[], tips: FoodSafetyTip[], recallUrl: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/food-inspection", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load food inspection info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-amber-500" />
            Restaurant &amp; food inspection records
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check records" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.recallUrl && (
            <a href={data.recallUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#B31942] hover:underline">
              <AlertTriangle className="h-3.5 w-3.5" />View current FDA/USDA food recalls
            </a>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Food safety tools in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs flex items-start gap-1"><ShieldCheck className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Find:</span> {r.whatYouCanFind}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Look up</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.tips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Food safety warning signs</p>
              {data.tips.map((t, i) => (
                <div key={i} className="flex gap-2 text-xs mb-1">
                  {t.warning
                    ? <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" />
                    : <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />}
                  <div>
                    <p className="font-medium">{t.tip}</p>
                    <p className="text-muted-foreground">{t.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Report food safety concerns to your local health department or call the FDA Food Safety Hotline at 1-888-723-3366.</p>
        </CardContent>
      )}
    </Card>
  )
}
