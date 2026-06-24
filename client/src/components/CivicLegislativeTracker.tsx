import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BarChart2, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface LegislativeUpdate {
  chamber: string
  topic: string
  status: string
  impact: string
  urgency: "high" | "medium" | "low"
}

interface CivicLegislativeTrackerProps {
  location: string
  interests: string[]
  language?: string
}

const URGENCY_CONFIG = {
  high: "border-[#B31942] text-[#B31942]",
  medium: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  low: "border-muted-foreground text-muted-foreground",
}

export default function CivicLegislativeTracker({ location, interests, language = "en" }: CivicLegislativeTrackerProps) {
  const [expanded, setExpanded] = useState(false)
  const [updates, setUpdates] = useState<LegislativeUpdate[] | null>(null)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/legislative-updates", { location, interests, language })
      return res.json()
    },
    onSuccess: (data) => {
      setUpdates(data.updates || [])
      setExpanded(true)
    },
    onError: () => {
      toast({ title: "Could not load legislative updates", variant: "destructive" })
    },
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-[#0A3161]" />
            Legislative pulse
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (updates) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <Sparkles className="h-4 w-4 mr-1" />
            )}
            {!updates && !mutation.isPending ? "Check pulse" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && updates && (
        <CardContent>
          {updates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No relevant legislative activity found.</p>
          ) : (
            <div className="space-y-4">
              {updates.map((u, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="font-medium text-sm flex-1">{u.topic}</p>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary" className="text-xs">{u.chamber}</Badge>
                      <Badge variant="outline" className={`text-xs ${URGENCY_CONFIG[u.urgency]}`}>{u.status}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{u.impact}</p>
                  {i < updates.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
