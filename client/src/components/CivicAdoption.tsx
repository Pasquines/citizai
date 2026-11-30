import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Baby, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface AdoptionPath {
  pathway: string
  type: "domestic-infant" | "foster-adopt" | "international" | "stepparent" | "kinship" | "embryo" | "adult" | "agency" | "independent"
  description: string
  timeline: string
  cost: string
  requirements: string[]
  financialHelp?: string
  url?: string
  phone?: string
}

interface CivicAdoptionProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "domestic-infant": "border-[#B31942] text-[#B31942]",
  "foster-adopt": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  international: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  stepparent: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  kinship: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  embryo: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  adult: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  agency: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  independent: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicAdoption({ location, language = "en" }: CivicAdoptionProps) {
  const [data, setData] = useState<{ paths: AdoptionPath[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/adoption", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load adoption info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Baby className="h-5 w-5 text-[#B31942]" />
            Adoption pathways — foster, domestic &amp; financial help
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore adoption" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.paths.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Adoption pathways available in {location}</p>
              <div className="space-y-1.5">
                {data.paths.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.pathway}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    {p.requirements.map((req, j) => (
                      <p key={j} className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{req}</span></p>
                    ))}
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" />{p.timeline}</span>
                      <span className="flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{p.cost}</span>
                    </div>
                    {p.financialHelp && <p className="text-xs text-green-600 dark:text-green-400 font-medium">{p.financialHelp}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                      {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Foster adoption through {location} is often low/no cost and may include subsidies up to age 18 + college tuition waivers. Federal adoption tax credit up to $15,950 (2024). Child Welfare Information Gateway: childwelfare.gov. North American Council on Adoptable Children: nacac.org.</p>
        </CardContent>
      )}
    </Card>
  )
}
