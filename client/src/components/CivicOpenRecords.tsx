import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, FileSearch, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface RecordsRequest {
  type: string
  requestType: "foia" | "state-public-records" | "local-records" | "police-records" | "court-records" | "property-records" | "school-records" | "health-records" | "appeals"
  description: string
  agency: string
  howToFile: string
  fee?: string
  responseDeadline?: string
  exemptions?: string
  url?: string
  phone?: string
}

interface CivicOpenRecordsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  foia: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "state-public-records": "border-[#B31942] text-[#B31942]",
  "local-records": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "police-records": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "court-records": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "property-records": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "school-records": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "health-records": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  appeals: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicOpenRecords({ location, language = "en" }: CivicOpenRecordsProps) {
  const [data, setData] = useState<{ requests: RecordsRequest[], tip?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/open-records", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load open records info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FileSearch className="h-5 w-5 text-foreground" />
            FOIA &amp; open records — access government documents
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Request records" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.tip && (
            <p className="text-xs text-muted-foreground bg-muted/40 rounded-md p-2">{data.tip}</p>
          )}
          {data.requests.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Records you can request in {location}</p>
              <div className="space-y-1.5">
                {data.requests.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.type}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.requestType]}`}>{r.requestType.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">File with:</span> {r.agency}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToFile}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {r.fee && <span className="flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{r.fee}</span>}
                      {r.responseDeadline && <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" />Agency must respond: {r.responseDeadline}</span>}
                    </div>
                    {r.exemptions && <p className="text-xs text-muted-foreground"><span className="font-medium">Common exemptions:</span> {r.exemptions}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File request</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Submit FOIA requests at FOIA.gov or use MuckRock.com to submit, track and share requests. {location} state open records law may have shorter response deadlines than federal FOIA (20 business days).</p>
        </CardContent>
      )}
    </Card>
  )
}
