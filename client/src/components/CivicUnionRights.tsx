import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Users2, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Shield } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface UnionRight {
  right: string
  type: "organizing" | "collective-bargaining" | "strike" | "unfair-labor-practice" | "dues" | "weingarten" | "nlrb-complaint" | "public-sector" | "at-will" | "right-to-work"
  description: string
  stateRule?: string
  howToExercise: string
  cost: string
  url?: string
  phone?: string
}

interface CivicUnionRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  organizing: "border-[#B31942] text-[#B31942]",
  "collective-bargaining": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  strike: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "unfair-labor-practice": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  dues: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  weingarten: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "nlrb-complaint": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "public-sector": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "at-will": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "right-to-work": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicUnionRights({ location, language = "en" }: CivicUnionRightsProps) {
  const [data, setData] = useState<{ rights: UnionRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/union-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load union rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Users2 className="h-5 w-5 text-[#B31942]" />
            Union &amp; labor organizing rights — NLRA &amp; NLRB
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-red-50 dark:bg-red-950/30 rounded-md p-2 text-xs">
            <p className="text-[#B31942]">Section 7 of the NLRA gives most private-sector workers the right to organize, join unions, and engage in collective action — even if not currently in a union. You cannot be fired for organizing.</p>
          </div>
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Union &amp; labor rights in {location}</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.right}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToExercise}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File / learn</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. NLRB charge deadline: 6 months from unfair labor practice. File at nlrb.gov or call 1-844-762-6572. {location} may have a right-to-work law — check if mandatory dues apply. Public school teachers and government workers are covered by state labor law, not NLRA.</p>
        </CardContent>
      )}
    </Card>
  )
}
