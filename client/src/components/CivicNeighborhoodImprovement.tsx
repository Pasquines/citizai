import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Building2, Sparkles, ExternalLink, DollarSign, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ImprovementProgram {
  name: string
  type: "facade" | "beautification" | "streetscape" | "housing-rehab" | "community-grant" | "blight-removal" | "park-improvement"
  description: string
  eligibility: string
  fundingAmount?: string
  applicationProcess: string
  deadline?: string
  contact?: string
  url?: string
}

interface CivicNeighborhoodImprovementProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  facade: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  beautification: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  streetscape: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "housing-rehab": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "community-grant": "border-[#B31942] text-[#B31942]",
  "blight-removal": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "park-improvement": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

export default function CivicNeighborhoodImprovement({ location, language = "en" }: CivicNeighborhoodImprovementProps) {
  const [programs, setPrograms] = useState<ImprovementProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/neighborhood-improvement", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load improvement programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-amber-500" />
            Neighborhood improvement
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (programs) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Find programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your city's community development or planning department for improvement programs.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  {p.fundingAmount && (
                    <p className="text-xs flex items-center gap-1 text-green-600 dark:text-green-400">
                      <DollarSign className="h-3 w-3" /><span className="font-medium">{p.fundingAmount}</span>
                    </p>
                  )}
                  <p className="text-xs"><span className="font-medium">How to apply:</span> <span className="text-muted-foreground">{p.applicationProcess}</span></p>
                  {p.deadline && (
                    <p className="text-xs flex items-center gap-1 text-[#B31942]">
                      <CalendarDays className="h-3 w-3" /><span className="font-medium">Deadline:</span> <span className="text-muted-foreground">{p.deadline}</span>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.contact && <span className="text-muted-foreground">{p.contact}</span>}
                    {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Apply / Info
                    </a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your city's planning department for current programs.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
