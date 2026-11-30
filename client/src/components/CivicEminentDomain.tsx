import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface EminentDomainInfo {
  topic: string
  type: "what-is-eminent-domain" | "just-compensation" | "condemnation-process" | "inverse-condemnation" | "right-to-fight" | "blight-designation" | "public-use-test" | "relocation-benefits" | "business-losses" | "legal-help"
  description: string
  stateRule?: string
  howToRespond: string
  url?: string
  phone?: string
}

interface CivicEminentDomainProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "what-is-eminent-domain": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "just-compensation": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "condemnation-process": "border-[#B31942] text-[#B31942]",
  "inverse-condemnation": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "right-to-fight": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "blight-designation": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "public-use-test": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "relocation-benefits": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "business-losses": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "legal-help": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicEminentDomain({ location, language = "en" }: CivicEminentDomainProps) {
  const [data, setData] = useState<{ info: EminentDomainInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/eminent-domain", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load eminent domain info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-[#B31942]" />
            Eminent domain — government taking your property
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
          <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 text-xs">
            <p className="text-amber-700 dark:text-amber-400">If you receive a condemnation notice, you have rights. Do NOT accept the government's first offer — you are entitled to "just compensation" (fair market value) and can negotiate or litigate. Hire an eminent domain attorney before signing anything — many work on contingency.</p>
          </div>
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Eminent domain rights in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.howToRespond}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn / fight</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Institute for Justice (property rights litigation): ij.org. Just compensation must be paid before you leave. You have the right to an independent appraisal. Inverse condemnation = government takes/damages your property without formally condemning it — you can still sue. Post-Kelo (2005), many states added stronger protections against "economic development" takings.</p>
        </CardContent>
      )}
    </Card>
  )
}
