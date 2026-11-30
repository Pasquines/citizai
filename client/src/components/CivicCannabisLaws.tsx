import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Scale, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CannabisLaw {
  topic: string
  type: "recreational-status" | "medical-card" | "possession-limits" | "cultivation" | "workplace-rules" | "driving-dui" | "expungement" | "federal-law" | "public-use" | "licensing"
  description: string
  stateRule?: string
  whatToDo: string
  url?: string
  phone?: string
}

interface CivicCannabisLawsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "recreational-status": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "medical-card": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "possession-limits": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  cultivation: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "workplace-rules": "border-[#B31942] text-[#B31942]",
  "driving-dui": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  expungement: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "federal-law": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "public-use": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  licensing: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicCannabisLaws({ location, language = "en" }: CivicCannabisLawsProps) {
  const [data, setData] = useState<{ laws: CannabisLaw[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/cannabis-laws", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load cannabis law info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-foreground" />
            Cannabis laws &amp; your rights — state rules explained
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check state laws" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 text-xs">
            <p className="text-amber-700 dark:text-amber-400">Cannabis remains a federal Schedule I controlled substance regardless of state law. Possession on federal land, in federally subsidized housing, or while crossing state lines is still illegal under federal law.</p>
          </div>
          {data.laws.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Cannabis laws in {location}</p>
              <div className="space-y-1.5">
                {data.laws.map((law, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{law.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[law.type]}`}>{law.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{law.description}</p>
                    {law.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {law.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{law.whatToDo}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {law.phone && <a href={`tel:${law.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{law.phone}</a>}
                      {law.url && <a href={law.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Official info</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. NORML state laws: norml.org/laws. Marijuana Policy Project: mpp.org/states. MJ expungement in legal states: many have automatic processes — search "{location} cannabis expungement." Employer drug testing rights vary by state even in legal states. Never transport across state lines — federal crime.</p>
        </CardContent>
      )}
    </Card>
  )
}
