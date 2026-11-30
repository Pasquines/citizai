import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Store, Sparkles, ExternalLink, PhoneCall, DollarSign, CalendarDays, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface BizProgram {
  name: string
  type: "loan" | "grant" | "technical-assistance" | "permitting" | "incubator" | "certification" | "procurement" | "mentoring" | "microloan" | "storefront"
  description: string
  eligibility: string
  amountRange?: string
  deadline?: string
  phone?: string
  url?: string
  applyUrl?: string
}

interface BizStep {
  step: number
  title: string
  description: string
  url?: string
}

interface CivicSmallBizSupportProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  loan: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  grant: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "technical-assistance": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  permitting: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  incubator: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  certification: "border-[#B31942] text-[#B31942]",
  procurement: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  mentoring: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  microloan: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  storefront: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicSmallBizSupport({ location, language = "en" }: CivicSmallBizSupportProps) {
  const [data, setData] = useState<{ programs: BizProgram[], startupSteps: BizStep[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/small-biz-support", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load small business resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-foreground" />
            Small business support
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.startupSteps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to start a business in {location}</p>
              <div className="space-y-1.5">
                {data.startupSteps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline mt-0.5"><ExternalLink className="h-3 w-3" />Get started</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Funding &amp; support programs</p>
              <div className="space-y-2">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs"><span className="font-medium">Eligible:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.amountRange && <span className="text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{p.amountRange}</span>}
                      {p.deadline && <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1"><CalendarDays className="h-3 w-3" />{p.deadline}</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                      {p.applyUrl && <a href={p.applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply</a>}
                      {p.url && !p.applyUrl && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit sba.gov or your local SBDC for official small business assistance.</p>
        </CardContent>
      )}
    </Card>
  )
}
