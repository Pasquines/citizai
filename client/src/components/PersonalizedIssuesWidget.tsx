import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Sparkles, ChevronDown, ChevronUp, Loader2, Target } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { personalizedIssuesResponseSchema } from "@shared/nonCivicAiSchemas"

interface IssueImpact {
  issue: string
  relevance: string
  action: string
  urgency: "high" | "medium" | "low"
}

interface PersonalizedIssuesWidgetProps {
  location: string
  interests: string[]
  language?: string
}

const URGENCY_CONFIG = {
  high: { label: "High relevance", className: "border-[#B31942] text-[#B31942]" },
  medium: { label: "Medium relevance", className: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400" },
  low: { label: "Low relevance", className: "border-muted-foreground text-muted-foreground" },
}

export default function PersonalizedIssuesWidget({ location, interests, language = "en" }: PersonalizedIssuesWidgetProps) {
  const [expanded, setExpanded] = useState(false)
  const [issues, setIssues] = useState<IssueImpact[] | null>(null)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/issues-for-me", { location, interests, language })
      const data = await res.json()
      const parsed = personalizedIssuesResponseSchema.safeParse(data)
      if (!parsed.success) throw new Error("The personalized issues response was incomplete. Please try again.")
      return parsed.data
    },
    onSuccess: (data) => {
      setIssues(data.issues)
      setExpanded(true)
    },
    onMutate: () => {
      setIssues(null)
      setExpanded(false)
    },
    onError: () => {
      toast({ title: "Could not load personalized issues", variant: "destructive" })
    },
  })

  const handleLoad = () => {
    if (issues && !mutation.isError) {
      setExpanded(v => !v)
      return
    }
    mutation.mutate()
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-foreground" />
            Issues that affect you
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLoad}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <Sparkles className="h-4 w-4 mr-1" />
            )}
            {!issues && !mutation.isPending
              ? "Analyze my profile"
              : expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && issues && (
        <CardContent>
          {issues.length === 0 ? (
            <p className="text-sm text-muted-foreground">No personalized issues found. Try updating your interests in preferences.</p>
          ) : (
            <div className="space-y-4">
              {issues.map((issue, i) => {
                const urgency = URGENCY_CONFIG[issue.urgency] ?? URGENCY_CONFIG.low
                return (
                  <div key={i} className="space-y-1">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="font-medium text-sm flex-1">{issue.issue}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${urgency.className}`}>
                        {urgency.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{issue.relevance}</p>
                    <p className="text-xs font-medium text-foreground dark:text-blue-400">{issue.action}</p>
                    {i < issues.length - 1 && <div className="border-b pt-1" />}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      )}
      {mutation.isError && !mutation.isPending && (
        <CardContent className="space-y-2">
          <p className="text-sm text-destructive" role="alert">
            Couldn't generate reliable personalized issues. Please try again.
          </p>
          <Button size="sm" variant="outline" onClick={() => mutation.mutate()}>
            Try again
          </Button>
        </CardContent>
      )}
    </Card>
  )
}
