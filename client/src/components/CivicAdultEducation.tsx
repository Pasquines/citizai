import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, GraduationCap, Sparkles, ExternalLink, PhoneCall, DollarSign, CalendarDays, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface EducationProgram {
  name: string
  type: "ged" | "adult-basic" | "esl" | "college-prep" | "vocational" | "online" | "library" | "workforce"
  description: string
  eligibility: string
  schedule?: string
  cost: string
  credentialEarned?: string
  phone?: string
  url?: string
  address?: string
}

interface CivicAdultEducationProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  ged: "border-[#B31942] text-[#B31942]",
  "adult-basic": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  esl: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "college-prep": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  vocational: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  online: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  library: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  workforce: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicAdultEducation({ location, language = "en" }: CivicAdultEducationProps) {
  const [programs, setPrograms] = useState<EducationProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/adult-education", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load adult education programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-[#B31942]" />
            Adult education &amp; GED programs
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
            <p className="text-sm text-muted-foreground">Contact your local school district or library for free adult education and GED prep classes.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ").toUpperCase()}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Who:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={`font-medium flex items-center gap-0.5 ${p.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>
                      <DollarSign className="h-3 w-3" />{p.cost}
                    </span>
                    {p.schedule && <span className="text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3 w-3" />{p.schedule}</span>}
                  </div>
                  {p.credentialEarned && (
                    <p className="text-xs text-foreground dark:text-blue-400 font-medium flex items-center gap-0.5">
                      <CheckCircle2 className="h-3 w-3" />Earns: {p.credentialEarned}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Enroll</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Visit gedtestingservice.com or call 1-877-392-6433 for official GED information.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
