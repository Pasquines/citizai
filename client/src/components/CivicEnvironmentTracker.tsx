import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Leaf, Sparkles, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface EnvItem {
  topic: string
  metric: string
  trend: "improving" | "worsening" | "stable"
  description: string
  localAction: string
  dataUrl?: string
}

interface CivicEnvironmentTrackerProps {
  location: string
  language?: string
}

const TREND_COLORS: Record<string, string> = {
  improving: "border-green-500 text-green-700 dark:border-green-400 dark:text-green-400",
  worsening: "border-[#B31942] text-[#B31942]",
  stable: "border-muted-foreground text-muted-foreground",
}

const TREND_ICONS: Record<string, string> = {
  improving: "↑",
  worsening: "↓",
  stable: "→",
}

export default function CivicEnvironmentTracker({ location, language = "en" }: CivicEnvironmentTrackerProps) {
  const [items, setItems] = useState<EnvItem[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/environment", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setItems(data.items || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load environment data", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-green-600 dark:text-green-400" />
            Environmental indicators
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
            {!items && !mutation.isPending ? "Check environment" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && items && (
        <CardContent>
          <div className="space-y-3">
            {items.map((item, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-start gap-2 flex-wrap">
                  <p className="text-sm font-medium flex-1">{item.topic}</p>
                  <Badge variant="outline" className={`text-xs shrink-0 ${TREND_COLORS[item.trend]}`}>
                    {TREND_ICONS[item.trend]} {item.trend}
                  </Badge>
                </div>
                <p className="text-xs font-medium text-muted-foreground">{item.metric}</p>
                <p className="text-xs text-muted-foreground">{item.description}</p>
                <p className="text-xs text-green-600 dark:text-green-400">
                  <span className="font-medium">Local action:</span> {item.localAction}
                </p>
                {item.dataUrl && (
                  <a href={item.dataUrl} target="_blank" rel="noopener noreferrer"
                    className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                    <ExternalLink className="h-3 w-3" />View data
                  </a>
                )}
                {i < items.length - 1 && <div className="border-b pt-1" />}
              </div>
            ))}
            <p className="text-xs text-muted-foreground pt-1">AI estimates. Visit EPA.gov or your state DEP for official data.</p>
          </div>
        </CardContent>
      )}
    </Card>
  )
}
