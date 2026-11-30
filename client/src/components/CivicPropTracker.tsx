import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, ClipboardList, Sparkles, ThumbsUp, ThumbsDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface Proposition {
  number: string
  title: string
  type: "ballot-measure" | "bond" | "constitutional-amendment" | "ordinance" | "referendum"
  status: "upcoming" | "passed" | "failed" | "active"
  election: string
  summary: string
  fiscalImpact: string
  proArgument: string
  conArgument: string
  result?: string
}

interface CivicPropTrackerProps {
  location: string
  language?: string
}

const STATUS_COLORS: Record<string, string> = {
  upcoming: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  passed: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  failed: "border-[#B31942] text-[#B31942]",
  active: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
}

export default function CivicPropTracker({ location, language = "en" }: CivicPropTrackerProps) {
  const [props, setProps] = useState<Proposition[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [openProp, setOpenProp] = useState<string | null>(null)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/propositions", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setProps(data.propositions || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load propositions", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            Ballot measures tracker
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (props) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!props && !mutation.isPending ? "Track measures" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && props && (
        <CardContent>
          {props.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-3">No ballot measures found for this location.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {props.map((p, i) => (
                <div key={i} className="border rounded-md">
                  <button
                    onClick={() => setOpenProp(openProp === p.number ? null : p.number)}
                    className="w-full flex items-start gap-2.5 p-2.5 text-left hover-elevate rounded-md"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <span className="text-xs font-bold text-muted-foreground shrink-0">Prop {p.number}</span>
                        <span className="text-sm font-medium leading-snug flex-1">{p.title}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className={`text-xs ${STATUS_COLORS[p.status]}`}>{p.status}</Badge>
                        <span className="text-xs text-muted-foreground">{p.election}</span>
                      </div>
                    </div>
                  </button>
                  {openProp === p.number && (
                    <div className="px-3 pb-3 pt-1 border-t bg-muted/20 rounded-b-md space-y-2">
                      <p className="text-xs text-muted-foreground">{p.summary}</p>
                      <p className="text-xs"><span className="font-medium">Fiscal impact:</span> <span className="text-muted-foreground">{p.fiscalImpact}</span></p>
                      <div className="flex gap-2">
                        <div className="flex-1 p-2 rounded bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                          <div className="flex items-center gap-1 mb-1">
                            <ThumbsUp className="h-3 w-3 text-green-600 dark:text-green-400" />
                            <span className="text-xs font-medium text-green-700 dark:text-green-400">For</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{p.proArgument}</p>
                        </div>
                        <div className="flex-1 p-2 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
                          <div className="flex items-center gap-1 mb-1">
                            <ThumbsDown className="h-3 w-3 text-[#B31942]" />
                            <span className="text-xs font-medium text-[#B31942]">Against</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{p.conArgument}</p>
                        </div>
                      </div>
                      {p.result && <p className="text-xs font-medium">Result: {p.result}</p>}
                    </div>
                  )}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated data. Verify with your county elections office.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
