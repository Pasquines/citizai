import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, PiggyBank, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PensionRightsInfo {
  topic: string
  type: "defined-benefit" | "defined-contribution" | "erisa-protections" | "pension-vesting" | "401k-rights" | "ira-rules" | "pension-divorce" | "pension-survivor" | "pbgc-insurance" | "state-pension-rules"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicPensionRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "defined-benefit": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "defined-contribution": "border-[#B31942] text-[#B31942]",
  "erisa-protections": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "pension-vesting": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "401k-rights": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "ira-rules": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "pension-divorce": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "pension-survivor": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "pbgc-insurance": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "state-pension-rules": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicPensionRights({ location, language = "en" }: CivicPensionRightsProps) {
  const [data, setData] = useState<{ info: PensionRightsInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/pension-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load pension rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-foreground" />
            Pension &amp; retirement rights — ERISA, 401(k) &amp; state pension rules
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Pension &amp; retirement rights in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.action}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. ERISA (Employee Retirement Income Security Act, 1974): governs private-sector pension and 401(k) plans — sets minimum vesting schedules, funding rules, and fiduciary duties. Vesting: cliff vesting (3 years) or graded vesting (3-7 years) — you're entitled to 100% of employer contributions after vesting. PBGC (Pension Benefit Guaranty Corp): insures defined-benefit pension plans up to $71,000/year if your employer goes bankrupt. QDRO (Qualified Domestic Relations Order): required to divide a pension or 401(k) in divorce — must be done properly or you lose rights. Survivor benefits: must be waived in writing by spouse — if your spouse died and you weren't notified, you may have a claim. DOL Employee Benefits Security Administration: 1-866-444-3272.</p>
        </CardContent>
      )}
    </Card>
  )
}
