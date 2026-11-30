import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Eye, Sparkles, PhoneCall, ExternalLink, Bell } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WatchProgram {
  name: string
  type: "neighborhood-watch" | "community-patrol" | "tip-line" | "app" | "program"
  description: string
  howToJoin: string
  contact?: string
  url?: string
}

interface CivicNeighborhoodWatchProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "neighborhood-watch": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "community-patrol": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "tip-line": "border-[#B31942] text-[#B31942]",
  app: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  program: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicNeighborhoodWatch({ location, language = "en" }: CivicNeighborhoodWatchProps) {
  const [programs, setPrograms] = useState<WatchProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/neighborhood-watch", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load neighborhood watch info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-green-600 dark:text-green-400" />
            Neighborhood watch programs
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (programs) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Find programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your local police department to start or join a neighborhood watch.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium flex items-center gap-1"><Bell className="h-3 w-3 shrink-0" />How to join:</span> <span className="text-muted-foreground">{p.howToJoin}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.contact && (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <PhoneCall className="h-3 w-3 shrink-0" />{p.contact}
                      </span>
                    )}
                    {p.url && (
                      <a href={p.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Learn more
                      </a>
                    )}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your local police community affairs unit to get involved.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
