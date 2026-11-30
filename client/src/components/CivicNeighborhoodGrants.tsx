import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Star, Sparkles, ExternalLink, DollarSign, CalendarDays, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface NeighborhoodGrant {
  name: string
  funder: string
  type: "beautification" | "safety" | "arts" | "environment" | "youth" | "seniors" | "business" | "housing" | "community-garden" | "equity"
  amount: string
  description: string
  eligibility: string
  deadline?: string
  requirements: string[]
  applicationUrl?: string
  contactEmail?: string
  matchRequired?: string
}

interface CivicNeighborhoodGrantsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  beautification: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  safety: "border-[#B31942] text-[#B31942]",
  arts: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  environment: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  youth: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  seniors: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  business: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  housing: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "community-garden": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  equity: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicNeighborhoodGrants({ location, language = "en" }: CivicNeighborhoodGrantsProps) {
  const [grants, setGrants] = useState<NeighborhoodGrant[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/neighborhood-grants", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setGrants(data.grants || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load neighborhood grants", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-amber-400" />
            Neighborhood grants
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (grants) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!grants && !mutation.isPending ? "Find grants" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && grants && (
        <CardContent>
          {grants.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your city's neighborhood services department or community development office for local grant programs.</p>
          ) : (
            <div className="space-y-3">
              {grants.map((g, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{g.name}</p>
                      <p className="text-xs text-muted-foreground">{g.funder}</p>
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[g.type]}`}>{g.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{g.description}</p>
                  <p className="text-xs font-medium text-green-600 dark:text-green-400 flex items-center gap-1"><DollarSign className="h-3 w-3" />{g.amount}</p>
                  <p className="text-xs"><span className="font-medium">Eligible:</span> <span className="text-muted-foreground">{g.eligibility}</span></p>
                  {g.matchRequired && <p className="text-xs text-muted-foreground">Match required: {g.matchRequired}</p>}
                  {g.requirements.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {g.requirements.map((r, ri) => (
                        <span key={ri} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          <CheckCircle2 className="h-2.5 w-2.5 text-green-500" />{r}
                        </span>
                      ))}
                    </div>
                  )}
                  {g.deadline && <p className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1"><CalendarDays className="h-3 w-3" />Deadline: {g.deadline}</p>}
                  {g.applicationUrl && <a href={g.applicationUrl} target="_blank" rel="noopener noreferrer" className="text-xs flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply now</a>}
                  {i < grants.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your city's community development or grants office for current funding opportunities.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
