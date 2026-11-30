import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Users, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ChildSupportService {
  name: string
  type: "establish-order" | "enforce-order" | "modify-order" | "locate-parent" | "medical-support" | "interstate" | "legal-aid" | "self-help"
  description: string
  whoItHelps: string
  cost: string
  phone?: string
  url?: string
  address?: string
}

interface KeyFact {
  fact: string
  detail: string
}

interface CivicChildSupportProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "establish-order": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "enforce-order": "border-[#B31942] text-[#B31942]",
  "modify-order": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "locate-parent": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "medical-support": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  interstate: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "legal-aid": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "self-help": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicChildSupport({ location, language = "en" }: CivicChildSupportProps) {
  const [data, setData] = useState<{ services: ChildSupportService[], keyFacts: KeyFact[], portalUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/child-support", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load child support information", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-foreground" />
            Child support services
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Get information" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.portalUrl && (
            <a href={data.portalUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#B31942] hover:underline">
              <ExternalLink className="h-3.5 w-3.5" />Access child support portal
            </a>
          )}

          {data.keyFacts.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How child support works</p>
              <div className="space-y-1">
                {data.keyFacts.map((f, i) => (
                  <div key={i} className="text-xs">
                    <p className="flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="font-medium">{f.fact}</span></p>
                    <p className="text-muted-foreground ml-4">{f.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Available services in {location}</p>
              <div className="space-y-1.5">
                {data.services.map((s, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{s.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[s.type]}`}>{s.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">For:</span> {s.whoItHelps}</p>
                    <p className={`text-xs font-medium ${s.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{s.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground flex items-start gap-1"><AlertTriangle className="h-3 w-3 shrink-0 mt-0.5 text-amber-500" />AI-generated. Contact your state child support agency or a family law attorney for case-specific guidance.</p>
        </CardContent>
      )}
    </Card>
  )
}
