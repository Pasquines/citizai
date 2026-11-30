import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Truck, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface GigRight {
  right: string
  detail: string
  status: "federal-law" | "some-states" | "proposed"
}

interface GigResource {
  name: string
  type: "misclassification-complaint" | "workers-comp" | "unemployment" | "tax-help" | "collective-action" | "portable-benefits" | "legal-aid" | "worker-org"
  description: string
  whoItHelps: string
  cost: string
  phone?: string
  url?: string
}

interface TaxTip {
  title: string
  detail: string
  savings?: string
}

interface CivicGigWorkerRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "misclassification-complaint": "border-[#B31942] text-[#B31942]",
  "workers-comp": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  unemployment: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "tax-help": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "collective-action": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "portable-benefits": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "legal-aid": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "worker-org": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicGigWorkerRights({ location, language = "en" }: CivicGigWorkerRightsProps) {
  const [data, setData] = useState<{ rights: GigRight[], resources: GigResource[], taxTips: TaxTip[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/gig-worker-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load gig worker rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-amber-500" />
            Gig worker &amp; independent contractor rights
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
              <p className="text-xs font-semibold mb-1">Rights for gig &amp; platform workers</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    {r.status === "federal-law"
                      ? <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                      : <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" />}
                    <div>
                      <p className="font-medium">{r.right}
                        <Badge variant="outline" className={`text-xs ml-1 ${r.status === "federal-law" ? "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400" : r.status === "some-states" ? "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400" : "border-muted-foreground text-muted-foreground"}`}>
                          {r.status.replace(/-/g, " ")}
                        </Badge>
                      </p>
                      <p className="text-muted-foreground">{r.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.taxTips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Self-employment tax tips</p>
              <div className="space-y-1">
                {data.taxTips.map((t, i) => (
                  <div key={i} className="text-xs">
                    <p className="font-medium">{t.title}</p>
                    <p className="text-muted-foreground">{t.detail}</p>
                    {t.savings && <p className="text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Potential: {t.savings}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Resources in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">For:</span> {r.whoItHelps}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. File worker misclassification complaints with the DOL Wage and Hour Division at dol.gov/agencies/whd or call 1-866-487-9243.</p>
        </CardContent>
      )}
    </Card>
  )
}
