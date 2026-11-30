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
  type: "city-park" | "regional-park" | "trail" | "recreation-center" | "pool" | "sports-complex" | "community-garden"
  amenities: string[]
  address: string
  hours?: string
  admission: string
  upcomingEvent?: string
  url?: string
}

interface CivicParksRecreationProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "city-park": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "regional-park": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  trail: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "recreation-center": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  pool: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "sports-complex": "border-[#B31942] text-[#B31942]",
  "community-garden": "border-green-500 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicParksRecreation({ location, language = "en" }: CivicParksRecreationProps) {
  const [parks, setParks] = useState<Park[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/parks", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setParks(data.parks || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load parks & recreation", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Trees className="h-5 w-5 text-green-600 dark:text-green-400" />
            Parks & recreation
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (parks) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!parks && !mutation.isPending ? "Explore parks" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && parks && (
        <CardContent>
          {parks.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your city's parks & recreation website for local options.</p>
          ) : (
            <div className="space-y-3">
              {parks.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {p.amenities.slice(0, 4).map((a, ai) => (
                      <span key={ai} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{a}</span>
                    ))}
                    {p.amenities.length > 4 && <span className="text-xs text-muted-foreground">+{p.amenities.length - 4} more</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" />{p.address}</span>
                    {p.hours && <span className="flex items-center gap-1"><Clock className="h-3 w-3 shrink-0" />{p.hours}</span>}
                  </div>
                  <p className="text-xs"><span className="font-medium">Admission:</span> <span className="text-muted-foreground">{p.admission}</span></p>
                  {p.upcomingEvent && <p className="text-xs text-green-600 dark:text-green-400"><span className="font-medium">Upcoming:</span> {p.upcomingEvent}</p>}
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />More info
                    </a>
                  )}
                  {i < parks.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Check with your local parks department for current hours and events.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
