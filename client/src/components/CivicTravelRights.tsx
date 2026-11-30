import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Plane, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TravelRightsInfo {
  topic: string
  type: "flight-delay" | "denied-boarding" | "lost-baggage" | "hotel-overbooking" | "cruise-rights" | "travel-insurance" | "tsa-rights" | "passport-rights" | "car-rental-rights" | "travel-complaint"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicTravelRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "flight-delay": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "denied-boarding": "border-[#B31942] text-[#B31942]",
  "lost-baggage": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "hotel-overbooking": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "cruise-rights": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "travel-insurance": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "tsa-rights": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "passport-rights": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "car-rental-rights": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "travel-complaint": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicTravelRights({ location, language = "en" }: CivicTravelRightsProps) {
  const [data, setData] = useState<{ info: TravelRightsInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/travel-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load travel rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Plane className="h-5 w-5 text-foreground" />
            Traveler rights — flight delays, baggage, overbooking &amp; TSA
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Traveler rights — US &amp; international</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">Note:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.action}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. DOT Airline Passenger Bill of Rights (2024 expansion): airlines must issue automatic cash refunds for canceled/significantly delayed flights; free family seating; disclosure of all fees upfront. Denied boarding (involuntary): up to 400% of one-way fare ($1,550 max) for delays over 2 hours domestic; airlines must first solicit volunteers. Lost luggage: up to $3,800 domestic liability; $1,288 international (Montreal Convention). TSA: you can opt out of full-body scanner (pat-down instead); you can film TSA at checkpoints; you can request a private screening. Hotel overbooking: no federal law — hotels set their own walking policy; use credit card to dispute no-show charges if you were walked without notice. DOT Aviation Consumer Protection: 1-202-366-2220.</p>
        </CardContent>
      )}
    </Card>
  )
}
