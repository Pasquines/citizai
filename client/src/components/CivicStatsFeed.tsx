import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BarChart, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CivicStat {
  label: string
  value: string
  context: string
}

interface CivicStatsFeedProps {
  location: string
  language?: string
}

export default function CivicStatsFeed({ location, language = "en" }: CivicStatsFeedProps) {
  const [stats, setStats] = useState<CivicStat[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/local-stats", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setStats(data.stats || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load civic stats", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BarChart className="h-5 w-5 text-foreground" />
            Local civic stats
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (stats) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1" />
            ) : (
              <Sparkles className="h-4 w-4 mr-1" />
            )}
            {!stats && !mutation.isPending ? "Load stats" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && stats && (
        <CardContent>
          {stats.length === 0 ? (
            <p className="text-sm text-muted-foreground">No stats available for this location.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {stats.map((s, i) => (
                <div key={i} className="p-2.5 rounded-md bg-muted/40 space-y-0.5">
                  <p className="text-xs text-muted-foreground leading-snug">{s.label}</p>
                  <p className="text-lg font-bold text-foreground dark:text-blue-400">{s.value}</p>
                  <p className="text-xs text-muted-foreground leading-snug">{s.context}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
