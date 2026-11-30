import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, GraduationCap, Sparkles, Calendar, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SchoolBoardItem {
  topic: string
  type: "policy" | "budget" | "election" | "meeting" | "curriculum"
  date: string
  status: string
  impact: string
  actionUrl?: string
}

interface CivicSchoolBoardTrackerProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  policy: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  budget: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  election: "border-[#B31942] text-[#B31942]",
  meeting: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  curriculum: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicSchoolBoardTracker({ location, language = "en" }: CivicSchoolBoardTrackerProps) {
  const [items, setItems] = useState<SchoolBoardItem[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/school-board", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setItems(data.items || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load school board info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            School board tracker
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
            {!items && !mutation.isPending ? "Load tracker" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && items && (
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No school board data available.</p>
          ) : (
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{item.topic}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type}</Badge>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3 shrink-0" />{item.date}
                  </div>
                  <p className="text-xs text-muted-foreground">{item.status}</p>
                  <p className="text-xs"><span className="font-medium">Impact:</span> <span className="text-muted-foreground">{item.impact}</span></p>
                  {item.actionUrl && (
                    <a href={item.actionUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Learn more
                    </a>
                  )}
                  {i < items.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify with your local school district.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
