import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Vote, ExternalLink, ChevronDown, ChevronUp, RefreshCw } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { electionsResponseSchema } from "@/lib/aiResponse"

interface Election {
  title: string
  date: string
  type: "Primary" | "General" | "Special" | "Runoff" | "Registration Deadline" | "Ballot Deadline" | "Local" | string
  notes?: string
  url?: string
}

interface ElectionsWidgetProps {
  location: string
}

const typeColors: Record<string, string> = {
  General: "bg-primary text-primary-foreground",
  Primary: "bg-blue-600 text-white",
  Special: "bg-purple-600 text-white",
  Runoff: "bg-orange-500 text-white",
  Local: "bg-green-600 text-white",
  "Registration Deadline": "bg-yellow-600 text-white",
  "Ballot Deadline": "bg-red-600 text-white",
}

export default function ElectionsWidget({ location }: ElectionsWidgetProps) {
  const [elections, setElections] = useState<Election[] | null>(null)
  const [expanded, setExpanded] = useState(true)
  const [generatedAt, setGeneratedAt] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/elections/upcoming", { location })
      const parsed = electionsResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete elections response")
      return parsed.data
    },
    onSuccess: (data) => {
      setElections(data.elections || [])
      setGeneratedAt(data.generatedAt ?? null)
    },
    onMutate: () => {
      setElections(null)
      setGeneratedAt(null)
    },
  })

  const load = () => {
    if (!mutation.isPending) mutation.mutate()
  }

  // Auto-load on first render if location is available
  if (location && elections === null && !mutation.isPending && !mutation.isError) {
    load()
  }

  return (
    <Card className="mb-4" data-testid="elections-widget">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="flex items-center gap-2 text-base">
            <Vote className="h-4 w-4 text-primary shrink-0" />
            Upcoming elections
            {location && (
              <Badge variant="outline" className="text-xs font-normal ml-1">{location}</Badge>
            )}
          </CardTitle>
          <div className="flex items-center gap-1">
            {elections && (
              <Button
                size="icon"
                variant="ghost"
                onClick={load}
                disabled={mutation.isPending}
                title="Refresh"
              >
                <RefreshCw className={`h-4 w-4 ${mutation.isPending ? "animate-spin" : ""}`} />
              </Button>
            )}
            {elections && (
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setExpanded((e) => !e)}
                title={expanded ? "Collapse" : "Expand"}
              >
                {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0">
          {mutation.isPending && (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 py-2">
                  <Skeleton className="h-4 w-24 shrink-0" />
                  <Skeleton className="h-4 flex-1" />
                </div>
              ))}
            </div>
          )}

          {mutation.isError && (
            <div className="text-sm text-muted-foreground py-2">
              Unable to load elections data.{" "}
              <button onClick={load} className="underline hover:text-foreground">
                Retry
              </button>
            </div>
          )}

          {elections && elections.length === 0 && (
            <p className="text-sm text-muted-foreground py-2">No upcoming elections found for this location.</p>
          )}

          {elections && elections.length > 0 && (
            <div className="space-y-2">
              {elections.map((e, i) => (
                <div key={i} className="flex items-start gap-3 py-2 border-b last:border-0">
                  <div className="shrink-0 pt-0.5">
                    <Badge
                      className={`text-xs ${typeColors[e.type] ?? "bg-muted text-muted-foreground"}`}
                    >
                      {e.type}
                    </Badge>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <p className="font-medium text-sm leading-snug">{e.title}</p>
                      {e.url && (
                        <a
                          href={e.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0"
                          title="Official source"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-primary font-medium mt-0.5">{e.date}</p>
                    {e.notes && <p className="text-xs text-muted-foreground mt-0.5">{e.notes}</p>}
                  </div>
                </div>
              ))}
              {generatedAt && (
                <p className="text-xs text-muted-foreground pt-1">
                  AI-generated · {new Date(generatedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
