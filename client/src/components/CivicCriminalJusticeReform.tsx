import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Scale, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ReformResource {
  topic: string
  type: "bail-reform" | "police-oversight" | "decarceration" | "restorative-justice" | "sentencing-reform" | "diversion-program" | "public-defender" | "wrongful-conviction" | "advocacy" | "data-transparency"
  description: string
  stateStatus?: string
  howToEngage: string
  url?: string
  phone?: string
}

interface CivicCriminalJusticeReformProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "bail-reform": "border-[#B31942] text-[#B31942]",
  "police-oversight": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  decarceration: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "restorative-justice": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "sentencing-reform": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "diversion-program": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "public-defender": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "wrongful-conviction": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  advocacy: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "data-transparency": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicCriminalJusticeReform({ location, language = "en" }: CivicCriminalJusticeReformProps) {
  const [data, setData] = useState<{ resources: ReformResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/criminal-justice-reform", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load criminal justice reform info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-foreground" />
            Criminal justice reform — bail, oversight &amp; advocacy
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore reform" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Criminal justice reform issues in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateStatus && <p className="text-xs text-muted-foreground"><span className="font-medium">{location} status:</span> {r.stateStatus}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to engage:</span> {r.howToEngage}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. ACLU state chapters track criminal justice legislation. The Sentencing Project: sentencingproject.org. Police use-of-force data: mappingpoliceviolence.org. Wrongful conviction: Innocence Project: innocenceproject.org.</p>
        </CardContent>
      )}
    </Card>
  )
}
