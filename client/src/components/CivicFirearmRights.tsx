import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Shield, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface FirearmLaw {
  topic: string
  type: "purchase-rules" | "background-check" | "carry-permit" | "constitutional-carry" | "storage-laws" | "prohibited-persons" | "assault-weapons" | "red-flag-law" | "castle-doctrine" | "registration"
  description: string
  stateRule?: string
  whatToDo: string
  url?: string
  phone?: string
}

interface CivicFirearmRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "purchase-rules": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "background-check": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "carry-permit": "border-[#B31942] text-[#B31942]",
  "constitutional-carry": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "storage-laws": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "prohibited-persons": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "assault-weapons": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "red-flag-law": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "castle-doctrine": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  registration: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicFirearmRights({ location, language = "en" }: CivicFirearmRightsProps) {
  const [data, setData] = useState<{ laws: FirearmLaw[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/firearm-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load firearm law info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#B31942]" />
            Firearm laws — purchase, carry &amp; storage in {location}
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know the laws" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 text-xs">
            <p className="text-amber-700 dark:text-amber-400">Firearm laws vary significantly by state and locality. Always verify current state and city laws before purchase or carry. Federal law applies everywhere — prohibited persons cannot possess firearms regardless of state law.</p>
          </div>
          {data.laws.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Firearm laws in {location}</p>
              <div className="space-y-1.5">
                {data.laws.map((law, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{law.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[law.type]}`}>{law.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{law.description}</p>
                    {law.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {law.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{law.whatToDo}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {law.phone && <a href={`tel:${law.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{law.phone}</a>}
                      {law.url && <a href={law.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Official source</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. ATF federal rules: atf.gov. NRA-ILA state laws: nraila.org/gun-laws/state-gun-laws. Giffords Law Center: giffords.org/lawcenter. NICS background check: 1-877-444-6472. Safe storage prevents theft and accidents — many states now require it by law. Red flag/ERPO laws allow courts to temporarily remove guns from at-risk individuals.</p>
        </CardContent>
      )}
    </Card>
  )
}
