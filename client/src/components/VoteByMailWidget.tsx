import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Mail, ExternalLink, RefreshCw, Calendar } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { voteByMailResponseSchema } from "@shared/nonCivicAiSchemas"

interface VBMInfo {
  state: string
  applicationDeadline: string
  returnDeadline: string
  requestUrl: string
  notes: string
  isUniversalVBM: boolean
}

interface VoteByMailWidgetProps {
  location: string
}

export default function VoteByMailWidget({ location }: VoteByMailWidgetProps) {
  const [info, setInfo] = useState<VBMInfo | null>(null)
  const [loaded, setLoaded] = useState(false)

  const loadMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/vote-by-mail", { location })
      const data = await res.json()
      const parsed = voteByMailResponseSchema.safeParse(data)
      if (!parsed.success) throw new Error("The vote-by-mail information was incomplete. Please try again.")
      return parsed.data
    },
    onSuccess: (data) => {
      setInfo(data)
      setLoaded(true)
    },
    onMutate: () => {
      setInfo(null)
      setLoaded(false)
    },
  })

  if (!loaded) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-foreground" />
              Vote by mail
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadMutation.mutate()}
              disabled={loadMutation.isPending}
              className="gap-2"
            >
              <Mail className="h-4 w-4" />
              {loadMutation.isPending ? "Looking up…" : "Check my state"}
            </Button>
          </CardTitle>
        </CardHeader>
        {loadMutation.isPending && (
          <CardContent className="space-y-2">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        )}
        {loadMutation.isError && (
          <CardContent className="space-y-2">
            <p className="text-sm text-destructive" role="alert">
              Couldn't generate a reliable answer. Please try again.
            </p>
            <Button size="sm" variant="outline" onClick={() => loadMutation.mutate()}>
              Try again
            </Button>
          </CardContent>
        )}
      </Card>
    )
  }

  if (!info) return null

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-foreground" />
            Vote by mail
            {info.isUniversalVBM && (
              <Badge className="text-xs bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">All voters eligible</Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => loadMutation.mutate()}
            disabled={loadMutation.isPending}
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loadMutation.isPending ? "animate-spin" : ""}`} />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-start gap-2 p-3 rounded-md bg-muted/40">
            <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Application deadline</p>
              <p className="text-sm font-semibold">{info.applicationDeadline || "Check your state's website"}</p>
            </div>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-md bg-muted/40">
            <Mail className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Ballot return deadline</p>
              <p className="text-sm font-semibold">{info.returnDeadline || "Check your state's website"}</p>
            </div>
          </div>
        </div>
        {info.notes && (
          <p className="text-sm text-muted-foreground">{info.notes}</p>
        )}
        {info.requestUrl && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2 w-full"
            onClick={() => window.open(info.requestUrl, "_blank")}
          >
            <ExternalLink className="h-4 w-4" />
            Request a mail ballot in {info.state}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
