import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, FilePen, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, FileText } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DirectiveDoc {
  name: string
  type: "living-will" | "healthcare-proxy" | "durable-poa" | "polst" | "dnr" | "organ-donation" | "mental-health-directive" | "representative-payee"
  description: string
  whoNeedsIt: string
  howToCreate: string
  freeTemplateUrl?: string
  witnessRequired?: string
  notaryRequired?: boolean
}

interface DirectiveResource {
  name: string
  description: string
  cost: string
  phone?: string
  url?: string
}

interface CivicAdvanceDirectiveProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "living-will": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "healthcare-proxy": "border-[#B31942] text-[#B31942]",
  "durable-poa": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  polst: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  dnr: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "organ-donation": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "mental-health-directive": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "representative-payee": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicAdvanceDirective({ location, language = "en" }: CivicAdvanceDirectiveProps) {
  const [data, setData] = useState<{ documents: DirectiveDoc[], resources: DirectiveResource[], stateRegistry?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/advance-directive", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load advance directive info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FilePen className="h-5 w-5 text-foreground" />
            Advance directives &amp; healthcare wishes
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Plan ahead" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.stateRegistry && (
            <a href={data.stateRegistry} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground dark:text-blue-400 hover:underline">
              <FileText className="h-3.5 w-3.5" />Register your directive in {location}'s state registry
            </a>
          )}

          {data.documents.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Important planning documents</p>
              <div className="space-y-1.5">
                {data.documents.map((d, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{d.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[d.type]}`}>{d.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{d.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Who needs it:</span> {d.whoNeedsIt}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to create:</span> {d.howToCreate}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {d.witnessRequired && <span><span className="font-medium">Witnesses:</span> {d.witnessRequired}</span>}
                      {d.notaryRequired !== undefined && <span className={d.notaryRequired ? "text-amber-600 dark:text-amber-400" : "text-green-600 dark:text-green-400"}>{d.notaryRequired ? "Notary required" : "No notary needed"}</span>}
                    </div>
                    {d.freeTemplateUrl && (
                      <a href={d.freeTemplateUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-0.5 text-xs text-[#B31942] hover:underline font-medium">
                        <ExternalLink className="h-3 w-3" />Free {location} template
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free help creating documents</p>
              <div className="space-y-1">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Create now</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Your documents should reflect your personal wishes. Share copies with your doctor, family, and healthcare proxy. Visit caringinfo.org for free state-specific templates.</p>
        </CardContent>
      )}
    </Card>
  )
}
