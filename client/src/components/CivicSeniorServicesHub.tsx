import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, UserRound, Sparkles, ExternalLink, PhoneCall, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SeniorService {
  name: string
  type: "meal-delivery" | "transportation" | "adult-daycare" | "caregiver-support" | "benefits-counseling" | "health-screening" | "social-activity" | "home-modification" | "legal" | "tax-help"
  description: string
  eligibility: string
  cost: string
  phone?: string
  url?: string
  address?: string
  hours?: string
}

interface CivicSeniorServicesHubProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "meal-delivery": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  transportation: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "adult-daycare": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "caregiver-support": "border-[#B31942] text-[#B31942]",
  "benefits-counseling": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "health-screening": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "social-activity": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "home-modification": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  legal: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "tax-help": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicSeniorServicesHub({ location, language = "en" }: CivicSeniorServicesHubProps) {
  const [services, setServices] = useState<SeniorService[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/senior-services-hub", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setServices(data.services || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load senior services", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <UserRound className="h-5 w-5 text-orange-500" />
            Senior services hub
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (services) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!services && !mutation.isPending ? "Find services" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && services && (
        <CardContent>
          {services.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call your Area Agency on Aging (call 211) or visit eldercare.acl.gov to find local senior services.</p>
          ) : (
            <div className="space-y-3">
              {services.map((s, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{s.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[s.type]}`}>{s.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{s.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{s.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={s.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>
                      <DollarSign className="inline h-3 w-3" />{s.cost}
                    </span>
                    {s.hours && <span className="text-muted-foreground">{s.hours}</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                    {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < services.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact eldercare.acl.gov or call 211 to connect with your local Area Agency on Aging.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
