import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, GraduationCap, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LoanProgram {
  name: string
  type: "income-driven-repayment" | "public-service-forgiveness" | "teacher-forgiveness" | "deferment" | "forbearance" | "refinance" | "discharge" | "state-relief" | "default-rehabilitation"
  description: string
  forgivenesAmount?: string
  eligibility: string
  howToApply: string
  timeToForgiveness?: string
  url?: string
  phone?: string
}

interface CivicStudentLoanProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "income-driven-repayment": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "public-service-forgiveness": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "teacher-forgiveness": "border-[#B31942] text-[#B31942]",
  deferment: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  forbearance: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  refinance: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  discharge: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "state-relief": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "default-rehabilitation": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicStudentLoan({ location, language = "en" }: CivicStudentLoanProps) {
  const [data, setData] = useState<{ programs: LoanProgram[], tip?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/student-loan", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load student loan info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-foreground" />
            Student loan relief &amp; forgiveness
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Reduce my loans" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.tip && (
            <p className="text-xs text-muted-foreground bg-muted/40 rounded-md p-2">{data.tip}</p>
          )}
          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Federal &amp; state loan relief programs</p>
              <div className="space-y-1.5">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Eligible:</span> {p.eligibility}</p>
                    {p.forgivenesAmount && <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Forgives: {p.forgivenesAmount}</p>}
                    {p.timeToForgiveness && <p className="text-xs text-muted-foreground flex items-center gap-0.5"><Clock className="h-3 w-3" />Timeline: {p.timeToForgiveness}</p>}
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
          <p className="text-xs text-muted-foreground">AI-generated. Manage all federal loans at studentaid.gov. IDR plans cap payments at 5–10% of discretionary income. PSLF forgives remaining balance after 10 years of public service. Call 1-800-4-FED-AID for free help.</p>
        </CardContent>
      )}
    </Card>
  )
}
