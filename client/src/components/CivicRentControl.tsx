import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Key, Sparkles, ExternalLink, CheckCircle, XCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface RentControlInfo {
  hasRentControl: boolean
  coverageType: string
  maxAnnualIncrease?: string
  exemptions: string[]
  tenantRights: string[]
  landlordObligations: string[]
  reportingAgency?: string
  reportingPhone?: string
  reportingUrl?: string
  pendingLegislation?: string
  summary: string
}

interface CivicRentControlProps {
  location: string
  language?: string
}

export default function CivicRentControl({ location, language = "en" }: CivicRentControlProps) {
  const [info, setInfo] = useState<RentControlInfo | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/rent-control", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setInfo(data); setExpanded(true) },
    onError: () => toast({ title: "Could not load rent control info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Key className="h-5 w-5 text-amber-500" />
            Rent control & tenant rights
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (info) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!info && !mutation.isPending ? "Check laws" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && info && (
        <CardContent className="space-y-3">
          <div className={`flex items-center gap-2 p-2.5 rounded-md border ${info.hasRentControl ? "border-green-500 bg-green-50/50 dark:bg-green-950/20" : "border-amber-400 bg-amber-50/50 dark:bg-amber-950/20"}`}>
            {info.hasRentControl
              ? <CheckCircle className="h-5 w-5 text-green-500 shrink-0" />
              : <XCircle className="h-5 w-5 text-amber-500 shrink-0" />}
            <div>
              <p className="text-sm font-semibold">{info.hasRentControl ? "Rent control / stabilization applies" : "No local rent control"}</p>
              <p className="text-xs text-muted-foreground">{info.coverageType}</p>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">{info.summary}</p>

          {info.maxAnnualIncrease && (
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">Max annual increase</Badge>
              <span className="text-sm font-medium">{info.maxAnnualIncrease}</span>
            </div>
          )}

          {info.tenantRights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Your tenant rights</p>
              <ul className="space-y-0.5">
                {info.tenantRights.map((r, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <CheckCircle className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />{r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {info.exemptions.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Common exemptions</p>
              <ul className="space-y-0.5">
                {info.exemptions.map((e, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <span className="shrink-0 text-amber-500">·</span>{e}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {info.pendingLegislation && (
            <div className="p-2 rounded-md bg-muted/40 border">
              <p className="text-xs font-medium mb-0.5">Pending legislation</p>
              <p className="text-xs text-muted-foreground">{info.pendingLegislation}</p>
            </div>
          )}

          {(info.reportingPhone || info.reportingUrl) && (
            <div className="space-y-1">
              <p className="text-xs font-semibold">Report a violation</p>
              {info.reportingAgency && <p className="text-xs text-muted-foreground">{info.reportingAgency}</p>}
              {info.reportingPhone && (
                <a href={`tel:${info.reportingPhone}`}
                  className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                  {info.reportingPhone}
                </a>
              )}
              {info.reportingUrl && (
                <a href={info.reportingUrl} target="_blank" rel="noopener noreferrer"
                  className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                  <ExternalLink className="h-3 w-3" />File a complaint online
                </a>
              )}
            </div>
          )}

          <p className="text-xs text-muted-foreground pt-1 border-t">AI-generated. Consult a tenant attorney or housing authority for legal advice.</p>
        </CardContent>
      )}
    </Card>
  )
}
