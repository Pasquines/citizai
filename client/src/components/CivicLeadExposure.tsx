import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Droplets, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LeadResource {
  topic: string
  type: "water-testing" | "paint-disclosure" | "lead-paint-removal" | "children-testing" | "tenant-rights" | "worker-protection" | "soil-contamination" | "report-violation" | "remediation-help" | "legal-remedies"
  description: string
  stateRule?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicLeadExposureProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "water-testing": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "paint-disclosure": "border-[#B31942] text-[#B31942]",
  "lead-paint-removal": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "children-testing": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "tenant-rights": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "worker-protection": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "soil-contamination": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "report-violation": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "remediation-help": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "legal-remedies": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicLeadExposure({ location, language = "en" }: CivicLeadExposureProps) {
  const [data, setData] = useState<{ resources: LeadResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/lead-exposure", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load lead exposure info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-amber-600" />
            Lead exposure — water, paint &amp; testing resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check for lead risks" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 text-xs">
            <p className="text-amber-700 dark:text-amber-400">No safe level of lead has been identified for children. Pre-1978 homes likely contain lead paint. Children under 6 and pregnant women are most at risk. Free testing and remediation assistance may be available in {location}.</p>
          </div>
          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Lead safety resources in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{r.howToAccess}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get tested / help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. EPA Lead hotline: 1-800-424-LEAD. EPA Lead in drinking water: epa.gov/lead. Your local water utility must provide a Consumer Confidence Report annually — request one. If your child has elevated blood lead levels, contact {location} public health department immediately for case management.</p>
        </CardContent>
      )}
    </Card>
  )
}
