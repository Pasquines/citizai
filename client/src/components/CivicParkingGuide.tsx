import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Car, Sparkles, ExternalLink, PhoneCall, AlertTriangle, DollarSign, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ParkingRule {
  zone: string
  type: "residential-permit" | "metered" | "time-limit" | "street-cleaning" | "snow-emergency" | "tow-zone" | "accessible" | "permit"
  description: string
  hours?: string
  cost?: string
  fineIfViolated?: string
  permitUrl?: string
}

interface ParkingService {
  name: string
  description: string
  url?: string
  phone?: string
  appName?: string
}

interface CivicParkingGuideProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "residential-permit": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  metered: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "time-limit": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "street-cleaning": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "snow-emergency": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "tow-zone": "border-[#B31942] text-[#B31942]",
  accessible: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  permit: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicParkingGuide({ location, language = "en" }: CivicParkingGuideProps) {
  const [data, setData] = useState<{ rules: ParkingRule[], services: ParkingService[], ticketPayUrl?: string, towLookupUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/parking-guide", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load parking info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Car className="h-5 w-5 text-amber-500" />
            Parking rules &amp; permits
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View rules" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-3 text-xs">
            {data.ticketPayUrl && (
              <a href={data.ticketPayUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#B31942] hover:underline">
                <ExternalLink className="h-3.5 w-3.5" />Pay a parking ticket
              </a>
            )}
            {data.towLookupUrl && (
              <a href={data.towLookupUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400 hover:underline">
                <AlertTriangle className="h-3.5 w-3.5" />Find a towed car
              </a>
            )}
          </div>

          {data.rules.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Parking rules in {location}</p>
              <div className="space-y-2">
                {data.rules.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.zone}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.hours && <span className="text-muted-foreground flex items-center gap-0.5"><CalendarDays className="h-3 w-3" />{r.hours}</span>}
                      {r.cost && <span className="text-muted-foreground flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{r.cost}</span>}
                      {r.fineIfViolated && <span className="text-[#B31942] font-medium">Fine: {r.fineIfViolated}</span>}
                    </div>
                    {r.permitUrl && (
                      <a href={r.permitUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-[#B31942] hover:underline font-medium">
                        <ExternalLink className="h-3 w-3" />Get permit
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Parking services</p>
              <div className="space-y-1">
                {data.services.map((svc, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{svc.name}</p>
                    <p className="text-xs text-muted-foreground">{svc.description}</p>
                    {svc.appName && <p className="text-xs text-muted-foreground">App: {svc.appName}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {svc.phone && <a href={`tel:${svc.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{svc.phone}</a>}
                      {svc.url && <a href={svc.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Check posted signs — they always take precedence over general rules.</p>
        </CardContent>
      )}
    </Card>
  )
}
