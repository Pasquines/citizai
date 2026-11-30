import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Building2, Sparkles, ExternalLink, PhoneCall, CheckCircle2, MapPin, Moon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HomelessResource {
  name: string
  type: "emergency-shelter" | "rapid-rehousing" | "transitional-housing" | "permanent-supportive" | "outreach" | "meal-program" | "storage" | "hygiene" | "benefits-help" | "211-hotline"
  description: string
  eligibility?: string
  capacity?: string
  hours?: string
  cost: string
  howToAccess: string
  phone?: string
  url?: string
}

interface CivicUnhousedProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "emergency-shelter": "border-[#B31942] text-[#B31942]",
  "rapid-rehousing": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "transitional-housing": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "permanent-supportive": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  outreach: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "meal-program": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  storage: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  hygiene: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "benefits-help": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "211-hotline": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicUnhoused({ location, language = "en" }: CivicUnhousedProps) {
  const [data, setData] = useState<{ resources: HomelessResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/unhoused", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load homeless services info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-foreground" />
            Homeless services — shelter, housing &amp; outreach
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find shelter & housing" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-blue-50 dark:bg-blue-950/30 rounded-md p-2 text-xs">
            <p className="text-foreground dark:text-blue-400 font-medium">Call or text 211 for immediate shelter referrals in {location}. Available 24/7 in most areas.</p>
          </div>
          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Homeless services in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.eligibility && <p className="text-xs text-muted-foreground"><span className="font-medium">Who:</span> {r.eligibility}</p>}
                    {r.hours && <p className="text-xs text-muted-foreground flex items-center gap-0.5"><Moon className="h-3 w-3" />{r.hours}</p>}
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Access:</span> {r.howToAccess}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. HUD CoC program locator: hudexchange.info. National shelter locator: homelessshelterdirectory.org. People experiencing homelessness are eligible for SSI/SSDI, SNAP, and Medicaid — local outreach workers can help enroll.</p>
        </CardContent>
      )}
    </Card>
  )
}
