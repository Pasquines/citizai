import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Leaf, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Clock, DollarSign, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LeaveProgram {
  name: string
  type: "fmla" | "state-paid-leave" | "sdl" | "pfml" | "pto" | "ada-accommodation" | "pregnancy" | "military-caregiver"
  description: string
  eligibility: string
  duration: string
  payRate: string
  jobProtected: boolean
  howToRequest: string
  deadline?: string
  phone?: string
  url?: string
}

interface CivicFamilyLeaveProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  fmla: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "state-paid-leave": "border-[#B31942] text-[#B31942]",
  sdl: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  pfml: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  pto: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "ada-accommodation": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  pregnancy: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "military-caregiver": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicFamilyLeave({ location, language = "en" }: CivicFamilyLeaveProps) {
  const [programs, setPrograms] = useState<LeaveProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/family-leave", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load family leave info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-green-600" />
            Family &amp; medical leave guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (programs) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Check leave options" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit dol.gov/agencies/whd/fmla or contact your HR department for family and medical leave information.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <div className="flex gap-1">
                      {p.jobProtected && <Badge variant="outline" className="text-xs border-green-600 text-green-700 dark:border-green-400 dark:text-green-400">Job protected</Badge>}
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ").toUpperCase()}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />{p.duration}</span>
                    <span className={`font-medium flex items-center gap-0.5 ${p.payRate !== "Unpaid" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>
                      <DollarSign className="h-3 w-3" />{p.payRate}
                    </span>
                  </div>
                  <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to request:</span> {p.howToRequest}</span></p>
                  {p.deadline && <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />Notice deadline: {p.deadline}</p>}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact the U.S. Dept. of Labor Wage & Hour Division (1-866-487-9243) for official FMLA information.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
