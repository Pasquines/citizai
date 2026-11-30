import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HeartPulse, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, Calendar } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface MedicareProgram {
  program: string
  type: "part-a" | "part-b" | "part-c" | "part-d" | "medigap" | "enrollment" | "low-income" | "appeal" | "ship-counseling" | "fraud"
  description: string
  eligibility: string
  cost?: string
  enrollmentWindow?: string
  howToApply: string
  url?: string
  phone?: string
}

interface CivicMedicareHelpProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "part-a": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "part-b": "border-[#B31942] text-[#B31942]",
  "part-c": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "part-d": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  medigap: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  enrollment: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "low-income": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  appeal: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "ship-counseling": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  fraud: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicMedicareHelp({ location, language = "en" }: CivicMedicareHelpProps) {
  const [data, setData] = useState<{ programs: MedicareProgram[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/medicare-help", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load Medicare info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-[#B31942]" />
            Medicare — Parts A/B/C/D, enrollment &amp; savings
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore Medicare" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Medicare guide for {location} residents</p>
              <div className="space-y-1.5">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.program}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Who:</span> {p.eligibility}</p>
                    {p.cost && <p className="text-xs text-muted-foreground flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{p.cost}</p>}
                    {p.enrollmentWindow && <p className="text-xs text-muted-foreground flex items-center gap-0.5"><Calendar className="h-3 w-3" />Enrollment: {p.enrollmentWindow}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to apply:</span> {p.howToApply}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                      {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply / learn</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Medicare helpline: 1-800-633-4227. Free SHIP counseling in {location}: shiphelp.org or 1-800-677-1116. Late enrollment penalties can be permanent — enroll during your 7-month Initial Enrollment Period around your 65th birthday. Medicare fraud: 1-800-HHS-TIPS.</p>
        </CardContent>
      )}
    </Card>
  )
}
