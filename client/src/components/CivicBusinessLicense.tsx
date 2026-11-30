import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Store, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LicenseStep {
  step: number
  title: string
  description: string
  fee?: string
  timeframe?: string
  url?: string
}

interface LicenseType {
  name: string
  type: "general-business" | "professional-license" | "seller-permit" | "food-handler" | "home-occupation" | "ein" | "dba" | "zoning-permit" | "building-permit"
  description: string
  whoNeeds: string
  fee: string
  renewalPeriod: string
  url?: string
  phone?: string
}

interface CivicBusinessLicenseProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "general-business": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "professional-license": "border-[#B31942] text-[#B31942]",
  "seller-permit": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "food-handler": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "home-occupation": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  ein: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  dba: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "zoning-permit": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "building-permit": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicBusinessLicense({ location, language = "en" }: CivicBusinessLicenseProps) {
  const [data, setData] = useState<{ steps: LicenseStep[], licenses: LicenseType[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/business-license", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load business license info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-foreground" />
            Business licenses &amp; permits guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Start a business" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Steps to legally launch your business in {location}</p>
              <div className="space-y-1.5">
                {data.steps.map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-secondary text-white flex items-center justify-center font-bold text-xs">{s.step}</span>
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.description}</p>
                      <div className="flex flex-wrap gap-3 text-xs mt-0.5">
                        {s.fee && <span className="text-muted-foreground flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{s.fee}</span>}
                        {s.timeframe && <span className="text-muted-foreground flex items-center gap-0.5"><Clock className="h-3 w-3" />{s.timeframe}</span>}
                      </div>
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline mt-0.5 font-medium text-xs"><ExternalLink className="h-3 w-3" />Apply here</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.licenses.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Common licenses &amp; permits in {location}</p>
              <div className="space-y-1.5">
                {data.licenses.map((l, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{l.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[l.type]}`}>{l.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{l.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Who needs it:</span> {l.whoNeeds}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{l.fee}</span>
                      <span>Renews: {l.renewalPeriod}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {l.phone && <a href={`tel:${l.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{l.phone}</a>}
                      {l.url && <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get license</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit SBA.gov/licenses-and-permits or your state's one-stop-shop business portal. Get your free EIN at irs.gov/ein — takes 5 minutes online.</p>
        </CardContent>
      )}
    </Card>
  )
}
