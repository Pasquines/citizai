import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BookMarked, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, CalendarDays, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface AidProgram {
  name: string
  type: "federal-grant" | "state-grant" | "federal-loan" | "work-study" | "scholarship" | "promise-program" | "community-college"
  description: string
  maxAmount: string
  eligibility: string
  deadline?: string
  url?: string
}

interface FAFSAStep {
  step: number
  title: string
  description: string
  deadline?: string
  url?: string
}

interface CivicFAFSAProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "federal-grant": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "state-grant": "border-[#B31942] text-[#B31942]",
  "federal-loan": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "work-study": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  scholarship: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "promise-program": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "community-college": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicFAFSA({ location, language = "en" }: CivicFAFSAProps) {
  const [data, setData] = useState<{ steps: FAFSAStep[], programs: AidProgram[], freeHelpUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/fafsa-aid", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load financial aid info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BookMarked className="h-5 w-5 text-foreground" />
            FAFSA &amp; college financial aid
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore aid options" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.freeHelpUrl && (
            <a href={data.freeHelpUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#B31942] hover:underline">
              <ExternalLink className="h-3.5 w-3.5" />Get free FAFSA help near you
            </a>
          )}

          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to apply for FAFSA</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      {s.deadline && <p className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />Deadline: {s.deadline}</p>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline mt-0.5 font-medium"><ExternalLink className="h-3 w-3" />Go</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Financial aid programs in {location}</p>
              <div className="space-y-1.5">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Up to {p.maxAmount}/yr</p>
                    <p className="text-xs text-muted-foreground">{p.eligibility}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.deadline && <span className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5"><CalendarDays className="h-3 w-3" />Deadline: {p.deadline}</span>}
                      {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Apply</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. File FAFSA early — aid is first-come, first-served. Visit studentaid.gov or call 1-800-433-3243 for official FAFSA help.</p>
        </CardContent>
      )}
    </Card>
  )
}
