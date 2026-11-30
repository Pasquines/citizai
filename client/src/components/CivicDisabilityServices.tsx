import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Accessibility, Sparkles, ExternalLink, PhoneCall, ShieldCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DisabilityService {
  name: string
  type: "ada" | "transportation" | "employment" | "housing" | "benefits" | "assistive-tech" | "advocacy"
  description: string
  phone?: string
  tty?: string
  url?: string
  cost: string
}

interface CivicDisabilityServicesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  ada: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  transportation: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  employment: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  housing: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  benefits: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "assistive-tech": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  advocacy: "border-[#B31942] text-[#B31942]",
}

export default function CivicDisabilityServices({ location, language = "en" }: CivicDisabilityServicesProps) {
  const [services, setServices] = useState<DisabilityService[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/disability-services", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setServices(data.services || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load disability services", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Accessibility className="h-5 w-5 text-foreground" />
            Disability services &amp; ADA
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
          <div className="bg-foreground/10 dark:bg-foreground/20 rounded-md p-2 mb-3">
            <p className="text-xs font-semibold mb-0.5 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-foreground" />Your ADA rights
            </p>
            <p className="text-xs text-muted-foreground">The ADA prohibits disability discrimination in employment, public services, public accommodations, and telecommunications. File complaints at ada.gov or 1-800-514-0301.</p>
          </div>

          {services.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your state's vocational rehabilitation office or call 1-800-514-0301 (ADA National Network).</p>
          ) : (
            <div className="space-y-3">
              {services.map((s, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{s.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[s.type]}`}>{s.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{s.description}</p>
                  <p className="text-xs"><span className={s.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>{s.cost}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                    {s.tty && <span className="text-muted-foreground">TTY: {s.tty}</span>}
                    {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < services.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact each organization directly to verify current services and eligibility.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
