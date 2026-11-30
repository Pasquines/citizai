import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, UserCheck, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface JuvRight {
  right: string
  detail: string
}

interface JuvResource {
  name: string
  type: "public-defender" | "diversion" | "expungement" | "family-support" | "legal-aid" | "mentoring" | "education-rights" | "detention-alternatives" | "reentry"
  description: string
  whoItHelps: string
  cost: string
  phone?: string
  url?: string
}

interface JuvProcess {
  stage: string
  description: string
  parentalRights: string
  tip?: string
}

interface CivicJuvenileJusticeProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "public-defender": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  diversion: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  expungement: "border-[#B31942] text-[#B31942]",
  "family-support": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "legal-aid": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  mentoring: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "education-rights": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "detention-alternatives": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  reentry: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicJuvenileJustice({ location, language = "en" }: CivicJuvenileJusticeProps) {
  const [data, setData] = useState<{ rights: JuvRight[], resources: JuvResource[], process: JuvProcess[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/juvenile-justice", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load juvenile justice info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-foreground" />
            Juvenile justice &amp; youth rights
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
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Youth rights in the justice system</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">{r.right}</p>
                      <p className="text-muted-foreground">{r.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.process.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How the juvenile justice process works</p>
              <div className="space-y-1.5">
                {data.process.map((p, i) => (
                  <div key={i} className="space-y-0.5 text-xs">
                    <p className="font-medium">{p.stage}</p>
                    <p className="text-muted-foreground">{p.description}</p>
                    <p className="text-muted-foreground"><span className="font-medium">Parent's role:</span> {p.parentalRights}</p>
                    {p.tip && <p className="text-foreground dark:text-blue-400 flex items-start gap-0.5"><CheckCircle2 className="h-3 w-3 shrink-0 mt-0.5" />Tip: {p.tip}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Support resources in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">For:</span> {r.whoItHelps}</p>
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
          <p className="text-xs text-muted-foreground">AI-generated. Contact the National Juvenile Justice Network (njjn.org) or your public defender's office for official juvenile justice guidance.</p>
        </CardContent>
      )}
    </Card>
  )
}
