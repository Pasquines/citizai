import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Banknote, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WageTheftType {
  type: string
  description: string
  example: string
  isIllegal: boolean
}

interface WageTheftResource {
  name: string
  resourceType: "complaint" | "back-pay" | "retaliation-protection" | "record-keeping" | "legal-aid" | "class-action" | "state-labor" | "federal-dol"
  description: string
  howToFile: string
  recoverableDamages?: string
  cost: string
  phone?: string
  url?: string
}

interface CivicWageTheftProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  complaint: "border-[#B31942] text-[#B31942]",
  "back-pay": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "retaliation-protection": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "record-keeping": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "legal-aid": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "class-action": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "state-labor": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "federal-dol": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicWageTheft({ location, language = "en" }: CivicWageTheftProps) {
  const [data, setData] = useState<{ theftTypes: WageTheftType[], resources: WageTheftResource[], minimumWage?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/wage-theft", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load wage theft info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-green-600" />
            Wage theft &amp; minimum wage rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Get paid what you're owed" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.minimumWage && (
            <div className="bg-green-50 dark:bg-green-950/30 rounded-md p-2 text-xs">
              <p className="font-semibold text-green-700 dark:text-green-400 flex items-center gap-1"><DollarSign className="h-3.5 w-3.5" />Minimum wage in {location}: {data.minimumWage}</p>
              <p className="text-muted-foreground mt-0.5">Tipped workers, young workers, and learners may have different minimums.</p>
            </div>
          )}

          {data.theftTypes.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Common wage theft — recognize it</p>
              <div className="space-y-1">
                {data.theftTypes.map((t, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <AlertTriangle className="h-3 w-3 text-[#B31942] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">{t.type}</p>
                      <p className="text-muted-foreground">{t.description}</p>
                      <p className="text-muted-foreground italic">Example: {t.example}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to recover stolen wages</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.resourceType]}`}>{r.resourceType.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToFile}</span></p>
                    {r.recoverableDamages && <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Recover: {r.recoverableDamages}</p>}
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File now</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. File a wage claim with the DOL Wage and Hour Division at dol.gov/agencies/whd/contact/complaints or call 1-866-487-9243. Retaliation for reporting is illegal under the FLSA.</p>
        </CardContent>
      )}
    </Card>
  )
}
