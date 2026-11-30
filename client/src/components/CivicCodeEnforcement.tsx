import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, AlertTriangle, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CodeViolation {
  violation: string
  type: "property-maintenance" | "overgrown-vegetation" | "junk-vehicle" | "unpermitted-work" | "noise" | "trash" | "graffiti" | "sign" | "appeal" | "tenant-rights"
  description: string
  penalty?: string
  howToReport: string
  howToComply: string
  timeToCorrect?: string
  url?: string
  phone?: string
}

interface CivicCodeEnforcementProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "property-maintenance": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "overgrown-vegetation": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "junk-vehicle": "border-[#B31942] text-[#B31942]",
  "unpermitted-work": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  noise: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  trash: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  graffiti: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  sign: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  appeal: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "tenant-rights": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicCodeEnforcement({ location, language = "en" }: CivicCodeEnforcementProps) {
  const [data, setData] = useState<{ violations: CodeViolation[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/code-enforcement", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load code enforcement info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            Code enforcement — violations, reporting &amp; appeals
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Report or respond" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.violations.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Common code violations &amp; how to handle them in {location}</p>
              <div className="space-y-1.5">
                {data.violations.map((v, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{v.violation}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[v.type]}`}>{v.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{v.description}</p>
                    {v.penalty && <p className="text-xs text-[#B31942] font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Penalty: {v.penalty}</p>}
                    {v.timeToCorrect && <p className="text-xs text-muted-foreground">Time to correct: {v.timeToCorrect}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">To comply:</span> {v.howToComply}</span></p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Report to:</span> {v.howToReport}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {v.phone && <a href={`tel:${v.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{v.phone}</a>}
                      {v.url && <a href={v.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Report / appeal</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. If you receive a violation notice, you have the right to appeal — typically within 10–30 days. Request a hearing in writing. Tenants can report habitability violations to {location} code enforcement even if the landlord is the property owner — retaliation for reporting is illegal.</p>
        </CardContent>
      )}
    </Card>
  )
}
