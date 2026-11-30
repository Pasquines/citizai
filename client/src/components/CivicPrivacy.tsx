import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Shield, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PrivacyRight {
  right: string
  type: "data-deletion" | "opt-out" | "credit-freeze" | "surveillance-rights" | "workplace-privacy" | "medical-privacy" | "state-law" | "federal-law" | "free-tool"
  description: string
  howToExercise: string
  appliesTo?: string
  url?: string
  phone?: string
}

interface CivicPrivacyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "data-deletion": "border-[#B31942] text-[#B31942]",
  "opt-out": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "credit-freeze": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "surveillance-rights": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "workplace-privacy": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "medical-privacy": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "state-law": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "federal-law": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "free-tool": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicPrivacy({ location, language = "en" }: CivicPrivacyProps) {
  const [data, setData] = useState<{ rights: PrivacyRight[], stateProtection?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/privacy", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load privacy rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-foreground" />
            Digital privacy &amp; data rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Protect my data" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.stateProtection && (
            <p className="text-xs text-muted-foreground bg-muted/40 rounded-md p-2"><span className="font-medium">Data privacy law in {location}:</span> {data.stateProtection}</p>
          )}
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Your privacy rights &amp; how to use them</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.right}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.appliesTo && <p className="text-xs text-muted-foreground"><span className="font-medium">Applies to:</span> {r.appliesTo}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToExercise}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Exercise right</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Free credit freeze at all three bureaus: equifax.com, experian.com, transunion.com. Opt out of data brokers: optoutprescreen.com. HIPAA complaints to HHS: hhs.gov/hipaa. FTC identity theft: identitytheft.gov.</p>
        </CardContent>
      )}
    </Card>
  )
}
