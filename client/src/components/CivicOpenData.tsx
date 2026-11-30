import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Database, Sparkles, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DataPortal {
  name: string
  organization: string
  type: "city" | "county" | "state" | "federal" | "transit" | "health" | "environment"
  description: string
  url: string
  popularDatasets: string[]
  formats: string[]
  apiAvailable: boolean
  updateFrequency: string
}

interface CivicOpenDataProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  city: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  county: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  state: "border-[#B31942] text-[#B31942]",
  federal: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  transit: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  health: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  environment: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicOpenData({ location, language = "en" }: CivicOpenDataProps) {
  const [portals, setPortals] = useState<DataPortal[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/open-data", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPortals(data.portals || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load open data portals", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-teal-500" />
            Open government data
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (portals) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!portals && !mutation.isPending ? "View portals" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && portals && (
        <CardContent>
          {portals.length === 0 ? (
            <p className="text-sm text-muted-foreground">Check <a href="https://data.gov" target="_blank" rel="noopener noreferrer" className="text-foreground underline">data.gov</a> for federal open data datasets.</p>
          ) : (
            <div className="space-y-3">
              {portals.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.organization}</p>
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  {p.popularDatasets.length > 0 && (
                    <div>
                      <p className="text-xs font-medium">Popular datasets:</p>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {p.popularDatasets.map((ds, di) => (
                          <span key={di} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{ds}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>Updated: {p.updateFrequency}</span>
                    {p.apiAvailable && <span className="text-green-600 dark:text-green-400 font-medium">API available</span>}
                    {p.formats.length > 0 && <span>Formats: {p.formats.join(", ")}</span>}
                  </div>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-foreground dark:text-blue-400 hover:underline">
                    <ExternalLink className="h-3 w-3" />Open portal
                  </a>
                  {i < portals.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. URLs may have changed — search your city's official website for the latest data portal.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
