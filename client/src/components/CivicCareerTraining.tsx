import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, GraduationCap, Sparkles, ExternalLink, PhoneCall, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TrainingProgram {
  name: string
  provider: string
  type: "workforce" | "community-college" | "apprenticeship" | "online" | "retraining" | "adult-ed"
  description: string
  duration: string
  cost: string
  sectors: string[]
  eligibility: string
  phone?: string
  url?: string
}

interface CivicCareerTrainingProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  workforce: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "community-college": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  apprenticeship: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  online: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  retraining: "border-[#B31942] text-[#B31942]",
  "adult-ed": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicCareerTraining({ location, language = "en" }: CivicCareerTrainingProps) {
  const [programs, setPrograms] = useState<TrainingProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/career-training", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load training programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-purple-500" />
            Career training &amp; workforce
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
            <p className="text-sm text-muted-foreground">Contact your local American Job Center (1-877-872-5627) for workforce training opportunities.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.provider}</p>
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="flex items-center gap-1 text-muted-foreground"><Clock className="h-3 w-3 text-foreground" />{p.duration}</span>
                    <span className={`flex items-center gap-1 ${p.cost === "Free" || p.cost.toLowerCase().includes("free") ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}><DollarSign className="h-3 w-3" />{p.cost}</span>
                  </div>
                  {p.sectors.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {p.sectors.map((s, si) => (
                        <span key={si} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{s}</span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Apply</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Visit your local American Job Center for personalized career assistance.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
