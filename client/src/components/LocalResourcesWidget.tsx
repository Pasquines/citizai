import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Building2, ExternalLink, RefreshCw } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { localResourcesResponseSchema } from "@shared/nonCivicAiSchemas"

interface Resource {
  name: string
  type: string
  description: string
  url: string
}

interface LocalResourcesWidgetProps {
  location: string
}

const typeColor: Record<string, string> = {
  Government:  "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  Nonprofit:   "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  Community:   "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  "Legal Aid": "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  Advocacy:    "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  Library:     "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
  Media:       "bg-gray-100 text-gray-800 dark:bg-gray-800/40 dark:text-gray-300",
}

export default function LocalResourcesWidget({ location }: LocalResourcesWidgetProps) {
  const [resources, setResources] = useState<Resource[]>([])
  const [loaded, setLoaded] = useState(false)

  const loadMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/local-resources", { location })
      const data = await res.json()
      const parsed = localResourcesResponseSchema.safeParse(data)
      if (!parsed.success) throw new Error("The local resources response was incomplete. Please try again.")
      return parsed.data
    },
    onSuccess: (data) => {
      setResources(Array.isArray(data) ? data : [])
      setLoaded(true)
    },
    onMutate: () => {
      setResources([])
      setLoaded(false)
    },
  })

  if (!loaded) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-foreground" />
              Local civic resources
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadMutation.mutate()}
              disabled={loadMutation.isPending}
              className="gap-2"
            >
              <Building2 className="h-4 w-4" />
              {loadMutation.isPending ? "Loading…" : `Find resources in ${location.split(",")[0]}`}
            </Button>
          </CardTitle>
        </CardHeader>
        {loadMutation.isPending && (
          <CardContent className="space-y-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-full" />)}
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

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-foreground" />
            Local civic resources
            <Badge variant="outline" className="text-xs">{location.split(",")[0]}</Badge>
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
      <CardContent>
        {resources.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No resources found for this location.</p>
        ) : (
          <div className="space-y-3">
            {resources.map((r, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-sm font-medium">{r.name}</span>
                    <Badge className={`text-xs ${typeColor[r.type] ?? typeColor["Community"]} hover:${typeColor[r.type] ?? typeColor["Community"]}`}>
                      {r.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                </div>
                {r.url && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => window.open(r.url, "_blank")}
                    title="Visit website"
                    className="shrink-0"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
