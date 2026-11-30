import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Palette, Sparkles, ExternalLink, PhoneCall, CalendarDays, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ArtVenue {
  name: string
  type: "museum" | "gallery" | "theater" | "concert-hall" | "community-arts" | "public-art" | "library-arts" | "outdoor-venue" | "arts-center" | "film"
  description: string
  admissionFee: string
  freeAdmissionDays?: string
  upcomingEvents?: string[]
  address?: string
  phone?: string
  url?: string
  accessibilityInfo?: string
}

interface ArtsGrant {
  name: string
  amount: string
  deadline?: string
  url?: string
}

interface CivicArtsDirectoryProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  museum: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  gallery: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  theater: "border-[#B31942] text-[#B31942]",
  "concert-hall": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "community-arts": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "public-art": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "library-arts": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "outdoor-venue": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "arts-center": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  film: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicArtsDirectory({ location, language = "en" }: CivicArtsDirectoryProps) {
  const [data, setData] = useState<{ venues: ArtVenue[], grants: ArtsGrant[], artsCouncilUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/arts-directory", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load arts directory", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-purple-500" />
            Arts &amp; culture directory
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore arts" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.artsCouncilUrl && (
            <a href={data.artsCouncilUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-purple-600 dark:text-purple-400 hover:underline">
              <ExternalLink className="h-3.5 w-3.5" />Local arts council
            </a>
          )}

          {data.venues.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Cultural venues</p>
              <div className="space-y-2">
                {data.venues.map((v, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{v.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[v.type]}`}>{v.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{v.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="flex items-center gap-0.5"><DollarSign className="h-3 w-3 text-muted-foreground" />{v.admissionFee}</span>
                      {v.freeAdmissionDays && <span className="text-green-600 dark:text-green-400 font-medium">Free: {v.freeAdmissionDays}</span>}
                    </div>
                    {v.upcomingEvents && v.upcomingEvents.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {v.upcomingEvents.map((evt, ei) => (
                          <span key={ei} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <CalendarDays className="h-2.5 w-2.5" />{evt}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {v.phone && <a href={`tel:${v.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{v.phone}</a>}
                      {v.url && <a href={v.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.grants.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Arts funding</p>
              <div className="space-y-1">
                {data.grants.map((g, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-xs flex-wrap">
                    <span className="font-medium">{g.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-green-600 dark:text-green-400 font-medium">{g.amount}</span>
                      {g.deadline && <span className="text-amber-600 dark:text-amber-400">{g.deadline}</span>}
                      {g.url && <a href={g.url} target="_blank" rel="noopener noreferrer" className="text-[#B31942] hover:underline flex items-center gap-0.5"><ExternalLink className="h-3 w-3" />Apply</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Check venue websites for current exhibitions and ticketing.</p>
        </CardContent>
      )}
    </Card>
  )
}
