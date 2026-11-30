import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Waves, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CoastalRight {
  topic: string
  type: "public-trust" | "beach-access" | "private-vs-public" | "coastal-permit" | "wetlands-protection" | "fishing-rights" | "boating-rules" | "sea-level-rise" | "tidelands" | "advocacy"
  description: string
  stateRule?: string
  howToExercise: string
  url?: string
  phone?: string
}

interface CivicCoastalAccessProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "public-trust": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "beach-access": "border-[#B31942] text-[#B31942]",
  "private-vs-public": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "coastal-permit": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "wetlands-protection": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "fishing-rights": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "boating-rules": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "sea-level-rise": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  tidelands: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  advocacy: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicCoastalAccess({ location, language = "en" }: CivicCoastalAccessProps) {
  const [data, setData] = useState<{ rights: CoastalRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/coastal-access", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load coastal access info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Waves className="h-5 w-5 text-sky-500" />
            Coastal &amp; beach access rights — public trust doctrine
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know beach rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Coastal access rights in {location}</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{r.howToExercise}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. The Public Trust Doctrine holds that tidal and navigable waters belong to the public. In most states, the wet sand (below the mean high tide line) is always public. Dry sand above the tide line may be private. California Coastal Commission: coastal.ca.gov. Surfrider Foundation: surfrider.org. Report illegal beach closures to your state coastal agency.</p>
        </CardContent>
      )}
    </Card>
  )
}
