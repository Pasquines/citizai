import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Lock, Sparkles, ExternalLink, PhoneCall, CheckCircle2, ShieldAlert } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PrivacyRight {
  right: string
  type: "data-deletion" | "opt-out" | "data-broker" | "medical-privacy" | "financial-privacy" | "state-law" | "children-coppa" | "workplace-monitoring" | "breach-notification" | "complaint"
  description: string
  stateRule?: string
  howToExercise: string
  cost: string
  url?: string
  phone?: string
}

interface CivicDataPrivacyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "data-deletion": "border-[#B31942] text-[#B31942]",
  "opt-out": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "data-broker": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "medical-privacy": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "financial-privacy": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "state-law": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "children-coppa": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "workplace-monitoring": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "breach-notification": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  complaint: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicDataPrivacy({ location, language = "en" }: CivicDataPrivacyProps) {
  const [data, setData] = useState<{ rights: PrivacyRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/data-privacy", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load data privacy info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-foreground" />
            Data privacy rights — opt out, delete your data &amp; more
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your privacy rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Data privacy rights in {location}</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.right}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location} law:</span> {r.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToExercise}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Opt out / learn</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. HIPAA medical records: hhs.gov/hipaa/filing-a-complaint. FTC: reportfraud.ftc.gov. Data broker opt-out: optoutprescreen.com (credit), DMAchoice.org (mail). Delete yourself from Google: google.com/search/howsearchworks/our-approach/privacy. {location} may have a comprehensive state privacy law like CA (CCPA), CO, CT, VA, or TX.</p>
        </CardContent>
      )}
    </Card>
  )
}
