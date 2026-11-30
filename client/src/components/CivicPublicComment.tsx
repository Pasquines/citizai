import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, MessageSquare, Sparkles, ExternalLink, CalendarDays, Clock, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CommentOpportunity {
  title: string
  agency: string
  type: "environmental" | "zoning" | "federal-rule" | "budget" | "transit" | "development" | "state-rule" | "utility-rate"
  summary: string
  deadline: string
  isUrgent: boolean
  commentUrl?: string
  hearingDate?: string
  hearingLocation?: string
  howToComment: string
  docketNumber?: string
}

interface CivicPublicCommentProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  environmental: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  zoning: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "federal-rule": "border-[#B31942] text-[#B31942]",
  budget: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  transit: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  development: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "state-rule": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "utility-rate": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicPublicComment({ location, language = "en" }: CivicPublicCommentProps) {
  const [opportunities, setOpportunities] = useState<CommentOpportunity[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/public-comment", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setOpportunities(data.opportunities || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load public comment opportunities", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-foreground" />
            Public comment opportunities
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (opportunities) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!opportunities && !mutation.isPending ? "View open comments" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && opportunities && (
        <CardContent>
          {opportunities.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit regulations.gov for federal comment periods or your local government's public notices for local opportunities.</p>
          ) : (
            <div className="space-y-3">
              {opportunities.map((opp, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-medium">{opp.title}</p>
                        {opp.isUrgent && <AlertTriangle className="h-3.5 w-3.5 text-[#B31942] shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground">{opp.agency}</p>
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[opp.type]}`}>{opp.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{opp.summary}</p>
                  {opp.docketNumber && <p className="text-xs text-muted-foreground">Docket: {opp.docketNumber}</p>}
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={`flex items-center gap-1 font-medium ${opp.isUrgent ? "text-[#B31942]" : "text-amber-600 dark:text-amber-400"}`}>
                      <Clock className="h-3 w-3" />Deadline: {opp.deadline}
                    </span>
                    {opp.hearingDate && (
                      <span className="flex items-center gap-1 text-muted-foreground"><CalendarDays className="h-3 w-3" />Hearing: {opp.hearingDate}</span>
                    )}
                  </div>
                  {opp.hearingLocation && <p className="text-xs text-muted-foreground">Location: {opp.hearingLocation}</p>}
                  <p className="text-xs"><span className="font-medium">How to comment:</span> <span className="text-muted-foreground">{opp.howToComment}</span></p>
                  {opp.commentUrl && (
                    <a href={opp.commentUrl} target="_blank" rel="noopener noreferrer" className="text-xs flex items-center gap-1 text-[#B31942] hover:underline font-medium">
                      <ExternalLink className="h-3 w-3" />Submit comment
                    </a>
                  )}
                  {i < opportunities.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated typical comment periods. Visit regulations.gov and your city's website for real open comment periods.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
