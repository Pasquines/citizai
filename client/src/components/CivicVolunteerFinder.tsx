import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HandHeart, Sparkles, ExternalLink, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VolunteerOp {
  organization: string
  role: string
  commitment: string
  focus: string
  description: string
  website?: string
}

interface CivicVolunteerFinderProps {
  location: string
  interests?: string[]
  language?: string
}

const FOCUS_COLORS: Record<string, string> = {
  "civic education": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "elections": "border-[#B31942] text-[#B31942]",
  "environment": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "housing": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "social services": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicVolunteerFinder({ location, interests = [], language = "en" }: CivicVolunteerFinderProps) {
  const [opps, setOpps] = useState<VolunteerOp[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/volunteer-opps", { location, interests, language })
      return res.json()
    },
    onSuccess: (data) => {
      setOpps(data.opportunities || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load volunteer opportunities", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HandHeart className="h-5 w-5 text-[#B31942]" />
            Volunteer opportunities
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (opps) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!opps && !mutation.isPending ? "Find opportunities" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && opps && (
        <CardContent>
          {opps.length === 0 ? (
            <p className="text-sm text-muted-foreground">No volunteer opportunities found.</p>
          ) : (
            <div className="space-y-3">
              {opps.map((o, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{o.organization}</p>
                      <p className="text-xs text-muted-foreground">{o.role}</p>
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${FOCUS_COLORS[o.focus.toLowerCase()] ?? "border-muted-foreground text-muted-foreground"}`}>
                      {o.focus}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{o.description}</p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{o.commitment}</span>
                    {o.website && (
                      <a href={o.website} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Apply
                      </a>
                    )}
                  </div>
                  {i < opps.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-suggested opportunities. Verify details with the organization.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
