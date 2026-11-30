import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HeartPulse, Sparkles, ExternalLink, CalendarDays, DollarSign, PhoneCall } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface InsuranceOption {
  name: string
  type: "medicaid" | "chip" | "marketplace" | "community-health" | "free-clinic" | "ryan-white" | "sliding-scale"
  description: string
  eligibility: string
  cost: string
  enrollmentPeriod?: string
  phone?: string
  url?: string
  languages?: string[]
}

interface CivicHealthInsuranceProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  medicaid: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  chip: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  marketplace: "border-[#B31942] text-[#B31942]",
  "community-health": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "free-clinic": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "ryan-white": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "sliding-scale": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicHealthInsurance({ location, language = "en" }: CivicHealthInsuranceProps) {
  const [options, setOptions] = useState<InsuranceOption[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/health-insurance", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setOptions(data.options || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load health insurance options", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-[#B31942]" />
            Health insurance options
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (options) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!options && !mutation.isPending ? "Find coverage" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && options && (
        <CardContent>
          {options.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit healthcare.gov or call 1-800-318-2596 to explore health insurance options.</p>
          ) : (
            <div className="space-y-3">
              {options.map((opt, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{opt.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[opt.type]}`}>{opt.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{opt.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{opt.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={opt.cost === "Free" || opt.cost.includes("$0") ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>
                      <DollarSign className="inline h-3 w-3" />{opt.cost}
                    </span>
                    {opt.enrollmentPeriod && (
                      <span className="flex items-center gap-1 text-amber-500"><CalendarDays className="h-3 w-3" />{opt.enrollmentPeriod}</span>
                    )}
                  </div>
                  {opt.languages && opt.languages.length > 0 && (
                    <p className="text-xs text-muted-foreground">Languages: {opt.languages.join(", ")}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {opt.phone && <a href={`tel:${opt.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{opt.phone}</a>}
                    {opt.url && <a href={opt.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Enroll / learn more</a>}
                  </div>
                  {i < options.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Income limits and eligibility change. Always verify at healthcare.gov or with a certified navigator.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
