import { useState } from "react"
import { useAiOff } from "@/lib/ai-off"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Rss, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DigestStory {
  headline: string
  summary: string
  source: string
  category: string
  importance: "high" | "medium" | "low"
}

interface CivicNewsDigestProps {
  location: string
  interests: string[]
  language?: string
}

const IMPORTANCE_COLORS: Record<string, string> = {
  high: "border-[#B31942] text-[#B31942]",
  medium: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  low: "border-muted-foreground text-muted-foreground",
}

function CivicNewsDigestInner({ location, interests, language = "en" }: CivicNewsDigestProps) {
  const [stories, setStories] = useState<DigestStory[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/news-digest", { location, interests, language })
      return res.json()
    },
    onSuccess: (data) => {
      setStories(data.stories || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load news digest", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Rss className="h-5 w-5 text-[#B31942]" />
            Daily civic digest
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (stories) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!stories && !mutation.isPending ? "Get digest" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && stories && (
        <CardContent>
          {stories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No stories available.</p>
          ) : (
            <div className="space-y-3">
              {stories.map((s, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1 leading-snug">{s.headline}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="secondary" className="text-xs">{s.category}</Badge>
                      <Badge variant="outline" className={`text-xs ${IMPORTANCE_COLORS[s.importance]}`}>{s.importance}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{s.summary}</p>
                  <p className="text-xs text-muted-foreground/60 italic">Source: {s.source}</p>
                  {i < stories.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated digest based on your interests. Verify with original sources.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

// Hidden when the reader chose No AI (Settings → AI buttons).
export default function CivicNewsDigest(props: CivicNewsDigestProps) {
  return useAiOff() ? null : <CivicNewsDigestInner {...props} />
}
