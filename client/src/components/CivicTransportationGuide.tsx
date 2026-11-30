import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Bus, Sparkles, ExternalLink, PhoneCall, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TransitOption {
  name: string
  type: "bus" | "subway" | "light-rail" | "commuter-rail" | "ferry" | "bike-share" | "scooter" | "paratransit" | "rideshare" | "carpool"
  description: string
  fare: string
  passPrices?: string
  discounts?: string[]
  coverage: string
  frequency?: string
  phone?: string
  app?: string
  url?: string
  tripPlannerUrl?: string
  accessible: boolean
}

interface CivicTransportationGuideProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  bus: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  subway: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "light-rail": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "commuter-rail": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  ferry: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "bike-share": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  scooter: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  paratransit: "border-[#B31942] text-[#B31942]",
  rideshare: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  carpool: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicTransportationGuide({ location, language = "en" }: CivicTransportationGuideProps) {
  const [options, setOptions] = useState<TransitOption[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/transportation-guide", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setOptions(data.options || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load transit info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Bus className="h-5 w-5 text-foreground" />
            Public transportation guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (options) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!options && !mutation.isPending ? "View transit" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && options && (
        <CardContent>
          {options.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your city's transit authority website or Google Maps to plan your trip.</p>
          ) : (
            <div className="space-y-3">
              {options.map((opt, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{opt.name}</p>
                      <p className="text-xs text-muted-foreground">{opt.coverage}</p>
                    </div>
                    <div className="flex flex-col gap-0.5 items-end shrink-0">
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[opt.type]}`}>{opt.type.replace(/-/g, " ")}</Badge>
                      {opt.accessible && <span className="text-xs text-green-600 dark:text-green-400 font-medium">ADA accessible</span>}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{opt.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Fare: {opt.fare}</span>
                    {opt.frequency && <span className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />{opt.frequency}</span>}
                  </div>
                  {opt.passPrices && <p className="text-xs text-muted-foreground">Passes: {opt.passPrices}</p>}
                  {opt.discounts && opt.discounts.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {opt.discounts.map((d, di) => <span key={di} className="text-xs bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300 px-1.5 py-0.5 rounded">{d}</span>)}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {opt.phone && <a href={`tel:${opt.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{opt.phone}</a>}
                    {opt.url && <a href={opt.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    {opt.tripPlannerUrl && <a href={opt.tripPlannerUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline"><ExternalLink className="h-3 w-3" />Plan trip</a>}
                  </div>
                  {i < options.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Check agency websites for real-time schedules and fare updates.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
