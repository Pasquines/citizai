import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Activity, Sparkles, ExternalLink, PhoneCall, CalendarDays, DollarSign, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HealthProgram {
  name: string
  type: "vaccination" | "screening" | "chronic-disease" | "nutrition" | "fitness" | "dental" | "vision" | "maternal" | "std-testing" | "mobile-clinic"
  description: string
  eligibility: string
  cost: string
  schedule?: string
  nextEvent?: string
  address?: string
  phone?: string
  url?: string
  appointmentUrl?: string
}

interface CivicCommunityHealthProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  vaccination: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  screening: "border-[#B31942] text-[#B31942]",
  "chronic-disease": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  nutrition: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  fitness: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  dental: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  vision: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  maternal: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  "std-testing": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "mobile-clinic": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicCommunityHealth({ location, language = "en" }: CivicCommunityHealthProps) {
  const [programs, setPrograms] = useState<HealthProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/community-health", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load health programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#B31942]" />
            Community health programs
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
            <p className="text-sm text-muted-foreground">Contact your local health department for free and low-cost health programs in your area.</p>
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
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={p.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5" : "text-muted-foreground flex items-center gap-0.5"}>
                      <DollarSign className="h-3 w-3" />{p.cost}
                    </span>
                    {p.nextEvent && <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1"><CalendarDays className="h-3 w-3" />Next: {p.nextEvent}</span>}
                  </div>
                  {p.schedule && <p className="text-xs text-muted-foreground">{p.schedule}</p>}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.appointmentUrl && <a href={p.appointmentUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Schedule</a>}
                    {p.url && !p.appointmentUrl && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your local health department for verified program availability and schedules.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
