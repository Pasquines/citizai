import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Shield, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface GunLaw {
  title: string
  category: "purchase" | "storage" | "carry" | "registration" | "background-check" | "waiting-period" | "red-flag" | "prohibited-persons"
  description: string
  penalty?: string
}

interface GunResource {
  name: string
  type: "buyback" | "safe-storage" | "training" | "report-illegal" | "hotline" | "legal-info"
  description: string
  phone?: string
  url?: string
}

interface CivicGunSafetyProps {
  location: string
  language?: string
}

const CAT_COLORS: Record<string, string> = {
  purchase: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  storage: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  carry: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  registration: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "background-check": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "waiting-period": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "red-flag": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "prohibited-persons": "border-[#B31942] text-[#B31942]",
}

const RES_COLORS: Record<string, string> = {
  buyback: "border-[#B31942] text-[#B31942]",
  "safe-storage": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  training: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "report-illegal": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  hotline: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "legal-info": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

export default function CivicGunSafety({ location, language = "en" }: CivicGunSafetyProps) {
  const [data, setData] = useState<{ laws: GunLaw[], resources: GunResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/gun-safety", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load firearm safety info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-foreground" />
            Firearm laws &amp; gun safety
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View laws" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.laws.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Firearm laws in {location}</p>
              <div className="space-y-1.5">
                {data.laws.map((l, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{l.title}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${CAT_COLORS[l.category]}`}>{l.category.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{l.description}</p>
                    {l.penalty && <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" />Penalty: {l.penalty}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Safety resources</p>
              <div className="space-y-1">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${RES_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Laws vary significantly by state and municipality. Consult an attorney for legal advice on specific firearm questions.</p>
        </CardContent>
      )}
    </Card>
  )
}
