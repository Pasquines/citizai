import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, AlertOctagon, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ReliefProgram {
  name: string
  type: "fema-ia" | "sba-loan" | "snap-disaster" | "unemployment-disaster" | "housing-assistance" | "crisis-counseling" | "nfip-flood" | "state-program" | "nonprofit-relief"
  description: string
  eligibility: string
  benefit: string
  deadline?: string
  howToApply: string
  phone?: string
  url?: string
}

interface ReliefStep {
  step: number
  title: string
  description: string
  timing: string
}

interface CivicDisasterReliefProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "fema-ia": "border-[#B31942] text-[#B31942]",
  "sba-loan": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "snap-disaster": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "unemployment-disaster": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "housing-assistance": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "crisis-counseling": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "nfip-flood": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "state-program": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "nonprofit-relief": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicDisasterRelief({ location, language = "en" }: CivicDisasterReliefProps) {
  const [data, setData] = useState<{ programs: ReliefProgram[], steps: ReliefStep[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/disaster-relief", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load disaster relief info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <AlertOctagon className="h-5 w-5 text-[#B31942]" />
            Disaster relief &amp; FEMA assistance
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Get disaster help" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">After a disaster — do this first</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#B31942] text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      <p className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5 mt-0.5"><Clock className="h-3 w-3" />{s.timing}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Relief programs available in {location}</p>
              <div className="space-y-1.5">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Who qualifies:</span> {p.eligibility}</p>
                    <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{p.benefit}</p>
                    {p.deadline && <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-0.5"><Clock className="h-3 w-3" />Deadline: {p.deadline}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Apply:</span> {p.howToApply}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                      {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply now</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Apply for FEMA Individual Assistance at disasterassistance.gov or call 1-800-621-3362. Apply as soon as the disaster declaration is issued — deadlines are strict.</p>
        </CardContent>
      )}
    </Card>
  )
}
