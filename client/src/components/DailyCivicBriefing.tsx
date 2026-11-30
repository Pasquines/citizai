import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Newspaper, RefreshCw, Sparkles } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { dailyBriefingResponseSchema } from "@/lib/aiResponse"

interface DailyCivicBriefingProps {
  location: string
  interests: string[]
  language?: string
}

export default function DailyCivicBriefing({ location, interests, language }: DailyCivicBriefingProps) {
  const [briefing, setBriefing] = useState<{
    headline: string
    points: string[]
    civicTip: string
  } | null>(null)
  const [loaded, setLoaded] = useState(false)

  const loadMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/daily-briefing", {
        location,
        interests,
        language: language || "en",
      })
      const parsed = dailyBriefingResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete daily briefing response")
      return parsed.data
    },
    onSuccess: (data) => {
      setBriefing(data)
      setLoaded(true)
    },
    onMutate: () => {
      setBriefing(null)
      setLoaded(false)
    },
  })

  if (!loaded) {
    return (
      <Card className="border-foreground/15 bg-gradient-to-br from-foreground/5 to-background">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Newspaper className="h-5 w-5 text-foreground" />
              Daily civic briefing
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadMutation.mutate()}
              disabled={loadMutation.isPending}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              {loadMutation.isPending ? "Generating…" : "Get today's briefing"}
            </Button>
          </CardTitle>
        </CardHeader>
        {loadMutation.isPending && (
          <CardContent className="space-y-3">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        )}
        {loadMutation.isError && (
          <CardContent>
            <p className="text-sm text-destructive" role="alert">
              Couldn't generate a reliable answer. Please try again.
            </p>
          </CardContent>
        )}
      </Card>
    )
  }

  if (!briefing) return null

  return (
    <Card className="border-foreground/15 bg-gradient-to-br from-foreground/5 to-background">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-foreground" />
            Daily civic briefing
            <Badge variant="outline" className="text-xs">{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</Badge>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => loadMutation.mutate()}
            disabled={loadMutation.isPending}
            title="Refresh briefing"
          >
            <RefreshCw className={`h-4 w-4 ${loadMutation.isPending ? "animate-spin" : ""}`} />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="font-semibold text-base leading-snug">{briefing.headline}</p>
        <ul className="space-y-2">
          {briefing.points.map((point, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center justify-center shrink-0 w-5 h-5 rounded-full bg-foreground/10 text-foreground font-bold text-xs mt-0.5">{i + 1}</span>
              {point}
            </li>
          ))}
        </ul>
        {briefing.civicTip && (
          <div className="flex items-start gap-2 p-3 rounded-md bg-[#B31942]/8 border border-[#B31942]/15">
            <Sparkles className="h-4 w-4 text-[#B31942] shrink-0 mt-0.5" />
            <p className="text-sm text-foreground/80">{briefing.civicTip}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
