import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Hammer, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ApprenticeshipInfo {
  topic: string
  type: "registered-apprenticeship" | "trade-unions" | "pre-apprenticeship" | "community-college" | "employer-programs" | "pay-while-training" | "journeyman-journey" | "women-minorities" | "finding-programs" | "state-resources"
  description: string
  stateDetail?: string
  howToApply: string
  cost: string
  url?: string
  phone?: string
}

interface CivicApprenticeshipsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "registered-apprenticeship": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "trade-unions": "border-[#B31942] text-[#B31942]",
  "pre-apprenticeship": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "community-college": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "employer-programs": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "pay-while-training": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "journeyman-journey": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "women-minorities": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "finding-programs": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "state-resources": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicApprenticeships({ location, language = "en" }: CivicApprenticeshipsProps) {
  const [data, setData] = useState<{ info: ApprenticeshipInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/apprenticeships", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load apprenticeship info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Hammer className="h-5 w-5 text-foreground" />
            Apprenticeships &amp; trades — earn while you learn
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Apprenticeship programs in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateDetail && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateDetail}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Apply:</span> {item.howToApply}</span></p>
                    <p className={`text-xs font-medium ${item.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{item.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply / learn</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. DOL Apprenticeship Finder: apprenticeship.gov/find-apprenticeship. Registered apprenticeships pay wages from day one and include benefits. Completion earns a nationally recognized credential. Trades include electrician, plumber, HVAC, carpenter, welder, ironworker, machinist, and more. No student loan debt — earn while you learn.</p>
        </CardContent>
      )}
    </Card>
  )
}
