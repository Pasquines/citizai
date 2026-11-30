import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Compass, Sparkles, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LocalPoliticsItem {
  topic: string
  status: string
  nextAction: string
  howToParticipate: string
  urgency: "high" | "medium" | "low"
  source?: string
}

interface CivicLocalPoliticsProps {
  location: string
  language?: string
}

const URGENCY_COLORS: Record<string, string> = {
  high: "border-[#B31942] text-[#B31942]",
  medium: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  low: "border-muted-foreground text-muted-foreground",
}

export default function CivicLocalPolitics({ location, language = "en" }: CivicLocalPoliticsProps) {
  const [items, setItems] = useState<LocalPoliticsItem[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/local-politics", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setItems(data.items || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load local politics", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-foreground" />
            Local political landscape
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (items) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!items && !mutation.isPending ? "Explore landscape" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && items && (
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No local politics data available.</p>
          ) : (
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="space-y-1.5 p-2.5 rounded-md bg-muted/30">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{item.topic}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${URGENCY_COLORS[item.urgency]}`}>{item.urgency}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground"><span className="font-medium">Status:</span> {item.status}</p>
                  <p className="text-xs text-muted-foreground"><span className="font-medium">Next action:</span> {item.nextAction}</p>
                  <p className="text-xs text-foreground dark:text-blue-400"><span className="font-medium">How to engage:</span> {item.howToParticipate}</p>
                  {item.source && (
                    <a href={item.source} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-muted-foreground hover:underline">
                      <ExternalLink className="h-3 w-3" />Learn more
                    </a>
                  )}
                  {i < items.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated overview. Verify with local news sources.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
