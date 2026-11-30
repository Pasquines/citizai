import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HandHeart, Sparkles, ExternalLink, Clock, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VolunteerOpp {
  organization: string
  cause: "food" | "environment" | "education" | "animals" | "seniors" | "youth" | "civic" | "health" | "housing"
  description: string
  commitment: string
  skills?: string[]
  url?: string
  phone?: string
}

interface CivicVolunteerProps {
  location: string
  language?: string
}

const CAUSE_COLORS: Record<string, string> = {
  food: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  environment: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  education: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  animals: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  seniors: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  youth: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  civic: "border-[#B31942] text-[#B31942]",
  health: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  housing: "border-muted-foreground text-muted-foreground",
}

export default function CivicVolunteer({ location, language = "en" }: CivicVolunteerProps) {
  const [opps, setOpps] = useState<VolunteerOpp[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/volunteer", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setOpps(data.opportunities || []); setExpanded(true) },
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
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (opps) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!opps && !mutation.isPending ? "Find opportunities" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && opps && (
        <CardContent>
          {opps.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit volunteermatch.org or idealist.org to find opportunities near you.</p>
          ) : (
            <div className="space-y-3">
              {opps.map((o, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{o.organization}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${CAUSE_COLORS[o.cause]}`}>{o.cause}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{o.description}</p>
                  <p className="text-xs flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3 w-3 shrink-0" />{o.commitment}
                  </p>
                  {o.skills && o.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {o.skills.map((s, si) => (
                        <span key={si} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{s}</span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {o.phone && <span className="text-muted-foreground">{o.phone}</span>}
                    {o.url && <a href={o.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Sign up
                    </a>}
                  </div>
                  {i < opps.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <div className="pt-1 border-t">
                <a href="https://www.volunteermatch.org" target="_blank" rel="noopener noreferrer"
                  className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                  <Users className="h-3 w-3" />Find more on VolunteerMatch
                </a>
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
