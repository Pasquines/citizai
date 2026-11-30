import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Bus, Sparkles, ExternalLink, MapPin, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TransitMode {
  mode: string
  operator: string
  coverage: string
  fare: string
  fareCard?: string
  reducedFare: string
  scheduleUrl?: string
  appName?: string
  tripPlannerUrl?: string
}

interface CivicPublicTransitProps {
  location: string
  language?: string
}

const MODE_COLORS: Record<string, string> = {
  bus: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  rail: "border-[#B31942] text-[#B31942]",
  subway: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  ferry: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "light-rail": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  commuter: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  paratransit: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicPublicTransit({ location, language = "en" }: CivicPublicTransitProps) {
  const [modes, setModes] = useState<TransitMode[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/transit", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setModes(data.modes || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load transit info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Bus className="h-5 w-5 text-foreground" />
            Public transit guide
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (modes) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!modes && !mutation.isPending ? "View transit" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && modes && (
        <CardContent>
          {modes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No major transit found. Check 511.org or Google Maps for transit options.</p>
          ) : (
            <div className="space-y-3">
              {modes.map((m, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{m.operator}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${MODE_COLORS[m.mode] ?? "border-muted-foreground text-muted-foreground"}`}>{m.mode}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3 shrink-0" />{m.coverage}
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="flex items-center gap-1"><DollarSign className="h-3 w-3 text-green-500" /><span className="font-medium">Fare:</span> <span className="text-muted-foreground">{m.fare}</span></span>
                    {m.fareCard && <span className="text-muted-foreground">Card: {m.fareCard}</span>}
                  </div>
                  <p className="text-xs"><span className="font-medium">Reduced fare:</span> <span className="text-muted-foreground">{m.reducedFare}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {m.appName && <span className="text-muted-foreground">App: {m.appName}</span>}
                    {m.tripPlannerUrl && (
                      <a href={m.tripPlannerUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Plan a trip
                      </a>
                    )}
                    {m.scheduleUrl && (
                      <a href={m.scheduleUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <Clock className="h-3 w-3" />Schedules
                      </a>
                    )}
                  </div>
                  {i < modes.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Check operator websites for real-time arrivals and service alerts.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
