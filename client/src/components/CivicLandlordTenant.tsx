import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Scale } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TenantRight {
  category: string
  right: string
  detail: string
  ifViolated?: string
}

interface DisputeResource {
  name: string
  type: "mediation" | "legal-aid" | "tenant-union" | "housing-court" | "ombudsman" | "hotline" | "state-agency"
  description: string
  cost: string
  phone?: string
  url?: string
}

interface CivicLandlordTenantProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  mediation: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "legal-aid": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "tenant-union": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "housing-court": "border-[#B31942] text-[#B31942]",
  ombudsman: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  hotline: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "state-agency": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicLandlordTenant({ location, language = "en" }: CivicLandlordTenantProps) {
  const [data, setData] = useState<{ rights: TenantRight[], resources: DisputeResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/landlord-tenant", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load landlord-tenant info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-foreground" />
            Landlord &amp; tenant rights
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
              <p className="text-xs font-semibold mb-1">Tenant rights in {location}</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="text-xs">
                    <p className="font-medium text-muted-foreground uppercase tracking-wide text-xs">{r.category}</p>
                    <p className="flex items-start gap-1 mt-0.5"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="font-medium">{r.right}</span></p>
                    <p className="text-muted-foreground ml-4">{r.detail}</p>
                    {r.ifViolated && <p className="text-amber-600 dark:text-amber-400 ml-4 flex items-start gap-0.5"><AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" /><span>If violated: {r.ifViolated}</span></p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Where to get help</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground flex items-start gap-1"><Scale className="h-3 w-3 shrink-0 mt-0.5" />AI-generated. Contact a local tenant rights organization or legal aid for advice on your specific situation.</p>
        </CardContent>
      )}
    </Card>
  )
}
