import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, FileX, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Scale } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ExpungementInfo {
  eligibleOffenses: string[]
  ineligibleOffenses: string[]
  waitingPeriod: string
  costToFile: string
  freeClinicAvailable: boolean
  steps: { step: number; title: string; description: string; url?: string }[]
}

interface ExpungementResource {
  name: string
  type: "legal-aid" | "clinic" | "online-tool" | "court" | "reentry-org" | "clean-slate"
  description: string
  cost: string
  phone?: string
  url?: string
}

interface CivicExpungementProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "legal-aid": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  clinic: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "online-tool": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  court: "border-[#B31942] text-[#B31942]",
  "reentry-org": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "clean-slate": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

export default function CivicExpungement({ location, language = "en" }: CivicExpungementProps) {
  const [data, setData] = useState<{ info: ExpungementInfo; resources: ExpungementResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/expungement", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load expungement info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FileX className="h-5 w-5 text-foreground" />
            Record expungement &amp; sealing
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check eligibility" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-muted/50 rounded-md p-2 space-y-1 text-xs">
            <p className="font-semibold">Expungement basics in {location}</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-muted-foreground">
              <span><span className="font-medium text-foreground">Wait period:</span> {data.info.waitingPeriod}</span>
              <span><span className="font-medium text-foreground">Filing fee:</span> {data.info.costToFile}</span>
            </div>
            {data.info.freeClinicAvailable && (
              <p className="text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3" />Free expungement clinics available</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            {data.info.eligibleOffenses.length > 0 && (
              <div>
                <p className="font-semibold text-green-600 dark:text-green-400 mb-0.5">Often eligible</p>
                {data.info.eligibleOffenses.map((o, i) => (
                  <p key={i} className="flex items-start gap-1 text-muted-foreground"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />{o}</p>
                ))}
              </div>
            )}
            {data.info.ineligibleOffenses.length > 0 && (
              <div>
                <p className="font-semibold text-[#B31942] mb-0.5">Usually ineligible</p>
                {data.info.ineligibleOffenses.map((o, i) => (
                  <p key={i} className="flex items-start gap-1 text-muted-foreground"><AlertTriangle className="h-3 w-3 text-[#B31942] shrink-0 mt-0.5" />{o}</p>
                ))}
              </div>
            )}
          </div>

          {data.info.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Steps to file</p>
              <div className="space-y-1.5">
                {data.info.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline mt-0.5"><ExternalLink className="h-3 w-3" />Go to form</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free &amp; low-cost help</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground flex items-start gap-1"><Scale className="h-3 w-3 shrink-0 mt-0.5" />AI-generated. Consult a licensed attorney for advice specific to your record and situation.</p>
        </CardContent>
      )}
    </Card>
  )
}
