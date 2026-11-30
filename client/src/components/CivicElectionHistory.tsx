import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, History, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ElectionResult {
  year: number
  type: string
  winner: string
  margin: string
  turnout: string
  note?: string
}

interface CivicElectionHistoryProps {
  location: string
  language?: string
}

export default function CivicElectionHistory({ location, language = "en" }: CivicElectionHistoryProps) {
  const [results, setResults] = useState<ElectionResult[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/election-history", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setResults(data.results || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load election history", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-foreground" />
            Recent election results
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (results) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!results && !mutation.isPending ? "Load results" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && results && (
        <CardContent>
          {results.length === 0 ? (
            <p className="text-sm text-muted-foreground">No election data available for this location.</p>
          ) : (
            <div className="space-y-3">
              {results.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs shrink-0">{r.year}</Badge>
                    <Badge variant="secondary" className="text-xs shrink-0">{r.type}</Badge>
                    <p className="text-sm font-medium flex-1">{r.winner}</p>
                  </div>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>Margin: {r.margin}</span>
                    <span>Turnout: {r.turnout}</span>
                  </div>
                  {r.note && <p className="text-xs text-muted-foreground italic">{r.note}</p>}
                  {i < results.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">Data is approximate. Verify with your state election board.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
