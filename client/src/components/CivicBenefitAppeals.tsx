import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Gavel, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface AppealProcess {
  program: string
  type: "snap" | "medicaid" | "unemployment" | "ssdi-ssa" | "housing" | "disability-insurance" | "va-benefits" | "chip" | "aca-marketplace"
  denialReasons: string[]
  deadline: string
  steps: string[]
  successRate?: string
  appealUrl?: string
  phone?: string
}

interface AppealResource {
  name: string
  description: string
  cost: string
  phone?: string
  url?: string
}

interface CivicBenefitAppealsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  snap: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  medicaid: "border-[#B31942] text-[#B31942]",
  unemployment: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "ssdi-ssa": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  housing: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "disability-insurance": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "va-benefits": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  chip: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "aca-marketplace": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicBenefitAppeals({ location, language = "en" }: CivicBenefitAppealsProps) {
  const [data, setData] = useState<{ processes: AppealProcess[], resources: AppealResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/benefit-appeals", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load benefit appeals info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Gavel className="h-5 w-5 text-foreground" />
            How to appeal denied benefits
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Fight a denial" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-green-50 dark:bg-green-950/30 rounded-md p-2 text-xs">
            <p className="font-semibold text-green-700 dark:text-green-400 flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" />You have the right to appeal any denied benefit</p>
            <p className="text-muted-foreground mt-0.5">Many denials are overturned on appeal — especially when you have documentation and meet with a legal aid attorney.</p>
          </div>

          {data.processes.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Appeal processes by program</p>
              <div className="space-y-2">
                {data.processes.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.program}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ").toUpperCase()}</Badge>
                    </div>
                    <p className="text-xs text-[#B31942] font-medium flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />Deadline: {p.deadline}</p>
                    {p.denialReasons.length > 0 && (
                      <p className="text-xs text-muted-foreground"><span className="font-medium">Common denials:</span> {p.denialReasons.join(", ")}</p>
                    )}
                    <div className="space-y-0.5">
                      {p.steps.map((s, si) => (
                        <p key={si} className="text-xs flex items-start gap-1"><span className="text-muted-foreground font-medium shrink-0">{si + 1}.</span><span className="text-muted-foreground">{s}</span></p>
                      ))}
                    </div>
                    {p.successRate && <p className="text-xs text-green-600 dark:text-green-400 font-medium">Success rate when represented: {p.successRate}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                      {p.appealUrl && <a href={p.appealUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File appeal</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free appeal help in {location}</p>
              <div className="space-y-1">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Act fast — appeal deadlines are strictly enforced. Contact legal aid or a benefits attorney immediately after receiving a denial notice.</p>
        </CardContent>
      )}
    </Card>
  )
}
