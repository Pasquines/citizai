import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Accessibility, Sparkles, ExternalLink, PhoneCall, CheckCircle2, XCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface AccessibleLocation {
  name: string
  type: "government" | "transit" | "park" | "medical" | "library" | "community-center" | "courthouse" | "voting-site"
  address: string
  features: string[]
  wheelchairEntry: boolean
  accessibleParking: boolean
  accessibleRestroom: boolean
  hearingLoop: boolean
  phone?: string
  url?: string
  ttf?: string
}

interface AccessibilityProgram {
  name: string
  description: string
  eligibility: string
  phone?: string
  url?: string
}

interface CivicAccessibilityMapProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  government: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  transit: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  park: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  medical: "border-[#B31942] text-[#B31942]",
  library: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "community-center": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  courthouse: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "voting-site": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicAccessibilityMap({ location, language = "en" }: CivicAccessibilityMapProps) {
  const [data, setData] = useState<{ locations: AccessibleLocation[], programs: AccessibilityProgram[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/accessibility-map", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load accessibility info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Accessibility className="h-5 w-5 text-sky-500" />
            Accessibility resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View guide" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.locations.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Accessible civic locations</p>
              <div className="space-y-2">
                {data.locations.slice(0, 4).map((loc, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{loc.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[loc.type]}`}>{loc.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{loc.address}</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {[
                        { ok: loc.wheelchairEntry, label: "Wheelchair entry" },
                        { ok: loc.accessibleParking, label: "Accessible parking" },
                        { ok: loc.accessibleRestroom, label: "Accessible restroom" },
                        { ok: loc.hearingLoop, label: "Hearing loop" },
                      ].map((feat, fi) => (
                        <span key={fi} className={`flex items-center gap-0.5 ${feat.ok ? "text-green-600 dark:text-green-400" : "text-muted-foreground line-through"}`}>
                          {feat.ok ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {feat.label}
                        </span>
                      ))}
                    </div>
                    {loc.phone && <a href={`tel:${loc.phone}`} className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{loc.phone}</a>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Disability &amp; accessibility programs</p>
              <div className="space-y-1.5">
                {data.programs.map((prog, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{prog.name}</p>
                    <p className="text-xs text-muted-foreground">{prog.description}</p>
                    <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{prog.eligibility}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {prog.phone && <a href={`tel:${prog.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{prog.phone}</a>}
                      {prog.url && <a href={prog.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Apply</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Call locations directly to confirm accessibility features before visiting.</p>
        </CardContent>
      )}
    </Card>
  )
}
