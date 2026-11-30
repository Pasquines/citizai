import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Briefcase, Sparkles, ExternalLink, PhoneCall, DollarSign, CalendarDays, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TrainingProgram {
  name: string
  type: "workforce-board" | "community-college" | "apprenticeship" | "vocational" | "reemployment" | "youth-job" | "reentry" | "stem" | "green-jobs" | "small-business"
  description: string
  eligibility: string
  industries: string[]
  duration?: string
  cost: string
  stipendAvailable: boolean
  certificationOffered?: string
  phone?: string
  url?: string
  applyUrl?: string
}

interface CivicJobTrainingProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "workforce-board": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "community-college": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  apprenticeship: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  vocational: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  reemployment: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "youth-job": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  reentry: "border-[#B31942] text-[#B31942]",
  stem: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "green-jobs": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "small-business": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicJobTraining({ location, language = "en" }: CivicJobTrainingProps) {
  const [programs, setPrograms] = useState<TrainingProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/job-training", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load job training programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-foreground" />
            Job training &amp; workforce programs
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
            <p className="text-sm text-muted-foreground">Visit your local American Job Center (careeronestop.org) for workforce training and employment services.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  {p.industries.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {p.industries.map((ind, ii) => <span key={ii} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{ind}</span>)}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={p.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5" : "text-muted-foreground flex items-center gap-0.5"}>
                      <DollarSign className="h-3 w-3" />{p.cost}
                    </span>
                    {p.duration && <span className="text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3 w-3" />{p.duration}</span>}
                    {p.stipendAvailable && <span className="text-green-600 dark:text-green-400 flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3" />Stipend available</span>}
                  </div>
                  {p.certificationOffered && <p className="text-xs text-foreground dark:text-blue-400 font-medium">Certificate: {p.certificationOffered}</p>}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.applyUrl && <a href={p.applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply</a>}
                    {p.url && !p.applyUrl && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Visit careeronestop.org or call 1-877-872-5627 for official American Job Center services.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
