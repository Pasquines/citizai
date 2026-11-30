import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Gavel, Sparkles, ExternalLink, DollarSign, Clock, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface SmallClaimsData {
  court: string
  maxLimit: string
  filingFee: string
  hearingTimeline: string
  courtUrl?: string
  filingUrl?: string
  phone?: string
  eligibleClaims: string[]
  steps: string[]
  tips: string[]
  collectingJudgment: string
}

interface CivicSmallClaimsProps {
  location: string
  language?: string
}

export default function CivicSmallClaims({ location, language = "en" }: CivicSmallClaimsProps) {
  const [data, setData] = useState<SmallClaimsData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/small-claims", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load small claims info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Gavel className="h-5 w-5 text-amber-500" />
            Small claims court guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View guide" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">Court</p>
              <p className="font-medium">{data.court}</p>
            </div>
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">Max claim limit</p>
              <p className="font-medium text-green-600 dark:text-green-400 flex items-center gap-1"><DollarSign className="h-3 w-3" />{data.maxLimit}</p>
            </div>
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">Filing fee</p>
              <p className="font-medium">{data.filingFee}</p>
            </div>
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">Hearing timeline</p>
              <p className="font-medium flex items-center gap-1"><Clock className="h-3 w-3 text-amber-500" />{data.hearingTimeline}</p>
            </div>
          </div>

          {data.eligibleClaims.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">What you can sue for</p>
              <div className="flex flex-wrap gap-1">
                {data.eligibleClaims.map((c, i) => (
                  <span key={i} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{c}</span>
                ))}
              </div>
            </div>
          )}

          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to file</p>
              <ol className="space-y-0.5">
                {data.steps.map((step, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <span className="shrink-0 text-foreground font-bold">{i + 1}.</span>{step}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {data.tips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />Tips for winning
              </p>
              <ul className="space-y-0.5">
                {data.tips.map((tip, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-green-500 shrink-0 mt-0.5">•</span>{tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold mb-0.5">Collecting your judgment</p>
            <p className="text-xs text-muted-foreground">{data.collectingJudgment}</p>
          </div>

          <div className="flex flex-wrap gap-3 text-xs pt-1 border-t">
            {data.filingUrl && <a href={data.filingUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />File a claim</a>}
            {data.courtUrl && <a href={data.courtUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Court website</a>}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Contact your local courthouse for current filing fees and procedures.</p>
        </CardContent>
      )}
    </Card>
  )
}
