import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Construction, Sparkles, ExternalLink, DollarSign, CalendarDays, TrendingUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DevProject {
  name: string
  type: "housing" | "commercial" | "park" | "infrastructure" | "community-center" | "transit" | "school" | "revitalization"
  status: "proposed" | "approved" | "under-construction" | "completed" | "on-hold"
  description: string
  investment: string
  neighborhood?: string
  completionDate?: string
  jobs?: string
  publicMeetingUrl?: string
  projectUrl?: string
  communityBenefit: string
}

interface CivicCommunityDevelopmentProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  housing: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  commercial: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  park: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  infrastructure: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "community-center": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  transit: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  school: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  revitalization: "border-[#B31942] text-[#B31942]",
}

const STATUS_COLORS: Record<string, string> = {
  proposed: "border-muted-foreground text-muted-foreground",
  approved: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "under-construction": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  completed: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "on-hold": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
}

export default function CivicCommunityDevelopment({ location, language = "en" }: CivicCommunityDevelopmentProps) {
  const [projects, setProjects] = useState<DevProject[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/community-development", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setProjects(data.projects || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load development projects", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Construction className="h-5 w-5 text-amber-500" />
            Community development projects
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (projects) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!projects && !mutation.isPending ? "View projects" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && projects && (
        <CardContent>
          {projects.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your city's planning department website to see major development projects in your community.</p>
          ) : (
            <div className="space-y-3">
              {projects.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{p.name}</p>
                      {p.neighborhood && <p className="text-xs text-muted-foreground">{p.neighborhood}</p>}
                    </div>
                    <div className="flex flex-col gap-0.5 items-end shrink-0">
                      <Badge variant="outline" className={`text-xs ${STATUS_COLORS[p.status]}`}>{p.status.replace(/-/g, " ")}</Badge>
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs flex items-center gap-1 font-medium text-green-600 dark:text-green-400">
                    <DollarSign className="h-3 w-3" />Investment: {p.investment}
                  </p>
                  <p className="text-xs flex items-start gap-1">
                    <TrendingUp className="h-3 w-3 shrink-0 mt-0.5 text-foreground dark:text-blue-400" />
                    <span className="text-muted-foreground">{p.communityBenefit}</span>
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {p.jobs && <span>Jobs created: {p.jobs}</span>}
                    {p.completionDate && <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />Est. completion: {p.completionDate}</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.publicMeetingUrl && <a href={p.publicMeetingUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline"><ExternalLink className="h-3 w-3" />Public meeting</a>}
                    {p.projectUrl && <a href={p.projectUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Project details</a>}
                  </div>
                  {i < projects.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated typical projects. Visit your city's planning department for real active projects.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
