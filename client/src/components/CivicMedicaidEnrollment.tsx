import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Stethoscope, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, CalendarDays, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface MedicaidProgram {
  name: string
  type: "medicaid" | "chip" | "marketplace" | "msp" | "dual-eligible" | "emergency" | "presumptive" | "waiver"
  description: string
  whoQualifies: string
  incomeLimit: string
  coverageIncludes: string[]
  cost: string
  enrollmentPeriod?: string
  howToApply: string
  applyUrl?: string
  phone?: string
}

interface CivicMedicaidEnrollmentProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  medicaid: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  chip: "border-[#B31942] text-[#B31942]",
  marketplace: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  msp: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "dual-eligible": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  emergency: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  presumptive: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  waiver: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicMedicaidEnrollment({ location, language = "en" }: CivicMedicaidEnrollmentProps) {
  const [programs, setPrograms] = useState<MedicaidProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/medicaid-enrollment", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load Medicaid info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-[#B31942]" />
            Medicaid &amp; health coverage enrollment
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (programs) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Check coverage" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit healthcare.gov or call 1-800-318-2596 to check Medicaid eligibility and enroll in coverage.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{p.whoQualifies}</span></p>
                  <p className="text-xs"><span className="font-medium">Income limit:</span> <span className="text-muted-foreground">{p.incomeLimit}</span></p>
                  <p className={`text-xs font-medium ${p.cost === "Free" || p.cost === "$0" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>
                    <DollarSign className="h-3 w-3 inline" />Cost: {p.cost}
                  </p>
                  {p.coverageIncludes.length > 0 && (
                    <div className="flex flex-wrap gap-1 text-xs">
                      {p.coverageIncludes.map((c, ci) => (
                        <span key={ci} className="bg-muted text-muted-foreground px-1.5 py-0.5 rounded text-xs">{c}</span>
                      ))}
                    </div>
                  )}
                  {p.enrollmentPeriod && <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-0.5"><CalendarDays className="h-3 w-3" />Enrollment: {p.enrollmentPeriod}</p>}
                  <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to apply:</span> {p.howToApply}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.applyUrl && <a href={p.applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply now</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. You can apply for Medicaid any time of year. Visit healthcare.gov or call 1-800-318-2596 for official enrollment help.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
