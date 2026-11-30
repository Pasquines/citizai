import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Briefcase, Sparkles, ExternalLink, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface GovJob {
  title: string
  agency: string
  type: "federal" | "state" | "local" | "nonprofit"
  salary: string
  deadline: string
  description: string
  applyUrl?: string
}

interface CivicJobsBoardProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  federal: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  state: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  local: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  nonprofit: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicJobsBoard({ location, language = "en" }: CivicJobsBoardProps) {
  const [jobs, setJobs] = useState<GovJob[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/government-jobs", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setJobs(data.jobs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load government jobs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-foreground" />
            Government job openings
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (jobs) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!jobs && !mutation.isPending ? "Find jobs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && jobs && (
        <CardContent>
          {jobs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No jobs found. Visit usajobs.gov for federal opportunities.</p>
          ) : (
            <div className="space-y-3">
              {jobs.map((j, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{j.title}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[j.type]}`}>{j.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground font-medium">{j.agency}</p>
                  <p className="text-xs text-muted-foreground">{j.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3 shrink-0" />{j.salary}
                    </span>
                    <span>Deadline: {j.deadline}</span>
                  </div>
                  {j.applyUrl && (
                    <a href={j.applyUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Apply now
                    </a>
                  )}
                  {i < jobs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-suggested openings. Visit usajobs.gov for verified federal positions.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
