import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Activity, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface EarthquakeResource {
  topic: string
  type: "drop-cover-hold" | "seismic-zone" | "structural-retrofit" | "gas-shutoff" | "emergency-kit" | "after-quake" | "tsunami-risk" | "insurance" | "fema-aid" | "alert-system"
  description: string
  localDetail?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicEarthquakePrepProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "drop-cover-hold": "border-[#B31942] text-[#B31942]",
  "seismic-zone": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "structural-retrofit": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "gas-shutoff": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "emergency-kit": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "after-quake": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "tsunami-risk": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  insurance: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "fema-aid": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "alert-system": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicEarthquakePrep({ location, language = "en" }: CivicEarthquakePrepProps) {
  const [data, setData] = useState<{ resources: EarthquakeResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/earthquake-prep", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load earthquake prep info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-orange-500" />
            Earthquake preparedness — drop, cover, hold on &amp; more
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
              <p className="text-xs font-semibold mb-1">Earthquake prep for {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.localDetail && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.localDetail}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{r.howToAccess}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn / prepare</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. ShakeAlert (western US): shakealert.org. USGS earthquake hazards: earthquake.usgs.gov. CA Earthquake Authority (insurance): earthquakeauthority.com. MyShake app (CA). Do NOT run outside during shaking — most injuries are from falling debris. Prepare now — earthquakes give no warning.</p>
        </CardContent>
      )}
    </Card>
  )
}
