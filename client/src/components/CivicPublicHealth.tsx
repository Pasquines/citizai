import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Activity, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Shield } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PublicHealthService {
  name: string
  type: "free-clinic" | "vaccination" | "disease-screening" | "maternal-health" | "dental" | "vision" | "mental-health-crisis" | "substance-use" | "environmental-health" | "outbreak-alert"
  description: string
  eligibility?: string
  cost: string
  howToAccess: string
  phone?: string
  url?: string
}

interface CivicPublicHealthProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "free-clinic": "border-[#B31942] text-[#B31942]",
  vaccination: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "disease-screening": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "maternal-health": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  dental: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  vision: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "mental-health-crisis": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "substance-use": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "environmental-health": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "outbreak-alert": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicPublicHealth({ location, language = "en" }: CivicPublicHealthProps) {
  const [data, setData] = useState<{ services: PublicHealthService[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/public-health", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load public health info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#B31942]" />
            Public health services — free &amp; low-cost
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find health services" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Public health services in {location}</p>
              <div className="space-y-1.5">
                {data.services.map((s, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{s.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[s.type]}`}>{s.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.description}</p>
                    {s.eligibility && <p className="text-xs text-muted-foreground"><span className="font-medium">Who:</span> {s.eligibility}</p>}
                    <p className={`text-xs font-medium ${s.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{s.cost}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Access:</span> {s.howToAccess}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Find local health department services at naccho.org/about/lhd-directory. Free community health centers (FQHCs) serve all regardless of ability to pay — findahealthcenter.hrsa.gov.</p>
        </CardContent>
      )}
    </Card>
  )
}
