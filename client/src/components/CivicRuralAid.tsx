import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, TreePine, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface RuralProgram {
  name: string
  type: "usda-rural-dev" | "broadband" | "water-sanitation" | "rural-health" | "farm-loans" | "rural-housing" | "rural-energy" | "community-facilities" | "rural-business"
  description: string
  eligibility: string
  benefit: string
  cost: string
  howToApply: string
  phone?: string
  url?: string
}

interface CivicRuralAidProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "usda-rural-dev": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  broadband: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "water-sanitation": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "rural-health": "border-[#B31942] text-[#B31942]",
  "farm-loans": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "rural-housing": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "rural-energy": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "community-facilities": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "rural-business": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicRuralAid({ location, language = "en" }: CivicRuralAidProps) {
  const [data, setData] = useState<{ programs: RuralProgram[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/rural-aid", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load rural aid info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <TreePine className="h-5 w-5 text-green-600" />
            Rural community aid &amp; USDA programs
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find rural programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">USDA &amp; rural programs for {location}</p>
              <div className="space-y-1.5">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Who qualifies:</span> {p.eligibility}</p>
                    <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{p.benefit}</p>
                    <p className={`text-xs font-medium ${p.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{p.cost}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Apply:</span> {p.howToApply}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                      {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply now</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Contact your local USDA Rural Development office at rd.usda.gov/contact-us/state-offices or call 1-800-670-6553 to find programs for your county.</p>
        </CardContent>
      )}
    </Card>
  )
}
