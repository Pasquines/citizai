import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Users, Sparkles, ExternalLink, PhoneCall, CalendarDays, DollarSign, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface YouthProgram {
  name: string
  type: "sports" | "arts" | "stem" | "leadership" | "mentoring" | "summer-camp" | "after-school" | "tutoring" | "civic-youth" | "job-training"
  ageRange: string
  description: string
  cost: string
  scholarshipAvailable: boolean
  schedule?: string
  registrationDeadline?: string
  address?: string
  phone?: string
  url?: string
  registrationUrl?: string
}

interface CivicYouthActivitiesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  sports: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  arts: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  stem: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  leadership: "border-[#B31942] text-[#B31942]",
  mentoring: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "summer-camp": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "after-school": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  tutoring: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "civic-youth": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "job-training": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicYouthActivities({ location, language = "en" }: CivicYouthActivitiesProps) {
  const [programs, setPrograms] = useState<YouthProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/youth-activities", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load youth programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-green-600" />
            Youth programs &amp; activities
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
            <p className="text-sm text-muted-foreground">Check with your local parks &amp; recreation department, Boys &amp; Girls Club, or YMCA for youth activities.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">Ages {p.ageRange}</p>
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={p.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5" : "text-muted-foreground flex items-center gap-0.5"}>
                      <DollarSign className="h-3 w-3" />{p.cost}
                    </span>
                    {p.scholarshipAvailable && <span className="text-green-600 dark:text-green-400 flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3" />Scholarships available</span>}
                  </div>
                  {p.schedule && <p className="text-xs text-muted-foreground">{p.schedule}</p>}
                  {p.registrationDeadline && <p className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1"><CalendarDays className="h-3 w-3" />Register by: {p.registrationDeadline}</p>}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.registrationUrl && <a href={p.registrationUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Register</a>}
                    {p.url && !p.registrationUrl && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact programs directly to confirm availability, fees, and registration.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
