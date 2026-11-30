import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, FileX, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface RecordOption {
  name: string
  type: "expungement" | "sealing" | "set-aside" | "pardon" | "certificate-of-relief" | "record-check" | "background-check-rights" | "clean-slate"
  description: string
  eligibleOffenses: string
  waitingPeriod: string
  cost: string
  automatedEligibility: boolean
  howToApply: string
  url?: string
  phone?: string
}

interface CriminalRecordRight {
  right: string
  detail: string
}

interface CivicCriminalRecordProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  expungement: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  sealing: "border-[#B31942] text-[#B31942]",
  "set-aside": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  pardon: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "certificate-of-relief": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "record-check": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "background-check-rights": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "clean-slate": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicCriminalRecord({ location, language = "en" }: CivicCriminalRecordProps) {
  const [data, setData] = useState<{ options: RecordOption[], rights: CriminalRecordRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/criminal-record", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load criminal record relief info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FileX className="h-5 w-5 text-foreground" />
            Criminal record relief &amp; expungement
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Clear my record" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Your background check rights</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">{r.right}</p>
                      <p className="text-muted-foreground">{r.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.options.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Record relief options in {location}</p>
              <div className="space-y-1.5">
                {data.options.map((o, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{o.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[o.type]}`}>{o.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{o.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Eligible offenses:</span> {o.eligibleOffenses}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" />Wait: {o.waitingPeriod}</span>
                      <span className={o.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : ""}>{o.cost}</span>
                      {o.automatedEligibility && <Badge variant="outline" className="text-xs border-green-600 text-green-700 dark:border-green-400 dark:text-green-400">Automatic eligibility check</Badge>}
                    </div>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {o.howToApply}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {o.phone && <a href={`tel:${o.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{o.phone}</a>}
                      {o.url && <a href={o.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get started</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Many states now have "Clean Slate" automatic expungement laws. Visit cleanslateclearinghouse.org or call a local legal aid office to check your eligibility.</p>
        </CardContent>
      )}
    </Card>
  )
}
