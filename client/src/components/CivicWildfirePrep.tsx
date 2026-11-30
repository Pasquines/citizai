import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Flame, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WildfireResource {
  topic: string
  type: "evacuation-plan" | "go-bag" | "defensible-space" | "fire-insurance" | "air-quality" | "alert-system" | "utility-shutoff" | "debris-cleanup" | "fema-assistance" | "prevention"
  description: string
  stateResource?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicWildfirePrepProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "evacuation-plan": "border-[#B31942] text-[#B31942]",
  "go-bag": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "defensible-space": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "fire-insurance": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "air-quality": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "alert-system": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "utility-shutoff": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "debris-cleanup": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "fema-assistance": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  prevention: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicWildfirePrep({ location, language = "en" }: CivicWildfirePrepProps) {
  const [data, setData] = useState<{ resources: WildfireResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/wildfire-prep", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load wildfire prep info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            Wildfire preparedness — evacuation, insurance &amp; aid
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Prepare now" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Wildfire prep resources for {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateResource && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.stateResource}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{r.howToAccess}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get prepared</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. FEMA disaster assistance: DisasterAssistance.gov or 1-800-621-3362. Air quality during wildfire: AirNow.gov. ReadyForWildfire.org. Notify your utility immediately if evacuating. After fire: document all damage photographically before cleanup for insurance and FEMA claims.</p>
        </CardContent>
      )}
    </Card>
  )
}
