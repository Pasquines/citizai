import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, AlertTriangle, Sparkles, ExternalLink, CheckSquare, Phone } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DisasterPrepData {
  localRisks: Array<{ risk: string; level: "high" | "moderate" | "low"; note: string }>
  kitItems: string[]
  emergencyContacts: Array<{ name: string; number: string }>
  evacuationInfo: string
  alertSystem: string
  alertUrl?: string
  femaUrl: string
  shelterInfo: string
}

interface CivicDisasterPrepProps {
  location: string
  language?: string
}

const RISK_COLORS: Record<string, string> = {
  high: "border-[#B31942] text-[#B31942] bg-[#B31942]/5",
  moderate: "border-amber-500 text-amber-700 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20",
  low: "border-green-500 text-green-700 dark:text-green-400 bg-green-50/50 dark:bg-green-950/20",
}

export default function CivicDisasterPrep({ location, language = "en" }: CivicDisasterPrepProps) {
  const [data, setData] = useState<DisasterPrepData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/disaster-prep", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load disaster prep info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Emergency preparedness
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (data) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Prepare now" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && data && (
        <CardContent className="space-y-3">
          {data.localRisks.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1.5">Local hazard risks</p>
              <div className="space-y-1">
                {data.localRisks.map((r, i) => (
                  <div key={i} className={`flex items-center justify-between px-2 py-1 rounded-md border text-xs ${RISK_COLORS[r.level]}`}>
                    <span className="font-medium">{r.risk}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground text-xs">{r.note}</span>
                      <Badge variant="outline" className={`text-xs ${RISK_COLORS[r.level].split(" ")[0]} ${RISK_COLORS[r.level].split(" ")[1]}`}>{r.level}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold mb-1.5">Emergency kit essentials</p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
              {data.kitItems.map((item, i) => (
                <div key={i} className="flex items-center gap-1 text-xs text-muted-foreground">
                  <CheckSquare className="h-3 w-3 text-green-500 shrink-0" />{item}
                </div>
              ))}
            </div>
          </div>

          {data.emergencyContacts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Emergency contacts</p>
              <div className="space-y-1">
                {data.emergencyContacts.map((c, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <Phone className="h-3 w-3 text-[#B31942] shrink-0" />
                    <span className="font-medium">{c.name}:</span>
                    <a href={`tel:${c.number}`} className="text-foreground dark:text-blue-400 hover:underline">{c.number}</a>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-2 rounded-md bg-muted/40 border space-y-1">
            <p className="text-xs font-medium">Evacuation: <span className="font-normal text-muted-foreground">{data.evacuationInfo}</span></p>
            <p className="text-xs font-medium">Shelter: <span className="font-normal text-muted-foreground">{data.shelterInfo}</span></p>
            <p className="text-xs font-medium">Alert system: <span className="font-normal text-muted-foreground">{data.alertSystem}</span></p>
          </div>

          <div className="flex gap-3 flex-wrap">
            {data.alertUrl && (
              <a href={data.alertUrl} target="_blank" rel="noopener noreferrer"
                className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                <ExternalLink className="h-3 w-3" />Sign up for alerts
              </a>
            )}
            <a href={data.femaUrl} target="_blank" rel="noopener noreferrer"
              className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
              <ExternalLink className="h-3 w-3" />FEMA resources
            </a>
          </div>
          <p className="text-xs text-muted-foreground">AI-generated guidance. For official plans, visit your county emergency management office.</p>
        </CardContent>
      )}
    </Card>
  )
}
