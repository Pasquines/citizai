import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Map, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface IssueMapItem {
  issue: string
  level: "federal" | "state" | "local"
  currentStatus: string
  keyPlayers: string
  yourRole: string
  urgency: "high" | "medium" | "low"
}

interface CivicIssueMapProps {
  location: string
  interests: string[]
  language?: string
}

const URGENCY_COLORS: Record<string, string> = {
  high: "border-[#B31942] text-[#B31942]",
  medium: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  low: "border-muted-foreground text-muted-foreground",
}

const LEVEL_COLORS: Record<string, string> = {
  federal: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  state: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  local: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicIssueMap({ location, interests, language = "en" }: CivicIssueMapProps) {
  const [issues, setIssues] = useState<IssueMapItem[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/issue-map", { location, interests, language })
      return res.json()
    },
    onSuccess: (data) => {
      setIssues(data.issues || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load issue map", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Map className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            Civic issue map
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (issues) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!issues && !mutation.isPending ? "Map my issues" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && issues && (
        <CardContent>
          {issues.length === 0 ? (
            <p className="text-sm text-muted-foreground">No issues found.</p>
          ) : (
            <div className="space-y-3">
              {issues.map((item, i) => (
                <div key={i} className="space-y-1.5 p-2.5 rounded-md bg-muted/30">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{item.issue}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${LEVEL_COLORS[item.level]}`}>{item.level}</Badge>
                      <Badge variant="outline" className={`text-xs ${URGENCY_COLORS[item.urgency]}`}>{item.urgency}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground"><span className="font-medium">Status:</span> {item.currentStatus}</p>
                  <p className="text-xs text-muted-foreground"><span className="font-medium">Key players:</span> {item.keyPlayers}</p>
                  <p className="text-xs text-foreground dark:text-blue-400"><span className="font-medium">Your role:</span> {item.yourRole}</p>
                  {i < issues.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground">AI-generated summary based on your interests. Verify with local sources.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
