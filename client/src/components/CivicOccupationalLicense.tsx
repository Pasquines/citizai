import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Award, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface OccLicense {
  occupation: string
  licenseType: string
  type: "healthcare" | "construction" | "cosmetology" | "real-estate" | "childcare" | "food-safety" | "legal" | "financial" | "education" | "transportation"
  requirements: string[]
  fee: string
  renewalPeriod: string
  ceLdRequired?: string
  reciprocity?: string
  regulatoryBoard: string
  url?: string
  phone?: string
}

interface CivicOccupationalLicenseProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  healthcare: "border-[#B31942] text-[#B31942]",
  construction: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  cosmetology: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "real-estate": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  childcare: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "food-safety": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  legal: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  financial: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  education: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  transportation: "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicOccupationalLicense({ location, language = "en" }: CivicOccupationalLicenseProps) {
  const [data, setData] = useState<{ licenses: OccLicense[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/occupational-license", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load occupational license info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-600" />
            Occupational licenses &amp; professional certifications
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find my license" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.licenses.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Common occupational licenses in {location}</p>
              <div className="space-y-1.5">
                {data.licenses.map((l, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{l.occupation} — {l.licenseType}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[l.type]}`}>{l.type.replace(/-/g, " ")}</Badge>
                    </div>
                    {l.requirements.length > 0 && (
                      <div className="space-y-0.5">
                        {l.requirements.map((req, j) => (
                          <p key={j} className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{req}</span></p>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{l.fee}</span>
                      <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" />Renews: {l.renewalPeriod}</span>
                      {l.ceLdRequired && <span>CE: {l.ceLdRequired}</span>}
                    </div>
                    {l.reciprocity && <p className="text-xs text-muted-foreground"><span className="font-medium">Reciprocity:</span> {l.reciprocity}</p>}
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Board:</span> {l.regulatoryBoard}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {l.phone && <a href={`tel:${l.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{l.phone}</a>}
                      {l.url && <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply / renew</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Verify requirements with {location}'s state licensing board. License reciprocity may allow you to transfer your license if you worked in another state. Many boards offer fee waivers for low-income applicants.</p>
        </CardContent>
      )}
    </Card>
  )
}
