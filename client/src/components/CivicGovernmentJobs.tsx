import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Briefcase, Sparkles, ExternalLink, DollarSign, Clock, Building2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface GovJobBoard {
  agency: string
  level: "federal" | "state" | "county" | "city" | "transit" | "school-district" | "judicial"
  description: string
  openPositionsUrl: string
  examUrl?: string
  benefits: string[]
  hiringProcess: string
  entryLevelSalary?: string
  phone?: string
}

interface CivicGovernmentJobsProps {
  location: string
  language?: string
}

const LEVEL_COLORS: Record<string, string> = {
  federal: "border-[#B31942] text-[#B31942]",
  state: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  county: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  city: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  transit: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "school-district": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  judicial: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicGovernmentJobs({ location, language = "en" }: CivicGovernmentJobsProps) {
  const [boards, setBoards] = useState<GovJobBoard[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/government-job-boards", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setBoards(data.boards || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load government jobs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-foreground" />
            Government job boards
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (boards) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!boards && !mutation.isPending ? "Find jobs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && boards && (
        <CardContent>
          {boards.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit usajobs.gov for federal positions and your state's civil service website for state and local government jobs.</p>
          ) : (
            <div className="space-y-3">
              {boards.map((b, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium flex items-center gap-1"><Building2 className="h-3.5 w-3.5 text-muted-foreground" />{b.agency}</p>
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${LEVEL_COLORS[b.level]}`}>{b.level}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{b.description}</p>
                  {b.entryLevelSalary && (
                    <p className="text-xs flex items-center gap-1 font-medium text-green-600 dark:text-green-400">
                      <DollarSign className="h-3 w-3" />Entry-level: {b.entryLevelSalary}
                    </p>
                  )}
                  {b.benefits.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {b.benefits.map((ben, bi) => (
                        <span key={bi} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{ben}</span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />{b.hiringProcess}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <a href={b.openPositionsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />View open positions</a>
                    {b.examUrl && <a href={b.examUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Civil service exams</a>}
                  </div>
                  {i < boards.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. URLs may change — search agency names directly for the latest postings.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
