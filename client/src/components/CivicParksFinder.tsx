import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Trees, Sparkles, ExternalLink, MapPin, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface Park {
  name: string
  type: "national" | "state" | "regional" | "city" | "neighborhood" | "dog-park" | "beach" | "trail"
  address: string
  highlights: string[]
  hours?: string
  fee?: string
  url?: string
  mapUrl?: string
  amenities: string[]
}

interface CivicParksFinderProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  national: "border-[#B31942] text-[#B31942]",
  state: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  regional: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  city: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  neighborhood: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "dog-park": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  beach: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  trail: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicParksFinder({ location, language = "en" }: CivicParksFinderProps) {
  const [parks, setParks] = useState<Park[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/parks-finder", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setParks(data.parks || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load parks info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Trees className="h-5 w-5 text-green-500" />
            Local parks &amp; trails
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (parks) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!parks && !mutation.isPending ? "Find parks" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && parks && (
        <CardContent>
          {parks.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your city's parks department website or nps.gov to find local parks and recreation areas.</p>
          ) : (
            <div className="space-y-3">
              {parks.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{p.address}</p>
                  {p.hours && <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />{p.hours}</p>}
                  {p.fee && <p className="text-xs text-muted-foreground">Entry: {p.fee}</p>}
                  {p.highlights.length > 0 && (
                    <ul className="space-y-0.5">
                      {p.highlights.map((h, hi) => (
                        <li key={hi} className="text-xs text-muted-foreground flex items-start gap-1">
                          <span className="text-green-500 shrink-0 mt-0.5">•</span>{h}
                        </li>
                      ))}
                    </ul>
                  )}
                  {p.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {p.amenities.map((a, ai) => (
                        <span key={ai} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{a}</span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.mapUrl && <a href={p.mapUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><MapPin className="h-3 w-3" />View map</a>}
                    {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Park info</a>}
                  </div>
                  {i < parks.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify hours and fees with each park before visiting.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
