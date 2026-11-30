import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface KinshipCareInfo {
  topic: string
  type: "relative-placement" | "kinship-foster" | "legal-guardianship" | "kinship-adoption" | "subsidized-guardianship" | "benefits-for-kinship" | "educational-rights" | "healthcare-for-child" | "reunification-vs-permanency" | "support-programs"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicKinshipCareProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "relative-placement": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "kinship-foster": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "legal-guardianship": "border-[#B31942] text-[#B31942]",
  "kinship-adoption": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "subsidized-guardianship": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "benefits-for-kinship": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "educational-rights": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "healthcare-for-child": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "reunification-vs-permanency": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "support-programs": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicKinshipCare({ location, language = "en" }: CivicKinshipCareProps) {
  const [data, setData] = useState<{ info: KinshipCareInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/kinship-care", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load kinship care info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-foreground" />
            Kinship care — relative caregivers' rights &amp; support programs
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find support" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Kinship care rights in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.action}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. 2.7 million grandparents and relatives raise children in the US. ASFA (Adoption and Safe Families Act): agencies must consider relatives first for placement. Kinship navigator programs: free case management for relative caregivers — call 211 to find yours. Subsidized Guardianship (SGP/KinGAP): monthly payments similar to foster care after closing the CPS case. McKinney-Vento Act: children in kinship placements qualify for school stability rights. Grandfamilies.org: policy and legal resource for kinship caregivers.</p>
        </CardContent>
      )}
    </Card>
  )
}
