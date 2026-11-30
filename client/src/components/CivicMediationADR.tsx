import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Handshake, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface MediationInfo {
  topic: string
  type: "community-mediation" | "court-mediation" | "arbitration" | "family-mediation" | "landlord-tenant-adr" | "workplace-mediation" | "small-claims-adr" | "neighborhood-dispute" | "restorative-justice" | "online-dispute"
  description: string
  stateDetail?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicMediationADRProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "community-mediation": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "court-mediation": "border-[#B31942] text-[#B31942]",
  arbitration: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "family-mediation": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "landlord-tenant-adr": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "workplace-mediation": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "small-claims-adr": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "neighborhood-dispute": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "restorative-justice": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "online-dispute": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicMediationADR({ location, language = "en" }: CivicMediationADRProps) {
  const [data, setData] = useState<{ info: MediationInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/mediation-adr", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load mediation info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Handshake className="h-5 w-5 text-foreground" />
            Mediation &amp; dispute resolution — avoid court, resolve conflicts
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find mediators" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Mediation &amp; ADR options in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateDetail && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateDetail}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.howToAccess}</span></p>
                    <p className={`text-xs font-medium ${item.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{item.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Find mediator</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. National Association for Community Mediation: nafcm.org. AAA (American Arbitration Association): adr.org. Mediation is voluntary, confidential, and faster/cheaper than court. Community mediation centers often offer free or sliding-scale services. Many courts require mediation before trial in family, landlord-tenant, and civil matters. Arbitration clauses in contracts may limit your right to sue — read fine print.</p>
        </CardContent>
      )}
    </Card>
  )
}
