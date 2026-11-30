import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Bus, Sparkles, ExternalLink, AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TransitItem {
  route: string
  type: "bus" | "rail" | "subway" | "bike-share" | "ferry" | "road"
  status: "operating" | "disrupted" | "planned-change" | "new"
  update: string
  effectiveDate?: string
  infoUrl?: string
}

interface CivicTransportationTrackerProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  bus: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  rail: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  subway: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "bike-share": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  ferry: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  road: "border-muted-foreground text-muted-foreground",
}

const STATUS_COLORS: Record<string, string> = {
  operating: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  disrupted: "bg-[#B31942]/10 text-[#B31942]",
  "planned-change": "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  new: "bg-foreground/10 text-foreground dark:bg-blue-900/30 dark:text-blue-300",
}

export default function CivicTransportationTracker({ location, language = "en" }: CivicTransportationTrackerProps) {
  const [items, setItems] = useState<TransitItem[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/transportation", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setItems(data.updates || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load transit updates", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Bus className="h-5 w-5 text-foreground" />
            Transportation updates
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
            {!items && !mutation.isPending ? "Check transit" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && items && (
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-3">No transit updates available. Check your local transit authority website.</p>
          ) : (
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{item.route}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[item.type]}`}>{item.type}</Badge>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${STATUS_COLORS[item.status]}`}>{item.status.replace(/-/g, " ")}</span>
                    </div>
                  </div>
                  {item.status !== "operating" && (
                    <div className="flex items-start gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-xs text-muted-foreground">{item.update}</p>
                    </div>
                  )}
                  {item.status === "operating" && (
                    <p className="text-xs text-muted-foreground">{item.update}</p>
                  )}
                  {item.effectiveDate && (
                    <p className="text-xs text-muted-foreground">Effective: {item.effectiveDate}</p>
                  )}
                  {item.infoUrl && (
                    <a href={item.infoUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />More info
                    </a>
                  )}
                  {i < items.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-estimated. Verify with your local transit authority for real-time updates.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
