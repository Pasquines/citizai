import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, AlertOctagon, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Shield } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TraffickingResource {
  name: string
  type: "hotline" | "survivor-services" | "legal-aid" | "t-visa" | "safe-harbor" | "shelter" | "healthcare" | "report-tip" | "prevention"
  description: string
  eligibility?: string
  cost: string
  howToAccess: string
  phone?: string
  textLine?: string
  url?: string
}

interface CivicTraffickingProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  hotline: "border-[#B31942] text-[#B31942]",
  "survivor-services": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "legal-aid": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "t-visa": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "safe-harbor": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  shelter: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  healthcare: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "report-tip": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  prevention: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicTrafficking({ location, language = "en" }: CivicTraffickingProps) {
  const [data, setData] = useState<{ resources: TraffickingResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/trafficking", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load anti-trafficking resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertOctagon className="h-5 w-5 text-[#B31942]" />
            Human trafficking — report, survivor help &amp; T-Visa
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-red-50 dark:bg-red-950/30 rounded-md p-2 text-xs flex items-start gap-1.5">
            <Shield className="h-3.5 w-3.5 text-[#B31942] shrink-0 mt-0.5" />
            <p className="text-[#B31942]">National Human Trafficking Hotline: <a href="tel:1-888-373-7888" className="font-bold hover:underline">1-888-373-7888</a> or text 233733. All calls confidential. If in danger, call 911.</p>
          </div>

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Anti-trafficking resources in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.eligibility && <p className="text-xs text-muted-foreground"><span className="font-medium">Who:</span> {r.eligibility}</p>}
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Access:</span> {r.howToAccess}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.textLine && <span className="text-muted-foreground">Text: {r.textLine}</span>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. T-Visa gives trafficking survivors legal immigration status and work authorization. Safe harbor laws protect minors from prosecution. DHS Blue Campaign: dhs.gov/blue-campaign. Report tips at tips.dhs.gov.</p>
        </CardContent>
      )}
    </Card>
  )
}
