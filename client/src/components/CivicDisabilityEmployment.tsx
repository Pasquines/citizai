import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Accessibility, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Briefcase } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface EmploymentRight {
  right: string
  law: string
  detail: string
}

interface DisabilityEmploymentResource {
  name: string
  type: "vocational-rehab" | "ticket-to-work" | "ada-complaint" | "job-placement" | "accommodation-help" | "supported-employment" | "disability-disclosure" | "benefits-counseling"
  description: string
  whoItHelps: string
  cost: string
  phone?: string
  url?: string
}

interface CivicDisabilityEmploymentProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "vocational-rehab": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "ticket-to-work": "border-[#B31942] text-[#B31942]",
  "ada-complaint": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "job-placement": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "accommodation-help": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "supported-employment": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "disability-disclosure": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "benefits-counseling": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicDisabilityEmployment({ location, language = "en" }: CivicDisabilityEmploymentProps) {
  const [data, setData] = useState<{ rights: EmploymentRight[], resources: DisabilityEmploymentResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/disability-employment", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load disability employment info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Accessibility className="h-5 w-5 text-foreground" />
            Disability employment &amp; ADA rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Workplace rights under the ADA &amp; other laws</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">{r.right} <Badge variant="outline" className="text-xs border-foreground text-foreground dark:border-blue-400 dark:text-blue-400 ml-1">{r.law}</Badge></p>
                      <p className="text-muted-foreground">{r.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Programs in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">For:</span> {r.whoItHelps}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get started</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. File ADA workplace complaints with the EEOC at eeoc.gov or call 1-800-669-4000. The Job Accommodation Network (JAN) provides free advice at 1-800-526-7234.</p>
        </CardContent>
      )}
    </Card>
  )
}
