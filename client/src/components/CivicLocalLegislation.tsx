import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, ScrollText, Sparkles, ExternalLink, CalendarDays, TrendingUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LocalBill {
  title: string
  billNumber?: string
  status: "introduced" | "committee" | "passed-chamber" | "signed" | "vetoed" | "failed"
  summary: string
  topic: "housing" | "education" | "public-safety" | "environment" | "budget" | "health" | "infrastructure" | "labor" | "other"
  introducedDate?: string
  nextAction?: string
  sponsor?: string
  impact: string
  url?: string
}

interface CivicLocalLegislationProps {
  location: string
  language?: string
}

const STATUS_COLORS: Record<string, string> = {
  introduced: "border-[#0A3161] text-[#0A3161] dark:border-blue-400 dark:text-blue-400",
  committee: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "passed-chamber": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  signed: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  vetoed: "border-[#B31942] text-[#B31942]",
  failed: "border-muted-foreground text-muted-foreground",
}

const TOPIC_COLORS: Record<string, string> = {
  housing: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  education: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "public-safety": "border-[#B31942] text-[#B31942]",
  environment: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  budget: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  health: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  infrastructure: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  labor: "border-[#0A3161] text-[#0A3161] dark:border-blue-400 dark:text-blue-400",
  other: "border-muted-foreground text-muted-foreground",
}

export default function CivicLocalLegislation({ location, language = "en" }: CivicLocalLegislationProps) {
  const [bills, setBills] = useState<LocalBill[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/local-legislation", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setBills(data.bills || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load local legislation", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-purple-500" />
            Local legislation tracker
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (bills) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!bills && !mutation.isPending ? "Track bills" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && bills && (
        <CardContent>
          {bills.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your city council or state legislature website to track active local legislation.</p>
          ) : (
            <div className="space-y-3">
              {bills.map((bill, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{bill.title}</p>
                      {bill.billNumber && <p className="text-xs text-muted-foreground">{bill.billNumber}</p>}
                    </div>
                    <div className="flex flex-col gap-0.5 items-end shrink-0">
                      <Badge variant="outline" className={`text-xs ${STATUS_COLORS[bill.status]}`}>{bill.status.replace(/-/g, " ")}</Badge>
                      <Badge variant="outline" className={`text-xs ${TOPIC_COLORS[bill.topic]}`}>{bill.topic.replace(/-/g, " ")}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{bill.summary}</p>
                  <p className="text-xs flex items-start gap-1">
                    <TrendingUp className="h-3 w-3 shrink-0 mt-0.5 text-purple-500" />
                    <span className="text-muted-foreground"><span className="font-medium">Impact:</span> {bill.impact}</span>
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {bill.sponsor && <span>Sponsor: {bill.sponsor}</span>}
                    {bill.introducedDate && <span className="flex items-center gap-0.5"><CalendarDays className="h-3 w-3" />Introduced: {bill.introducedDate}</span>}
                  </div>
                  {bill.nextAction && <p className="text-xs text-amber-600 dark:text-amber-400">Next: {bill.nextAction}</p>}
                  {bill.url && <a href={bill.url} target="_blank" rel="noopener noreferrer" className="text-xs flex items-center gap-1 text-[#0A3161] dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />View full text</a>}
                  {i < bills.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated typical legislation. Visit your city/state legislature site for real-time bill tracking.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
