import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, ShieldAlert, Sparkles, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SafetyAlert {
  type: string
  severity: "critical" | "warning" | "advisory"
  title: string
  description: string
  actionRequired: string
  source?: string
}

interface CivicSafetyAlertProps {
  location: string
  language?: string
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: "border-[#B31942] bg-[#B31942]/5 text-[#B31942]",
  warning: "border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400",
  advisory: "border-foreground bg-foreground/5 text-foreground dark:text-blue-400",
}

export default function CivicSafetyAlert({ location, language = "en" }: CivicSafetyAlertProps) {
  const [alerts, setAlerts] = useState<SafetyAlert[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/safety-alerts", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setAlerts(data.alerts || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load safety alerts", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-500" />
            Public safety & alerts
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (alerts) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!alerts && !mutation.isPending ? "Check alerts" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && alerts && (
        <CardContent>
          {alerts.length === 0 ? (
            <div className="py-3 text-center">
              <p className="text-sm text-green-600 dark:text-green-400 font-medium">No active alerts for {location}</p>
              <p className="text-xs text-muted-foreground mt-1">Stay informed at your local emergency management website.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((a, i) => (
                <div key={i} className={`rounded-md border p-3 ${SEVERITY_COLORS[a.severity]}`}>
                  <div className="flex items-start gap-2 flex-wrap mb-1">
                    <p className="text-sm font-semibold flex-1">{a.title}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${SEVERITY_COLORS[a.severity].split(" ")[0]} ${SEVERITY_COLORS[a.severity].split(" ")[2]}`}>
                      {a.severity}
                    </Badge>
                  </div>
                  <p className="text-xs mb-1">{a.description}</p>
                  <p className="text-xs font-medium">Action: {a.actionRequired}</p>
                  {a.source && (
                    <a href={a.source} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 mt-1 underline">
                      <ExternalLink className="h-3 w-3" />Official source
                    </a>
                  )}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">For emergencies, call 911. Sign up for local alerts at your city's emergency management site.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
