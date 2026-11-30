import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Construction, Sparkles, ExternalLink, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface InfraProject {
  name: string
  type: "road" | "bridge" | "transit" | "utility" | "park" | "building" | "water"
  status: "planning" | "funded" | "construction" | "completed"
  location: string
  budget: string
  timeline: string
  description: string
  fundingSource: string
  url?: string
}

interface CivicInfrastructureMapProps {
  location: string
  language?: string
}

const STATUS_COLORS: Record<string, string> = {
  planning: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  funded: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  construction: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  completed: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

const TYPE_ICONS: Record<string, string> = {
  road: "🛣️", bridge: "🌉", transit: "🚌", utility: "⚡",
  park: "🌳", building: "🏛️", water: "💧"
}

export default function CivicInfrastructureMap({ location, language = "en" }: CivicInfrastructureMapProps) {
  const [projects, setProjects] = useState<InfraProject[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/infrastructure", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setProjects(data.projects || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load infrastructure projects", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Construction className="h-5 w-5 text-orange-500" />
            Infrastructure projects
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (projects) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!projects && !mutation.isPending ? "View projects" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && projects && (
        <CardContent>
          {projects.length === 0 ? (
            <p className="text-sm text-muted-foreground">No major projects found. Check your city's capital improvement plan.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {projects.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <span className="text-sm shrink-0">{TYPE_ICONS[p.type] || "🏗️"}</span>
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${STATUS_COLORS[p.status]}`}>{p.status}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground pl-6">{p.description}</p>
                  <div className="pl-6 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" />{p.budget}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{p.timeline}</span>
                  </div>
                  <p className="text-xs pl-6"><span className="font-medium">Funding:</span> <span className="text-muted-foreground">{p.fundingSource}</span></p>
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer"
                      className="pl-6 text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Project details
                    </a>
                  )}
                  {i < projects.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-estimated. Check your city's Capital Improvement Plan (CIP) for official projects.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
