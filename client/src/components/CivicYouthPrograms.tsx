import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Baby, Sparkles, ExternalLink, Phone, MapPin, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface YouthProgram {
  name: string
  type: "afterschool" | "sports" | "arts" | "stem" | "summer-camp" | "mentorship" | "job-training" | "leadership"
  ageRange: string
  description: string
  cost: string
  schedule: string
  location?: string
  phone?: string
  url?: string
}

interface CivicYouthProgramsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  afterschool: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  sports: "border-[#B31942] text-[#B31942]",
  arts: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  stem: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "summer-camp": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  mentorship: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "job-training": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  leadership: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicYouthPrograms({ location, language = "en" }: CivicYouthProgramsProps) {
  const [programs, setPrograms] = useState<YouthProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/youth-programs", { location, language })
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
            <Baby className="h-5 w-5 text-purple-500" />
            Youth programs & activities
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
            <p className="text-sm text-muted-foreground">Check with your local parks & recreation department or YMCA for youth programs.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">Ages {p.ageRange}</span>
                    <span>{p.schedule}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {p.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" />{p.location}</span>}
                    <span className={`flex items-center gap-1 ${p.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : ""}`}>
                      <DollarSign className="h-3 w-3 shrink-0" />{p.cost}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <span className="text-muted-foreground">{p.phone}</span>}
                    {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Register / Info
                    </a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact organizers directly for current schedules and availability.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
