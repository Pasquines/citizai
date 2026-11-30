import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Briefcase, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface UIStep {
  step: number
  title: string
  description: string
  deadline?: string
  url?: string
}

interface UIProgram {
  name: string
  type: "regular-ui" | "extended-benefits" | "trade-adjustment" | "disaster-ui" | "self-employed" | "misclassified" | "appeal" | "work-search"
  description: string
  eligibility: string
  weeklyBenefit?: string
  maxWeeks?: string
  url?: string
  phone?: string
}

interface CivicUnemploymentInsuranceProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "regular-ui": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "extended-benefits": "border-[#B31942] text-[#B31942]",
  "trade-adjustment": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "disaster-ui": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "self-employed": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  misclassified: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  appeal: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "work-search": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicUnemploymentInsurance({ location, language = "en" }: CivicUnemploymentInsuranceProps) {
  const [data, setData] = useState<{ steps: UIStep[], programs: UIProgram[], weeklyBenefitRange?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/unemployment-insurance", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load unemployment insurance info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-foreground" />
            Unemployment insurance &amp; how to claim
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "File a claim" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.weeklyBenefitRange && (
            <div className="bg-green-50 dark:bg-green-950/30 rounded-md p-2 text-xs">
              <p className="font-semibold text-green-700 dark:text-green-400 flex items-center gap-1"><DollarSign className="h-3.5 w-3.5" />Weekly benefit range in {location}: {data.weeklyBenefitRange}</p>
              <p className="text-muted-foreground mt-0.5">File as soon as you lose your job — delays can result in lost benefits.</p>
            </div>
          )}

          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to file your claim</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      {s.deadline && <p className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />{s.deadline}</p>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline mt-0.5 font-medium"><ExternalLink className="h-3 w-3" />File here</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">UI programs you may qualify for</p>
              <div className="space-y-1.5">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Eligible if:</span> {p.eligibility}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {p.weeklyBenefit && <span className="text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Up to {p.weeklyBenefit}/wk</span>}
                      {p.maxWeeks && <span><Clock className="h-3 w-3 inline" /> Max: {p.maxWeeks} weeks</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                      {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply now</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. File your claim at your state workforce agency as soon as you become unemployed. You must certify weekly and conduct an active job search to continue receiving benefits.</p>
        </CardContent>
      )}
    </Card>
  )
}
